# Max battles together

Up to four people play one Max battle, bots take the empty seats. Nobody signs in: one opens a room and sends the link.

| | |
|---|---|
| `lib/multiplayer/types.ts` | what the page, the room and the bots say to each other |
| `lib/multiplayer/engine.ts` | the battle, one step of 100 ms at a time; runs in the room and in the browser |
| `lib/multiplayer/changes.ts` | puts a `change` message into the state |
| `lib/multiplayer/bots.ts` | the players of empty seats |
| `multiplayer/server` | the room server |
| `multiplayer/test` | tests, the comparison with the simulator, the measurement |

## Run it

```bash
npm ci
npm run multiplayer          # rooms on ws://localhost:8787, with .env or .env.local of the website
npm run multiplayer:test
npm run multiplayer:compare  # the same lobbies here and in AdvancedSimulationDynamax
npm run multiplayer:load     # 20 rooms at normal speed: CPU and bytes
```

Node 22 or newer. Without the addresses of the website the game data can come from a file; the tests bring a small one:

```bash
GAME_DATA=multiplayer/test/game-data.json BOT_API=none npm run multiplayer
```

As a container: `docker build -f multiplayer/server/Dockerfile -t pokechespin-rooms .`

| Setting | |
|---|---|
| `PORT` | 8787 |
| `NEXT_PUBLIC_POKEBATTLER_API`, `NEXT_PUBLIC_API_URL` | where Pokémon, moves and types come from, as for the website; read again every 6 hours |
| `GAME_DATA` | a JSON file `{pokemon, moves, types}` instead |
| `BOT_API` | where bots ask, `https://fight.pokebattler.com` when not set; `none`: only the simple rule |
| `REDIS_URL` | keeps the rooms in Redis, so that several servers can share them; not set: in memory |
| `ALLOWED_ORIGINS` | pages that may connect, for example `https://pokechespin.net,https://*.vercel.app,http://localhost:3000`; not set: every page |
| `MAX_ROOMS` | 200 for each server |
| `TRUST_ADDRESS_HEADER` | the header in which the proxy in front writes the visitor's address, for example `CF-Connecting-IP`; not set: the address of the connection |
| `MAX_CONNECTIONS_PER_ADDRESS` | 20; a family or a school shares one address |
| `MAX_ROOMS_PER_ADDRESS` | 5 open rooms made from it |

A page on `https` needs the server behind `wss`, so a proxy with a certificate goes in front. Rooms and health answer
under any path: `wss://example.org/rooms` and `https://example.org/rooms/health` work without a setting. Behind a proxy
set `TRUST_ADDRESS_HEADER`, or all visitors count as one address; the server must then be reachable only through that
proxy, or visitors can write the header themselves. `/health` gives the number of rooms, battles, connections and
questions of the bots. `npm run multiplayer:test` with `REDIS_URL` runs
the room tests on that Redis.

## Messages

JSON over a WebSocket, see `ToRoom` and `FromRoom` in `types.ts`.

1. `create` with the setup, or `join` with the code. The answer is `room`: the code, your seat `you`, your `seatId`, all
   seats, who is ready, and `playing`. It comes again whenever something of that changes.
2. `team` changes your team in the lobby. `ready`; the battle starts when all people who are connected are ready.
3. `state` is the whole battle: at the start, after joining or coming back. Then `change` holds only what is different;
   `applyChange(state, change)` gives the new state. Without changes one message a second carries the clock.
4. `action` for what you do. The room uses your own seat, whatever the message says. `ackOf` counts the actions it has
   handled; what cannot be done comes back as a `rejected` event, to you alone.
5. Connection lost: a bot plays on. `rejoin` with the `seatId` within a minute gives the seat back. If the same seat is
   opened twice, the later one plays and the other gets an `error`; it must not rejoin by itself.
6. `leave` gives the seat away at once. Somebody who joins during a battle takes the seat of a bot.
   The server closes a connection with code 4000 when coming back is no use: the room has ended, there are too many
   connections, or nobody has made or joined a room with it. The reason is a sentence for the visitor, or empty.
7. `again` opens the lobby with the same or a new seed. Who sends it is ready.

The seed decides what the boss does. While the battle goes on it is sent as 0; afterwards `room` holds the real one.

