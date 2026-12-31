# Max rankings: PokéChespin and the Pokebattler server

Ticket #4. PokéChespin's list is shown first, the server's beside it (below it on a phone).
`maxRankings` stays **beside**: not every difference is explained, see "Not explained yet".

All numbers come from `npm run parity:rankings` on the server's answers stored on Dec 31 2026
(fight-beta): the 95 bosses of PokéChespin, 86 of them ranked by the server, level 40, no weather.
The full output is `docs/parity-max-rankings.txt`. The server's code lines are of
`pokebattler-fight-rust` master 8cbb912f; beta may run another version.

## Which list is answered by what

| Page | List | Server | State |
|---|---|---|---|
| `/dynamax/rankings/<boss>` | Best Attackers | `sort=ESTIMATOR` | beside |
| | Best Tanks | `sort=TANK` | beside |
| | Best Chargers | `sort=METER_CHARGE` | beside |
| | Best Tanks for two chosen boss moves | none | the server's list for all moves, and it says so |
| | another level, weather, Dynamax Cannon, own Pokébox, custom boss | not calculated in advance | not asked, a note says why |
| `/dynamax/rankings/general` | tier list over all bosses | none | PokéChespin only |
| `/dynamax/rankings/types` | bosses of one type | none | PokéChespin only |
| Raids | no page shows a raid ranking (`getRaidDPSChart` has no caller) | - | `raidRankings` stays off |

## How equal the lists are

Average per boss, only among the Pokémon that both sides rank. Order: rank correlation of PokéChespin's
value with the server's order (1 the same, 0 no relation).

| Difficulty (bosses) | Attackers: same first / of the top 5 / order | Tanks | Chargers |
|---|---|---|---|
| T1 (34) | 76% / 75% / 0.87 | 3% / 12% / 0.20 | 15% / 40% / 0.51 |
| T2 (6) | 33% / 70% / 0.82 | 0% / 7% / 0.06 | 17% / 53% / 0.75 |
| T3 (13) | 46% / 55% / 0.62 | 8% / 18% / 0.18 | 31% / 31% / 0.23 |
| T4 (1) | 100% / 80% / 0.91 | 0% / 0% / -0.12 | 100% / 40% / 0.27 |
| T5 (13) | 62% / 68% / 0.69 | 23% / 40% / 0.51 | 8% / 22% / 0.20 |
| T6 (19) | 63% / 62% / 0.60 | 5% / 14% / 0.08 | 32% / 48% / 0.56 |

## Differences by cause

