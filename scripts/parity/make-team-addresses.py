"""Writes the addresses of ticket 2: raids with several teams, and the Solo Multi-simulator.

    python3 scripts/parity/make-team-addresses.py

Afterwards record the answers: CORPUS=raid-several-teams npm run parity -- record
"""
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).resolve().parents[2] / 'lib/pokebattler/parity'
RAI = 'RAIKOU_SHADOW_FORM THUNDER_SHOCK_FAST WILD_CHARGE'
MAM = 'MAMOSWINE_SHADOW_FORM POWDER_SNOW_FAST AVALANCHE'
MAC = 'MACHAMP COUNTER_FAST DYNAMIC_PUNCH'
TYR = 'TYRANITAR_SHADOW_FORM SMACK_DOWN_FAST STONE_EDGE'
GAR = 'GARCHOMP MUD_SHOT_FAST EARTH_POWER'
MEW = 'MEWTWO PSYCHO_CUT_FAST PSYSTRIKE'
MET = 'METAGROSS_SHADOW_FORM BULLET_PUNCH_FAST METEOR_MASH'
KAR = 'KARTANA RAZOR_LEAF_FAST LEAF_BLADE'
TER = 'TERRAKION DOUBLE_KICK_FAST SACRED_SWORD'
KYOGRE = 'KYOGRE WATERFALL_FAST SURF'
KYO_OWN = 'KYOGRE WATERFALL_FAST ORIGIN_PULSE'
KYO_PRI = 'KYOGRE_PRIMAL WATERFALL_FAST ORIGIN_PULSE'
RAY_MEGA = 'RAYQUAZA_MEGA DRAGON_TAIL_FAST DRAGON_ASCENT'
TYR_MEGA = 'TYRANITAR_MEGA SMACK_DOWN_FAST STONE_EDGE'
RAIKOU = 'RAIKOU_SHADOW_FORM THUNDER_SHOCK_FAST WILD_CHARGE'
LAPRAS = 'LAPRAS_SHADOW_FORM FROST_BREATH_FAST ICE_BEAM'
DIALGA = 'DIALGA DRAGON_BREATH_FAST IRON_HEAD'

corpora = {'raid-several-teams': [], 'raid-solo-multisim': []}


def add(corpus, name, team, boss, mode, trainers=1, size=6, weather='EXTREME', friend=0, dodge=False, relobby=8, adv='none', party=False):
    bodies = [t.split() for t in team.split('|')]
    bodies = [bodies[i % len(bodies)] for i in range(size)]
    query = [('can_dodge', str(dodge).lower()), ('pokemon_team_number', 6), ('relobby_time', relobby), ('teams_number', trainers),
             ('party_power', str(party).lower()), ('energy_resolve_bug', 'false'), ('num_pokemon', size)]
    for i, b in enumerate(bodies, 1):
        query += [(f'attacker{i}', b[0]), (f'attacker_fast_attack{i}', b[1]), (f'attacker_cinematic_attack{i}', b[2])]
        if len(b) > 4:
            query.append((f'attacker_cinematic_attack{i}_2', b[4]))
        query += [(f'attacker_stats{i}', b[3] if len(b) > 3 else '40,15,15,15'),
                  (f'attacker_bonuses{i}', f'{weather},{str("_SHADOW" in b[0]).lower()},false,{friend}')]
    d = boss.split()
    query += [('defender', d[0]), ('defender_fast_attack', d[1]), ('defender_cinematic_attack', d[2]), ('defender_stats', '50,15,15,15'),
              ('defender_bonuses', 'EXTREME,false,false,0'), ('raid_mode', mode), ('weather', weather), ('friendship', friend), ('adv_effect', adv)]
    assert name not in [n for n, _ in corpora[corpus]], name
    corpora[corpus].append((name, 'https://pokechespin.net/?' + '&'.join(f'{k}={quote(str(v), safe="")}' for k, v in query)))


