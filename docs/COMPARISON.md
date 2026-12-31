# Raids with one team: PokéChespin and the Pokebattler server

Compared on Dec 31, 2026 with fight-beta: 120 raids of the page, 30 battles of PokéChespin against 100 of the server. PokéChespin's calculation (`PoGoAPI.advancedSimulationMultiTeam`) is the reference and is shown first. Several teams: `COMPARISON-several-teams.md`.

12 raids show no difference. The other 108 have 242 differences: 231 have a known cause, 11 have none. The HP of every Pokémon and boss, the energy, and all damage are equal, except for enraged bosses and the friendship bonus.

A cause was found by putting the server's rule into a copy of PokéChespin's battle (`lib/pokebattler/parity/rules.ts`) and running it. With all the rules in, 19 differences in 15 raids are left.

## What differs

"Looks right" is what the evidence says today. Nothing here is decided. A difference can have several causes, so the counts add up to more than 242.

| Difference | Seen in | PokéChespin | Server | Example (PokéChespin / server) | Looks right |
|---|---|---|---|---|---|
| Pause between boss attacks | 90 | 1.5, 2.0 or 2.5 s | 1.5 or 2.0 s | Dialga: 2.50 / 2.25 s between fast hits | **Open.** The Solo Raid Archive says 1.5 or 2.0 s. PokéChespin's real-time player uses 2.0 or 2.5 s, so its two engines differ |
| Boss's charged attack | 81 | 50 % when it has the energy, after a full pause | 30 %, 0.5 s after its last attack | Dialga: 37.3 / 33.7 fainted | Chance: **open**, PokéChespin's real-time player also uses 30 %. Order: **neither**. The archive has a full pause before it and the next attack 0.5 s after it lands |
| Two hits in the same half second | 53 | the boss's pause is 1 ms short, so its knock-out comes first and the Pokémon's own hit is lost | both count | Kyogre, Tier 5: about 3 % of the time to win | **Server** on the pause: `-1501` lasts 1499 ms |
| End of the battle | 39 | plays until the boss has fainted | stops at the timer or when the team has fainted three times, then estimates | Mega Mewtwo Y, Super Mega: 4218 / 1437 s | **PokéChespin**. The estimate is far off when the boss is enraged at the end |
| Hits on a Pokémon that is still coming in | 40 | count, also during the relobby | do not count | Dialga: about 2 of the 3.6 fainted Pokémon | **Unknown** |
| Enraged Shadow boss: strength | 31 | 1.8 x attack, 3.2 x defense | 1.81 x and 3.0 x, on the base value only | Shadow Lapras: 42 / 48 per charged hit | **PokéChespin**: the archive gives 1.8 and 3.2 |
| Friendship | 13 | twice the bonus, by a setting that is on at first | the normal bonus: 3, 5, 7, 10, 12 % | Best friends: 132 / 121 per charged hit | **Different setting.** The game's data has the normal bonus |
| Mega "+" moves | 8 | hit at the end of the animation | hit after 1.0 of 2.5 s | Dynamic Punch+: 2.50 / 1.00 s | **Open.** The game's data has 1.0 s, but the server puts every other move at the end |
| Tier 1 Shadow boss | 3 | gets enraged | never | Shadow Beldum: 22 / 15 s | **PokéChespin**: the server's behavior is a known gap |
| Enraged Super Mega boss | 4 | a quarter of the damage | 4 x defense | 21 / 22 per hit | **Open**, 1 point per hit |
| Dodging | 5 | costs 1.0 s | costs 0.5 s | Kyogre: 684 / 646 s | **PokéChespin**: the archive says 1.0 s |
| Mega in a Super Mega Raid | 3 | stays in its place | is sent in when the boss gets enraged | first hit 1.0 / 0.5 s | **Unknown** |
| Shadow boss below 15 % HP | 4 | calms down and attacks on | stops attacking and never calms down | Shadow Onix: no attack in the last 33 s | **PokéChespin**: an error of the server |

An enraged Shadow boss used to get 20 % more HP here. Its author confirmed that this was a mistake, and it is gone from both simulations (`advancedSimulation`, `advancedSimulationMultiTeam`): Shadow Lapras went from 349 to 269 s, the server says 249 s.

The time after a faint is equal: 1.0 s until the next Pokémon is in, and the relobby counts from the last faint.

## Not explained

- Time between boss attacks in 7 raids (mode-t5-rayquaza, dodge-fragile, relobby-10, level-50, -51, -52, challenge-hooh-solo-raid-1). The server describes only one battle, so this may be chance.
- Fainted Pokémon: mode-t5-landorus 32.2 / 35.2, level-1 4305 / 4903.
- mode-super-mega-x: 4116 / 1273 s. The rules explain it down to 1214 s.
- dodge-fragile: 707 / 662 s.

## Recorded raids

Five solo raids from the [Solo Raid Archive](https://soloraidarchive.github.io) with both boss moves, the whole team and no special technique noted. The archive does not give the levels: level 50 is an assumption. All five were won in the game.

| Raid | PokéChespin wins | Server wins | Video |
|---|---|---|---|
| Moltres | 100 % | 100 % | [video](https://www.youtube.com/watch?v=hDBTshk8Bcs) |
| Lunala | 80 % | 33 % | [video](https://youtu.be/qdrk_MEsAzg) |
| Mega Manectric | 93 % | 96 % | [video](https://www.youtube.com/watch?v=r2rD1HXZ5uU) |
| Heatran | 33 % | 3 % | [video](https://www.youtube.com/watch?v=nlrqdEyueCc) |
| Regidrago | 100 % | 100 % | [video](https://youtu.be/GPwIxx1fzm0) |

One win per raid does not measure a chance. Lunala and Heatran were played with one or two Pokémon, where the server's stop after the third time the team has fainted is likely to matter most; this was not tested on its own. The addresses are in `lib/pokebattler/parity/recorded.tsv`.

## Speed

iMac, Intel Core i9-10910 3.6 GHz, headless Chrome, built site; server fight-beta over the internet. Other work ran at the same time (load average about 50 on 20 threads), so an idle computer is likely faster. Medians.

| Raid | PokéChespin, 1 battle (first click) | 100 battles, calculated | Server, 100 battles, first click | New battle | Same again |
|---|---|---|---|---|---|
| Kyogre, Tier 5 | 15 ms (37) | 1.5 s | 118 ms | 100 ms | 94 ms |
| Tyranitar, Tier 3 | 4 ms (9) | 0.4 s | 89 ms | 84 ms | 84 ms |
| Shadow Raikou, Tier 5 | 46 ms (71) | 4.6 s | 90 ms | 87 ms | 89 ms |
| Mega Mewtwo Y, Super Mega | 93 ms (142) | 9.3 s | 104 ms | 90 ms | 89 ms |

PokéChespin: 9 clicks each; the page plays one battle per click, and 100 battles are 100 times the median. The first click on the server is one measurement and also opens the connection. The last two columns are 5 requests each from Node with an open connection. PokéChespin plays lost battles to the end and the server stops early, so the long raids are not the same amount of work.

Measure again: `node scripts/browser/look-teams.mjs one/mode-t5 one/mode-t3`.

## Run it again

- `npm run parity` compares the stored answers without a network. It ends with an error when a difference is new, changed or gone compared with `lib/pokebattler/parity/raid-one-team.known.tsv`.
- `npm run parity -- explain` runs the rules and writes that list again. `npm run parity -- explain mode-t5` shows the effect of each rule for some raids.
- `npm run parity -- record` asks the server again.