| Cause | Cases and size | Who is right | PokéChespin | Server |
|---|---|---|---|---|
| Attackers measure two things: damage of one Max Move, or Max Move damage per minute of a battle | all 86 lists; Zapdos: Weavile 490 is first here and 25th there | different question | `PoGoAPI.ts` `GetBestAttackersDynamax` (4476) | `individual_simulator.rs` 63-67, `set_max_role_ratings` |
| Tanks: hits until it faints, or staying at least 90% of the time until enrage and then two-hit survival and energy | all 86 lists; in T1 to T4 every Pokémon in the server's list always survives, so energy decides | different question; the server's list says little about toughness in T1 to T4 | `getGeneralBestDefendersDynamax` (4195), page `defenderList.sort` | `defender_result.rs` `tank_best_first`, threshold 0.9 |
| Chargers: energy per turn with Max Mushroom, or survival first and then energy, no mushroom | all 86 lists; in T5 the energy figures agree far better (0.64) than the order (0.20) | different assumption | `getBestChargedMove` (3800), page `getEPT` | `defender_result.rs` `meter_charge_best_first` |
| Max Behemoth Blade and Bash at level 3: power 350 or 450 | Zacian in 83 and Zamazenta in 60 attacker lists; 1.47 and 1.46 times the usual ratio, of which 450/350 = 1.29 is the power | open: the game file has power 0. The server's own `is_gmax_vn` says they are not G-Max moves, its power table treats them as such | `getDynamaxAttack` (1331-1342) | `data/moves.rs`, `let gmax = vn_num >= 18` |
| Purified-only charged moves (`SACRED_FIRE_PLUS_PLUS`, `AEROBLAST_PLUS_PLUS`) on Dynamax Ho-Oh and Lugia | Ho-Oh 24 tank, 8 charger, 5 attacker lists; Lugia 27, 11, 2 | PokéChespin: it leaves them out; the server forbids them only for bosses | `getBestChargedMove` (3805) | `ranking/moves_type.rs` `dynamax_attacker_move_pairs` drops only RETURN (to be fixed with the next season of rankings) |
| Pokémon that the server does not rank | PokéChespin also ranks pre-evolutions and Pokémon not in the server's pool. In its top 5: Urshifu (both), Azelf, Dialga, Palkia, Gigantamax Grimmsnarl; for tanks Melmetal (22 lists) | open: which of them can be used in Max Battles today | `calculations.ts` `DynamaxPokemon` (147) | `data/pokemon_lists.rs` `is_dynamax_finals_eligible` |
| Only the server ranks them | Toxtricity Low Key 85 times, Meowstic Female 3 times | server lists forms apart | same | same |
| Boss HP | T2 (Machop, Darumaka, Wailmer, Shuckle, Eevee, Feebas) 5000 / 5600; Toxtricity T4 20000 / 30000; Gigantamax Lapras 80000 / 90000; Gigantamax Duraludon 50000 / 60000 (and CPM 1.0 / 0.75) | open, needs a look in the game | `calculations.ts` `getEffectiveDMAXHP` (649), `RAID_BOSS_HP` (473) | `max_boss_formulas.rs`, `bossStats` of `GET /raids` |
| No ranking on the server at PokéChespin's difficulty | Sneasel (T2 here, T1 there), Excadrill, Duraludon T4, Uxie, Mesprit, Azelf, Dialga, Palkia, Regidrago | gap of the server's list of bosses | `Calculator.FixedBosses` | `GET /raids` |
| Fast move | attackers 28%, tanks 30%, chargers 33% of the shared entries differ | follows from the different questions; the single cases were not checked | `getBestQuickMove` (3776) | the best of all simulated movesets |
| Charged move | attackers: 1279 of 2555 have one only here | follows from the different questions; PokéChespin also shows one that pays only with a mushroom | `getBestChargedMove` (3800) | `MOVE_NONE` is ranked as a moveset of its own |

## Not explained yet

- Attackers: multiplying PokéChespin's damage by the server's own energy and time on the field brings the order
  closer in T6 (0.60 to 0.75) and T3 (0.62 to 0.66), hardly in T5 (0.69 to 0.71), and not in T1 and T2.
  So the different question is certain, but it does not account for the whole order.
- Zacian and Zamazenta: a factor of about 1.14 remains after the power of their Max Move.
- Chargers in T3: even the energy figures alone have no relation (0.04, without mushroom -0.09).
- Tanks in T1 and T2: hits to faint and the server's time until it faints have no relation either (0.07, -0.08).

## Speed

Same boss, same page, same machine: Intel Core i9-10910 at 3.60 GHz, 64 GB, headless Chrome, Dec 31 2026.
Medians of 7 visits, in milliseconds.

| Boss | List | PokéChespin in the browser, first / reload | Server with network, first / reload |
|---|---|---|---|
| Beldum T3 | attackers | 42 / 41 | 300 / 278 |
| | tanks (chargers come from the same calculation) | 42 / 43 | 291 / 273 |
| Zapdos T5 | attackers | 39 / 37 | 302 / 288 |
| | tanks | 46 / 43 | 290 / 301 |
| Gigantamax Lapras T6 | attackers | 39 / 37 | 299 / 287 |
| | tanks | 45 / 48 | 306 / 285 |

- PokéChespin is about seven times faster here. **The server's rankings are calculated in advance**: its time is
  the time to fetch a finished list, not to calculate one. The two columns do not compare the calculations.
- The server's time includes its list of bosses, asked once per visit. The next list (Chargers, one click per boss)
  took 92 to 95 ms. The ranking alone, without a browser, took 121 to 195 ms (3 requests per boss).
- "Reload" is not helped by the browser's cache: the test switches it off. The server allows it for one hour.
- Neither figure includes loading the game data, which PokéChespin needs before it can calculate.

Repeat it with `RUNS=7 node scripts/browser/look-rankings.mjs BELDUM ZAPDOS LAPRAS_GIGANTAMAX` after a build.
