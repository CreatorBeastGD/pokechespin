# Max battles together

Up to four people play one Max battle, bots take the empty seats. Nobody signs in: one opens a room and sends the link.

| | |
|---|---|
| `lib/multiplayer/types.ts` | what the page, the room and the bots say to each other |
| `lib/multiplayer/engine.ts` | the battle, one turn of 500 ms at a time; runs in the room and in the browser |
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
npm run multiplayer:load     # many people at normal speed: CPU, memory, bytes, answer times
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
| `BOT_PACE_MS` | 500: how often they ask, all rooms together |
| `REDIS_URL` | keeps the rooms in Redis, so that several servers can share them, see "Several servers"; not set: in memory |
| `ALLOWED_ORIGINS` | pages that may connect, for example `https://pokechespin.net,https://*.vercel.app,http://localhost:3000`; not set: every page |
| `MAX_ROOMS` | 200 for each server |
| `MAX_CONNECTIONS` | 2000 for each server |
| `TRUST_ADDRESS_HEADER` | the header in which the proxy in front writes the visitor's address, for example `CF-Connecting-IP`; not set: the address of the connection |
| `MAX_CONNECTIONS_PER_ADDRESS` | 20; a family or a school shares one address |
| `MAX_ROOMS_PER_ADDRESS` | 5 open rooms made from it |
| `UNLIMITED_ADDRESSES` | addresses without these two limits, for your own measurements, separated by commas; not set: none |

A page on `https` needs the server behind `wss`, so a proxy with a certificate goes in front. Rooms and health answer
under any path: `wss://example.org/rooms` and `https://example.org/rooms/health` work without a setting. Behind a proxy
set `TRUST_ADDRESS_HEADER`, or all visitors count as one address; the server must then be reachable only through that
proxy, or visitors can write the header themselves. `/health` gives the number of rooms, battles, connections and
questions of the bots, and `store`: false while Redis is away. It answers 200 then, too: the battles go on, and a restart
would end them. `npm run multiplayer:test` with `REDIS_URL` runs the room tests on that Redis.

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
6. `leave` gives the seat away at once; when everybody has left, the room ends. Somebody who joins during a battle takes the seat of a bot.
   Any other close code: come back after a moment, a little later each time and not all at the same time. 1012: the server
   is stopped; 1013: it is full, or the room cannot be looked up at the moment.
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
- It goes in turns of 0.5 s, as the game does (`STEP_MS`). Every move, hit and swap begins and ends on a turn; where the
  lists say 498 ms for a hit, it lands at 500. A tap counts for the turn it falls in.
- A tap during a move is kept until the move ends. Holding repeats the fast attack.
- An attack is announced `getDynamaxDodgeWindow` before the boss casts it (2 s, for Gigantamax bosses 4 s), together with
  its target. A focus attack goes for one trainer, whose dodge halves it. It counts from the announcement until the hit,
  so there are at least 3.5 s. A spread attack hits everybody and cannot be dodged.
- A dodge and a swap take one turn. After fainting the next Pokémon comes in and is free after 1 s.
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

One question for all bots of a room, a `BotQuestion`. It holds the public state, no seed and no names. A room asks again when
the actions run out, an attack is announced, somebody faints or a Max phase starts, and never more than once in 500 ms.

The questions of all rooms go together: `POST <BOT_API>/bots/actions` with `{"battles": [BotQuestion, ...]}`, answered with
`{"battles": [BotAnswer or {"message"}, ...]}` in the same order. One request every 500 ms, one at a time, at most 1000
battles in it. So a room server asks about twice a second, however many rooms it has. As long as there is no answer
`ownRule` plays. A request may take 1 s; after three failures in a row the server is asked only every 15 s. The battle
never waits.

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

With `REDIS_URL` any number of servers share the rooms, and a proxy may send each connection to any of them. Redis needs
no disk: it holds only what is going on. Nothing in it lasts longer than a room.

One server holds a room and steps its battle. People of the room may be connected to other servers, which pass the
messages on. Each server says twice a second that it is there, and saves each of its rooms every 2 seconds.

