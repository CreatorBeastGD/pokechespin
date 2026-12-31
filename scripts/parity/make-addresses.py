"""Writes lib/pokebattler/parity/raid-one-team.tsv, the addresses that both engines play.

    curl -o DIR/data-pokemon.json https://fight-beta.pokebattler.com/pokemon
    curl -o DIR/data-moves.json   https://fight-beta.pokebattler.com/moves
    python3 scripts/parity/make-addresses.py DIR

Afterwards record the answers: npm run parity -- record
"""
import json,re,sys
from pathlib import Path
from urllib.parse import quote
S=sys.argv[1].rstrip('/')+'/'
R=str(Path(__file__).resolve().parents[2])+'/'
d=json.load(open(S+'data-pokemon.json'));P={p['pokemonId']:p for p in (d['pokemon'] if isinstance(d,dict) else d)}
m=json.load(open(S+'data-moves.json'));M={x.get('moveId') for x in (m['move'] if isinstance(m,dict) else m)}
def mon(t):
    a=t.split(); p=P[a[0]]
    f=a[1] if len(a)>1 and a[1]!='-' else p['quickMoves'][0]
    c=a[2] if len(a)>2 and a[2]!='-' else [x for x in p['cinematicMoves'] if x not in('RETURN','FRUSTRATION')][0]
    st=a[3] if len(a)>3 else '40,15,15,15'; second=a[4] if len(a)>4 else None
    for x in (f,c,second):
        assert x is None or x in M or '_PLUS' in x,(t,x)
    return a[0],f,c,st,second
out=[];names=set()
def add(name,team,boss,mode,size=6,weather='EXTREME',friend=0,dodge=False,relobby=8,adv='none',party=False,trainers=1):
    assert name not in names,name; names.add(name)
    t=[mon(x) for x in team.split('|')]; t=[t[i%len(t)] for i in range(size)]
    b,bf,bc,_,_=mon(boss)
    q=[('can_dodge',str(dodge).lower()),('pokemon_team_number',6),('relobby_time',relobby),('teams_number',trainers),('party_power',str(party).lower()),('energy_resolve_bug','false'),('num_pokemon',size)]
    for i,(p,f,c,st,s) in enumerate(t,1):
        q+=[(f'attacker{i}',p),(f'attacker_fast_attack{i}',f),(f'attacker_cinematic_attack{i}',c)]
        if s: q.append((f'attacker_cinematic_attack{i}_2',s))
        q+=[(f'attacker_stats{i}',st),(f'attacker_bonuses{i}',f'{weather},{str("_SHADOW" in p).lower()},false,{friend}')]
    q+=[('defender',b),('defender_fast_attack',bf),('defender_cinematic_attack',bc),('defender_stats','50,15,15,15'),('defender_bonuses','EXTREME,false,false,0'),('raid_mode',mode),('weather',weather),('friendship',friend),('adv_effect',adv)]
    out.append(name+'\thttps://pokechespin.net/?'+'&'.join(f'{k}={quote(str(v),safe="")}' for k,v in q))
