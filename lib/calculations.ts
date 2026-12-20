import { Data } from "./special-data";

export class Calculator {
    

    static FixedBosses: { [pokemon: string]: string } = {
      "SKWOVET": "raid-t1-dmax",
      "WOOLOO": "raid-t1-dmax",
      "BULBASAUR": "raid-t1-dmax",
      "CHARMANDER": "raid-t1-dmax",
      "SQUIRTLE": "raid-t1-dmax",
      "GROOKEY": "raid-t1-dmax",
      "SCORBUNNY": "raid-t1-dmax",
      "SOBBLE": "raid-t1-dmax",
      "GASTLY": "raid-t1-dmax",
      "DRILBUR": "raid-t1-dmax",
      "KRABBY": "raid-t1-dmax",
      "PIDOVE": "raid-t1-dmax",
      "CATERPIE": "raid-t1-dmax",
      "ROOKIDEE": "raid-t1-dmax",
      "KABUTO": "raid-t1-dmax",
      "OMANYTE": "raid-t1-dmax",
      "HATENNA": "raid-t1-dmax",
      "TRUBBISH": "raid-t1-dmax",
      "ABRA": "raid-t1-dmax",
      "BOUNSWEET": "raid-t1-dmax",
      "WOOBAT": "raid-t1-dmax",
      "INKAY": "raid-t1-dmax",
      "RALTS": "raid-t1-dmax",
      "SPHEAL": "raid-t1-dmax",
      "ROGGENROLA": "raid-t1-dmax",
      "GROWLITHE": "raid-t1-dmax",
      "PIKACHU": "raid-t1-dmax",
      "TRAPINCH": "raid-t1-dmax",
      "COTTONEE": "raid-t1-dmax",
      "COMBEE": "raid-t1-dmax",
      "HOOTHOOT": "raid-t1-dmax",
      "MAGIKARP": "raid-t1-dmax",
      "RHYHORN": "raid-t1-dmax",
      "SIZZLIPEDE": "raid-t1-dmax",

      "MACHOP": "raid-t2-dmax",
      "DARUMAKA": "raid-t2-dmax",
      "WAILMER": "raid-t2-dmax",
      "SHUCKLE": "raid-t2-dmax",
      "EEVEE": "raid-t2-dmax",
      "FEEBAS": "raid-t2-dmax",
      "SNEASEL": "raid-t2-dmax",

      "BELDUM": "raid-t3-dmax",
      "FALINKS": "raid-t3-dmax",
      "CRYOGONAL": "raid-t3-dmax",
      "CHANSEY": "raid-t3-dmax",
      "PASSIMIAN": "raid-t3-dmax",
      "SABLEYE": "raid-t3-dmax",
      "EXCADRILL": "raid-t3-dmax",
      "HITMONLEE": "raid-t3-dmax",
      "HITMONCHAN": "raid-t3-dmax",
      "DRAMPA": "raid-t3-dmax",
      "ELECTABUZZ": "raid-t3-dmax",
      "DEINO": "raid-t3-dmax",
      "MAGMAR": "raid-t3-dmax",
      "HITMONTOP": "raid-t3-dmax",

      "TOXTRICITY": "raid-t4-dmax",
      "DURALUDON": "raid-t4-dmax",

      "RAIKOU": "raid-t5-dmax",
      "ENTEI": "raid-t5-dmax",
      "SUICUNE": "raid-t5-dmax",
      "ARTICUNO": "raid-t5-dmax",
      "ZAPDOS": "raid-t5-dmax",
      "MOLTRES": "raid-t5-dmax",
      "LATIAS": "raid-t5-dmax",
      "LATIOS": "raid-t5-dmax",
      "LUGIA": "raid-t5-dmax",
      "HO_OH": "raid-t5-dmax",
      "REGICE": "raid-t5-dmax",
      "REGIROCK": "raid-t5-dmax",
      "REGISTEEL": "raid-t5-dmax",
      "UXIE": "raid-t5-dmax",
      "MESPRIT": "raid-t5-dmax",
      "AZELF": "raid-t5-dmax",
      "DIALGA": "raid-t5-dmax",
      "PALKIA": "raid-t5-dmax",
      "REGIDRAGO": "raid-t5-dmax",

      "VENUSAUR_GIGANTAMAX": "raid-t6-gmax",
      "CHARIZARD_GIGANTAMAX": "raid-t6-gmax",
      "BLASTOISE_GIGANTAMAX": "raid-t6-gmax",
      "GENGAR_GIGANTAMAX": "raid-t6-gmax",
      "TOXTRICITY_GIGANTAMAX": "raid-t6-gmax",
      "LAPRAS_GIGANTAMAX": "raid-t6-gmax",
      "KINGLER_GIGANTAMAX": "raid-t6-gmax",
      "SNORLAX_GIGANTAMAX": "raid-t6-gmax",
      "MACHAMP_GIGANTAMAX": "raid-t6-gmax",
      "RILLABOOM_GIGANTAMAX": "raid-t6-gmax",
      "CINDERACE_GIGANTAMAX": "raid-t6-gmax",
      "INTELEON_GIGANTAMAX": "raid-t6-gmax",
      "BUTTERFREE_GIGANTAMAX": "raid-t6-gmax",
      "GARBODOR_GIGANTAMAX": "raid-t6-gmax",
      "GRIMMSNARL_GIGANTAMAX": "raid-t6-gmax",
      "MEOWTH_GIGANTAMAX": "raid-t6-gmax",
      "PIKACHU_GIGANTAMAX": "raid-t6-gmax",
      "DURALUDON_GIGANTAMAX": "raid-t6-gmax",
      "ETERNATUS_ETERNAMAX_FORM": "raid-t6-gmax",
    }

