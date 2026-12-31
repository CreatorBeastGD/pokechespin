import { onThisSite } from "./site";


export class EventData {

    static EventList() {
        return [
            "darkrai-solo-raid",
            "metagross-solo-raid-1",
            "sra-weekly-puzzle-1",
            "terrakion-solo-raid-1",
            "sra-weekly-puzzle-2",
            "hooh-solo-raid-1",
            "skarmory-solo-raid-1",
            "landorus-t-solo-raid-1",
            "pokechespin-anniversary-raid"
        ];
    }

    static EventDifficulty(eventRef: string) {
        switch (eventRef) {
            case "darkrai-solo-raid":
                return "5";
            case "metagross-solo-raid-1":
                return "4";
            case "sra-weekly-puzzle-1":
                return "5.5";
            case "sra-weekly-puzzle-2":
                return "5.5";
            case "terrakion-solo-raid-1":
                return "5";
            case "hooh-solo-raid-1":
                return "6";
            case "skarmory-solo-raid-1":
                return "4";
            case "landorus-t-solo-raid-1":
                return "4";
            case "pokechespin-anniversary-raid":
                return "5";
            default:
                return "1";
        }
    }

    static EventRefText(eventRef: string) {
      const [title, code, link] = EventData.eventRefText(eventRef);
      return [title, code, link && onThisSite(link)];
    }

