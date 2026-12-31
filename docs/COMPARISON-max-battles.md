# Max battles: PokéChespin and the Pokebattler server

Compared on Dec 31, 2026 with fight-beta. PokéChespin's calculation is the reference and is shown first; the server's stands beside it (`maxBattle: "beside"` in `lib/pokebattler/pieces.ts`).

The subject is **Advanced simulation** on the Dynamax page: `PoGoAPI.AdvancedSimulationDynamax`. 69 battles: every tier, Gigantamax, custom bosses, 1 to 4 trainers, equal and mixed teams, all Max move levels and strategies, weather, friendship, mushrooms, adventure effects. 66 were compared; 3 use settings the server does not have. 20 of his battles stand against 30 of ours. The turn based and the real time player are not touched.

Run it again from the recorded answers: `npm run parity:max`. Full output: `docs/parity-max-battles.txt`. Server lines are from pokebattler-fight-rust 97fa968f, `crates/pb-core/src`.

Every hit of the server's battle is calculated again with PokéChespin's own formulas, so damage and energy are compared exactly, whoever is in the battle.

## Result

3 of 66 battles show no difference. Damage before the last stage (up to rounding, without the friendship setting and Behemoth Blade, causes 13 and 16), Max energy per hit, and the boss's pauses in tiers 1 to 4 and in Gigantamax battles except Meowth agree in every battle. The chance of a targeted attack follows the same rule in both sources; the share that lands is 30, 53, 30 and 44 % on the server against 31, 43, 35 and 43 % in four battles, too few independent ones to say more. **The server is not ready to be the default**: causes 1 to 3 are faults of the server, and a part of the time in mixed teams is not explained.

To test the causes, the server's rules were put into a throwaway copy of PokéChespin's battle (45 battles, 8 runs each):

| Server rules in his battle | Equal Pokémon (10): mean time gap | Mixed teams and guards (35): mean time gap | Mixed: over 10 % | Mixed: share won off by more than 25 points |
|---|---|---|---|---|
| none | 8.5 % | 19.9 % | 22 | 4 |
| timing rules (causes 4, 5, 6) | 2.0 % | 20.5 % | 22 | 5 |
| roles (causes 7, 8) | 6.3 % | 8.2 % | 9 | 0 |
| both | 2.0 % | 8.3 % | 9 | 0 |

**His choice of who stays in is worth something.** Over the 45 battles PokéChespin's copy wins 64 % with its own choice and 58 % with the server's, everything else equal. His is better against Gigantamax Gengar (100 / 0 %), Blastoise (100 / 25 %) and Snorlax (50 / 0 %), the server's with a healer in the team (25 / 38 %). In his battle a swap costs no time, so part of it may go away. It is going to be tried as a strategy of the server.

## Causes