    static GetBossesFromBossList(dmaxDifficulty: string): string[] {
      let list: string[] = [];
      let criteriaToSearch = dmaxDifficulty === "raid-t6-gmax-standard" ? "raid-t6-gmax" : dmaxDifficulty;
      Object.entries(this.FixedBosses).forEach(([key, value]) => {
        if (value === criteriaToSearch) {
          //console.log(`Adding boss: ${key} with value: ${value}`);
          list.push(key);
        }
      });
      if (criteriaToSearch === "raid-t6-gmax" && localStorage.getItem("addAllGmaxesToGeneralRankings") === "true") {
        this.UpcomingGMaxPokemon.forEach(pokemon => {
          if (!list.includes(pokemon)) {
            list.push(pokemon);
          }
        });
      }
      return list;
    }

    static UpcomingGMaxPokemon = [
      "EEVEE_GIGANTAMAX",
      "MELMETAL_GIGANTAMAX",
      "CORVIKNIGHT_GIGANTAMAX",
      "ORBEETLE_GIGANTAMAX",
      "DREDNAW_GIGANTAMAX",
      "COALOSSAL_GIGANTAMAX",
      "FLAPPLE_GIGANTAMAX",
      "APPLETUN_GIGANTAMAX",
      "SANDACONDA_GIGANTAMAX",
      "CENTISKORCH_GIGANTAMAX",
      "HATTERENE_GIGANTAMAX",
      "ALCREMIE_GIGANTAMAX",
      "COPPERAJAH_GIGANTAMAX",
      "DURALUDON_GIGANTAMAX",
      "URSHIFU_SINGLE_STRIKE_GIGANTAMAX",
      "URSHIFU_RAPID_STRIKE_GIGANTAMAX",
    ]