    private static eventRefText(eventRef: string) {
      switch (eventRef) {
        case "darkrai-solo-raid":
          return ["Darkrai Solo Raid Challenge!","darkrai-solo-raid", "https://pokechespin.net/player?attacker1=MEWTWO_MEGA_X&attacker_bonuses1=WINDY%2Cfalse%2Cfalse%2C0&attacker_stats1=52%2C12%2C14%2C13&defender=DARKRAI&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&raid_mode=raid-t5&can_dodge=false&pokemon_team_number=6&relobby_time=8&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=6&attacker_mega_level1=4&defender_stats=50%2C15%2C15%2C15&attacker_cinematic_attack1_2=ICE_BEAM&attacker_stats2=50%2C14%2C12%2C12&attacker_bonuses2=WINDY%2Cfalse%2Cfalse%2C0&attacker_mega_level2=3&attacker2=KYUREM_BLACK_FORM&attacker_stats3=44%2C15%2C15%2C15&attacker_bonuses3=WINDY%2Cfalse%2Cfalse%2C0&attacker_mega_level3=1&attacker3=KYUREM_BLACK_FORM&attacker_stats4=50%2C15%2C15%2C15&attacker_bonuses4=WINDY%2Cfalse%2Cfalse%2C0&attacker_mega_level4=1&attacker4=KYUREM_BLACK_FORM&attacker_stats5=40%2C15%2C15%2C15&attacker_bonuses5=WINDY%2Cfalse%2Cfalse%2C0&attacker_mega_level5=1&attacker5=KELDEO_RESOLUTE_FORM&attacker_mega_level6=1&adv_effect=none&weather=CLOUDY&attacker_fast_attack1=COUNTER_FAST&attacker_cinematic_attack1=DYNAMIC_PUNCH_PLUS_4&attacker_fast_attack2=DRAGON_TAIL_FAST&attacker_cinematic_attack2=FREEZE_SHOCK&attacker_fast_attack3=DRAGON_TAIL_FAST&attacker_cinematic_attack3=FREEZE_SHOCK&attacker_fast_attack4=DRAGON_TAIL_FAST&attacker_cinematic_attack4=FREEZE_SHOCK&attacker_fast_attack5=LOW_KICK_FAST&attacker_cinematic_attack5=SECRET_SWORD&attacker_stats6=38%2C12%2C11%2C15&attacker_bonuses6=WINDY%2Cfalse%2Cfalse%2C0&attacker6=KELDEO_RESOLUTE_FORM&attacker_fast_attack6=LOW_KICK_FAST&attacker_cinematic_attack6=SECRET_SWORD&defender_fast_attack=SNARL_FAST&defender_cinematic_attack=FOCUS_BLAST&ref=darkrai-solo-raid"];
        case "metagross-solo-raid-1":
            return ["Metagross: Lost in Rotation", "metagross-solo-raid-1", "https://pokechespin.net/player?can_dodge=false&pokemon_team_number=6&relobby_time=8&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=6&attacker_bonuses1=EXTREME%2Cfalse%2Cfalse%2C0&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level1=1&attacker_stats1=50%2C15%2C15%2C15&defender_stats=50%2C15%2C15%2C15&attacker1=GROUDON_PRIMAL&attacker_fast_attack1=MUD_SHOT_FAST&attacker_cinematic_attack1=PRECIPICE_BLADES&attacker_cinematic_attack1_2=FIRE_PUNCH&attacker_stats6=29%2C14%2C11%2C14&attacker_bonuses6=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level6=1&attacker_stats2=50%2C15%2C14%2C15&attacker_bonuses2=EXTREME%2Ctrue%2Cfalse%2C0&attacker_mega_level2=1&attacker2=GROUDON_SHADOW_FORM&attacker_stats3=50%2C15%2C15%2C14&attacker_bonuses3=EXTREME%2Ctrue%2Cfalse%2C0&attacker_mega_level3=1&attacker_fast_attack2=MUD_SHOT_FAST&attacker_cinematic_attack2=PRECIPICE_BLADES&attacker_fast_attack3=MUD_SHOT_FAST&attacker_cinematic_attack3=PRECIPICE_BLADES&attacker3=GROUDON_SHADOW_FORM&attacker_stats4=50%2C15%2C8%2C14&attacker_bonuses4=EXTREME%2Ctrue%2Cfalse%2C0&attacker_mega_level4=1&attacker_fast_attack4=MUD_SHOT_FAST&attacker_cinematic_attack4=PRECIPICE_BLADES&attacker4=GROUDON_SHADOW_FORM&attacker_stats5=50%2C15%2C1%2C13&attacker_bonuses5=EXTREME%2Ctrue%2Cfalse%2C0&attacker_mega_level5=1&attacker5=GROUDON_SHADOW_FORM&attacker6=BIDOOF&attacker_fast_attack6=TACKLE_FAST&attacker_cinematic_attack6=GRASS_KNOT&attacker_fast_attack5=MUD_SHOT_FAST&attacker_cinematic_attack5=PRECIPICE_BLADES&defender=METAGROSS_MEGA&raid_mode=raid-mega&defender_fast_attack=BULLET_PUNCH_FAST&defender_cinematic_attack=EARTHQUAKE&weather=SUNNY&adv_effect=blade&ref=metagross-solo-raid-1"];
        case "sra-weekly-puzzle-1":
            return ["Weekly Puzzle #1 - By DarKnight", "sra-weekly-puzzle-1", "https://pokechespin.net/player?can_dodge=false&pokemon_team_number=6&relobby_time=8&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=6&attacker_bonuses1=SUNNY%2Ctrue%2Cfalse%2C0&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level1=1&attacker_stats1=50%2C15%2C15%2C15&defender_stats=50%2C15%2C15%2C15&attacker1=RHYDON_SHADOW_FORM&attacker_stats2=50%2C15%2C15%2C15&attacker_bonuses2=SUNNY%2Ctrue%2Cfalse%2C0&attacker_mega_level2=1&attacker2=KYOGRE_SHADOW_FORM&attacker_stats3=50%2C15%2C15%2C15&attacker_bonuses3=SUNNY%2Cfalse%2Cfalse%2C0&attacker_mega_level3=1&attacker_stats4=50%2C15%2C15%2C15&attacker_bonuses4=SUNNY%2Ctrue%2Cfalse%2C0&attacker_mega_level4=1&attacker3=CHARIZARD_MEGA_Y&attacker4=SWAMPERT_SHADOW_FORM&attacker_stats5=50%2C15%2C15%2C15&attacker_bonuses5=SUNNY%2Cfalse%2Cfalse%2C0&attacker_mega_level5=1&attacker5=REGIGIGAS&attacker_stats6=51%2C15%2C15%2C15&attacker_bonuses6=SUNNY%2Ctrue%2Cfalse%2C0&attacker_mega_level6=1&attacker6=WALREIN_SHADOW_FORM&defender=REGIELEKI&raid_mode=raid-t5&weather=SUNNY&adv_effect=blade&attacker_fast_attack2=WATERFALL_FAST&attacker_cinematic_attack2=ORIGIN_PULSE&attacker_fast_attack3=FIRE_SPIN_FAST&attacker_cinematic_attack3=BLAST_BURN&attacker_fast_attack4=MUD_SHOT_FAST&attacker_cinematic_attack4=EARTHQUAKE&attacker_fast_attack5=ZEN_HEADBUTT_FAST&attacker_cinematic_attack5=CRUSH_GRIP&attacker_fast_attack6=WATERFALL_FAST&attacker_cinematic_attack6=EARTHQUAKE&attacker_fast_attack1=MUD_SLAP_FAST&attacker_cinematic_attack1=EARTHQUAKE&defender_fast_attack=LOCK_ON_FAST&defender_cinematic_attack=ZAP_CANNON&ref=sra-weekly-puzzle-1"];
        case "terrakion-solo-raid-1":
            return ["Swords of Justice: Rock","terrakion-solo-raid-1", "https://pokechespin.net/player?can_dodge=false&pokemon_team_number=6&relobby_time=7&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=6&attacker_bonuses1=SUNNY%2Cfalse%2Cfalse%2C0&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level1=1&attacker_stats1=50%2C15%2C13%2C13&defender_stats=50%2C15%2C15%2C15&attacker1=MEWTWO_MEGA_Y&defender=TERRAKION&weather=SUNNY&adv_effect=blade&raid_mode=raid-t5&attacker_stats2=50%2C15%2C15%2C15&attacker_bonuses2=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level2=1&attacker2=NECROZMA_DUSK_MANE_FORM&attacker_fast_attack2=PSYCHO_CUT_FAST&attacker_cinematic_attack2=SUNSTEEL_STRIKE&attacker_stats3=50%2C15%2C15%2C15&attacker_bonuses3=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level3=1&attacker3=ZACIAN_CROWNED_SWORD_FORM&attacker_fast_attack3=METAL_CLAW_FAST&attacker_cinematic_attack3=BEHEMOTH_BLADE&attacker_stats4=50%2C15%2C15%2C13&attacker_bonuses4=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level4=1&attacker_fast_attack4=METAL_CLAW_FAST&attacker_cinematic_attack4=BEHEMOTH_BLADE&attacker4=ZACIAN_CROWNED_SWORD_FORM&attacker_stats5=50%2C14%2C15%2C14&attacker_bonuses5=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level5=1&attacker_fast_attack5=METAL_CLAW_FAST&attacker_cinematic_attack5=BEHEMOTH_BLADE&attacker5=ZACIAN_CROWNED_SWORD_FORM&attacker_stats6=42.5%2C15%2C12%2C15&attacker_bonuses6=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level6=1&attacker_fast_attack6=METAL_CLAW_FAST&attacker_cinematic_attack6=BEHEMOTH_BLADE&attacker6=ZACIAN_CROWNED_SWORD_FORM&attacker_fast_attack1=PSYCHO_CUT_FAST&attacker_cinematic_attack1=PSYSTRIKE&defender_fast_attack=DOUBLE_KICK_FAST&defender_cinematic_attack=EARTHQUAKE&ref=terrakion-solo-raid-1"];    
        case "sra-weekly-puzzle-2":
            return ["Weekly Puzzle #2 - By DarKnight", "sra-weekly-puzzle-2", "https://pokechespin.net/player?can_dodge=false&pokemon_team_number=6&relobby_time=8&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=2&attacker_bonuses1=EXTREME%2Cfalse%2Cfalse%2C0&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level1=1&attacker_stats1=53%2C15%2C15%2C15&defender_stats=50%2C15%2C15%2C15&attacker1=MEWTWO_MEGA_X&defender=LANDORUS_THERIAN_FORM&weather=EXTREME&adv_effect=blade&raid_mode=raid-t5&attacker_mega_level2=1&attacker_mega_level3=1&attacker_mega_level4=1&attacker_mega_level5=1&attacker_mega_level6=1&attacker_stats2=50%2C15%2C15%2C15&attacker_bonuses2=EXTREME%2Cfalse%2Cfalse%2C0&attacker2=CETITAN&attacker_fast_attack2=ICE_SHARD_FAST&attacker_cinematic_attack2=AVALANCHE&attacker_fast_attack1=PSYCHO_CUT_FAST&attacker_cinematic_attack1=ICE_BEAM&defender_fast_attack=MUD_SHOT_FAST&defender_cinematic_attack=SUPER_POWER&ref=sra-weekly-puzzle-2"];
        case "hooh-solo-raid-1":
            return ["Rainbow Feathers of Hope", "hooh-solo-raid-1", "https://pokechespin.net/player?can_dodge=false&pokemon_team_number=6&relobby_time=6&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=6&attacker_bonuses1=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level1=1&attacker_stats1=50%2C15%2C6%2C10&defender_stats=50%2C15%2C15%2C15&attacker1=RAMPARDOS_SHADOW_FORM&attacker_stats2=50%2C15%2C12%2C6&attacker_bonuses2=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_mega_level2=1&attacker2=RAMPARDOS_SHADOW_FORM&attacker_stats3=50%2C15%2C11%2C4&attacker_bonuses3=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_mega_level3=1&attacker3=TYRANTRUM_SHADOW_FORM&attacker_stats4=50%2C14%2C10%2C9&attacker_bonuses4=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_mega_level4=1&attacker4=TYRANTRUM_SHADOW_FORM&attacker_stats5=40%2C13%2C10%2C4&attacker_bonuses5=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_mega_level5=1&attacker5=TYRANTRUM_SHADOW_FORM&attacker_stats6=40%2C11%2C6%2C15&attacker_bonuses6=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_mega_level6=1&attacker6=TYRANTRUM_SHADOW_FORM&defender=HO_OH&defender_fast_attack=EXTRASENSORY_FAST&defender_cinematic_attack=SOLAR_BEAM&weather=PARTLY_CLOUDY&raid_mode=raid-t5&attacker_fast_attack6=ROCK_THROW_FAST&attacker_cinematic_attack6=METEOR_BEAM&attacker_fast_attack5=ROCK_THROW_FAST&attacker_cinematic_attack5=METEOR_BEAM&attacker_fast_attack4=ROCK_THROW_FAST&attacker_cinematic_attack4=METEOR_BEAM&attacker_fast_attack3=ROCK_THROW_FAST&attacker_cinematic_attack3=METEOR_BEAM&attacker_fast_attack2=SMACK_DOWN_FAST&attacker_cinematic_attack2=ROCK_SLIDE&attacker_fast_attack1=SMACK_DOWN_FAST&attacker_cinematic_attack1=ROCK_SLIDE&ref=hooh-solo-raid-1"];
        case "skarmory-solo-raid-1":
            return ["Supersonic Wings of Steel", "skarmory-solo-raid-1", "https://pokechespin.net/player?can_dodge=false&pokemon_team_number=6&relobby_time=8&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=6&attacker_bonuses1=EXTREME%2Ctrue%2Cfalse%2C0&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level1=1&attacker_stats1=50%2C14%2C9%2C10&defender_stats=50%2C15%2C15%2C15&attacker1=RESHIRAM_SHADOW_FORM&attacker_fast_attack1=FIRE_FANG_FAST&attacker_cinematic_attack1=FUSION_FLARE&attacker_stats2=50%2C15%2C1%2C3&attacker_bonuses2=EXTREME%2Ctrue%2Cfalse%2C0&attacker_mega_level2=1&attacker2=RESHIRAM_SHADOW_FORM&attacker_fast_attack2=FIRE_FANG_FAST&attacker_cinematic_attack2=FUSION_FLARE&attacker_stats3=50%2C15%2C12%2C15&attacker_bonuses3=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level3=1&attacker3=REGIELEKI&attacker_stats4=50%2C15%2C14%2C15&attacker_bonuses4=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level4=1&attacker4=REGIELEKI&attacker_stats5=50%2C15%2C14%2C15&attacker_bonuses5=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level5=1&attacker5=REGIELEKI&attacker_fast_attack3=LOCK_ON_FAST&attacker_cinematic_attack3=THUNDER_CAGE&attacker_fast_attack4=LOCK_ON_FAST&attacker_cinematic_attack4=THUNDER_CAGE&attacker_fast_attack5=LOCK_ON_FAST&attacker_cinematic_attack5=THUNDER_CAGE&attacker_stats6=50%2C15%2C14%2C14&attacker_bonuses6=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level6=1&attacker_fast_attack6=LOCK_ON_FAST&attacker_cinematic_attack6=THUNDER_CAGE&attacker6=REGIELEKI&defender=SKARMORY_MEGA&defender_fast_attack=AIR_SLASH_FAST&defender_cinematic_attack=FLASH_CANNON&raid_mode=raid-mega&ref=skarmory-solo-raid-1"];
        case "landorus-t-solo-raid-1":
            return ["Sacred Beast of Lands ", "landorus-t-solo-raid-1", "https://pokechespin.net/player?can_dodge=false&pokemon_team_number=6&relobby_time=7&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=6&attacker_bonuses1=PARTLY_CLOUDY%2Cfalse%2Cfalse%2C0&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level1=1&attacker_stats1=50%2C15%2C15%2C15&defender_stats=50%2C15%2C15%2C15&attacker1=KYUREM_WHITE_FORM&attacker_mega_level2=1&attacker_mega_level3=1&attacker_mega_level4=1&attacker_mega_level5=1&attacker_mega_level6=1&defender=LANDORUS_THERIAN_FORM&weather=EXTREME&raid_mode=raid-t5&defender_fast_attack=MUD_SHOT_FAST&defender_cinematic_attack=SUPER_POWER&attacker_stats2=50%2C15%2C12%2C14&attacker_bonuses2=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker2=MAMOSWINE_SHADOW_FORM&attacker_fast_attack1=ICE_FANG_FAST&attacker_cinematic_attack1=ICE_BURN&attacker_fast_attack2=POWDER_SNOW_FAST&attacker_cinematic_attack2=AVALANCHE&attacker_stats3=50%2C15%2C9%2C15&attacker_bonuses3=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_fast_attack3=POWDER_SNOW_FAST&attacker_cinematic_attack3=AVALANCHE&attacker3=MAMOSWINE_SHADOW_FORM&attacker_stats4=50%2C15%2C11%2C9&attacker_bonuses4=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_fast_attack4=POWDER_SNOW_FAST&attacker_cinematic_attack4=AVALANCHE&attacker4=MAMOSWINE_SHADOW_FORM&attacker_stats5=50%2C15%2C8%2C11&attacker_bonuses5=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_fast_attack5=POWDER_SNOW_FAST&attacker_cinematic_attack5=AVALANCHE&attacker5=MAMOSWINE_SHADOW_FORM&attacker_stats6=50%2C15%2C10%2C5&attacker_bonuses6=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker_fast_attack6=POWDER_SNOW_FAST&attacker_cinematic_attack6=AVALANCHE&attacker6=MAMOSWINE_SHADOW_FORM&ref=landorus-t-solo-raid-1"];
        case "pokechespin-anniversary-raid":
            return ["PokéChespin 2nd Anniversary", "pokechespin-anniversary-raid", "https://pokechespin.net/player?can_dodge=false&pokemon_team_number=6&relobby_time=6&teams_number=1&party_power=false&energy_resolve_bug=false&num_pokemon=6&attacker_bonuses1=PARTLY_CLOUDY%2Cfalse%2Cfalse%2C0&defender_bonuses=EXTREME%2Cfalse%2Cfalse%2C0&attacker_mega_level1=1&attacker_stats1=27%2C15%2C15%2C15&defender_stats=50%2C15%2C15%2C15&attacker_mega_level2=4&defender=CHESNAUGHT_MEGA&raid_mode=raid-mega&weather=PARTLY_CLOUDY&adv_effect=none&attacker_mega_level3=1&attacker_mega_level4=1&attacker_mega_level5=1&attacker_mega_level6=1&attacker1=RAYQUAZA&defender_fast_attack=VINE_WHIP_FAST&defender_cinematic_attack=SUPER_POWER&attacker_stats2=35%2C15%2C0%2C0&attacker_bonuses2=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker2=STARAPTOR_SHADOW_FORM&attacker_stats3=50%2C15%2C15%2C15&attacker_bonuses3=PARTLY_CLOUDY%2Cfalse%2Cfalse%2C0&attacker3=KYUREM_BLACK_FORM&attacker_stats4=50%2C15%2C7%2C15&attacker_bonuses4=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker4=ALAKAZAM_SHADOW_FORM&attacker_stats5=49%2C15%2C0%2C15&attacker_bonuses5=PARTLY_CLOUDY%2Cfalse%2Cfalse%2C0&attacker5=REGIGIGAS&attacker_stats6=26%2C15%2C3%2C15&attacker_bonuses6=PARTLY_CLOUDY%2Ctrue%2Cfalse%2C0&attacker6=TOUCANNON_SHADOW_FORM&attacker_fast_attack2=SAND_ATTACK_FAST&attacker_cinematic_attack2=FLY&attacker_fast_attack3=DRAGON_TAIL_FAST&attacker_cinematic_attack3=FREEZE_SHOCK&attacker_fast_attack4=CONFUSION_FAST&attacker_cinematic_attack4=PSYCHIC&attacker_fast_attack5=ZEN_HEADBUTT_FAST&attacker_cinematic_attack5=CRUSH_GRIP&attacker_fast_attack6=ROCK_SMASH_FAST&attacker_cinematic_attack6=BEAK_BLAST&attacker_fast_attack1=AIR_SLASH_FAST&attacker_cinematic_attack1=DRAGON_ASCENT&ref=pokechespin-anniversary-raid"];
        default:
            return ["Unknown Event", ""];
      }
    }