| # | Cause | Cases and size | Who is right | PokéChespin (`lib/PoGoAPI.ts`) | Server |
|---|---|---|---|---|---|
| 1 | Once the boss's attacks are stronger, a spread attack can hit the first trainer for the damage of **another trainer's** Pokémon | 3 of the 8 battles with an attack after that: 227 where Latios takes 754; 402 where Rillaboom takes 253 | **PokéChespin** | 5253-5289, each Pokémon its own damage | `simulate_port.rs:2170` takes the queued damage; the table is rebuilt at 2233 (reported to the server) |
| 2 | Hits after a Max phase do not fill the Max meter until the first trainer has hit once; a Max orb is lost too | all 60 battles that go on after a phase, 1 to 23 of 100 energy | **PokéChespin** | 5048 | `combat_state.rs:1485` (`MaxPowerState::Ended`) (reported to the server) |
| 3 | A hit that lands in the moment a Max phase starts loses its own energy: a fast attack's gain is taken back, a charged attack's cost is given back | 30 battles, 121 of 238 such hits; 0 of 118 earlier ones | **PokéChespin** | 5009-5021, 5193 | seen in the answers; the line was not found (reported to the server) |
| 4 | A Max orb is taken at once and stops the attack in progress, whose energy is lost (1.0 s) / it is taken after the attack (0.25 s) | the largest part of the gap with equal Pokémon: 51.9 s becomes 42.2 s, server 41.0 s | **Open**, question 1 | 5000-5001 | `party_swap.rs:532` (`hand_out`) |
| 5 | Each boss attack stops the attack in progress of all trainers, also when it is aimed at one / only of who is hit or swaps | with 4 and 6: 122.7 s becomes 115.9 s, server 112.7 s | **Open**, question 2 | 5317-5321 | `simulate_port.rs:1990` |
| 6 | Dodge: once per trainer, 1.0 s, and every later targeted attack stays halved / each time, 0.5 s | all battles with targeted attacks | **Open**, question 3 | 4982-4984, never set back | `party_swap.rs:419`, 452 |
| 7 | Who is in the battle between Max phases: the fastest charger / a defending Pokémon. For an attack: the best defender of all three, also the attacker / only the defenders | every mixed team. Raikou: his Excadrill faints 3.8 times in 4 teams and Venusaur does weaker Max Attacks, 105.3 / 83.5 s | **Different strategy** | 4932, 5215-5222 | `party_swap.rs:75`, 202 |
| 8 | Guard and healer: the healer is always the Pokémon in the battle at the start, so it often never heals; the guard casts earlier / only the one in the battle asks for support, and only with its shield gone | share of Max moves: Guard up to 54 / 0 %, Spirit 0 / 13 % | **Healer: server** (his looks like a slip, question 4). **Guard: different strategy** | 4875-4878, 5088 | `party_swap.rs:111`, 126 |
| 9 | Tier 5: 7.0 s before a targeted attack and 0.5 s after it / 7.5 s before it | 17 battles, 0.5 s | **PokéChespin** by his current source; two targeted attacks in a row take the same time | 2060-2083 | `max_boss_formulas.rs:73` |
| 10 | Gigantamax Meowth: 5.0 / 4.5 s before a targeted attack | 1 battle; Pikachu has the same row | **Open**: the server names research of its own | 2068-2090 | `max_boss_formulas.rs:131`, 142 |
| 11 | "Getting desperate" and "attacks are getting stronger" are attacks on the server: they wait for the boss's next turn, take 0.5 s, and hit trainers 2 to 4 for 1 damage | 9 battles, 0.3 to 6.7 s late | **PokéChespin** | 5409-5422 | `strategies/dynamax_defender_attack.rs:253-268` (reported to the server) |
| 12 | Rounding: times 2 before and times 6 after rounding / a dodge halves the rounded damage, times 6 before rounding | 35 battles by 1; desperate attacks up to 2 % | **Open**, not visible in the result | `calculations.ts:604` | `party_swap.rs:473`, `formulas.rs:1444` |
| 13 | Friendship: his "double friendship bonus" setting | 2 battles, 9 % | **Different setting** | `calculations.ts:526` | normal bonus |
| 14 | A trainer without Pokémon: 25 energy after each Max phase / 1 energy every 0.5 s | battles where a whole team faints | **Open**; the server's rule is intended | 5167 | `cheer.rs`, `formulas.rs` (`CHEER_INTERVAL_MS`) |
| 15 | The number of fainted Pokémon is a whole number and only the first trainer's | up to 1 | **PokéChespin** | exact | `deaths` in the answer |
| 16 | Max Behemoth Blade at level 3: power 350 / 450 (also in `COMPARISON-rankings.md`) | gmax-inteleon-mixed, 33 hits: 255 / 328. Behemoth Bash was not used in any battle | **Open** | 1330-1337 | see `COMPARISON-rankings.md` |

Not comparable: helper bonus (`PoGoAPI.ts` 3709) and "Prioritise Energy generation". The server has neither, so the page shows a note and only PokéChespin's result.