    static DynamaxPokemon = [
      "SKWOVET",
      "GREEDENT",
      "WOOLOO",
      "DUBWOOL",
      "BULBASAUR",
      "IVYSAUR",
      "VENUSAUR",
      "CHARMANDER",
      "CHARMELEON",
      "CHARIZARD",
      "SQUIRTLE",
      "WARTORTLE",
      "BLASTOISE",
      "BELDUM",
      "METANG",
      "METAGROSS",
      "GROOKEY",
      "THWACKEY",
      "RILLABOOM",
      "SCORBUNNY",
      "RABOOT",
      "CINDERACE",
      "SOBBLE",
      "DRIZZILE",
      "INTELEON",
      "FALINKS",
      "GASTLY",
      "HAUNTER",
      "GENGAR",
      "DRILBUR",
      "EXCADRILL",
      "TOXTRICITY",
      "MACHOP",
      "MACHOKE",
      "MACHAMP",
      "KRABBY",
      "KINGLER",
      "CRYOGONAL",
      "ARTICUNO",
      "ZAPDOS",
      "MOLTRES",
      "PIDOVE",
      "TRANQUILL",
      "UNFEZANT",
      "DARUMAKA",
      "DARMANITAN",
      "KUBFU",
      "RAIKOU",
      "ENTEI",
      "SUICUNE",
      "CHANSEY",
      "BLISSEY",
      "PASSIMIAN",   
      "CATERPIE",
      "METAPOD",
      "BUTTERFREE",
      "SABLEYE",
      "URSHIFU_SINGLE_STRIKE_FORM",
      "URSHIFU_RAPID_STRIKE_FORM",
      "ROOKIDEE",
      "CORVISQUIRE",
      "CORVIKNIGHT",
      "LATIAS",
      "LATIOS",
      "HATENNA",
      "HATTREM",
      "HATTERENE",
      "SHUCKLE",
      "WAILMER",
      "WAILORD",
      "KABUTO",
      "KABUTOPS",
      "OMANYTE",
      "OMASTAR",
      "TRUBBISH",
      "GARBODOR",
      "ABRA",
      "KADABRA",
      "ALAKAZAM",
      "DURALUDON",
      "BOUNSWEET",
      "STEENEE",
      "TSAREENA",
      "WOOBAT",
      "SWOOBAT",
      "INKAY",
      "MALAMAR",
      "RALTS",
      "KIRLIA",
      "GARDEVOIR",
      "GALLADE",
      "EEVEE",
      "VAPOREON",
      "JOLTEON",
      "FLAREON",
      "ESPEON",
      "UMBREON",
      "LEAFEON",
      "GLACEON",
      "SYLVEON",
      "LUGIA",
      "HITMONLEE",
      "HITMONCHAN",
      "SPHEAL",
      "SEALEO",
      "WALREIN",
      "DRAMPA",
      "ROGGENROLA",
      "BOLDORE",
      "GIGALITH",
      "HO_OH",
      "GROWLITHE",
      "ARCANINE",
      "PIKACHU",
      "RAICHU",
      "REGICE",
      "TRAPINCH",
      "VIBRAVA",
      "FLYGON",
      "REGIROCK",
      "COTTONEE",
      "WHIMSICOTT",
      "REGISTEEL",
      "COMBEE",
      "VESPIQUEN",
      "ELECTABUZZ",
      "ELECTIVIRE",
      "HOOTHOOT",
      "NOCTOWL",
      "DEINO",
      "ZWEILOUS",
      "HYDREIGON",
      "FEEBAS",
      "MILOTIC",
      "MAGMAR",
      "MAGMORTAR",
      "MAGIKARP",
      "GYARADOS",
      "HITMONTOP",
      "RHYHORN",
      "RHYDON",
      "RHYPERIOR",
      "SIZZLIPEDE",
      "CENTISKORCH",
      "SNEASEL",
      "WEAVILE",
      "UXIE",
      "MESPRIT",
      "AZELF",
      "DIALGA",
      "PALKIA",
      "MELTAN",
      "MELMETAL",
      "REGIDRAGO",
      "ESPURR",
      "MEOWSTIC",
      "SANDSHREW_ALOLA_FORM",
      "SANDSLASH_ALOLA_FORM",
      "VENUSAUR_GIGANTAMAX",
      "CHARIZARD_GIGANTAMAX",
      "BLASTOISE_GIGANTAMAX",
      "GENGAR_GIGANTAMAX",
      "TOXTRICITY_GIGANTAMAX",
      "LAPRAS_GIGANTAMAX",
      "KINGLER_GIGANTAMAX",
      "SNORLAX_GIGANTAMAX",
      "MACHAMP_GIGANTAMAX",
      "RILLABOOM_GIGANTAMAX",
      "CINDERACE_GIGANTAMAX",
      "INTELEON_GIGANTAMAX",
      "BUTTERFREE_GIGANTAMAX",
      "GARBODOR_GIGANTAMAX",
      "GRIMMSNARL_GIGANTAMAX",
      "MEOWTH_GIGANTAMAX",
      "PIKACHU_GIGANTAMAX",
      "DURALUDON_GIGANTAMAX",
      "ZACIAN_CROWNED_SWORD_FORM",
      "ZAMAZENTA_CROWNED_SHIELD_FORM",
      "ETERNATUS"
    ];