For a tap that shows at once the browser makes the same battle with `createBattle`, sets it to the last state with
`followState` and goes on with `step`. That copy does not know the next attack, the next orb, the start of a Max phase or
the end of the battle; they come from the room.

## Rules of the battle

Damage, HP, timings, energy and Max moves are asked from `PoGoAPI` and `Calculator`. The order of things is that of
`AdvancedSimulationDynamax`. What people need in addition:

- The fight begins after a countdown of 3 seconds.
- A tap during a move is kept until the move ends. Holding repeats the fast attack.
- An attack is announced `getDynamaxDodgeWindow` before the boss casts it, together with its target. A dodge from then
  until `dodgeUntil` halves an attack on one player; an attack on everybody cannot be dodged.
- A dodge takes 1 s, a swap 0.5 s. After fainting the next Pokémon comes in and is free after 1 s.
- An orb appears every 15 s for 10 s. Any dodge takes it, `orb` only when there is one.
- In the Max phase the battle clock stands still and the phase has one of its own (`maxTurn`, `maxLeft`), as in the game:
  an entrance of 8 s, the only time to swap, then three turns of 3 s each. They always last that long, also when all
  have chosen. Who has not chosen uses Max attack.
- Settings of a visitor in `localStorage` (own moves, doubled bonuses) do not count, or the players would not see the same.

Differences from `AdvancedSimulationDynamax`, all about what its simulated players do:

- There an attack of the boss ends every move that is under way, and a dodge or an orb ends the player's own. Here the
  move goes on and the tap waits.
- There a player who has dodged once takes half the damage of every later targeted attack without dodging.
- There the boss can aim at a player who has no Pokémon left. Here it aims at the others.
- There everybody fights with the first Pokémon until the boss hits for the first time. The bots here change at once to
  the one that fills the Max meter fastest.
- There the Pokémon that takes the attack is chosen by type, defence and stamina. The bots look at the HP and shield it
  has left.
- There `healScore` is the same for the whole team, so a healer uses the first Pokémon that has not fainted, often one
  without Max Spirit. Here it is the one that heals most.
- There the Dynamax Cannon raises Guard and Spirit of the second and third Pokémon only. Here of all, as in
  `TurnBasedSimulatorAllyTurn`.

Custom tiers and raids are not there yet: `checkSetup` refuses them. For raids `LIMITS`, the timeline in `passTime` and
the part "what the boss does" are the places to extend; `RaidSimulatorSTATUS` with `groupRaidMechanics` has the rules.

## Bots

One question for all bots of a room: `POST <BOT_API>/bots/actions` with a `BotQuestion`. It holds the public state, no seed
and no names. They ask again when the actions run out, an attack is announced, somebody faints or a Max phase starts, and
never more than once in 500 ms. After 1 s without an answer `ownRule` plays; after three failures in a row they ask only
every 15 s. The battle never waits.

## Limits

| | |
|---|---|
| Seats | 4, each with up to 3 Pokémon |
| A message | 16 KB |
| Messages | 20 a second, 40 at once; more are ignored, after 200 ignored ones the connection is closed |
| Names | 20 characters, without control characters |
| Wrong codes | 5 for each connection, 20 different ones in 10 minutes for each address |
| Connections, rooms | 2000 and 200 for each server, 20 and 5 for each address; a room that everybody has left makes place for a new one |
| An address | IPv4, or the first half (/64) of IPv6 |
| A connection in no room | closed after a minute |
| Room codes | 8 letters and digits, 31^8 possibilities |
| A room without people | the battle stands still after a minute, the room ends after 10 |
| A room without a battle | ends when nobody has done anything for 30 minutes |

Nothing is stored beyond the life of a room, and no names or addresses are logged. Addresses stay in the memory of the
server that counts them; each server counts for itself, also with Redis.

## Several servers

One server at a time holds a room and steps its battle; it says so in Redis every second and saves the room there. People
of the room may be connected to other servers: these pass the messages on. When the holder has not been heard of for 4
seconds, a server with people of that room takes it and goes on from the last copy, at most about a second earlier. A
server that is stopped with SIGTERM saves and releases its rooms; its browsers connect again and `rejoin`.