RAI='RAIKOU_SHADOW_FORM THUNDER_SHOCK_FAST WILD_CHARGE';MAM='MAMOSWINE_SHADOW_FORM POWDER_SNOW_FAST AVALANCHE'
MAC='MACHAMP COUNTER_FAST DYNAMIC_PUNCH';TYR='TYRANITAR_SHADOW_FORM SMACK_DOWN_FAST STONE_EDGE';GAR='GARCHOMP MUD_SHOT_FAST EARTH_POWER'
MEW='MEWTWO PSYCHO_CUT_FAST PSYSTRIKE';MET='METAGROSS_SHADOW_FORM BULLET_PUNCH_FAST METEOR_MASH';KAR='KARTANA RAZOR_LEAF_FAST LEAF_BLADE'
KYO='KYOGRE WATERFALL_FAST SURF';TER='TERRAKION DOUBLE_KICK_FAST SACRED_SWORD'
# every raid mode
add('mode-t1',GAR,'SHINX SPARK_FAST DISCHARGE','raid-t1')
add('mode-t1-tanky',RAI,'WAILMER','raid-t1')
add('mode-t3',MAC,'TYRANITAR BITE_FAST CRUNCH','raid-t3')
add('mode-t3-marowak',TYR,'MAROWAK_ALOLA_FORM FIRE_SPIN_FAST SHADOW_BALL','raid-t3')
add('mode-t4',MAC,'SNORLAX LICK_FAST BODY_SLAM','raid-t4')
add('mode-t5',RAI,KYO,'raid-t5')
add('mode-t5-rayquaza',MAM,'RAYQUAZA AIR_SLASH_FAST AERIAL_ACE','raid-t5')
add('mode-t5-dialga',TER,'DIALGA DRAGON_BREATH_FAST IRON_HEAD','raid-t5')
add('mode-t5-landorus',MAM,'LANDORUS_THERIAN_FORM MUD_SHOT_FAST EARTHQUAKE','raid-t5')
add('mode-mega',TYR,'CHARIZARD_MEGA_Y FIRE_SPIN_FAST BLAST_BURN','raid-mega')
add('mode-mega-venusaur','RESHIRAM FIRE_FANG_FAST FUSION_FLARE|'+MEW,'VENUSAUR_MEGA VINE_WHIP_FAST FRENZY_PLANT','raid-mega')
add('mode-mega-legendary',MAM,'LATIOS_MEGA DRAGON_BREATH_FAST DRAGON_CLAW','raid-mega-leg')
add('mode-mega-legendary-diancie',MET,'DIANCIE_MEGA','raid-mega-leg')
add('mode-primal-groudon','KYOGRE WATERFALL_FAST ORIGIN_PULSE','GROUDON_PRIMAL MUD_SHOT_FAST PRECIPICE_BLADES','raid-primal')
add('mode-primal-kyogre',RAI,'KYOGRE_PRIMAL WATERFALL_FAST ORIGIN_PULSE','raid-primal')
add('mode-elite','SCIZOR FURY_CUTTER_FAST X_SCISSOR|'+MAC,'HOOPA_UNBOUND_FORM CONFUSION_FAST PSYCHIC','raid-elite')
add('mode-elite-regidrago',MAM,'REGIDRAGO DRAGON_BREATH_FAST OUTRAGE','raid-elite')
add('mode-super-mega-y','TYRANITAR_MEGA BITE_FAST CRUNCH|TYRANITAR_SHADOW_FORM BITE_FAST CRUNCH','MEWTWO_MEGA_Y CONFUSION_FAST PSYCHIC','raid-t7-supermega')
add('mode-super-mega-x','RAYQUAZA_MEGA DRAGON_TAIL_FAST DRAGON_ASCENT|MEWTWO_SHADOW_FORM PSYCHO_CUT_FAST PSYSTRIKE','MEWTWO_MEGA_X CONFUSION_FAST PSYCHIC','raid-t7-supermega')
add('mode-super-mega-no-mega',MEW,'MEWTWO_MEGA_X COUNTER_FAST FOCUS_BLAST','raid-t7-supermega')
add('mode-t1-shadow',GAR,'BELDUM_SHADOW_FORM TAKE_DOWN_FAST STRUGGLE','raid-t1-shadow')
add('mode-t1-shadow-dratini',MAM,'DRATINI_SHADOW_FORM DRAGON_BREATH_FAST WRAP','raid-t1-shadow')
add('mode-t3-shadow',MAC,'LAPRAS_SHADOW_FORM FROST_BREATH_FAST ICE_BEAM','raid-t3-shadow')
add('mode-t3-shadow-onix',KAR,'ONIX_SHADOW_FORM ROCK_THROW_FAST STONE_EDGE','raid-t3-shadow')
add('mode-t3-shadow-stantler',MAC,'STANTLER_SHADOW_FORM TACKLE_FAST STOMP','raid-t3-shadow')
add('mode-t5-shadow',GAR,'RAIKOU_SHADOW_FORM THUNDER_SHOCK_FAST WILD_CHARGE','raid-t5-shadow')
add('mode-t5-shadow-latias',MAM+'|'+KAR,'LATIAS_SHADOW_FORM DRAGON_BREATH_FAST PSYCHIC','raid-t5-shadow')
add('mode-t5-shadow-palkia','RAYQUAZA_MEGA DRAGON_TAIL_FAST OUTRAGE|RAYQUAZA DRAGON_TAIL_FAST OUTRAGE','PALKIA_SHADOW_FORM DRAGON_TAIL_FAST DRACO_METEOR','raid-t5-shadow')
# weather
for w,t,b in [('SUNNY','RESHIRAM FIRE_FANG_FAST FUSION_FLARE','METAGROSS BULLET_PUNCH_FAST EARTHQUAKE'),('RAINY',RAI,KYO),('PARTLY_CLOUDY',TYR,'CHARIZARD FIRE_SPIN_FAST DRAGON_CLAW'),('CLOUDY',MAC,'TYRANITAR BITE_FAST BRUTAL_SWING'),('WINDY',MEW,'MACHAMP COUNTER_FAST CLOSE_COMBAT'),('SNOW',MAM,'DRAGONITE DRAGON_TAIL_FAST OUTRAGE'),('FOG','GENGAR LICK_FAST SHADOW_BALL','GENGAR SHADOW_CLAW_FAST SHADOW_BALL')]:
    add('weather-'+w.lower().replace('_','-'),t,b,'raid-t3',weather=w)