    static EventRefDateStart(eventRef: string) {
        switch (eventRef) {
            case "darkrai-solo-raid":
                return new Date("2026-11-23T23:59:59Z");
            case "metagross-solo-raid-1":
                return new Date("2026-11-30T23:59:59Z");
            case "sra-weekly-puzzle-1":
                return new Date("2026-12-01T23:59:59Z");
            case "terrakion-solo-raid-1":
                return new Date("2026-12-07T23:59:59Z");
            case "sra-weekly-puzzle-2":
                return new Date("2026-12-08T23:59:59Z");
            case "hooh-solo-raid-1":
                return new Date("2026-12-15T23:59:59Z");
            case "skarmory-solo-raid-1":
                return new Date("2026-12-22T23:59:59Z");
            case "landorus-t-solo-raid-1":
                return new Date("2026-12-29T23:59:59Z");
            case "pokechespin-anniversary-raid":
                return new Date("2026-12-30T23:59:59Z");
            default:
                return new Date("1970-01-01T00:00:00Z");
        }
    }

    static EventRefDateLimit(eventRef: string) {
        switch (eventRef) {
            case "darkrai-solo-raid":
                return new Date("2026-11-30T23:59:59Z");
            case "metagross-solo-raid-1":
                return new Date("2026-12-07T23:59:59Z");
            case "sra-weekly-puzzle-1":
                return new Date("2026-12-08T23:59:59Z");
            case "sra-weekly-puzzle-2":
                return new Date("2026-12-15T23:59:59Z");
            case "terrakion-solo-raid-1":
                return new Date("2026-12-15T23:59:59Z");
            case "hooh-solo-raid-1":
                return new Date("2026-12-22T23:59:59Z");
            case "skarmory-solo-raid-1":
                return new Date("2026-12-29T23:59:59Z");
            case "landorus-t-solo-raid-1":
                return new Date("2027-01-05T23:59:59Z");
            case "pokechespin-anniversary-raid":
                return new Date("2027-01-31T23:59:59Z");
            default:
                return new Date("1970-01-01T00:00:00Z");
        }
    }