    private static CPM_VALUES: { [level: number]: number } = {
        1: 0.094,
        1.5: (Math.sqrt((Math.pow(0.094, 2) + Math.pow(0.16639787, 2)) / 2)), 
        2: 0.16639787,
        2.5: (Math.sqrt((Math.pow(0.16639787, 2) + Math.pow(0.21573247, 2)) / 2)), 
        3: 0.21573247,
        3.5: (Math.sqrt((Math.pow(0.21573247, 2) + Math.pow(0.25572005, 2)) / 2)), 
        4: 0.25572005,
        4.5: (Math.sqrt((Math.pow(0.25572005, 2) + Math.pow(0.29024988, 2)) / 2)), 
        5: 0.29024988,
        5.5: (Math.sqrt((Math.pow(0.29024988, 2) + Math.pow(0.3210876, 2)) / 2)), 
        6: 0.3210876,
        6.5: (Math.sqrt((Math.pow(0.3210876, 2) + Math.pow(0.34921268, 2)) / 2)),
        7: 0.34921268,
        7.5: (Math.sqrt((Math.pow(0.34921268, 2) + Math.pow(0.3752356, 2)) / 2)), 
        8: 0.3752356,
        8.5: (Math.sqrt((Math.pow(0.3752356, 2) + Math.pow(0.39956728, 2)) / 2)), 
        9: 0.39956728,
        9.5: (Math.sqrt((Math.pow(0.39956728, 2) + Math.pow(0.4225, 2)) / 2)), 
        10: 0.4225,
        10.5: (Math.sqrt((Math.pow(0.4225, 2) + Math.pow(0.44310755, 2)) / 2)), 
        11: 0.44310755,
        11.5: (Math.sqrt((Math.pow(0.44310755, 2) + Math.pow(0.4627984, 2)) / 2)), 
        12: 0.4627984,
        12.5: (Math.sqrt((Math.pow(0.4627984, 2) + Math.pow(0.48168495, 2)) / 2)), 
        13: 0.48168495,
        13.5: (Math.sqrt((Math.pow(0.48168495, 2) + Math.pow(0.49985844, 2)) / 2)), 
        14: 0.49985844,
        14.5: (Math.sqrt((Math.pow(0.49985844, 2) + Math.pow(0.51739395, 2)) / 2)), 
        15: 0.51739395,
        15.5: (Math.sqrt((Math.pow(0.51739395, 2) + Math.pow(0.5343543, 2)) / 2)), 
        16: 0.5343543,
        16.5: (Math.sqrt((Math.pow(0.5343543, 2) + Math.pow(0.5507927, 2)) / 2)), 
        17: 0.5507927,
        17.5: (Math.sqrt((Math.pow(0.5507927, 2) + Math.pow(0.5667545, 2)) / 2)), 
        18: 0.5667545,
        18.5: (Math.sqrt((Math.pow(0.5667545, 2) + Math.pow(0.5822789, 2)) / 2)), 
        19: 0.5822789,
        19.5: (Math.sqrt((Math.pow(0.5822789, 2) + Math.pow(0.5974, 2)) / 2)), 
        20: 0.5974, // Tier 1 raid boss
        20.5: (Math.sqrt((Math.pow(0.5974, 2) + Math.pow(0.6121573, 2)) / 2)), 
        21: 0.6121573,
        21.5: (Math.sqrt((Math.pow(0.6121573, 2) + Math.pow(0.6265671, 2)) / 2)), 
        22: 0.6265671,
        22.5: (Math.sqrt((Math.pow(0.6265671, 2) + Math.pow(0.64065295, 2)) / 2)),
        23: 0.64065295,
        23.5: (Math.sqrt((Math.pow(0.64065295, 2) + Math.pow(0.65443563, 2)) / 2)),
        24: 0.65443563,
        24.5: (Math.sqrt((Math.pow(0.65443563, 2) + Math.pow(0.667934, 2)) / 2)), 
        25: 0.667934, // Tier 2 raid boss
        25.5: (Math.sqrt((Math.pow(0.667934, 2) + Math.pow(0.6811649, 2)) / 2)),
        26: 0.6811649,
        26.5: (Math.sqrt((Math.pow(0.6811649, 2) + Math.pow(0.69414365, 2)) / 2)),
        27: 0.69414365,
        27.5: (Math.sqrt((Math.pow(0.69414365, 2) + Math.pow(0.7068842, 2)) / 2)),
        28: 0.7068842,
        28.5: (Math.sqrt((Math.pow(0.7068842, 2) + Math.pow(0.7193991, 2)) / 2)),
        29: 0.7193991,
        29.5: (Math.sqrt((Math.pow(0.7193991, 2) + Math.pow(0.7317, 2)) / 2)),
        30: 0.7317, // Tier 3 raid boss
        30.5: (Math.sqrt((Math.pow(0.7317, 2) + Math.pow(0.7377695, 2)) / 2)),
        31: 0.7377695,
        31.5: (Math.sqrt((Math.pow(0.7377695, 2) + Math.pow(0.74378943, 2)) / 2)),
        32: 0.74378943,
        32.5: (Math.sqrt((Math.pow(0.74378943, 2) + Math.pow(0.74976104, 2)) / 2)),
        33: 0.74976104,
        33.5: (Math.sqrt((Math.pow(0.74976104, 2) + Math.pow(0.7556855, 2)) / 2)),
        34: 0.7556855,
        34.5: (Math.sqrt((Math.pow(0.7556855, 2) + Math.pow(0.76156384, 2)) / 2)),
        35: 0.76156384,
        35.5: (Math.sqrt((Math.pow(0.76156384, 2) + Math.pow(0.76739717, 2)) / 2)),
        36: 0.76739717,
        36.5: (Math.sqrt((Math.pow(0.76739717, 2) + Math.pow(0.7731865, 2)) / 2)),
        37: 0.7731865,
        37.5: (Math.sqrt((Math.pow(0.7731865, 2) + Math.pow(0.77893275, 2)) / 2)),
        38: 0.77893275,
        38.5: (Math.sqrt((Math.pow(0.77893275, 2) + Math.pow(0.784637, 2)) / 2)), 
        39: 0.784637,
        39.5: (Math.sqrt((Math.pow(0.784637, 2) + Math.pow(0.7903, 2)) / 2)), 
        40: 0.7903, // Tier 4 and 5 raid boss
        40.5: (Math.sqrt((Math.pow(0.7903, 2) + Math.pow(0.7953, 2)) / 2)),
        41: 0.7953,
        41.5: (Math.sqrt((Math.pow(0.7953, 2) + Math.pow(0.8003, 2)) / 2)),
        42: 0.8003,
        42.5: (Math.sqrt((Math.pow(0.8003, 2) + Math.pow(0.8053, 2)) / 2)),
        43: 0.8053,
        43.5: (Math.sqrt((Math.pow(0.8053, 2) + Math.pow(0.8103, 2)) / 2)),
        44: 0.8103,
        44.5: (Math.sqrt((Math.pow(0.8103, 2) + Math.pow(0.8153, 2)) / 2)),
        45: 0.8153,
        45.5: (Math.sqrt((Math.pow(0.8153, 2) + Math.pow(0.8203, 2)) / 2)),
        46: 0.8203,
        46.5: (Math.sqrt((Math.pow(0.8203, 2) + Math.pow(0.8253, 2)) / 2)),
        47: 0.8253,
        47.5: (Math.sqrt((Math.pow(0.8253, 2) + Math.pow(0.8303, 2)) / 2)),
        48: 0.8303,
        48.5: (Math.sqrt((Math.pow(0.8303, 2) + Math.pow(0.8353, 2)) / 2)),
        49: 0.8353,
        49.5: (Math.sqrt((Math.pow(0.8353, 2) + Math.pow(0.8403, 2)) / 2)),
        50: 0.8403,
        50.5: (Math.sqrt((Math.pow(0.8403, 2) + Math.pow(0.8453, 2)) / 2)),
        51: 0.8453,
        51.5: (Math.sqrt((Math.pow(0.8453, 2) + Math.pow(0.8503, 2)) / 2)),
        52: 0.8503,
        52.5: (Math.sqrt((Math.pow(0.8503, 2) + Math.pow(0.8553, 2)) / 2)),
        53: 0.8553,
        53.5: (Math.sqrt((Math.pow(0.8553, 2) + Math.pow(0.8603, 2)) / 2)),
        54: 0.8603,
        54.5: (Math.sqrt((Math.pow(0.8603, 2) + Math.pow(0.8653, 2)) / 2)),
        55: 0.8653,
        55.5: 0.8653,
        56: 0.8653,
        56.5: 0.8653,
        57: 0.8653,
        100: 1.0,
        8001: 0.15,
        8002: 0.38,
        8003: 0.5,
        8004: 0.6,
        8005: 0.8,
        8005144: 0.7,
        8005243: 0.8,
        8005244: 0.75,
        8005245: 0.9,
        8005045: 0.45,
        8006: 0.765,
        8006003: 0.85,
        8006068: 0.72,
        8006818: 0.81,
        8006131: 0.34, // What
        8006132: 0.65,
        8006569: 1.4,
        8006861: 1.2,
        8006052: 3,
        8006025: 1.7,
        5001: 0.5974,
        5003: 0.73,
        5005: 0.79,
        6001: 0.5974,
        6003: 0.76,
        6005: 0.82,
        
    };