add('weather-rain-boss-only',GAR,'KYOGRE WATERFALL_FAST HYDRO_PUMP','raid-t5',weather='RAINY')
# friendship
for f in range(1,6): add(f'friendship-{f}',RAI,'KYOGRE WATERFALL_FAST THUNDER','raid-t5',friend=f)
# dodge
add('dodge-kyogre',RAI,'KYOGRE WATERFALL_FAST HYDRO_PUMP','raid-t5',dodge=True)
add('dodge-tyranitar',MAC,'TYRANITAR BITE_FAST STONE_EDGE','raid-t3',dodge=True)
add('dodge-fragile','GENGAR LICK_FAST SHADOW_BALL','MEWTWO CONFUSION_FAST PSYSTRIKE','raid-t5',dodge=True)
add('dodge-quick-charged','DARKRAI SNARL_FAST SHADOW_BALL','MEWTWO CONFUSION_FAST SHADOW_BALL','raid-t5',dodge=True)
add('dodge-shadow-raid',MAC,'LAPRAS_SHADOW_FORM FROST_BREATH_FAST BLIZZARD','raid-t3-shadow',dodge=True)
add('dodge-tank','BLISSEY POUND_FAST HYPER_BEAM','MACHAMP COUNTER_FAST DYNAMIC_PUNCH','raid-t3',dodge=True)
# relobby
for r in (1,4,6,10): add(f'relobby-{r}',RAI,KYO,'raid-t5',relobby=r)
add('relobby-1-one-pokemon',TYR,'MEWTWO CONFUSION_FAST FOCUS_BLAST','raid-t5',size=1,relobby=1)
# levels and IVs
for l,iv in [('1','0,0,0'),('15','10,10,10'),('20','15,15,15'),('25.5','1,2,3'),('30','15,0,0'),('35','0,15,15'),('39.5','14,15,13'),('45','15,15,15'),('50','15,15,15'),('51','15,14,15'),('52','12,14,13'),('55','15,15,15')]:
    add('level-'+l.replace('.','-'),f'{RAI} {l},{iv}',KYO,'raid-t5')