    static EventRefOriginalContent(eventRef: string) {
        switch (eventRef) {
            case "darkrai-solo-raid":
                return ["CreatorBeastGD", "https://youtu.be/_lKL2GuTOeI"];
            case "metagross-solo-raid-1":
                return ["SpiritedBloom", "https://www.youtube.com/watch?v=g9LNDJ8VsjM"];
            case "sra-weekly-puzzle-1":
                return ["",""];
            case "sra-weekly-puzzle-2":
                return ["",""];            
            case "terrakion-solo-raid-1":
                return ["TheJayLife","https://www.youtube.com/watch?v=dvfu3hOlgKY"];
            case "hooh-solo-raid-1":
                return ["xRage","https://www.youtube.com/watch?v=FUH7y4R74nE"];
            case "skarmory-solo-raid-1":
                return ["SpiritedBloom","https://www.youtube.com/watch?v=KoW-sdSHxNg"];
            case "landorus-t-solo-raid-1":
                return ["xRage","https://www.youtube.com/watch?v=KLfqh-96xoc"];
            case "pokechespin-anniversary-raid":
                return ["",""];
            default:
                return ["", ""];
        }
    }

    static eventSprites(eventRef: string) {
        switch (eventRef) {
            case "pokechespin-anniversary-raid":
                return ["https://static.pokebattler.com/assets/pokemon/256/pm/pm652.fMEGA.s.icon.png"];
            case "sra-weekly-puzzle-2":
                return ["https://static.pokebattler.com/assets/pokemon/256/pm/pm645.fTHERIAN.icon.png"]; 
            case "sra-weekly-puzzle-1":
                return ["https://static.pokebattler.com/assets/pokemon/256/pm/pm894.icon.png"]; 
            case "landorus-t-solo-raid-1":
                return ["https://static.pokebattler.com/assets/pokemon/256/pm/pm645.fTHERIAN.icon.png"];    
            case "darkrai-solo-raid":
                return ["https://static.pokebattler.com/assets/pokemon/256/pokemon_icon_491_00.png"];
            case "metagross-solo-raid-1":
                return ["https://static.pokebattler.com/assets/pokemon/256/pm/pm376.fMEGA.s.icon.png"];
            case "terrakion-solo-raid-1":
                return ["https://static.pokebattler.com/assets/pokemon/256/pokemon_icon_639_00.png"];
            case "hooh-solo-raid-1":
                return ["https://static.pokebattler.com/assets/pokemon/256/pokemon_icon_250_00.png"];
            case "skarmory-solo-raid-1":
                return ["https://static.pokebattler.com/assets/pokemon/256/pm/pm227.fMEGA.icon.png"];
            default:
                return [];
        }
    }