def teams(name, team, boss, mode, trainers, **more):
    add('raid-several-teams', name, team, boss, mode, trainers, **more)


def solo(name, team, boss, mode, **more):
    add('raid-solo-multisim', name, team, boss, mode, **more)


# how many trainers
for n in (2, 3, 4, 5, 6, 8, 10, 20):
    teams(f'trainers-{n}', RAI, KYOGRE, 'raid-t5', n)
teams('trainers-2-short', MAM, 'RAYQUAZA AIR_SLASH_FAST AERIAL_ACE', 'raid-t5', 2)
teams('trainers-2-tier-3', MAC, 'TYRANITAR BITE_FAST CRUNCH', 'raid-t3', 2)
teams('trainers-3-tier-1', GAR, 'SHINX SPARK_FAST DISCHARGE', 'raid-t1', 3)
teams('trainers-2-tier-4', MAC, 'SNORLAX LICK_FAST BODY_SLAM', 'raid-t4', 2)
teams('trainers-4-elite', MAM, 'REGIDRAGO DRAGON_BREATH_FAST OUTRAGE', 'raid-elite', 4)
teams('trainers-3-mega', TYR, 'CHARIZARD_MEGA_Y FIRE_SPIN_FAST BLAST_BURN', 'raid-mega', 3)
teams('trainers-4-mega-legendary', MAM, 'LATIOS_MEGA DRAGON_BREATH_FAST DRAGON_CLAW', 'raid-mega-leg', 4)
teams('trainers-5-primal', RAI, 'KYOGRE_PRIMAL WATERFALL_FAST ORIGIN_PULSE', 'raid-primal', 5)
teams('trainers-3-not-enough', MEW + ' 20,10,10,10', KYOGRE, 'raid-t5', 3)
# the team
teams('team-mixed', '|'.join([MET, MEW, MAC, TYR, MAM, RAI]), 'XERNEAS TACKLE_FAST MOONBLAST', 'raid-t5', 3)
teams('team-two-kinds', RAI + '|' + KAR, KYOGRE, 'raid-t5', 3)
teams('team-levels', '|'.join(f'{RAI} {l},15,15,15' for l in (20, 25, 30, 35, 40, 50)), KYOGRE, 'raid-t5', 3)
for n in (1, 2, 3):
    teams(f'team-size-{n}', TYR, 'MEWTWO CONFUSION_FAST PSYSTRIKE', 'raid-t5', 4, size=n)
teams('team-second-charged', MEW + ' 40,15,15,15 SHADOW_BALL', 'GENGAR LICK_FAST SHADOW_BALL', 'raid-t3', 2)
teams('team-fragile', 'GENGAR LICK_FAST SHADOW_BALL', 'MEWTWO CONFUSION_FAST PSYSTRIKE', 'raid-t5', 4)
# relobby
for r in (1, 4, 10):
    teams(f'relobby-{r}', RAI, KYOGRE, 'raid-t5', 3, relobby=r)
teams('relobby-1-size-1', TYR, 'MEWTWO CONFUSION_FAST FOCUS_BLAST', 'raid-t5', 3, size=1, relobby=1)
# weather
teams('weather-rain', RAI, 'KYOGRE WATERFALL_FAST THUNDER', 'raid-t5', 3, weather='RAINY')
teams('weather-snow', MAM, 'RAYQUAZA DRAGON_TAIL_FAST OUTRAGE', 'raid-t5', 2, weather='SNOW')
teams('weather-wind', MAM, 'RAYQUAZA DRAGON_TAIL_FAST OUTRAGE', 'raid-t5', 3, weather='WINDY')
# friendship
for f in (1, 2, 3, 4, 5):
    teams(f'friendship-{f}', RAI, KYOGRE, 'raid-t5', 3, friend=f)