What the page sends so that both play the same boss: his HP and CP multiplier (the server's own tier 2 has 5600 HP, his 5000; in tier 5 and Gigantamax he has values per boss), and the Dynamax Cannon's extra level (`/fights` does not add it; his adds Guard and Spirit only for the second and third Pokémon, line 4777). The server ends a custom Dynamax battle after 400 s, his after 480.

### Not explained

With all rules in the copy, these are still more than 10 % apart (copy / server): team-t3 188 / 213 s, team-t3-tank 291 / 230 s, team-t3-heal 254 / 173 s, team-t4-four 39 / 34 s, team-t5-articuno 72 / 83 s, team-t5-lugia 85 / 102 s, gmax-venusaur 225 / 196 s, gmax-meowth 172 / 133 s, gmax-eternamax 192 / 171 s. Causes 1, 2, 3, 9 and 11 were not in the copy.

## Faults of the server, to reproduce

The recorded files hold the whole request: `gunzip -c lib/pokebattler/parity/answers/max-battles/NAME.json.gz | jq .request`, sent to `POST /fights`.

| Cause | NAME | What to look at in `combatResult` |
|---|---|---|
| 1 | `gmax-gengar` | after `DYNAMAX_ENRAGE_BOOST`, at 227486: Latios of trainer 1 takes 227 (Blissey's damage), Latios of trainer 2 takes 754. Also with only Rillaboom for trainer 1 and only Blissey for the others: trainer 1 takes 134 like Blissey, or 85 |
| 2 | `same-t5-four` | first Max phase ends, at 33996: Drill Run of trainer 1 has no `dynamaxEnergy`, the next three have 3, 6, 9 |
| 3 | `same-t5-four` | trainer 2: energy 54 at 90492, 41 in the Max phase that starts there |
| 9 | `same-t5-one` | targeted attacks after 7.5 s |
| 11 | `gmax-snorlax` | `DYNAMAX_ENRAGE` at 196748 instead of 190000, damage 1 for trainers 2 to 4 |

## Questions for PokéChespin's author

1. Does collecting a Max orb stop a charged attack in progress, and is its energy lost? (5000-5001)
2. Does an attack aimed at one trainer also stop the attacks of the other three? (5317-5321)
3. `attackerEvades` is never set back: is one dodge meant to halve every later targeted attack? (4982)
4. `healScore` reads `activePokemon[i]`, not `j`, so all three get the same value: a slip? (4875-4878)
5. The Cannon loop starts at `j = 1`: should the first Pokémon get the extra Guard and Spirit level too? (4777)
6. Which HP are right: Latios 22500 (1969) or 23000, Latias 28000 or 25000, Mesprit 17000 or 19000 (`calculations.ts` 659-667)? The simulation uses the second.

## Speed

iMac, Intel Core i9-10910 3.6 GHz, macOS, headless Chrome 159, built site; server fight-beta over the internet. Medians of 14 clicks (browser) and 7 requests (server). Other work ran on the machine at the same time (load average above 50 on 20 threads), so an idle computer is likely faster than the browser times here.

| Case | PokéChespin in the browser | Server, new battle | Server, same again | Server in the page, first click |
|---|---|---|---|---|
| Tier 1, 1 trainer | 132 ms for 1 battle | 126 ms for 30 battles | 127 ms | 103 ms |
| Tier 3, 1 trainer | 240 ms for 1 | 126 ms for 30 | 128 ms | 102 ms |
| Tier 5, 4 trainers, roles | 249 ms for 1 | 134 ms for 30 | 134 ms | 98 ms |
| Gigantamax, 4 trainers, roles | 367 ms for 1 | 135 ms for 30 | 143 ms | 100 ms |

The page runs one battle per click. "New" and "same again" include a new connection (about 30 ms); the last column is the request alone, as the browser reports it. A second click on the same battle is answered from the page's memory without a request.

The row "Calculated in" on the page uses the time that the browser noted for the request, so the time in which the page is busy with the other calculation does not count for the server.