      private static RAID_BOSS_HP: { [raidMode: string]: number } = {
        "normal": 0,
        "raid-t1": 600,
        "raid-t3": 3600,
        "raid-t4": 9000,
        "raid-t5": 15000,
        "raid-mega": 9000,
        "raid-mega-leg": 22500,
        "raid-t7-supermega": 25000,
        "raid-elite": 20000,
        "raid-primal": 22500,
        "raid-t1-dmax": 1700,
        "raid-t2-dmax": 5000,
        "raid-t3-dmax": 10000,
        "raid-t4-dmax": 20000,
        "raid-t5-dmax": 22500,
        "raid-t6-gmax": 100000,
        "raid-t6-gmax-standard": 100000,
        "raid-t1-shadow": 600,
        "raid-t3-shadow": 4000,
        "raid-t5-shadow": 15000,
      }

      static getRaidBossHP(raidMode: string) {
        return this.RAID_BOSS_HP[raidMode];
      }

      static energyRound(energy: number) {
        let initValue = (energy * 100);
        return initValue / 100;
      }

      // Source: NFL Research Team
      static getMaxEnergyGain(damage: number, bossHP: number, raidMode: string = "normal", bossId: string = "", customEGM: number = 1) {

        let multiplier = raidMode === "normal" ? 1 : raidMode === "raid-t5-dmax" ? 4 : raidMode === "raid-t6-gmax" ? 15 : 1;
        let decimals = raidMode === "normal" ? 0 : raidMode === "raid-t5-dmax" ? 2 : raidMode === "raid-t6-gmax" ? 2 : 0;
        
        multiplier = raidMode.startsWith("raid-custom") ? customEGM : multiplier;
        decimals = raidMode.startsWith("raid-custom") ? 2 : decimals;

        //console.log(damage + " " + bossHP + " " + raidMode + " " + bossId + " " + multiplier);

        let max_energy_gain = damage / bossHP * 200 * multiplier;
        max_energy_gain = Math.floor(max_energy_gain * Math.pow(10, decimals)) / Math.pow(10, decimals);
        max_energy_gain = Math.max(1, max_energy_gain);
        return max_energy_gain;
      }
    