add('level-mixed','|'.join(f'{RAI} {l},15,15,15' for l in(20,25,30,35,40,50)),KYO,'raid-t5')
# team sizes
for n in range(1,6): add(f'size-{n}',TYR,'MEWTWO CONFUSION_FAST PSYSTRIKE','raid-t5',size=n)
add('team-mixed','|'.join([MET,MEW,MAC,TYR,MAM,RAI]),'XERNEAS TACKLE_FAST MOONBLAST','raid-t5')
# moves: one, two and three energy bars, resisted, second charged move, Mega moves
add('moves-one-bar','DRAGONITE DRAGON_TAIL_FAST OUTRAGE','SALAMENCE DRAGON_TAIL_FAST DRACO_METEOR','raid-t3')
add('moves-two-bars','GYARADOS BITE_FAST CRUNCH','GENGAR LICK_FAST SHADOW_BALL','raid-t3')
add('moves-three-bars','DRAGONITE DRAGON_TAIL_FAST DRAGON_CLAW','DRAGONITE DRAGON_TAIL_FAST DRAGON_CLAW','raid-t3')
add('moves-resisted',RAI,'GARCHOMP MUD_SHOT_FAST EARTHQUAKE','raid-t3')
add('moves-slow-fast-move','RHYPERIOR SMACK_DOWN_FAST ROCK_WRECKER','HO_OH EXTRASENSORY_FAST BRAVE_BIRD','raid-t5')
add('moves-boss-one-bar',MAC,'SNORLAX LICK_FAST HYPER_BEAM','raid-t4')
add('moves-boss-three-bars',MEW,'MACHAMP COUNTER_FAST CROSS_CHOP','raid-t3')
add('second-charged-kyurem','KYUREM_BLACK_FORM DRAGON_TAIL_FAST FREEZE_SHOCK 50,15,15,15 OUTRAGE','RAYQUAZA DRAGON_TAIL_FAST OUTRAGE','raid-t5')
add('second-charged-mewtwo',MEW+' 40,15,15,15 SHADOW_BALL','GENGAR LICK_FAST SHADOW_BALL','raid-t3')
add('mega-move-plus-1','MEWTWO_MEGA_X COUNTER_FAST DYNAMIC_PUNCH_PLUS_1','TYRANITAR BITE_FAST CRUNCH','raid-t3',size=1)
add('mega-move-plus-4','MEWTWO_MEGA_X COUNTER_FAST DYNAMIC_PUNCH_PLUS_4','SNORLAX LICK_FAST BODY_SLAM','raid-t4',size=1)
# Megas and Primals in the team, adventure effects
add('team-mega-first','RAYQUAZA_MEGA DRAGON_TAIL_FAST DRAGON_ASCENT|'+'|'.join([MET]*5),'TERRAKION ZEN_HEADBUTT_FAST ROCK_SLIDE','raid-t5')
add('team-mega-tyranitar','TYRANITAR_MEGA SMACK_DOWN_FAST STONE_EDGE|'+'|'.join([TYR]*5),'HO_OH EXTRASENSORY_FAST SOLAR_BEAM','raid-t5')
add('team-primal-kyogre','KYOGRE_PRIMAL WATERFALL_FAST ORIGIN_PULSE|'+'|'.join(['KYOGRE WATERFALL_FAST ORIGIN_PULSE']*5),'GROUDON MUD_SHOT_FAST EARTHQUAKE','raid-t5')
add('team-primal-groudon','GROUDON_PRIMAL MUD_SHOT_FAST PRECIPICE_BLADES','REGIROCK ROCK_THROW_FAST STONE_EDGE','raid-t5')
add('effect-blade',TER,'DIALGA DRAGON_BREATH_FAST IRON_HEAD','raid-t5',adv='blade')
add('effect-bash',TER,'DIALGA DRAGON_BREATH_FAST IRON_HEAD','raid-t5',adv='bash')
# forms, genders, regional names
F=[('ZACIAN_CROWNED_SWORD_FORM','GIRATINA_ORIGIN_FORM SHADOW_CLAW_FAST SHADOW_BALL','raid-t5'),('NECROZMA_DAWN_WINGS_FORM','GIRATINA_ORIGIN_FORM SHADOW_CLAW_FAST SHADOW_BALL','raid-t5'),('NECROZMA_DUSK_MANE_FORM','XERNEAS TACKLE_FAST MOONBLAST','raid-t5'),('KYUREM_WHITE_FORM','PALKIA_ORIGIN_FORM','raid-t5'),('SHAYMIN_SKY_FORM','SWAMPERT MUD_SHOT_FAST SURF','raid-t3'),('URSHIFU_RAPID_STRIKE_FORM','TYRANITAR BITE_FAST CRUNCH','raid-t3'),('MEOWSTIC_FEMALE_FORM','MACHAMP COUNTER_FAST CLOSE_COMBAT','raid-t3'),('INDEEDEE_FEMALE_FORM','GENGAR LICK_FAST SHADOW_BALL','raid-t3'),('JELLICENT_FEMALE_FORM','DELPHOX','raid-t3'),('NIDORAN_FEMALE','SHINX SPARK_FAST DISCHARGE','raid-t1'),('EXEGGUTOR_ALOLA_FORM','RHYDON','raid-t3'),('ARCANINE_HISUIAN_FORM','CHARIZARD FIRE_SPIN_FAST BLAST_BURN','raid-t3'),('ZAPDOS_GALARIAN_FORM','WEAVILE','raid-t3'),('TAUROS_PALDEA_BLAZE_FORM','SCIZOR','raid-t3'),('HO_OH','VENUSAUR','raid-t3'),('FARFETCHD_GALARIAN_FORM','AGGRON','raid-t3'),('ROTOM_WASH_FORM','ARCHEOPS','raid-t3'),('PALAFIN_HERO_FORM','LANDORUS_THERIAN_FORM MUD_SHOT_FAST EARTHQUAKE','raid-t5')]
for t,b,mo in F: add('form-'+t.lower().replace('_form','').replace('_','-'),t,b,mo)
for b,t in [('MEOWSTIC_FEMALE_FORM',TYR),('TOXTRICITY_LOW_KEY_FORM',GAR),('ENAMORUS_THERIAN_FORM',MET),('KELDEO_RESOLUTE_FORM',MEW),('LYCANROC_DUSK_FORM',MAC)]:
    add('boss-'+b.lower().replace('_form','').replace('_','-'),t,b,'raid-t5' if b[0] in'EK' else 'raid-t3')
# the challenges on his site, as players open them
src=open(R+'lib/EventData.ts').read()
for u in re.findall(r'https://pokechespin\.net/player\?[^"]*',src):
    ref=re.search(r'ref=([\w-]+)',u); out.append('challenge-'+(ref.group(1) if ref else str(len(out)))+'\t'+u.replace('/player?','/?'))
open(R+'lib/pokebattler/parity/raid-one-team.tsv','w').write('\n'.join(out)+'\n');print(len(out))