# dodge
teams('dodge-3', RAI, 'KYOGRE WATERFALL_FAST HYDRO_PUMP', 'raid-t5', 3, dodge=True)
teams('dodge-2-tier-3', MAC, 'TYRANITAR BITE_FAST STONE_EDGE', 'raid-t3', 2, dodge=True)
teams('dodge-shadow', MAC, LAPRAS, 'raid-t3-shadow', 2, dodge=True)
# shadow bosses, gems
teams('shadow-t1', MAM, 'DRATINI_SHADOW_FORM DRAGON_BREATH_FAST WRAP', 'raid-t1-shadow', 2)
for n in (2, 3, 4):
    teams(f'shadow-t3-{n}', MAC, LAPRAS, 'raid-t3-shadow', n)
for n in (2, 3, 4, 5, 8, 12):
    teams(f'shadow-t5-{n}', GAR, RAIKOU, 'raid-t5-shadow', n)
teams('shadow-t5-latias', MAM + '|' + KAR, 'LATIAS_SHADOW_FORM DRAGON_BREATH_FAST PSYCHIC', 'raid-t5-shadow', 5)
# party power
for n in (2, 3, 4, 5):
    teams(f'party-{n}', RAI, KYOGRE, 'raid-t5', n, party=True)
teams('party-3-short-fast-move', KAR, KYOGRE, 'raid-t5', 3, party=True)
teams('party-4-slow-fast-move', TYR, 'HO_OH EXTRASENSORY_FAST SOLAR_BEAM', 'raid-t5', 4, party=True)
teams('party-4-shadow', GAR, RAIKOU, 'raid-t5-shadow', 4, party=True)
teams('party-3-dodge', RAI, 'KYOGRE WATERFALL_FAST HYDRO_PUMP', 'raid-t5', 3, party=True, dodge=True)
# Megas and Primals of the team
teams('boost-mega-tyranitar', '|'.join([TYR_MEGA] + [TYR] * 5), 'HO_OH EXTRASENSORY_FAST SOLAR_BEAM', 'raid-t5', 3)
teams('boost-mega-last', '|'.join([TYR] * 5 + [TYR_MEGA]), 'HO_OH EXTRASENSORY_FAST SOLAR_BEAM', 'raid-t5', 3)
teams('boost-mega-off-type', '|'.join(['GENGAR_MEGA LICK_FAST FOCUS_BLAST'] + [TYR] * 5), 'TYRANITAR BITE_FAST CRUNCH', 'raid-t5', 2)
teams('boost-two-megas', '|'.join([TYR_MEGA, 'GARDEVOIR_MEGA CHARM_FAST SHADOW_BALL'] + [MET] * 4), 'LATIOS DRAGON_BREATH_FAST PSYCHIC', 'raid-t5', 3)
teams('boost-mega-rayquaza', '|'.join([RAY_MEGA] + [MET] * 5), 'TERRAKION ZEN_HEADBUTT_FAST ROCK_SLIDE', 'raid-t5', 3)
teams('boost-mega-rayquaza-psychic', '|'.join([RAY_MEGA] + [MEW] * 5), 'TERRAKION ZEN_HEADBUTT_FAST ROCK_SLIDE', 'raid-t5', 3)
teams('boost-primal-kyogre', '|'.join([KYO_PRI] + [KYO_OWN] * 5), 'GROUDON MUD_SHOT_FAST EARTHQUAKE', 'raid-t5', 3)
teams('boost-primal-kyogre-electric', '|'.join([KYO_PRI] + [RAI] * 5), KYOGRE, 'raid-t5', 3)
teams('boost-primal-last', '|'.join([KYO_OWN] * 5 + [KYO_PRI]), 'GROUDON MUD_SHOT_FAST EARTHQUAKE', 'raid-t5', 3)
teams('boost-primal-groudon-grass', '|'.join(['GROUDON_PRIMAL MUD_SHOT_FAST PRECIPICE_BLADES'] + [KAR] * 5), 'REGIROCK ROCK_THROW_FAST STONE_EDGE', 'raid-t5', 3)
teams('boost-primal-other-type', '|'.join([KYO_PRI] + [MET] * 5), 'TERRAKION ZEN_HEADBUTT_FAST ROCK_SLIDE', 'raid-t5', 3)
# super mega
TYR_BITE = 'TYRANITAR_MEGA BITE_FAST CRUNCH|TYRANITAR_SHADOW_FORM BITE_FAST CRUNCH'
for n in (4, 8):
    teams(f'super-mega-{n}', TYR_BITE, 'MEWTWO_MEGA_Y CONFUSION_FAST PSYCHIC', 'raid-t7-supermega', n)
