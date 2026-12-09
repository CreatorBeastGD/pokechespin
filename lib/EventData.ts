

export class EventData {

    static EventList() {
        return [
            "darkrai-solo-raid",
            "metagross-solo-raid-1",
            "sra-weekly-puzzle-1",
            "terrakion-solo-raid-1",
            "sra-weekly-puzzle-2",
        ];
    }

    static EventRefText(eventRef: string) {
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
            default:
                return ["", ""];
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
            default:
                return ["bg-gray-800", "text-white", "text-slate-400", "text-red-300"];
        }
    }
}