      static getCPM(level: number) {
        return this.CPM_VALUES[level];
      }

      static getFriendshipBonus(friendship: number, useDefaultRaidSettings = false) {
        if (useDefaultRaidSettings || localStorage.getItem("doubleFriendshipBonus") === "true") {
          return friendship === 1 ? 1.06 : friendship === 2 ? 1.1 : friendship === 3 ? 1.14 : friendship === 4 ? 1.2 : friendship === 5 ? 1.24 : 1;
        } else {
          return friendship === 1 ? 1.03 : friendship === 2 ? 1.05 : friendship === 3 ? 1.07 : friendship === 4 ? 1.1 : friendship === 5 ? 1.12 : 1;
        }
      }

      static CalculateCPMFromDamage(
        power: number,
        attack: number,
        defense: number,
        STAB: number,
        effectiveness: number,
        type: string,
        additionalBonus: number,
        bonusAttacker: any,
        bonusDefender: any,
        expectedDamage: any
    ) {
        const attackFinal = bonusAttacker[1]  ? (attack * 6/5) : attack;
        const defenseFinal = bonusDefender[1] ? (defense * 5/6) : defense;
        const modifiers = (additionalBonus ?? 1) * effectiveness * STAB * (this.getWeatherBoostBonus(type, bonusAttacker[0])) * (this.getFriendshipBonus(bonusAttacker[3])) * (bonusAttacker[2] ? (STAB ? 1.3 : 1.1) : 1);
        // Incognita is AttackCPM (AttackFinal = attack * CPM)
        let base = ((expectedDamage.dmg) * defenseFinal) / (0.5 * power * attackFinal * modifiers);
        return base;
    }

      static CalculateDamageFloatValue(
        power: number,
        attack: number,
        defense: number,
        STAB: number,
        effectiveness: number,
        type: string,
        additionalBonus: number,
        bonusAttacker?: any,
        bonusDefender?: any,
      ) {
        const attackFinal = bonusAttacker[1]  ? (attack * 6/5) : attack;
          const defenseFinal = bonusDefender[1] ? (defense * 5/6) : defense;
          const modifiers = (additionalBonus ?? 1) * effectiveness * STAB * (this.getWeatherBoostBonus(type, bonusAttacker[0])) * (this.getFriendshipBonus(bonusAttacker[3])) * (bonusAttacker[2] ? (STAB ? 1.3 : 1.1) : 1);
          
          // console.log(0.5 * (power ?? 0) * (attackFinal / defenseFinal) * modifiers );
          const damageFormulaResult = 0.5 * (power ?? 0) * (attackFinal / defenseFinal) * modifiers;

          return { dmg: (Math.floor(damageFormulaResult) + 1), raw: damageFormulaResult };
      }