    static EventRefBgColor(eventRef: string) {
        switch (eventRef) {
            case "darkrai-solo-raid":
                return ["bg-gray-800", "text-white", "text-slate-400", "text-red-500"];
            case "metagross-solo-raid-1":
                return ["bg-sky-800", "text-psychic", "text-white", "text-red-300"];
            case "sra-weekly-puzzle-1":
                return ["bg-white border border-yellow-500 border-4", "text-black", "text-black", "text-red-600"];
            case "sra-weekly-puzzle-2":
                return ["bg-white border border-yellow-500 border-4", "text-black", "text-black", "text-red-600"];
            case "terrakion-solo-raid-1":
                return ["bg-orange-800", "text-rock", "text-white", "text-fighting"];
            case "hooh-solo-raid-1":
                return ["bg-red-800 border-2 border-green-400", "text-red-300", "text-white", "text-red-300"];
            case "skarmory-solo-raid-1":
                return ["bg-gray-800 border-2 border-yellow-300", "text-steel", "text-white", "text-gray-300"];
            case "landorus-t-solo-raid-1":
                return ["bg-orange-900 border-2 border-gray-400", "text-white", "text-white", "text-green-300"];
            case "pokechespin-anniversary-raid":
                return ["bg-gradient-to-r from-pink-700 to-green-700 border-2 border-pink-400", "font-bold text-white", "text-white", "text-pink-300"];
            default:
                return ["bg-gray-800", "text-white", "text-slate-400", "text-red-300"];
        }
    }
}