| What happens | |
|---|---|
| A server is stopped (SIGTERM) | It takes no new connections, and gives its rooms away one after the other within 3 seconds. Each battle stops for the moment that the browser needs to come back, and loses nothing. Allow it 20 seconds. |
| A server crashes | After 3 to 4 seconds a server with people of the room, or the first one they come back to, goes on from the last copy, at most 2 seconds earlier. |
| A server is full | It makes the room, and the server with the most space holds it. So nobody has to connect again and again until the proxy finds the right one. Only when all are full, the room is refused. |
| Redis is away | Battles go on for everybody who is connected to the server of the room. The others see "Connection lost" and come back by themselves afterwards, or earlier when they get to the right server; their seats wait, a bot plays. Rooms cannot be made or joined. A request waits 2 seconds at most, then the connection is made anew and everything fails at once until Redis answers. |
| Redis comes back, perhaps empty | Each server saves its rooms at once. For the first 4.5 seconds nobody takes a room of another server, so that its own server comes first. |
| Redis is not there at the start | The server starts, answers and waits for it. |
| Only one server has lost Redis | The others take its rooms after 3 seconds if they have people of it. Then the battle exists twice, for the people of each side, until that server finds Redis again. Within a second it sees that the room is taken, drops its own battle and seats its people in the other one. |
| A server hangs for more than 3 seconds | Its rooms may be taken. It asks for each room before it goes on with it. |
| Two versions at the same time | A saved room says in which `FORMAT` it is (`room.ts`). A server of another format keeps seats and teams and opens the lobby again; the people are told that the battle has to be started again. Within the same format the battle goes on. A test fails when the format changes and the number does not. |

The limits for each address count on each server alone.

### Metrics

`GET /metrics` for Prometheus. It is served only exactly there: `/rooms/metrics` is 404, so a proxy that sends on
`/rooms` as it is does not show it to the public.

| `room_server_...` | |
|---|---|
| `rooms`, `max_rooms`, `battles`, `people` | now, on this server |
| `rooms_refused_total` | all servers were full |
| `connections_refused_total{reason}` | `full`: `MAX_CONNECTIONS`; `address`: too many from one address; `page`: not in `ALLOWED_ORIGINS` |
| `redis_up`, `redis_errors_total` | only with `REDIS_URL` |
| `battles_taken_over_total` | from servers that were stopped, have crashed or were lost |
| `event_loop_delay_p99_seconds` | how long work waited for its turn in the last minute; a battle needs clearly less than 0.1 |
| `steps_late_total` | steps that came 100 ms or more too late |
| `bot_requests_total`, `bot_requests_failed_total` | lists sent to the server of the bots |

### Measure

```bash
npm run multiplayer:load -- --people 500 --in 2 --step 60                  # a server of its own
REDIS_URL=redis://localhost:6379 npm run multiplayer:load -- --servers 2 --people 1000 --event stop
npm run multiplayer:load:build                                             # multiplayer/test/dist/load.js, one file for node 22
node load.js --to wss://example.org/rooms --people 500 --step 60 --max 5000 --workers 32 --line 11 --watch https://example.org/
node load.js ... --name here --start 2027-01-01T12:00:00Z > here.jsonl     # the same start in several places
node load.js --add here.jsonl there.jsonl
```

Each step brings `--people` more, in rooms of `--in` 1, 2 or 4; bots take the other seats and really ask their server. The
people hold the fast attack, dodge, choose in the Max phase, start again after a battle and come back after a break. One
line of JSON for each step, and one that says why it has stopped. Then everybody leaves and the rooms end.

| `stopped` | |
|---|---|
| `line` | the line of this machine is at 80 % of `--line` (MB/s) |
| `client` | this program is too busy: its event loop waits longer than `--client-ms 50`, for 6 seconds |
| `server` | answers take too long (`--p99 900`, ms), or too many people fail (`--failures 1`, % of them without connection or room, or disconnected) |
| `watched address` | `--watch` is slower than `--watch-ms 1000` or fails, three times in a row |
| `max`, `person` | all steps are done; Ctrl-C |

`answerMs` is the time from a tap to the message that acknowledges it. The room works in turns of 500 ms and these people
tap right after one, so about 500 ms is the least. `behindMs`: how much the clock of the battle has lost against the real
time in this step. `withoutNewsMs`: the longest silence; 1000 is normal when nothing happens. `MBps` are the messages
alone, `lineInMBps` and `lineOutMBps` an estimate with WebSocket, TLS, TCP and IP, each message in a packet of its own.
`clientDelayMs` is the event loop delay of the busiest worker. Each person needs an open file (`ulimit -n`), and the server
needs the address of the machine in `UNLIMITED_ADDRESSES`. Places that start at the same time need clocks that agree.