      static calculateDamage(
        power: number,
        attack: number,
        defense: number,
        STAB: number,
        effectiveness: number,
        type: string,
        additionalBonus: number,
        bonusAttacker?: any,
        bonusDefender?: any,
        shroom: number = 1,
        useDefaultRaidSettings = false
      ) {
        /*
          console.log("Power: "+power 
            +"  Attack Stat: "+ attack 
            +"  Defense Stat: "+ defense 
            +"  STAB Bonus: "+ STAB 
            +"  Effectiveness Bonus:"+ effectiveness 
            +"  Friendship Bonus: "+(this.getFriendshipBonus(bonusAttacker[3]))
            +"  Weather Bonus: "+(this.getWeatherBoostBonus(type, bonusAttacker[0]))
            );
          */  
          const attackFinal = bonusAttacker[1]  ? (attack * 6/5) : attack;
          const defenseFinal = bonusDefender[1] ? (defense * 5/6) : defense;
          const modifiers = (additionalBonus ?? 1) * effectiveness * STAB * (this.getWeatherBoostBonus(type, bonusAttacker[0])) * (this.getFriendshipBonus(bonusAttacker[3], useDefaultRaidSettings)) * (bonusAttacker[2] ? (STAB ? 1.3 : 1.1) : 1);
          
          // console.log(0.5 * (power ?? 0) * (attackFinal / defenseFinal) * modifiers );
          
          return shroom * (Math.floor(
              0.5 * (power ?? 0) * (attackFinal / defenseFinal) * modifiers 
          ) + 1);
      }

      static getWeatherBoostBonus(moveType: string, weather: keyof typeof Data.weatherBoost) {
        return Data.weatherBoost[weather].boost.includes(moveType) ? 1.2 : 1;
      }

      static getEffectiveAttackRawCPM(attack: number, iv: number, level: number) {
        return Math.max(1, Math.ceil((attack + iv) * (level) * 100000) / 100000);
      }

      static getEffectiveDefenseRawCPM(defense: number, iv: number, level: number) {
          return Math.max(1, Math.ceil((defense + iv) * (level) * 100000) / 100000);
      }
      
      static getEffectiveStaminaRawCPM(stamina: number, iv: number, level: number) {
          return Math.max(1, (stamina + iv) * (level));
      }

      static getEffectiveAttack(attack: number, iv: number, level: number) {
        return Math.max(1, Math.ceil((attack + iv) * this.getCPM(level)* 100000) / 100000);
      }

      static getEffectiveDefense(defense: number, iv: number, level: number) {
          return Math.max(1, Math.ceil((defense + iv) * this.getCPM(level) * 100000) / 100000);
      }

      static getEffectiveStamina(stamina: number, iv: number, level: number) {
          return Math.max(1, (stamina + iv) * this.getCPM(level));
      }

      static getEffectiveStaminaForRaid(stamina: number, iv: number, level: number, raidMode: string, pokemonId?:string, hasWeakness?: boolean) {
        if (raidMode === "normal") {
          return this.getEffectiveStamina(stamina, iv, level);
        } else {
          if (pokemonId) {
            return this.getEffectiveDMAXHP(raidMode, pokemonId, hasWeakness ?? false);
          } else {
            return this.RAID_BOSS_HP[raidMode];
          }
        }
      }

      static getEffectiveDMAXHP(raidMode: string, pokemonId: string, hasWeakness?: boolean) {
        if (pokemonId === "DUMMY") return 20000;
        
        const t5dmaxHP: Record<string, number> = {
            ZAPDOS: 13000,
            MOLTRES: 20000,
            ARTICUNO: 17500,
            RAIKOU: 25000,
            ENTEI: 27000,
            SUICUNE: 22000,
            LATIOS: 23000,
            LATIAS: 25000,
            LUGIA: 18000,
            HO_OH: 25000,
            REGICE: 20000,
            REGIROCK: 20000,
            REGISTEEL: 18000,
            UXIE: 17000,
            MESPRIT: 19000,
            AZELF: 22000,
            DIALGA: 17000,
            PALKIA: 18000,
            REGIDRAGO: 40000,
        };

        const t6gmaxHP: Record<string, number> = {
            VENUSAUR_GIGANTAMAX: 90000,
            CHARIZARD_GIGANTAMAX: 70000,
            BLASTOISE_GIGANTAMAX: 75000,
            GENGAR_GIGANTAMAX: 70000,
            TOXTRICITY_GIGANTAMAX: 100000,
            TOXTRICITY_LOW_KEY_GIGANTAMAX: 100000,
            TOXTRICITY_AMPED_GIGANTAMAX: 100000,
            LAPRAS_GIGANTAMAX: 80000,
            KINGLER_GIGANTAMAX: 100000,
            SNORLAX_GIGANTAMAX: 135000,
            MACHAMP_GIGANTAMAX: 100000,
            RILLABOOM_GIGANTAMAX: 120000,
            INTELEON_GIGANTAMAX: 100000,
            CINDERACE_GIGANTAMAX: 80000,
            BUTTERFREE_GIGANTAMAX: 100000,
            GARBODOR_GIGANTAMAX: 100000,
            GRIMMSNARL_GIGANTAMAX: 70000,
            ETERNATUS_ETERNAMAX_FORM: 60000,
            MEOWTH_GIGANTAMAX: 80000,
            PIKACHU_GIGANTAMAX: 80000,
            DURALUDON_GIGANTAMAX: 50000,
        };

        if (raidMode === "raid-t5-dmax") {
            if (pokemonId in t5dmaxHP) {
                return t5dmaxHP[pokemonId];
            } else {
                return this.RAID_BOSS_HP[raidMode] * (hasWeakness ? 1.6 : 1);
            }
        } else if (raidMode === "raid-t6-gmax") {
            if (pokemonId in t6gmaxHP) {
                return t6gmaxHP[pokemonId];
            } else {
                return this.RAID_BOSS_HP[raidMode] * (hasWeakness ? 1.6 : 1);
            }
        } else {
            return this.RAID_BOSS_HP[raidMode];
        }
      }

