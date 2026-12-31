# Raids with several teams: PokéChespin and the Pokebattler server

Compared on Dec 31, 2026 with fight-beta. PokéChespin's calculation is the reference and is shown first; the server's stands beside it (`raidSeveralTeams: "beside"` in `lib/pokebattler/pieces.ts`).

- **Advanced simulation (random)** with 2 to 20 teams: `PoGoAPI.advancedSimulationMultiTeam`. 75 raids, 40 of his battles against 100 of ours.
- **Solo Multi-simulator**: `PoGoAPI.RaidSimulatorSTATUS`, one trainer. 29 raids, 200 of his battles against 100 of ours.

Run it again from the recorded answers: `npm run parity:teams`, `npm run parity:solo`. Full output: `docs/parity-raid-several-teams.txt`, `docs/parity-raid-solo-multisim.txt`. Server lines are from pokebattler-fight-rust 97fa968f, `crates/pb-core/src`.

## Result

Of 75 raids, 13 show no difference and 3 differ only in the averages (server version 1.10.5 and PokéChespin's own code of Dec 31, 2026, `docs/parity-raid-several-teams.txt`). The time to win differs by more than 3 % in 28 raids, the number of fainted Pokémon by more than the limit in 8 (30 before), and the share of battles won in one, shadow-t5-2. PokéChespin's boss now waits 2.0 or 2.5 s between attacks and uses a charged attack half the time; the server's waits 1.5 or 2.0 s, 0.5 s more before a charged attack, and uses one 30 % of the time. The number of fainted Pokémon agrees much better since then.

**Super Mega bosses:** the largest gap in the time to win (super-mega-no-mega-8 824 / 571 s, super-mega-4 886 / 773 s) is an estimate and not another battle. Neither is won in 300 s. PokéChespin plays on until the boss faints; the server estimates the time from the first 300 s, which include the fast part before the boss is enraged. At 300 s the boss has lost about 11700 / 13300 and 11000 / 11500 HP of 25000, and it is enraged after about 37 / 39 s in the first.

Where only a value of the game differs (a pause, the time of a dodge, a relobby, Party Power), the server's value stays: it is the one Pokebattler measured and uses everywhere. What PokéChespin does differently in the way a trainer plays goes into the server as an option.

The table and the causes below were measured before that version. Fixed since: causes 1, 2 and 11 in the server, cause 6 in the request (the relobby counts from the faint, like on PokéChespin), the energy bug when it is switched off, and the 20 % more HP of an enraged Shadow boss.

To test the causes, the server's rules were put into a throwaway copy of PokéChespin's battle, one after the other:

| Server rules in his battle | Mean time gap | Raids over 3 % | Fainted off by more than 1 | Share won off by more than 25 points |
|---|---|---|---|---|
| none | 5.5 % | 37 | 35 | 5 |
| boss attacks, stop, relobby, Party Power, friendship, no extra HP | 3.1 % | 32 | 26 | 1 |
| + pauses without the 1 ms drift | 2.4 % | 17 | 16 | 1 |
| + Shadow boss calm after 10 s | 1.7 % | 13 | 15 | 0 |
| + 0.5 s for a dodge | 1.6 % | 11 or 12 | 15 | 0 |

## Causes

| # | Cause | Cases and size | Who is right | PokéChespin (`lib/PoGoAPI.ts`) | Server |
|---|---|---|---|---|---|
| 1 | The server ends a battle when the first trainer's team faints for the third time and counts it as lost | 5 raids: won 100 / 0 %, 100 / 50 %, 100 / 36 %, 100 / 16 %, and shadow-t5-2 (mostly cause 5) | **PokéChespin**: the other trainers still fight, and the server's own estimate is inside the timer | plays on | `individual_simulator.rs:58`, 4632-4640, 5269-5285 (fixed in 1.10.5) |
| 2 | Estimate after that stop leaves out the later relobbies | time up to 7 % too short with one Pokémon per team | **PokéChespin** | plays on | `summarizer.rs:314` |
| 3 | Boss attacks: charged 50 % / 30 %; pause 1.5, 2.0 or 2.5 s / 1.5 or 2.0 s, and 0.5 s before a charged attack | pause in 13 raids, 6 to 11 %; the main cause of the fainted count | **Server's value stays.** His newer simulator also uses 30 % (`src/components/RaidStatus.ts:77`) | 3373, 3449 | `strategies/registry.rs:133`, `strategies/defender_random_attack.rs:19-22` |
| 4 | His boss pauses last 1 ms less than written, so its hits drift ahead of the half-second grid and beat a trainer's hit that would land at the same moment | his battles are 2 to 3 % longer | **Server** on the pause: `-1501` is raised in the same tick and lasts 1499 ms | 3449 with the count at the end of the loop | on the grid |
| 5 | Shadow boss: 20 % more HP when enraged / none; gems one per trainer every 5 s until 8 / always calm after 10 s; enraged damage | 2 to 5 trainers 7 to 23 % shorter on the server; won 0 / 86 % in shadow-t5-2 | **HP: server**, the author has removed it. **Gems: PokéChespin** follows the number of trainers; the server's 10 s is marked as an assumption | 3342, 3268, 3278 | `formulas.rs:175`, 179-180, `simulate_port.rs:2407` |
| 6 | A relobby takes 1 s more on the server (the second after a faint, then the relobby) | 42 raids, 8.5 / 9.5 s to the next hit | **Server's value stays** | 3437 | `formulas.rs:21`, `individual_simulator.rs` ~4624 |
| 7 | Each Party Power takes 0.5 s on the server | 3.7 to 11.2 % longer | **Server's value stays.** Charging and doubling agree | 3272 | `individual_simulator.rs:211-243` |
| 8 | Friendship: his "double friendship bonus" setting | 2 to 12 % longer on the server | **Different setting**: with it off and the other rules in, all five are within 0.5 % | `lib/calculations.ts:526` | normal bonus |
| 9 | Mega boost of other trainers is fixed when a Pokémon enters | boost-mega-last: first trainer 25 / 202, the others 33 / 263 per hit | **PokéChespin** | per hit | `individual_simulator.rs` ~9502 (to be fixed with the next season of rankings) |
| 10 | Dodging costs 1 s / 0.5 s | 8 to 10 % shorter on the server | **Server's value stays** | 3225 | `formulas.rs:2675` (`MIN_MOVE_MS`) |
| 11 | The server's average number of fainted Pokémon is rounded down | up to 1 | **PokéChespin** | exact | `ranking/aggregation.rs:270` (fixed in 1.10.5) |

### Not explained

- team-fragile: 15 % longer on the server once all rules are in; 3 % as shown on the page.
- Party raids keep about 3 % (party-4-shadow 4.5 %), boost-mega-last 6 % (cause 9 was not put into the copy).

## Solo Multi-simulator

Since server version 1.10.6 the roles of the page go to the server as a plan (`toSoloPlan` in `lib/pokebattler/solo.ts`): which Pokémon attack, which are Catch Tanks (several are possible), which ones dodge, that a Pokémon leaves when it will not reach its next charged attack, or right after one when the boss's would be the end of it, and early relobbies. The values of the game stay the server's; only what the trainer does is added.

Boss HP taken inside the timer: 21 of 29 raids are within 3 % of his. The others:

| Raid | PokéChespin | Server | Damage |
|---|---|---|---|
| dps-fragile | 20.7 % | 26.4 % | +27.6 % (+87.5 % without the plan) |
| dps-shadow-t3 | 72.5 % | 77.5 % | +6.9 % |
| ct6-mixed | 49.3 % | 46.3 % | -6.0 % (-19.2 % without) |
| ct1-palkia | 89.4 % | 94.3 % | +5.5 %, see below |
| dps-mixed | 46.4 % | 43.9 % | -5.3 % (-15.8 % without) |
| dps-size-1 | 19.7 % | 19.1 % | -3.2 % (+19.0 % without) |
| ct6-kyogre | 48.2 % | 46.6 % | -3.2 % (-7.3 % without) |
| dps-mega-first | 48.8 % | 50.3 % | +3.1 % |

**The share of battles won can differ much where the boss has almost no HP left at the end of the timer.** dps-rayquaza: 98.2 % of the boss and 1 % won in PokéChespin, 1.8 % more damage and 56 % won on the server.

**How long a Catch Tank stays** can be chosen on the page for the server's battle: while it does more damage than the Pokémon it relieved, or for a fixed number of fast attacks.

**Catch Tank with two charged attacks:** up to server version 1.10.6 it uses the cheaper one as soon as it is ready and never reaches the one it stays for (ct1-palkia: 70.1 % of the boss). Until that is corrected the tank goes to the server with its first charged attack only, and the page says so.

**Super Mega Raids** are played without a plan, so the page refuses different roles there.

Average time of the raids that are always won, his / server: Tyranitar 95.0 / 94.5 s, with dodging 101.7 / 99.9 s, with a Catch Tank 97.5 / 97.2 s, Mega Charizard 243.5 / 246.3 s, second charged move 86.0 / 87.8 s.

The button used to send the number of teams, Party Power and friendship to the server although this simulator uses none of them. It now asks for one trainer.

## Speed

iMac, Intel Core i9-10910 3.6 GHz, macOS, headless Chrome, built site; server fight-beta over the internet. Medians. Other work ran on the machine at the same time (load average above 50 on 20 threads), so an idle computer is likely faster than the browser times here.

| Case | PokéChespin in the browser | Server, first click in the page | Server, new battle | Server, same again |
|---|---|---|---|---|
| 3 teams | 9 ms for 1 battle (first click 21) | 112 ms for 100 battles | 112 ms | 106 ms |
| 10 teams | 8 ms for 1 (first 11) | 106 ms for 100 | 103 ms | 104 ms |
| Shadow Tier 5, 3 teams | 11 ms for 1 (first 23) | 108 ms for 100 | 93 ms | 94 ms |
| 4 teams of one Pokémon | 10 ms for 1 (first 25) | 100 ms for 100 | 88 ms | 87 ms |
| Solo Multi-simulator, Kyogre | 3.3 s for 2000 battles | 124 ms for 100 | 86 ms | 87 ms |
| Solo Multi-simulator, Tyranitar Tier 3 | 1.6 s for 2000 battles | 107 ms for 100 | 82 ms | 83 ms |

Browser: 5 clicks (Solo: 3). The two right columns are 5 requests each from Node with an open connection, network included. The first click in the page is one measurement and also opens the connection. Clicking again with the same input does not ask the server again. For one battle the browser is faster; the server's time covers 100. The battle counts differ, so the Solo rows compare the waiting time and not the speed per battle: that is about 1.7 ms (Kyogre) and 0.8 ms (Tyranitar) in the browser, 0.9 and 0.8 ms on the server with the network.

`node scripts/browser/look-teams.mjs teams/trainers-3 solo/dps-kyogre` measures the browser again.