teams('super-mega-no-mega-8', MEW, 'MEWTWO_MEGA_X COUNTER_FAST FOCUS_BLAST', 'raid-t7-supermega', 8)
# adventure effects
teams('effect-blade', TER, DIALGA, 'raid-t5', 3, adv='blade')
teams('effect-bash', TER, DIALGA, 'raid-t5', 3, adv='bash')

# The Solo Multi-simulator: always one trainer. The names say the role: dps or dpsd (dodges).
solo('dps-kyogre', RAI, KYOGRE, 'raid-t5')
solo('dpsd-kyogre', RAI, 'KYOGRE WATERFALL_FAST HYDRO_PUMP', 'raid-t5', dodge=True)
solo('dps-rayquaza', MAM, 'RAYQUAZA AIR_SLASH_FAST AERIAL_ACE', 'raid-t5')
solo('dps-dialga', TER, DIALGA, 'raid-t5')
solo('dps-dialga-blade', TER, DIALGA, 'raid-t5', adv='blade')
solo('dps-dialga-bash', TER, DIALGA, 'raid-t5', adv='bash')
solo('dps-tyranitar-t3', MAC, 'TYRANITAR BITE_FAST CRUNCH', 'raid-t3')
solo('dpsd-tyranitar-t3', MAC, 'TYRANITAR BITE_FAST STONE_EDGE', 'raid-t3', dodge=True)
solo('dps-mega-charizard', TYR, 'CHARIZARD_MEGA_Y FIRE_SPIN_FAST BLAST_BURN', 'raid-mega')
solo('dps-rain', RAI, KYOGRE, 'raid-t5', weather='RAINY')
solo('dps-best-friends', RAI, KYOGRE, 'raid-t5', friend=4)
solo('dps-relobby-1', RAI, KYOGRE, 'raid-t5', relobby=1)
solo('dps-relobby-10', RAI, KYOGRE, 'raid-t5', relobby=10)
solo('dps-size-1', TYR, 'MEWTWO CONFUSION_FAST FOCUS_BLAST', 'raid-t5', size=1)
solo('dps-size-3', TYR, 'MEWTWO CONFUSION_FAST PSYSTRIKE', 'raid-t5', size=3)
solo('dps-second-charged', MEW + ' 40,15,15,15 SHADOW_BALL', 'GENGAR LICK_FAST SHADOW_BALL', 'raid-t3')
solo('dps-mixed', '|'.join([MET, MEW, MAC, TYR, MAM, RAI]), 'XERNEAS TACKLE_FAST MOONBLAST', 'raid-t5')
solo('dps-mega-first', '|'.join([TYR_MEGA] + [TYR] * 5), 'HO_OH EXTRASENSORY_FAST SOLAR_BEAM', 'raid-t5')
solo('dps-shadow-t3', MAC, LAPRAS, 'raid-t3-shadow')
solo('dps-shadow-t5', GAR, RAIKOU, 'raid-t5-shadow')
solo('dps-super-mega', TYR_BITE, 'MEWTWO_MEGA_Y CONFUSION_FAST PSYCHIC', 'raid-t7-supermega')
solo('dps-fragile', 'GENGAR LICK_FAST SHADOW_BALL', 'MEWTWO CONFUSION_FAST PSYSTRIKE', 'raid-t5')

for corpus, rows in corpora.items():
    (HERE / f'{corpus}.tsv').write_text('\n'.join(f'{n}\t{a}' for n, a in rows) + '\n')
    print(corpus, len(rows))