      /**
       * 
       * @param attack Effective Attack Stat of a Pokémon
       * @param defense Effective Defense Stat of a Pokémon
       * @param stamina Effective Stamina Stat of a Pokémon
       * @returns PC of a Pokémon
       */
      static getPCs(attack: number, defense: number, stamina: number) {
          return Math.max(10, Math.floor((Math.sqrt(stamina) * attack * Math.sqrt(defense)) / 10));
      }
      
      static getRawPCs(attack: number, defense: number, stamina: number) {
        return Math.max(10, Math.floor((Math.sqrt(this.getEffectiveStamina(stamina, 0, 100)) * this.getEffectiveAttack(attack, 15, 100) * Math.sqrt(this.getEffectiveDefense(defense, 15, 100))) / 10));
      }

      static BladeBoost(raidMode: string, useDefaultRaidSettings = false) {
        const customBoost = useDefaultRaidSettings ? null : localStorage.getItem("customBladeBoostAmount");
        if (raidMode.endsWith("dmax") || raidMode.endsWith("gmax") || raidMode.endsWith("gmax-standard")) {
          return customBoost ? 1+(parseFloat(customBoost)/2) : 1.05;
        } else {
          return customBoost ? 1+(parseFloat(customBoost)) : 1.1;
        }
      }

      static BashBoost(raidMode: string, useDefaultRaidSettings = false) {
        const customBoost = useDefaultRaidSettings ? null : localStorage.getItem("customBladeBoostAmount");
        if (raidMode.endsWith("dmax") || raidMode.endsWith("gmax") || raidMode.endsWith("gmax-standard")) {
          return customBoost ? 1+(parseFloat(customBoost)/2) : 1.05;
        } else {
          return customBoost ? 1+(parseFloat(customBoost)) : 1.1;
        }
      }

      static DynamicBoost(raidMode: any): any {
        return 1.15;
    }
    // This is a function exclusively used for the the moves.
     static GetDuggoAttackBoost(useDefaultRaidSettings = false) {
        if (useDefaultRaidSettings) {
          return 1;
        }

        const canBenefitFromBoost = localStorage.getItem("customBladeBoostAffectsMoves") === "true";
        if (!canBenefitFromBoost) {
          return 1;
        }
        const customBoost = localStorage.getItem("customBladeBoostAmount");
        if (customBoost && parseFloat(customBoost) > 0) {
          switch (customBoost) {
            case "0.3":
              return 1.05;
            case "0.4":
              return 1.1;
            case "0.5":
              return 1.15;
            default:
              return 1;
          }
        } else {
          return 1;
        }
      }

      static getAdventureEffectBonus(raidMode: string, effect: string) {
        if (effect === "none") {
          return 1;
        } else if (effect === "blade") {
          return this.BladeBoost(raidMode);
        } else if (effect === "bash") {
          return this.BashBoost(raidMode);
        } else if (effect === "cannon") {
          return 1; // Handled elsewhere
        } else {
          return 1;
        }
      }

      static tryParseCustomPokemonList(): string[] {
        const customListString = localStorage.getItem("customPokemonToRankings");
        if (customListString) {
          //console.log(customListString.split(" ").map(name => name.trim().toUpperCase()))
          return customListString.split(" ").map(name => name.trim().toUpperCase());
        } else {
          return [];
        }
      }
}