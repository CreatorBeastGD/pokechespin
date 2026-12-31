
import nextConfig from "../next.config";
import { Calculator } from "./calculations";
import { GameStatus } from "../src/components/GameStatus";
import { RaidStatus } from "@/components/RaidStatus";
import { PBPokemonData } from "@/components/PokemonData";
import { readBox } from "./pokebox/box";

const API = (nextConfig as any).API_URL;
const API_PB = (nextConfig as any).API_PB_URL;

export class PoGoAPI {
    

    static updateSearchParams(
        update: ((params: URLSearchParams) => void) | URLSearchParams,
        pathname: string = window.location.pathname
    ) {
        const params = update instanceof URLSearchParams
            ? update
            : new URLSearchParams(window.location.search);

        if (typeof update === "function") {
            update(params);
        }

        const query = params.toString();
        const nextUrl = `${pathname}${query ? `?${query}` : ""}${window.location.hash}`;
        window.history.replaceState({}, "", nextUrl);
    }
    
    
    static getVersion() {
        return "1.51";
    }

    static async getAllPokemon() {
        const response = await fetch(API + "pokedex.json", {
        });
        return await response.json();
    }
    
    static async getTypes() {
        const response = await fetch(API + "types.json");
        return await response.json();
    }

    static async getAllPokemonFromPokeboxPB(id: string) {
        // The page waits for this: without an answer in time it goes on without a Pokebox.
        return readBox(id, { signal: AbortSignal.timeout(10_000) }).catch((error): any[] => {
            console.warn("No Pokebox:", error);
            return [];
        });
    }

    /** A Pokémon with a species or move this site does not know yet cannot be ranked. */
    private static canRank(pokemon: PBPokemonData, pokemonList: any, allMoves: any): boolean {
        return pokemon.isDynamax
            && this.getPokemonPBByID(pokemon.pokemonId, pokemonList).length > 0
            && Boolean(pokemon.fastAttackId && this.getMovePBByID(pokemon.fastAttackId, allMoves).moveId);
    }

    static async getAllPokemonPB() {
        const response = await fetch(API_PB + "pokemon");
        return (await response.json()).pokemon.concat([
            {
                "pokemonId": "BAXCALIBUR_SHADOW_FORM",
                "type": "POKEMON_TYPE_DRAGON",
                "type2": "POKEMON_TYPE_ICE",
                "stats": {
                    "baseStamina": 229,
                    "baseAttack": 254,
                    "baseDefense": 168
                },
                "quickMoves": [
                    "DRAGON_BREATH_FAST",
                    "ICE_FANG_FAST"
                ],
                "cinematicMoves": [
                    "BLIZZARD",
                    "DRAGON_CLAW",
                    "ICY_WIND",
                    "AVALANCHE",
                    "OUTRAGE",
                    "GLAIVE_RUSH"
                ],
                "eliteCinematicMove": ["GLAIVE_RUSH"],
                "parentPokemonId": "ARCTIBAX",
                "familyId": "FAMILY_FRIGIBAX",
                "pokedex": {
                    "pokemonId": "BAXCALIBUR",
                    "pokemonNum": 998
                },
            },{
                "pokemonId": "BAXCALIBUR_3_PERCENT_MEGA",
                "type": "POKEMON_TYPE_DRAGON",
                "type2": "POKEMON_TYPE_ICE",
                "stats": {
                    "baseStamina": 243,
                    "baseAttack": 331,
                    "baseDefense": 221
                },
                "quickMoves": [
                    "DRAGON_BREATH_FAST",
                    "ICE_FANG_FAST"
                ],
                "cinematicMoves": [
                    "BLIZZARD",
                    "DRAGON_CLAW",
                    "ICY_WIND",
                    "AVALANCHE",
                    "OUTRAGE",
                    "GLAIVE_RUSH"
                ],
                "eliteCinematicMove": ["GLAIVE_RUSH"],
                "parentPokemonId": "ARCTIBAX",
                "familyId": "FAMILY_FRIGIBAX",
                "pokedex": {
                    "pokemonId": "BAXCALIBUR",
                    "pokemonNum": 998
                },
            }]
        );
    }

    static getAllPokemonPB_ID(pokemonList: any, onlyBaseForms: boolean = true) {
        const excludedList = [
            "ZAMAZENTA_GIGANTAMAX", "ZAMAZENTA_CROWNED_SHIELD_GIGANTAMAX", "ZACIAN_GIGANTAMAX", "ZACIAN_CROWNED_SWORD_GIGANTAMAX", "URSHIFU", "URSHIFU_GIGANTAMAX", "TORNADUS", "THUNDURUS", "LANDORUS", "ENAMORUS", "TOXTRICITY_LOW_KEY_GIGANTAMAX","TOXTRICITY_AMPED_GIGANTAMAX", "ETERNATUS_ETERNAMAX_FORM", "EEVEE_GOFEST_2024_MTIARA_FORM", "EEVEE_GOFEST_2024_STIARA_FORM", "ESPEON_GOFEST_2024_SSCARF_FORM", "UMBREON_GOFEST_2024_MSCARF_FORM", "SNORLAX_WILDAREA_2024_FORM", "FALINKS_GOFEST_2025_TRAIN_CONDUCTOR_FORM", "GIMMIGHOUL_COIN_A1_FORM", "PSYDUCK_SWIM_2025_FORM", "BEWEAR_WILDAREA_2025_FORM", "SINISTCHA_UNREMARKABLE_FORM", "SINISTCHA_MASTERPIECE_FORM", "POLTCHAGEIST_COUNTERFEIT_FORM", "POLTCHAGEIST_ARTISAN_FORM", "SUDOWOODO_WINTER_2025_FORM", "CHARJABUG_WINTER_2025_FORM", "VIKAVOLT_WINTER_2025_FORM", "DITTO_SPRING_2026_A_FORM", "DITTO_SPRING_2026_B_FORM", "TATSUGIRI_CURLY_FORM", "TATSUGIRI_DROOPY_FORM", "TATSUGIRI_STRETCHY_FORM", "DUDUNSPARCE_TWO_FORM", "DUDUNSPARCE_THREE_FORM", "KORAIDON_APEX_FORM", "MIRAIDON_ULTIMATE_FORM", "AERODACTYL_SUMMER_2023_FORM", "BASCULIN_WHITE_STRIPED_FORM", "BEARTIC_WINTER_2020_FORM", "OINKOLOGNE_FEMALE_FORM", "MAUSHOLD_FAMILY_OF_THREE_FORM", "MAUSHOLD_FAMILY_OF_FOUR_FORM", "SQUAWKABILLY_GREEN_FORM", "SQUAWKABILLY_BLUE_FORM", "SQUAWKABILLY_YELLOW_FORM", "SQUAWKABILLY_WHITE_FORM", "PALAFIN_ZERO_FORM", "ROCKRUFF_DUSK_FORM", "SCATTERBUG_ARCHIPELAGO_FORM", "SCATTERBUG_CONTINENTAL_FORM", "SCATTERBUG_ELEGANT_FORM", "SCATTERBUG_FANCY_FORM", "SCATTERBUG_GARDEN_FORM", "SCATTERBUG_HIGH_PLAINS_FORM", "SCATTERBUG_ICY_SNOW_FORM", "SCATTERBUG_JUNGLE_FORM", "SCATTERBUG_MARINE_FORM", "SCATTERBUG_MEADOW_FORM", "SCATTERBUG_MODERN_FORM", "SCATTERBUG_MONSOON_FORM", "SCATTERBUG_OCEAN_FORM", "SCATTERBUG_POKEBALL_FORM", "SCATTERBUG_POLAR_FORM", "SCATTERBUG_RIVER_FORM", "SCATTERBUG_SANDSTORM_FORM", "SCATTERBUG_SAVANNA_FORM", "SCATTERBUG_SUN_FORM", "SCATTERBUG_TUNDRA_FORM", "SPEWPA_ARCHIPELAGO_FORM", "SPEWPA_CONTINENTAL_FORM", "SPEWPA_ELEGANT_FORM", "SPEWPA_FANCY_FORM", "SPEWPA_GARDEN_FORM", "SPEWPA_HIGH_PLAINS_FORM", "SPEWPA_ICY_SNOW_FORM", "SPEWPA_JUNGLE_FORM", "SPEWPA_MARINE_FORM", "SPEWPA_MEADOW_FORM", "SPEWPA_MODERN_FORM", "SPEWPA_MONSOON_FORM", "SPEWPA_OCEAN_FORM", "SPEWPA_POKEBALL_FORM", "SPEWPA_POLAR_FORM", "SPEWPA_RIVER_FORM", "SPEWPA_SANDSTORM_FORM", "SPEWPA_SAVANNA_FORM", "SPEWPA_SUN_FORM", "SPEWPA_TUNDRA_FORM", "SLOWKING_2022_FORM", "MAGEARNA_ORIGINAL_COLOR_FORM", "MINIOR_BLUE_FORM", "MINIOR_GREEN_FORM", "MINIOR_INDIGO_FORM", "MINIOR_ORANGE_FORM", "MINIOR_RED_FORM", "MINIOR_VIOLET_FORM", "MINIOR_YELLOW_FORM", "MIMIKYU_BUSTED_FORM", "MIMIKYU_DISGUISED_FORM", "WISHIWASHI_SOLO_FORM", "SABLEYE_COSTUME_2020_FORM", "DELIBIRD_WINTER_2020_FORM", "CUBCHOO_WINTER_2020_FORM", "SLOWPOKE_2020_FORM", "SLOWBRO_2021_FORM", "HOOPA_CONFINED_FORM", "GOURGEIST", "PUMPKABOO", "AEGISLASH", "VIVILLON_ARCHIPELAGO_FORM", "VIVILLON_CONTINENTAL_FORM", "VIVILLON_ELEGANT_FORM", "VIVILLON_FANCY_FORM", "VIVILLON_GARDEN_FORM", "VIVILLON_HIGH_PLAINS_FORM", "VIVILLON_ICY_SNOW_FORM", "VIVILLON_JUNGLE_FORM", "VIVILLON_MARINE_FORM", "VIVILLON_MEADOW_FORM", "VIVILLON_MODERN_FORM", "VIVILLON_MONSOON_FORM", "VIVILLON_OCEAN_FORM", "VIVILLON_POKEBALL_FORM", "VIVILLON_POLAR_FORM", "VIVILLON_RIVER_FORM", "VIVILLON_SANDSTORM_FORM", "VIVILLON_SAVANNA_FORM", "VIVILLON_SUN_FORM", "VIVILLON_TUNDRA_FORM", "FLABEBE_RED_FORM", "FLABEBE_YELLOW_FORM", "FLABEBE_ORANGE_FORM", "FLABEBE_BLUE_FORM", "FLABEBE_WHITE_FORM", "FLOETTE_RED_FORM", "FLOETTE_YELLOW_FORM", "FLOETTE_ORANGE_FORM", "FLOETTE_BLUE_FORM", "FLOETTE_WHITE_FORM", "FLORGES_RED_FORM", "FLORGES_YELLOW_FORM", "FLORGES_ORANGE_FORM", "FLORGES_BLUE_FORM", "FLORGES_WHITE_FORM", "FURFROU_NATURAL_FORM", "FURFROU_HEART_FORM", "FURFROU_STAR_FORM", "FURFROU_DIAMOND_FORM", "FURFROU_DEBUTANTE_FORM", "FURFROU_MATRON_FORM", "FURFROU_DANDY_FORM", "FURFROU_LA_REINE_FORM", "FURFROU_KABUKI_FORM", "FURFROU_PHARAOH_FORM", "LAPRAS_COSTUME_2020_FORM", "GENGAR_COSTUME_2020_FORM", "PYROAR_FEMALE_FORM", "MEOWSTIC_FEMALE_FORM", "ZACIAN", "ZAMAZENTA", "SINISTEA_PHONY_FORM", "SINISTEA_ANTIQUE_FORM", "POLTEAGEIST_PHONY_FORM", "POLTEAGEIST_ANTIQUE_FORM", "FRILLISH_FEMALE_FORM", "JELLICENT_FEMALE_FORM", "DEERLING_SPRING_FORM", "DEERLING_SUMMER_FORM", "DEERLING_AUTUMN_FORM", "DEERLING_WINTER_FORM", "SAWSBUCK_SPRING_FORM", "SAWSBUCK_SUMMER_FORM", "SAWSBUCK_AUTUMN_FORM", "SAWSBUCK_WINTER_FORM", "GENESECT_SHOCK_FORM", "GENESECT_BURN_FORM", "GENESECT_CHILL_FORM", "GENESECT_DOUSE_FORM", "SQUIRTLE_FALL_2019_FORM", "CHARMANDER_FALL_2019_FORM", "BULBASAUR_FALL_2019_FORM", "MELOETTA_ARIA_FORM", "KELDEO_ORDINARY_FORM", "DARMANITAN_STANDARD_FORM", "SPINDA_08_FORM", "SPINDA_09_FORM", "SPINDA_10_FORM", "SPINDA_11_FORM", "SPINDA_12_FORM", "SPINDA_13_FORM", "SPINDA_14_FORM", "SPINDA_15_FORM", "SPINDA_16_FORM", "SPINDA_17_FORM", "SPINDA_18_FORM", "SPINDA_19_FORM", "MEWTWO_A_FORM", "BASCULIN_RED_STRIPED_FORM", "BASCULIN_BLUE_STRIPED_FORM", "SHAYMIN_LAND_FORM", "GIRATINA_ALTERED_FORM", "SPINDA_00_FORM", "SPINDA_01_FORM", "SPINDA_02_FORM", "SPINDA_03_FORM", "SPINDA_04_FORM", "SPINDA_05_FORM", "SPINDA_06_FORM", "SPINDA_07_FORM", "DEOXYS_NORMAL_FORM", "UNOWN_A_FORM", "UNOWN_B_FORM", "UNOWN_C_FORM", "UNOWN_D_FORM", "UNOWN_E_FORM", "UNOWN_F_FORM", "UNOWN_G_FORM", "UNOWN_H_FORM", "UNOWN_I_FORM", "UNOWN_J_FORM", "UNOWN_K_FORM", "UNOWN_L_FORM", "UNOWN_M_FORM", "UNOWN_N_FORM", "UNOWN_O_FORM", "UNOWN_P_FORM", "UNOWN_Q_FORM", "UNOWN_R_FORM", "UNOWN_T_FORM", "UNOWN_U_FORM", "UNOWN_V_FORM", "UNOWN_W_FORM", "UNOWN_X_FORM", "UNOWN_Y_FORM", "UNOWN_Z_FORM", "UNOWN_EXCLAMATION_POINT_FORM", "UNOWN_QUESTION_MARK_FORM", "LYCANROC", "TOXTRICITY_LOW_KEY", "TOXTRICITY_AMPED", "MORPEKO_HANGRY_FORM", "MORPEKO_FULL_BELLY_FORM", "ORICORIO", "ZYGARDE_FIFTY_PERCENT_FORM", "ZYGARDE_COMPLETE_TEN_PERCENT_FORM", "ZYGARDE_COMPLETE_FIFTY_PERCENT_FORM", "GASTRODON", "BURMY", "EISCUE", "SHELLOS", "NECROZMA_ULTRA_FORM"
        ];
        let list = pokemonList.map((pokemon: any) => pokemon.pokemonId);
        if (onlyBaseForms) {
            // Excludes Megas
            list = list.filter((id: string) => !id.includes("_MEGA"));

            // Excludes Shadow Forms
            list = list.filter((id: string) => !id.includes("_SHADOW_FORM"));

            // Excludes Apex Shadow Forms
            list = list.filter((id: string) => !id.includes("_S_FORM"));

            // Excludes Primals
            list = list.filter((id: string) => !id.includes("_PRIMAL"));

            // Excludes Impossible GMAXES and impossible base form IDs
            list = list.filter((id: string) => !excludedList.includes(id));
            
            // Ignores all Pikachu except normal and Gigantamax
            list = list.filter((id: string) => (!id.includes("PIKACHU") || id === "PIKACHU" || id === "PIKACHU_GIGANTAMAX"));
        }
        let stringList = "";
        list.forEach((id: string) => {
            stringList += id + " ";
        });
        return stringList;
    }

    static async getAvailableMaxPokemonPB() {
        const response = await fetch(API_PB + "raids");
        // return (await response.json()).dynamaxPokemon;
        return Calculator.DynamaxPokemon;
    }
    
    static async getAllMovesPB() {
        const response = await fetch(API_PB + "moves");
        return (await response.json()).move;
    }

    static async getAllPokemonImagesPB() {
        const response = await fetch('/api/pokemonImages');
        return (await response.json()).pokemon;
    }

    static async getAllEnglishNamesPB() {
        const response = await fetch('/api/pokemonNames');;
        return (await response.json());
    }
    

    static formatPokemonText(text: string, constants: any): string {
        if (!text) return "Error";
    
        const placeholderRegex = /\$t\(constants:pokemon[:\.](\w+)\)/g;
    
        let previousText;
        do {
            previousText = text;
            text = text.replace(placeholderRegex, (_, key) => {
                return constants.pokemon[key] || key;
            });
        } while (text !== previousText); // Repite hasta que no haya más cambios
    
        return text;
    }

    static formatMoveText(text: string, constants: any): string {
        if (!text) return "Error";
    
        const placeholderRegex = /\$t\(constants:moves[:\.](\w+)\)/g;
    
        let previousText;
        do {
            previousText = text;
            text = text.replace(placeholderRegex, (_, key) => {
                return constants.moves[key] || key;
            });
        } while (text !== previousText); // Repite hasta que no haya más cambios
    
        return text;
    }

    static getPreferredMovesPB(pokemonId: string, megaPokemonId: string, pokemonList: any) {
        //console.log(pokemonId, megaPokemonId);
        const pokeData = this.getPokemonPBByID(pokemonId, pokemonList)[0];
        const pokeDataMega = this.getPokemonPBByID(megaPokemonId, pokemonList)[0];

        const quickMoves = Array.from(new Set((pokeDataMega?.quickMoves || []).concat(pokeData?.quickMoves || [])));
        const chargedMoves = Array.from(new Set((pokeDataMega?.cinematicMoves || []).concat(pokeData?.cinematicMoves || [])));
    
        return { preferredMovesQuick: quickMoves, preferredMovesCharged: chargedMoves };
    }

    static getPokemonNamePB(pokemonId: string, textList: any) {
        if (pokemonId == null) {
            return "???";
        }
        if (pokemonId === "GEM") {
            return "Purified Gem";
        } if (pokemonId == "PIKACHU_WCS_2025_FORM") {
            return "Pikachu - WCS 2025";
        } if (pokemonId == "BAXCALIBUR_SHADOW_FORM") {
            return "Shadow Baxcalibur";
        } if (pokemonId == "BAXCALIBUR_MEGA") {
            return "Mega Baxcalibur (9%)";
        } if (pokemonId == "BAXCALIBUR_3_PERCENT_MEGA") {
            return "Mega Baxcalibur (3%)";
        }
        return pokemonId ? this.formatPokemonText(textList.pokemon[pokemonId], textList) : "???";
    }

    static getMoveNamePB(moveId: string, textList: any) {
        // console.log(moveId);
        if (moveId === "MAX_DYNAMAX_CANNON") {
            return "Dynamax Cannon";
        } if (moveId === "MIND_BLOWN") {
            return "Mind Blown";
        } if (moveId === "GIGATON_HAMMER") {
            return "Gigaton Hammer";
        } if (moveId === "GMAX_RAPID_FLOW") {
            return "Rapid Flow";
        } if (moveId === "GMAX_RAPID_FLOW2") {
            return "Rapid Flow 2";
        } if (moveId === "GMAX_RAPID_FLOW3") {
            return "Rapid Flow MAX";
        }

        switch (moveId) {
            case "FUTURE_SIGHT_PLUS":
                return "Future Sight+";
            case "DYNAMIC_PUNCH_PLUS":
                return "Dynamic Punch+";
            case "ACID_SPRAY_PLUS":
                return "Acid Spray+";
            case "LIQUIDATION_PLUS":
                return "Liquidation+";
            case "OUTRAGE_PLUS":
                return "Outrage+";
            case "DRILL_PECK_PLUS":
                return "Drill Peck+";
            case "SEED_BOMB_PLUS":
                return "Seed Bomb+";
            case "MYSTICAL_FIRE_PLUS":
                return "Mystical Fire+";
            case "SURF_PLUS":
                return "Surf+";
            case "PSYBEAM_PLUS":
                return "Psybeam+";
            case "BRICK_BREAK_PLUS":
                return "Brick Break+";
            case "VOLT_TACKLE_PLUS":
                return "Volt Tackle+";
            case "ZAP_CANNON_PLUS":
                return "Zap Cannon+";
            case "DISCHARGE_PLUS":
                return "Discharge+";
            case "NIGHT_SHADE_PLUS":
                return "Night Shade+";
            case "FRENZY_PLANT_PLUS":
                return "Frenzy Plant+";
            case "BLAST_BURN_PLUS":
                return "Blast Burn+";
            case "HYDRO_CANNON_PLUS":
                return "Hydro Cannon+";
            case "DRAGON_CLAW_PLUS":
                return "Dragon Claw+";
            case "HURRICANE_PLUS":
                return "Hurricane+";
            case "PSYSHOCK_PLUS":
                return "Psyshock+";
            case "SHADOW_BALL_PLUS":
                return "Shadow Ball+";
            case "AERIAL_ACE_PLUS":
                return "Aerial Ace+";
            case "PAYBACK_PLUS":
                return "Payback+";
            case "SOLAR_BEAM_PLUS":
                return "Solar Beam+";
            case "BREAKING_SWIPE_PLUS":
                return "Breaking Swipe+";
            case "THUNDER_PUNCH_PLUS":
                return "Thunder Punch+";
            case "GYRO_BALL_PLUS":
                return "Gyro Ball+";
            case "X_SCISSOR_PLUS":
                return "X-Scissor+";
            case "LUNGE_PLUS":
                return "Lunge+";
            case "STONE_EDGE_PLUS":
                return "Stone Edge+";
            case "LEAF_BLADE_PLUS":
                return "Leaf Blade+";
            case "BLAZE_KICK_PLUS":
                return "Blaze Kick+";
            case "MUDDY_WATER_PLUS":
                return "Muddy Water+";
            case "DAZZLING_GLEAM_PLUS":
                return "Dazzling Gleam+";
            case "PLAY_ROUGH_PLUS":
                return "Play Rough+";
            case "HEAVY_SLAM_PLUS":
                return "Heavy Slam+";
            case "HIGH_JUMP_KICK_PLUS":
                return "High Jump Kick+";
            case "CRUNCH_PLUS":
                return "Crunch+";
            case "HEAT_WAVE_PLUS":
                return "Heat Wave+";
            case "DISARMING_VOICE_PLUS":
                return "Disarming Voice+";
            case "SHADOW_PUNCH_PLUS":
                return "Shadow Punch+";
            case "FLASH_CANNON_PLUS":
                return "Flash Cannon+";
            case "NIGHT_SLASH_PLUS":
                return "Night Slash+";
            case "SHADOW_SNEAK_PLUS":
                return "Shadow Sneak+";
            case "FLY_PLUS":
                return "Fly+";
            case "METEOR_MASH_PLUS":
                return "Meteor Mash+";
            case "MIST_BALL_PLUS":
                return "Mist Ball+";
            case "LUSTER_PURGE_PLUS":
                return "Luster Purge+";
            case "DRAGON_ASCENT_PLUS":
                return "Dragon Ascent+";
            case "CLOSE_COMBAT_PLUS":
                return "Close Combat+";
            case "EARTHQUAKE_PLUS":
                return "Earthquake+";
            case "DRACO_METEOR_PLUS":
                return "Draco Meteor+";
            case "AURA_SPHERE_PLUS":
                return "Aura Sphere+";
            case "FOCUS_BLAST_PLUS":
                return "Focus Blast+";
            case "BLIZZARD_PLUS":
                return "Blizzard+";
            case "MAGMA_STORM_PLUS":
                return "Magma Storm+";
            case "FLAME_CHARGE_PLUS":
                return "Flame Charge+";
            case "DRILL_RUN_PLUS":
                return "Drill Run+";
            case "DRAINING_KISS_PLUS":
                return "Draining Kiss+";
            case "MEGAHORN_PLUS":
                return "Megahorn+";
            case "WILD_CHARGE_PLUS":
                return "Wild Charge+";
            case "EARTH_POWER_PLUS":
                return "Earth Power+";
            case "FIRE_BLAST_PLUS":
                return "Fire Blast+";
            case "PSYCHIC_PLUS":
                return "Psychic+";
            case "CROSS_CHOP_PLUS":
                return "Cross Chop+";
            case "SLUDGE_WAVE_PLUS":
                return "Sludge Wave+";
            case "FLYING_PRESS_PLUS":
                return "Flying Press+";
            case "WEATHER_BALL_ICE_PLUS":
                return "Weather Ball Ice+";
            case "POWER_GEM_PLUS":
                return "Power Gem+";
            case "DRAIN_PUNCH_PLUS":
                return "Drain Punch+";
            case "IRON_HEAD_PLUS":
                return "Iron Head+";
            case "PLASMA_FISTS_PLUS":
                return "Plasma Fists+";
            case "FLAMETHROWER_PLUS":
                return "Flamethrower+";
            case "METEOR_BEAM_PLUS":
                return "Meteor Beam+";
            case "DRAGON_PULSE_PLUS":
                return "Dragon Pulse+";
            case "ICICLE_SPEAR_PLUS":
                return "Icicle Spear+";
            case "OMINOUS_WIND_PLUS":
                return "Ominous Wind+";
            case "ROCK_SLIDE_PLUS":
                return "Rock Slide+";
            case "CHILLING_WATER_PLUS":
                return "Chilling Water+";
            case "MOONBLAST_PLUS":
                return "Moonblast+";
            case "ICE_BEAM_PLUS":
                return "Ice Beam+";
            case "SACRED_SWORD_PLUS":
                return "Sacred Sword+";
            case "UPPER_HAND_PLUS":
                return "Upper Hand+";
            case "TWISTER_PLUS":
                return "Twister+";
            default:
                break;
        }

        const storage = localStorage.getItem("newMoveOverrides");
        const customMove = storage ? JSON.parse(storage)[moveId] : null;
        return customMove ? customMove.name : this.formatMoveText(textList.moves[moveId], textList);
    }

    static getShowdownSprite(pokemonId: string, backSprite: boolean = false, shiny: boolean = false) {
        const storage = typeof window !== "undefined" ? window.localStorage : null;
        const showAllPokemonAsShiny = storage?.getItem("showAllPokemonAsShiny") === "true";
        if (showAllPokemonAsShiny) {
            shiny = true;
        }

        return `https://play.pokemonshowdown.com/sprites/ani${backSprite ? "-back" : ""}${shiny ? "-shiny" : (Math.random() < 1/4096) ? "-shiny" : ""}/${pokemonId.toLowerCase()
            .replaceAll("_","-")
            .replaceAll("-s-form","")
            .replaceAll("-forme","")
            .replaceAll("-form","")
            .replaceAll("-shadow","")
            .replaceAll("-dusk-mane","-duskmane")
            .replaceAll("-dawn-wings","-dawnwings")
            .replaceAll("-gigantamax","-gmax")
            .replaceAll("-mega-x","-megax")
        .replaceAll("-mega-y","-megay")
        .replaceAll("-crowned-sword","-crowned")
        .replaceAll("-crowned-shield","-crowned")
        }.gif`;
    }

    static getPokemonImageByID(pokemonId: string, pokemonList: any, shiny: boolean = false) {
        const today = Date.now();
        let objImage = pokemonId;


        // April fools!
        if (today > new Date("2027-4-1").getTime() && today < new Date("2027-4-2").getTime()) {
            objImage = "CHESPIN";
        }

        if (pokemonId === "BAXCALIBUR_SHADOW_FORM" || pokemonId === "BAXCALIBUR_3_PERCENT_MEGA") {
            objImage = "BAXCALIBUR";
        }

        const storage = typeof window !== "undefined" ? window.localStorage : null;
        const pokemonImage = pokemonList?.[objImage] ?? pokemonList?.["UNOWN_" + objImage.charAt(0) + "_FORM"];

        if (!pokemonImage) {
            return "";
        }

        if (storage?.getItem("showAllPokemonAsShiny") === "true" || shiny) {
            return "https://static.pokebattler.com/assets/pokemon/256/"+ pokemonImage.shiny;
        }

        return  "https://static.pokebattler.com/assets/pokemon/256/"+((Math.random() < 1/4096) ? pokemonImage.shiny : pokemonImage.base);
    }

    static filterUniqueById(list: any[]) {
        const seen = new Set();
        return list.filter(item => {
            if (seen.has(item.pokemonId)) return false;
            seen.add(item.pokemonId);
            return true;
        });
    }

    static customMoveFixer(pokemonList: any, moveList: any, ignoreMoveOverrides = false) {
        if (ignoreMoveOverrides) return;

        // This function can be used to fix or update custom moves for each Pokémon
        let overrides = JSON.parse(localStorage.getItem("moveOverrides") || "{}");
        Object.entries(overrides).forEach(([pokemonId, override]: [string, any]) => {
            const validFastMoves = (override.fast || []).filter((moveId: string) => {
                const move = PoGoAPI.getMovePBByID(moveId, moveList);
                if (move == null) {
                    console.warn(`Custom fast move ${moveId} for Pokémon ${pokemonId} does not exist in the move list.`);
                    return false;
                }
                return true;
            });

            const validChargedMoves = (override.charged || []).filter((moveId: string) => {
                const move = PoGoAPI.getMovePBByID(moveId, moveList);
                if (move == null) {
                    console.warn(`Custom charged move ${moveId} for Pokémon ${pokemonId} does not exist in the move list.`);
                    return false;
                }
                return true;
            });

            override.fast = validFastMoves;
            override.charged = validChargedMoves;
        });

        // Guardamos una sola vez al final, ya con todo actualizado
        localStorage.setItem("moveOverrides", JSON.stringify(overrides));
    }

    static getPokemonPBByID(pokemonId: string, pokemonList: any, ignoreMoveOverrides = false) {
        if (pokemonId === "HO_OH" || pokemonId === "HO-OH") {
            pokemonId = "HO_OH";
        }
        let pokemon = (pokemonList).filter((pokemon: any) => pokemon.pokemonId === pokemonId);

        if (pokemon.length > 1) {
            if (pokemon[0].pokemonId === pokemon[1].pokemonId) {
                pokemon = [pokemon[0]];
            }
        }
        //console.log(pokemon);
        // This is if somehow someone needs to hard-code data for any pokemon
        
        if (pokemon.length > 0) {
            switch (pokemon[0].pokemonId) {
                case "ETERNATUS_ETERNAMAX_FORM":
                    pokemon[0].quickMoves = ["DRAGON_TAIL_FAST", "POISON_JAB_FAST"];
                    pokemon[0].cinematicMoves = ["SLUDGE_BOMB", "FLAMETHROWER", "HYPER_BEAM", "DYNAMAX_CANNON"];
                    pokemon[0].eliteCinematicMove = ["DYNAMAX_CANNON"];
                    break;
                case "CINDERACE_GIGANTAMAX":
                    pokemon[0].cinematicMoves = ["FLAMETHROWER", "FLAME_CHARGE", "FOCUS_BLAST", "BLAST_BURN", "PYROBALL"];
                    pokemon[0].eliteCinematicMove = ["BLAST_BURN"];
                    break;
                case "CINDERACE":
                    pokemon[0].cinematicMoves = ["FLAMETHROWER", "FLAME_CHARGE", "FOCUS_BLAST", "BLAST_BURN", "PYROBALL"];
                    pokemon[0].eliteCinematicMove = ["BLAST_BURN"];
                    break;
                case "INTELEON":
                    pokemon[0].cinematicMoves = ["SHADOW_BALL", "WATER_PULSE", "SURF", "HYDRO_CANNON", "SNIPE_SHOT"];
                    pokemon[0].eliteCinematicMove = ["HYDRO_CANNON"];
                    break;
                case "INTELEON_GIGANTAMAX":
                    pokemon[0].cinematicMoves = ["SHADOW_BALL", "WATER_PULSE", "SURF", "HYDRO_CANNON", "SNIPE_SHOT"];
                    pokemon[0].eliteCinematicMove = ["HYDRO_CANNON"];
                    break;
                case "STARMIE_MEGA":
                    pokemon[0].stats.baseAttack = 276;
                    break;
                case "BAXCALIBUR":
                    pokemon[0].cinematicMoves = ["BLIZZARD", "DRAGON_CLAW", "ICY_WIND", "AVALANCHE", "OUTRAGE", "GLAIVE_RUSH"];
                    pokemon[0].eliteCinematicMove = ["GLAIVE_RUSH"];
                    break;
                case "BAXCALIBUR_MEGA":
                    pokemon[0].cinematicMoves = ["BLIZZARD", "DRAGON_CLAW", "ICY_WIND", "AVALANCHE", "OUTRAGE", "GLAIVE_RUSH"];
                    pokemon[0].eliteCinematicMove = ["GLAIVE_RUSH"];
                    break;
                default:
                    break;
            }
            const megaChargedMove = this.HasMegaChargedMove(pokemon[0].pokemonId, 1);
            if (megaChargedMove) {
                pokemon[0].cinematicMoves = pokemon[0].cinematicMoves.filter((move: any) => (move + "_1") !== megaChargedMove);
            }
        }

        if (pokemon.length !== 0) {
            // Overrides from config
            let overridedPokemon = { ...pokemon[0] }; // CON ESTO CREAS UNA COPIA!!!
            if (!ignoreMoveOverrides) {
                const overrides = JSON.parse(localStorage.getItem("moveOverrides") || "{}");
                let customQuickMoves = overrides[pokemonId]?.fast || [];
                let customCinematicMoves = overrides[pokemonId]?.charged || [];

                overridedPokemon.quickMoves.forEach((element: any) => {
                    if (customQuickMoves.includes(element)) {
                        customQuickMoves = customQuickMoves.filter((move: any) => move !== element);
                    }
                });

                overridedPokemon.cinematicMoves.forEach((element: any) => {
                    if (customCinematicMoves.includes(element)) {
                        customCinematicMoves = customCinematicMoves.filter((move: any) => move !== element);
                    }
                });

                if (overrides[pokemonId]) {
                    //console.log("Applying custom moves for " + pokemonId, overrides[pokemonId], customQuickMoves, customCinematicMoves);
                    overridedPokemon.customQuickMoves = customQuickMoves;
                    overridedPokemon.quickMoves = overrides[pokemonId].fast;
                    overridedPokemon.customCinematicMoves = customCinematicMoves;
                    overridedPokemon.cinematicMoves = overrides[pokemonId].charged;
                }
            }

            //console.log(this.filterUniqueById([overridedPokemon]));

            return this.filterUniqueById([overridedPokemon]);
        } else {
            return []; // Devuelve un array vacío si no se encuentra el Pokémon
        }
        
    }

    static getPokemonPBByDexNum(num: number, pokemonList: any) {
        return (pokemonList).filter((pokemon: any) => pokemon.pokedex.pokemonNum === num);
    }

    static getRaidTime(raidMode: string) {
        let raidTime = 0;
        if (raidMode === "raid-t1" || raidMode === "raid-t3" || raidMode === "raid-t4" || raidMode === "raid-t1-shadow" || raidMode === "raid-t3-shadow") {
            raidTime = 180;
        } else {
            raidTime = 300;
        }
        return raidTime;
    }

    static getPokemonPBByName(name: string, pokemonList: any) {
        
        if (name === "HO_OH" || name === "HO-OH") {
            name = "HO_OH";
        }
        const list = (pokemonList).filter((pokemon: any) => (pokemon.pokemonId).startsWith(name));

        //console.log(list)

        list.filter((a: any, b: any) => a.pokemonId !== b.pokemonId);
        
        const origPokemon = this.getPokemonPBByID(name, pokemonList)[0];
        const listFiltered = list ? (list).filter((pokemon: any) => (pokemon?.pokedex?.pokemonId === origPokemon?.pokedex?.pokemonId) || (pokemon?.pokedex?.pokemonId === origPokemon?.pokedex?.pokemonId + "_MEGA")) : [];
        return this.filterUniqueById(listFiltered);
    }

    static getAllCustomPokemonMoves() {
        let customMoves = JSON.parse(localStorage.getItem("moveOverrides") || "{}");
        //console.log("Custom pokemon moves loaded:", customMoves);
        return customMoves;
    }

    static getAllCustomMoveValues() {
        let customMoves = JSON.parse(localStorage.getItem("customMoveOverrides") || "{}");
        //console.log("Custom move values loaded:", customMoves);
        return Object.values(customMoves);
    }

    static setCustomPokemonMoves(pokemonId: any, customFMList: any[], customCMList: any[]) {
        let customMoves = JSON.parse(localStorage.getItem("moveOverrides") || "{}");
        customMoves[pokemonId] = { fast: customFMList, charged: customCMList };
        localStorage.setItem("moveOverrides", JSON.stringify(customMoves));
    }

    static deleteCustomPokemonMoveFromPokemon(moveId: string) {
        let customMoves = JSON.parse(localStorage.getItem("moveOverrides") || "{}");
        for (const pokemonId in customMoves) {
            if (customMoves[pokemonId].fast.includes(moveId)) {
                customMoves[pokemonId].fast = customMoves[pokemonId].fast.filter((move: any) => move !== moveId);
            } else if (customMoves[pokemonId].charged.includes(moveId)) {
                customMoves[pokemonId].charged = customMoves[pokemonId].charged.filter((move: any) => move !== moveId);
            }
        }
        localStorage.setItem("moveOverrides", JSON.stringify(customMoves));
    }

    static setCustomPokemonMovesToDefault(pokemonId: any) {
        let customMoves = JSON.parse(localStorage.getItem("moveOverrides") || "{}");
        delete customMoves[pokemonId];
        localStorage.setItem("moveOverrides", JSON.stringify(customMoves));
    }

    static setCustomMoveValues(customMoveData: { moveId: any; type: string; power: number; energyDelta: number; durationMs: number; }) {
        let customMoves = JSON.parse(localStorage.getItem("customMoveOverrides") || "{}");
        customMoves[customMoveData.moveId] = customMoveData;
        localStorage.setItem("customMoveOverrides", JSON.stringify(customMoves));
    }

    static setCustomMegaMoveValues(customMoveData: { moveId: any; power: number; }) {
        let customMoves = JSON.parse(localStorage.getItem("customMegaMoveOverrides") || "{}");
        customMoves[customMoveData.moveId] = customMoveData;
        localStorage.setItem("customMegaMoveOverrides", JSON.stringify(customMoves));
    }

    static setCustomMoveValuesToDefault(moveId: any) {
        let customMoves = JSON.parse(localStorage.getItem("customMoveOverrides") || "{}");
        delete customMoves[moveId];
        localStorage.setItem("customMoveOverrides", JSON.stringify(customMoves));
    }

    static setCustomMegaMoveValuesToDefault(moveId: any) {
        let customMoves = JSON.parse(localStorage.getItem("customMegaMoveOverrides") || "{}");
        delete customMoves[moveId];
        localStorage.setItem("customMegaMoveOverrides", JSON.stringify(customMoves));
    }

    static createCustomMove(moveName: string, isFast: boolean, moveList: any[]): string {
        let moveId = moveName.toUpperCase().replace(/ /g, "_") + (isFast ? "_FAST" : "");
        if (moveId == "" || moveId == "_FAST") {
            return "Move name cannot be empty.";
        }
        let existingMove = moveList.find((move: any) => move.moveId === moveId);
        if (existingMove) {
            return "Move with the ID " + moveId + " already exists. Please choose a different name for your move.";
        }
        const newMove = {
            name: moveName,
            moveId: moveId,
            power: isFast ? 10 : 50,
            durationMs: 1000,
            energyDelta: isFast ? 10 : -50,
            type: "POKEMON_TYPE_NORMAL",
            damageWindowStartMs: 998,
            damageWindowEndMs: 1000,
            animationId: moveId,
        };
        let customMoves = JSON.parse(localStorage.getItem("newMoveOverrides") || "{}");
        customMoves[moveId] = newMove;
        localStorage.setItem("newMoveOverrides", JSON.stringify(customMoves));
        return "Move with the ID " + moveId + " created successfully. To edit its values, search for it in the Move Editor.";
    }

    static deleteCustomMove(moveId: string) {
        let customMoves = JSON.parse(localStorage.getItem("newMoveOverrides") || "{}");
        let customMoveOverrides = JSON.parse(localStorage.getItem("customMoveOverrides") || "{}");
        this.deleteCustomPokemonMoveFromPokemon(moveId);
        delete customMoves[moveId];
        delete customMoveOverrides[moveId];
        localStorage.setItem("newMoveOverrides", JSON.stringify(customMoves));
        localStorage.setItem("customMoveOverrides", JSON.stringify(customMoveOverrides));
    }

    static getAllCustomMoves(): any[] {
        let moves = Object.values(JSON.parse(localStorage.getItem("newMoveOverrides") || "{}"));
        const overrides = JSON.parse(localStorage.getItem("customMoveOverrides") || "{}");
        moves.forEach((move: any) => {
            if (overrides[move.moveId]) {
                //console.log("Applying custom values for move " + move.moveId, overrides[move.moveId]);
                move.power = overrides[move.moveId].power;
                move.energyDelta = overrides[move.moveId].energyDelta;
                move.durationMs = overrides[move.moveId].durationMs;
                move.damageWindowStartMs = overrides[move.moveId].durationMs-2;
                move.damageWindowEndMs = overrides[move.moveId].durationMs;
                move.type = overrides[move.moveId].type;
            }
        })
        return moves;
    }

    static getAllCustomMegaMoveValues(): any[] {
        let moves = Object.values(JSON.parse(localStorage.getItem("customMegaMoveOverrides") || "{}"));
        return moves;
    }


    static getMovePBByID(moveId: string, moveList: any[], ignoreMoveOverrides = false) {
        const myOverrides = ignoreMoveOverrides ? [] : this.getAllCustomMoves() || [];
        const megaMultiplier = [1, 1.1 , 1.2, 1.3];
        moveList = moveList || [];
        const move = myOverrides.find((move: any) => move.moveId === moveId) 
            ?? moveList.find((move: any) => move.moveId === moveId) 
            ?? null;
        
        // Mega moves
        const megaMoveOverrides = ignoreMoveOverrides ? [] : this.getAllCustomMegaMoveValues() || [];
        const megaMove = megaMoveOverrides.find((move: any) => moveId.startsWith(move.moveId.slice(0, -1)))
            ?? null;

        if (moveId.startsWith("ACID_SPRAY_PLUS")) {
            return {
                moveId: "ACID_SPRAY_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("ACID_SPRAY_PLUS_") ? megaMove.power : 160) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 3000,
                energyDelta: -100,
                type: "POKEMON_TYPE_POISON",
                damageWindowStartMs: 2998,
                damageWindowEndMs: 3000,
                animationId: "ACID_SPRAY",
            };
        } if (moveId.startsWith("LIQUIDATION_PLUS")) {
            return {
                moveId: "LIQUIDATION_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("LIQUIDATION_PLUS_") ? megaMove.power : 180) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 3000,
                energyDelta: -100,
                type: "POKEMON_TYPE_WATER",
                damageWindowStartMs: 2998,
                damageWindowEndMs: 3000,
                animationId: "LIQUIDATION",
            };
        } if (moveId.startsWith("OUTRAGE_PLUS")) {
            return {
                moveId: "OUTRAGE_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("OUTRAGE_PLUS_") ? megaMove.power : 185) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 4000,
                energyDelta: -100,
                type: "POKEMON_TYPE_DRAGON",
                damageWindowStartMs: 3998,
                damageWindowEndMs: 4000,
                animationId: "OUTRAGE",
            };
        } if (moveId.startsWith("DRILL_PECK_PLUS")) {
            return {
                moveId: "DRILL_PECK_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("DRILL_PECK_PLUS_") ? megaMove.power : 170) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2500,
                energyDelta: -100,
                type: "POKEMON_TYPE_FLYING",
                damageWindowStartMs: 2498,
                damageWindowEndMs: 2500,
                animationId: "DRILL_PECK",
            };
        } if (moveId.startsWith("SEED_BOMB_PLUS")) {
            return {
                moveId: "SEED_BOMB_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("SEED_BOMB_PLUS_") ? megaMove.power : 150) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2000,
                energyDelta: -100,
                type: "POKEMON_TYPE_GRASS",
                damageWindowStartMs: 1998,
                damageWindowEndMs: 2000,
                animationId: "SEED_BOMB",
            };
        } if (moveId.startsWith("MYSTICAL_FIRE_PLUS")) {
            return {
                moveId: "MYSTICAL_FIRE_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("MYSTICAL_FIRE_PLUS_") ? megaMove.power : 140) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2000,
                energyDelta: -100,
                type: "POKEMON_TYPE_FIRE",
                damageWindowStartMs: 1998,
                damageWindowEndMs: 2000,
                animationId: "MYSTICAL_FIRE",
            };
        } if (moveId.startsWith("SURF_PLUS")) {
            return {
                moveId: "SURF_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("SURF_PLUS_") ? megaMove.power : 130) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 1500,
                energyDelta: -100,
                type: "POKEMON_TYPE_WATER",
                damageWindowStartMs: 1498,
                damageWindowEndMs: 1500,
                animationId: "SURF",
            };
        } if (moveId.startsWith("PSYBEAM_PLUS")) {
            return {
                moveId: "PSYBEAM_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("PSYBEAM_PLUS_") ? megaMove.power : 170) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 3000,
                energyDelta: -100,
                type: "POKEMON_TYPE_PSYCHIC",
                damageWindowStartMs: 2998,
                damageWindowEndMs: 3000,
                animationId: "PSYBEAM",
            };
        } if (moveId.startsWith("BRICK_BREAK_PLUS")) {
            return {
                moveId: "BRICK_BREAK_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("BRICK_BREAK_PLUS_") ? megaMove.power : 150) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 1500,
                energyDelta: -100,
                type: "POKEMON_TYPE_FIGHTING",
                damageWindowStartMs: 1498,
                damageWindowEndMs: 1500,
                animationId: "BRICK_BREAK",
            };
        } if (moveId.startsWith("VOLT_TACKLE_PLUS")) {
            return {
                moveId: "VOLT_TACKLE_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("VOLT_TACKLE_PLUS_") ? megaMove.power : 170) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 3500,
                energyDelta: -100,
                type: "POKEMON_TYPE_ELECTRIC",
                damageWindowStartMs: 3498,
                damageWindowEndMs: 3500,
                animationId: "VOLT_TACKLE",
            };
        } if (moveId.startsWith("DYNAMIC_PUNCH_PLUS")) {
            return {
                moveId: "DYNAMIC_PUNCH_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("DYNAMIC_PUNCH_PLUS_") ? megaMove.power : 130) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2500,
                energyDelta: -100,
                type: "POKEMON_TYPE_FIGHTING",
                damageWindowStartMs: 2498,
                damageWindowEndMs: 2500,
                animationId: "DYNAMIC_PUNCH",
            };
        } if (moveId.startsWith("ZAP_CANNON_PLUS")) {
            return {
                moveId: "ZAP_CANNON_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("ZAP_CANNON_PLUS_") ? megaMove.power : 160) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 3500,
                energyDelta: -100,
                type: "POKEMON_TYPE_ELECTRIC",
                damageWindowStartMs: 3498,
                damageWindowEndMs: 3500,
                animationId: "ZAP_CANNON",
            };
        } if (moveId.startsWith("FUTURE_SIGHT_PLUS")) {
            return {
                moveId: "FUTURE_SIGHT_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("FUTURE_SIGHT_PLUS_") ? megaMove.power : 140) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2500,
                energyDelta: -100,
                type: "POKEMON_TYPE_PSYCHIC",
                damageWindowStartMs: 2498,
                damageWindowEndMs: 2500,
                animationId: "FUTURE_SIGHT",
            };
        } if (moveId.startsWith("FELL_STINGER_PLUS")) {
            return {
                moveId: "FELL_STINGER_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("FELL_STINGER_PLUS_") ? megaMove.power : 140) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2000,
                energyDelta: -100,
                type: "POKEMON_TYPE_BUG",
                damageWindowStartMs: 1998,
                damageWindowEndMs: 2000,
                animationId: "FELL_STINGER",
            };
        } if (moveId.startsWith("DARK_PULSE_PLUS")) {
            return {
                moveId: "DARK_PULSE_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("DARK_PULSE_PLUS_") ? megaMove.power : 150) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 3000,
                energyDelta: -100,
                type: "POKEMON_TYPE_DARK",
                damageWindowStartMs: 2998,
                damageWindowEndMs: 3000,
                animationId: "DARK_PULSE",
            };
        } if (moveId.startsWith("BRAVE_BIRD_PLUS")) {
            return {
                moveId: "BRAVE_BIRD_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("BRAVE_BIRD_PLUS_") ? megaMove.power : 150) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2000,
                energyDelta: -100,
                type: "POKEMON_TYPE_FLYING",
                damageWindowStartMs: 1998,
                damageWindowEndMs: 2000,
                animationId: "BRAVE_BIRD",
            };
        } if (moveId.startsWith("DISCHARGE_PLUS")) {
            return {
                moveId: "DISCHARGE_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("DISCHARGE_PLUS_") ? megaMove.power : 150) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2500,
                energyDelta: -100,
                type: "POKEMON_TYPE_ELECTRIC",
                damageWindowStartMs: 2498,
                damageWindowEndMs: 2500,
                animationId: "DISCHARGE",
            };
        } if (moveId.startsWith("NIGHT_SHADE_PLUS")) {
            return {
                moveId: "NIGHT_SHADE_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("NIGHT_SHADE_PLUS_") ? megaMove.power : 160) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2500,
                energyDelta: -100,
                type: "POKEMON_TYPE_GHOST",
                damageWindowStartMs: 2498,
                damageWindowEndMs: 2500,
                animationId: "NIGHT_SHADE",
            };
        } if (moveId.startsWith("OMINOUS_WIND_PLUS")) {
            return {
                moveId: "OMINOUS_WIND_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("OMINOUS_WIND_PLUS_") ? megaMove.power : 145) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 2500,
                energyDelta: -100,
                type: "POKEMON_TYPE_GHOST",
                damageWindowStartMs: 2498,
                damageWindowEndMs: 2500,
                animationId: "OMINOUS_WIND",
            };
        } if (moveId.startsWith("MOONBLAST_PLUS")) {
            return {
                moveId: "MOONBLAST_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("MOONBLAST_PLUS_") ? megaMove.power : 160) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 4000,
                energyDelta: -100,
                type: "POKEMON_TYPE_FAIRY",
                damageWindowStartMs: 2498,
                damageWindowEndMs: 2500,
                animationId: "MOONBLAST",
            };
        } if (moveId.startsWith("CHILLING_WATER_PLUS")) {
            return {
                moveId: "CHILLING_WATER_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("CHILLING_WATER_PLUS_") ? megaMove.power : 160) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 3500,
                energyDelta: -100,
                type: "POKEMON_TYPE_WATER",
                damageWindowStartMs: 3498,
                damageWindowEndMs: 3500,
                animationId: "CHILLING_WATER",
            };
        } if (moveId.startsWith("ICE_BEAM_PLUS")) {
            return {
                moveId: "ICE_BEAM_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("ICE_BEAM_PLUS_") ? megaMove.power : 170) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 3500,
                energyDelta: -100,
                type: "POKEMON_TYPE_ICE",
                damageWindowStartMs: 3498,
                damageWindowEndMs: 3500,
                animationId: "ICE_BEAM",
            };
        } if (moveId.startsWith("WEATHER_BALL_ICE_PLUS")) {
            return {
                moveId: "WEATHER_BALL_ICE_PLUS_"+(parseInt(moveId.slice(-1)) || 1),
                power: ((megaMove && megaMove.moveId.startsWith("WEATHER_BALL_ICE_PLUS_") ? megaMove.power : 125) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: 1500,
                energyDelta: -100,
                type: "POKEMON_TYPE_ICE",
                damageWindowStartMs: 1498,
                damageWindowEndMs: 1500,
                animationId: "WEATHER_BALL_ICE",
            }
        }
        if (moveId.endsWith("_PLUS_1") || moveId.endsWith("_PLUS_2") || moveId.endsWith("_PLUS_3") || moveId.endsWith("_PLUS_4")) {
            let baseMove = moveId.replace(/_PLUS_[1-4]$/, "");
            let baseMoveData: any = this.getMovePBByID(baseMove, moveList);
            
            let newPower = 0;
            let buff = 1;

            let DPEDPT = (baseMoveData.power / (baseMoveData.durationMs / 500)) * (baseMoveData.power / -baseMoveData.energyDelta);
            // huh

            if (megaMove && megaMove.moveId.startsWith(baseMove)) {
                newPower = megaMove.power;
            } else {
                if (baseMoveData.energyDelta == -100) {
                    buff = 1.2;
                } else {
                    if (DPEDPT > 50) {
                        buff = 1;
                    } else if (DPEDPT < 17.5) {
                        buff = 2;
                    } else if (DPEDPT < 25) {
                        buff = 1.75;
                    } else {
                        buff = 1.35;
                    }
                }
                newPower = Math.round(Math.sqrt((Math.pow(baseMoveData.power, 2) * (100)) / -baseMoveData.energyDelta) * buff/10)*10;
            }
            return {
                moveId: moveId,
                power: ((newPower) * megaMultiplier[(parseInt(moveId.slice(-1)) || 1) - 1]),
                durationMs: baseMoveData.durationMs,
                energyDelta: -100,
                type: baseMoveData.type,
                damageWindowStartMs: baseMoveData.damageWindowStartMs,
                damageWindowEndMs: baseMoveData.damageWindowEndMs,
                animationId: baseMoveData.animationId,
                unreleased: true,
            };
        }
        if (!move) {
            if (moveId === "DYNAMAX_CANNON") {
                return {
                    moveId: "DYNAMAX_CANNON",
                    power: 215,
                    durationMs: 1500,
                    energyDelta: -100,
                    type: "POKEMON_TYPE_DRAGON",
                    damageWindowStartMs: 1498,
                    damageWindowEndMs: 1500,
                    animationId: "DYNAMAX_CANNON",
                };
            }
            if (moveId === "MIND_BLOWN") {
                return {
                    moveId: "MIND_BLOWN",
                    power: 130,
                    durationMs: 4000,
                    energyDelta: -33,
                    type: "POKEMON_TYPE_FIRE",
                    damageWindowStartMs: 3998,
                    damageWindowEndMs: 4000,
                    animationId: "MIND_BLOWN",
                };
            }
            if (moveId === "SNIPE_SHOT") {
                return {
                    moveId: "SNIPE_SHOT",
                    power: 100,
                    durationMs: 3500,
                    energyDelta: -33,
                    type: "POKEMON_TYPE_WATER",
                    damageWindowStartMs: 3498,
                    damageWindowEndMs: 3500,
                    animationId: "SNIPE_SHOT",
                };
            }
            if (moveId === "GIGATON_HAMMER") {
                return {
                    moveId: "GIGATON_HAMMER",
                    power: 300,
                    durationMs: 3000,
                    energyDelta: -100,
                    type: "POKEMON_TYPE_STEEL",
                    damageWindowStartMs: 2998,
                    damageWindowEndMs: 3000,
                    animationId: "GIGATON_HAMMER",
                };
            } if (moveId === "GLAIVE_RUSH") {
                return {
                    moveId: "GLAIVE_RUSH",
                    power: 105,
                    durationMs: 2000,
                    energyDelta: -50,
                    type: "POKEMON_TYPE_DRAGON",
                    damageWindowStartMs: 1998,
                    damageWindowEndMs: 2000,
                    animationId: "GLAIVE_RUSH",
                };
            } 
        }
        if (moveId === "BEHEMOTH_BLADE") {
            move.power = Math.round(200 * Calculator.GetDuggoAttackBoost(ignoreMoveOverrides));
            move.energyDelta = -100;
        } else if (moveId === "BEHEMOTH_BASH") {
            move.power = 125 * Calculator.GetDuggoAttackBoost(ignoreMoveOverrides);
            move.energyDelta = -50;
        }
        if (moveId === "PSYCHO_BOOST") {
            move.power = 130;
            move.energyDelta = -33;
        }

        if (move && !move.energyDelta) {
            move.energyDelta = 0;
        }

        // Move overrides
        let overridenMove = { ...move };
        if (!ignoreMoveOverrides) {
            const overrides = JSON.parse(localStorage.getItem("customMoveOverrides") || "{}");
            if (overrides[moveId]) {
                //console.log("Applying custom values for move " + moveId, overrides[moveId]);
                overridenMove.power = overrides[moveId].power;
                overridenMove.energyDelta = overrides[moveId].energyDelta;
                overridenMove.durationMs = overrides[moveId].durationMs;
                overridenMove.damageWindowStartMs = overrides[moveId].durationMs-2;
                overridenMove.damageWindowEndMs = overrides[moveId].durationMs;
                overridenMove.type = overrides[moveId].type;
            }
        }

        return overridenMove;
    }

   

    static filterUniquePokemon(pokemonList: any[]) {
        const seenIds = new Set();
        return pokemonList.filter((pokemon: any) => {
          const pokemonId = pokemon.pokedex.pokemonId;
          if (!(pokemonId.endsWith("_MEGA") || pokemonId.endsWith("_MEGA_Y") || pokemonId.endsWith("_MEGA_X") || pokemonId.endsWith("_MEGA_Z") || pokemonId.endsWith("_MEGA_COMPLETE") || pokemonId.endsWith("_MEGA_C") ) && !seenIds.has(pokemonId)) {
            seenIds.add(pokemonId);
            return true;
          }
          return false;
        });
      }

    static getPokemonPBBySpeciesName(name: string, pokemonList: any, textList: any) {
        const list = pokemonList.filter((pokemon: any) => 
            this.getPokemonNamePB(pokemon.pokedex.pokemonId, textList).toLowerCase().startsWith(name.toLowerCase())
        );
        const lista = this.filterUniquePokemon(list);
        return lista;
      }

    static getMovePBByName(name:string, moveList: any, isFast: boolean = false, alreadySetMoves: any[] = []) {
        let list = moveList.filter((move: any) => {
            return move.moveId && move.moveId.toLowerCase().startsWith(name.toLowerCase().replace(/ /g, "_"));
        });
        list = list.concat(...this.getAllCustomMoves().filter((move: any) => move.moveId.toLowerCase().startsWith(name.toLowerCase().replace(/ /g, "_"))));
        list = list.filter((move: any) => !alreadySetMoves.includes(move.moveId));
        if (isFast) {
            return list.filter((move: any) => move.energyDelta > 0);
        } else {
            return list.filter((move: any) => move.energyDelta < 0);
        }
    }

    static async getAllPokemonNames() {
        const response = await this.getAllPokemon();
        return response.map((pokemon: any) => ({id: pokemon.id, name: pokemon.names.English}));
    }

    static getName(key?: string, list?: any): string {
        if (key && list) {
            if (list.find((item: any) => item.id === key)) {
                return list.find((item: any) => item.id === key).name;
            } else {
                return key;
            }
        } else {
            return "???";
        }
    }

    static getKey(name?: string, list?: any): string {
        if (name?.toUpperCase() == "BAXCALIBUR") {
            return "BAXCALIBUR";
        }
        if (name?.toUpperCase() == "BASCULEGION") {
            return "BASCULEGION";
        }
        if (name && list) {
            if (list.find((item: any) => (item.name).toLowerCase() === name.toLowerCase())) {
                return list.find((item: any) => (item.name).toLowerCase() === name.toLowerCase()).id;
            } else {
                return name;
            }
        } else {
            return "???";
        }
    }

    static getGigantamaxAttack(pokemonId: any, allMoves: any, maxMoveLevel: any) {
        const moveSuffix = maxMoveLevel === 1 ? "" : maxMoveLevel;
        switch (pokemonId) {
            case "CHARIZARD_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_WILDFIRE" + moveSuffix);
            case "BUTTERFREE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_BEFUDDLE" + moveSuffix);
            case "PIKACHU_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_VOLT_CRASH" + moveSuffix);
            case "MEOWTH_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_GOLD_RUSH" + moveSuffix);
            case "MACHAMP_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_CHI_STRIKE" + moveSuffix);
            case "GENGAR_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_TERROR" + moveSuffix);
            case "LAPRAS_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_RESONANCE" + moveSuffix);
            case "EEVEE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_CUDDLE" + moveSuffix);
            case "SNORLAX_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_REPLENISH" + moveSuffix);
            case "GARBODOR_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_MALODOR" + moveSuffix);
            case "DREDNAW_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_STONESURGE" + moveSuffix);
            case "CORVIKNIGHT_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_WIND_RAGE" + moveSuffix);
            case "TOXTRICITY_LOW_KEY_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_STUN_SHOCK" + moveSuffix);        
            case "TOXTRICITY_AMPED_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_STUN_SHOCK" + moveSuffix);
            case "TOXTRICITY_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_STUN_SHOCK" + moveSuffix);
            case "ALCREMIE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_FINALE" + moveSuffix);
            case "DURALUDON_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_DEPLETION" + moveSuffix);
            case "ORBEETLE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_GRAVITAS" + moveSuffix);
            case "COALOSSAL_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_VOLCALITH" + moveSuffix);
            case "SANDACONDA_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_SANDBLAST" + moveSuffix);
            case "GRIMMSNARL_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_SNOOZE" + moveSuffix);
            case "FLAPPLE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_TARTNESS" + moveSuffix);
            case "APPLETUN_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_SWEETNESS" + moveSuffix);
            case "HATTERENE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_SMITE" + moveSuffix);
            case "COPPERAJAH_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_STEELSURGE" + moveSuffix);
            case "MELMETAL_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_MELTDOWN" + moveSuffix);
            case "KINGLER_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_FOAM_BURST" + moveSuffix);
            case "CENTISKORCH_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_CENTIFERNO" + moveSuffix);
            case "CINDERACE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_FIREBALL" + moveSuffix);
            case "RILLABOOM_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_DRUM_SOLO" + moveSuffix);
            case "INTELEON_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_HYDROSNIPE" + moveSuffix);
            case "URSHIFU_SINGLE_STRIKE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_ONE_BLOW" + moveSuffix);
            case "URSHIFU_RAPID_STRIKE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_RAPID_FLOW" + moveSuffix);
            case "BLASTOISE_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_CANNONADE" + moveSuffix);
            case "VENUSAUR_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "GMAX_VINE_LASH" + moveSuffix);
            case "ZAMAZENTA_CROWNED_SHIELD_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "MAX_BEHEMOTH_BASH" + moveSuffix);
            case "ZACIAN_CROWNED_SWORD_GIGANTAMAX":
                return allMoves.find((m: any) => m.moveId === "MAX_BEHEMOTH_BLADE" + moveSuffix);
            default:
                return null;
        }
    }

    static getDynamaxAttack(pokemonId: any, moveType: any, allMoves: any, maxMoveLevel: any, moveSelected: any = null) {
        //console.log(pokemonId);
        if (pokemonId.endsWith("_GIGANTAMAX")) {
            return this.getGigantamaxAttack(pokemonId, allMoves, maxMoveLevel);
        } else if (pokemonId == "ZACIAN_CROWNED_SWORD_FORM") {
            // Special case for Zacian's Max Behemoth Blade
            const max = maxMoveLevel === 1 ? "" : maxMoveLevel;
            let move = allMoves.find((m: any) => m.moveId === "MAX_BEHEMOTH_BLADE" );
            move.power = maxMoveLevel === 1 ? 250 : maxMoveLevel === 2 ? 300 : 350;
            return move
        } else if (pokemonId == "ZAMAZENTA_CROWNED_SHIELD_FORM") {
            // Special case for Zamazenta's Max Behemoth Bash
            const max = maxMoveLevel === 1 ? "" : maxMoveLevel;
            let move = allMoves.find((m: any) => m.moveId === "MAX_BEHEMOTH_BASH" );
            move.power = maxMoveLevel === 1 ? 250 : maxMoveLevel === 2 ? 300 : 350;
            return move;
        } else if (pokemonId == "ETERNATUS") {
            // Special case for Eternatus's Max Dynamax Cannon
            const max = maxMoveLevel === 1 ? "" : maxMoveLevel;
            let move = allMoves.find((m: any) => m.moveId === "MAX_DYNAMAX_CANNON" );
            move.power = maxMoveLevel === 1 ? 350 : maxMoveLevel === 2 ? 400 : 450;
            return move;
        } else {
            if (moveSelected?.moveId?.startsWith("HIDDEN_POWER_")) {
                return allMoves.find((m: any) => m.moveId === "MAX_STRIKE" + (maxMoveLevel === 1 ? "" : maxMoveLevel.toString()));
            }
            const move = allMoves.find((m: any) => {
                return m.type === moveType && m.moveId && m.moveId.startsWith("MAX_") && (m.moveId).endsWith(maxMoveLevel === 1 ? "" : maxMoveLevel.toString());
            });
            if (!move) {
                return null;
            } else {
                return move;
            }
        }
    }

    static getTypeComboWeaknesses(allTypes: any[], type1: any, type2?: any) {
        const type1Weaknesses = this.getTypeWeaknesses(type1, allTypes);
        let type2Weaknesses: { [key: string]: number } = {};
    
        if (type2 || type2 !== "???") {
            type2Weaknesses = this.getTypeWeaknesses(type2, allTypes);
        }
    
        const combinedWeaknesses: { [key: string]: number } = {};
    
        for (const type in type1Weaknesses) {
            combinedWeaknesses[type] = type1Weaknesses[type];
        }
    
        for (const type in type2Weaknesses) {
            if (combinedWeaknesses[type]) {
                combinedWeaknesses[type] *= type2Weaknesses[type];
            } else {
                combinedWeaknesses[type] = type2Weaknesses[type];
            }
        }
    
        return combinedWeaknesses;
    }

    static getAllWeaknesses(type1: string, type2: string, allTypes: any[]) {
        let t1Weaknesses = this.getTypeWeaknesses(this.formatTypeName(type1), allTypes);
        let t2Weaknesses = type2 ? this.getTypeWeaknesses(this.formatTypeName(type2), allTypes) : {};
        for (const type in allTypes) {
            const typeName = allTypes[type].type;
            const weakness1 = t1Weaknesses[typeName] || 1;
            const weakness2 = t2Weaknesses[typeName] || 1;
            t1Weaknesses[typeName] = weakness1 * weakness2;
        }
        return t1Weaknesses;
    }

    static hasDoubleWeaknesses(type1: string, type2: string, allTypes: any[]) {
        let t1 = this.formatTypeName(type1);
        let t2 = type2 ? this.formatTypeName(type2) : null;
        const weaknesses = this.getTypeComboWeaknesses(allTypes, t1, t2);
    
        for (const type in weaknesses) {
            if (weaknesses[type] > 1.6) {
                return true;
            }
        }
    
        return false;
    }

    static getTypeWeaknesses(type: string, allTypes: any[]) {
        let weaknesses: { [key: string]: number } = {};
        if (type === "Bird") {
            allTypes.forEach((t: any) => {
                weaknesses[t.type] = 1.6;
            });
            return weaknesses;
        }
        const objType = allTypes.find((t: any) => t.type === type);
    
        if (!objType) {
            // console.error(`Type ${type} not found in allTypes`);
            return weaknesses;
        }
    
        allTypes.forEach((t: any) => {
            if (objType.doubleDamageFrom.includes(t.type)) {
                weaknesses[t.type] = 1.6;
            } else if (objType.halfDamageFrom.includes(t.type)) {
                weaknesses[t.type] = 0.625;
            } else if (objType.noDamageFrom.includes(t.type)) {
                weaknesses[t.type] = 0.390625;
            }
        });
    
        return weaknesses;
    }

    static getEfectiveness(defendingPokemon: any, move: any, types: any, attackingPokemon?: any) {
        const defenderFirstType = this.formatTypeName(defendingPokemon.type);
        const defenderSecondType = defendingPokemon.type2 ? this.formatTypeName(defendingPokemon.type2) : null;


        //console.log(attackingPokemon);

        const defenderFirstTypeWeaknesses = this.getTypeWeaknesses(defenderFirstType, types);
        const defenderSecondTypeWeaknesses = defenderSecondType ? this.getTypeWeaknesses(defenderSecondType, types) : {};
        const effectiveness = (defenderFirstTypeWeaknesses[this.formatTypeName(move.type)] ?? 1) * (defenderSecondTypeWeaknesses[this.formatTypeName(move.type)] ?? 1);
        
        return effectiveness;
    }

    static isGoodValue(x: any, limit: number): boolean {
        let e = Math.abs(x.raw / Math.round(x.raw) - 1);
        return e < limit;
    }

    

    static CpmFinderByPokemonData(
        pokemonData: any,
        baseCPM: number,
        typeList: any,
        pokemonList: any,
        moveList: any,
        minCPMRange: number = 0.00005,
        maxCPMRange: number = 0.00005,
        jumpCPM: number = 0.00000001,
    ) {
        let minimumCPMcontender = { pokemon: null, cpm: baseCPM-minCPMRange, level: 0, defenseIV: 0, expectedDamage: 0, realDamage: 0, moveId: "", weatherBoost: 1, spread: 1 };
        let maximumCPMcontender = { pokemon: null, cpm: baseCPM+maxCPMRange, level: 0, defenseIV: 0, expectedDamage: 0, realDamage: 0, moveId: "", weatherBoost: 1, spread: 1 };

        let minContenderList: any[] = [];
        let maxContenderList: any[] = [];

        const dynamaxPokemon = Calculator.DynamaxPokemon;

        const moves = (pokemonData.cinematicMoves)
            .map((move: any) => this.getMovePBByID(move, moveList))
            .filter((move: any) => move.moveId !== "RETURN" && move.moveId !== "FRUSTRATION" && move.moveId !== "AEROBLAST_PLUS_PLUS" && move.moveId !== "SACRED_FIRE_PLUS_PLUS");


        for (let SPREAD = 1; SPREAD <= 2; SPREAD++) {
            for (let WB = 1; WB <= 1.2; WB += 0.2) {
                for (let ID = 0; ID < dynamaxPokemon.length; ID++) {
                    //console.log(dynamaxPokemon[ID]);
                    const defenderData = PoGoAPI.getPokemonPBByID(dynamaxPokemon[ID], pokemonList)[0];
                    moves.forEach((move: any) => {
                        let moveData = move;
                        for (let level = 20 ; level <= 50 ; level++) {
                            for (let defenseIV = 10 ; defenseIV <= 15 ; defenseIV++) {
                                const expectedDamage = Calculator.CalculateDamageFloatValue(
                                    moveData.power,
                                    Calculator.getEffectiveAttackRawCPM(pokemonData.stats.baseAttack,15,baseCPM),
                                    Calculator.getEffectiveDefenseRawCPM(defenderData.stats.baseDefense,defenseIV,Calculator.getCPM(level)),
                                    moveData.type == pokemonData.type || moveData.type == pokemonData.type2 ? 1.2 : 1,
                                    this.getEfectiveness(defenderData, { type: moveData.type }, typeList),
                                    moveData.type,
                                    WB * SPREAD,
                                    ["EXTREME", false, false, 0],
                                    ["EXTREME", false, false, 0]
                                )
                                const PokemonHP = Calculator.getEffectiveStaminaRawCPM(defenderData.stats.baseStamina, 15, Calculator.getCPM(level));

                                if (expectedDamage.dmg < PokemonHP && this.isGoodValue(expectedDamage, /* ((baseCPM + maxCPMRange)/baseCPM) - 1) */ minCPMRange)) {

                                    // maximum contender
                                    if (expectedDamage.raw - Math.floor(expectedDamage.raw) > 0.5) {
                                        for (let val = (baseCPM); val < (baseCPM + maxCPMRange); val += 1e-9) {
                                            const damageMax = Calculator.CalculateDamageFloatValue(
                                                moveData.power,
                                                Calculator.getEffectiveAttackRawCPM(pokemonData.stats.baseAttack,15,val),
                                                Calculator.getEffectiveDefenseRawCPM(defenderData.stats.baseDefense,defenseIV,Calculator.getCPM(level)),
                                                moveData.type == pokemonData.type || moveData.type == pokemonData.type2 ? 1.2 : 1,
                                                this.getEfectiveness(defenderData, { type: moveData.type }, typeList),
                                                moveData.type,
                                                WB * SPREAD,
                                                ["EXTREME", false, false, 0],
                                                ["EXTREME", false, false, 0]
                                            )
                                            if (damageMax.dmg > expectedDamage.dmg) {
                                                if (val < maximumCPMcontender.cpm) {
                                                    maximumCPMcontender = { pokemon: defenderData, cpm: Number((val - 1e-9).toFixed(9)), level, defenseIV, expectedDamage: expectedDamage.dmg, realDamage: expectedDamage.raw, moveId: moveData.moveId, weatherBoost: WB, spread: SPREAD };
                                                }
                                                maxContenderList.push({ pokemon: defenderData, cpm: Number((val - 1e-9).toFixed(9)), level, defenseIV, expectedDamage: expectedDamage.dmg, realDamage: expectedDamage.raw, moveId: moveData.moveId, weatherBoost: WB, spread: SPREAD });
                                                break;
                                            } 
                                        }
                                    } 
                                    else {
                                        const ResCPM = Calculator.CalculateCPMFromDamage(
                                            moveData.power,
                                            Calculator.getEffectiveAttackRawCPM(pokemonData.stats.baseAttack,15,1),
                                            Calculator.getEffectiveDefenseRawCPM(defenderData.stats.baseDefense,defenseIV,Calculator.getCPM(level))
                                            ,moveData.type == pokemonData.type || moveData.type == pokemonData.type2 ? 1.2 : 1,
                                            this.getEfectiveness(defenderData, { type: moveData.type }, typeList),
                                            moveData.type,
                                            WB * SPREAD,
                                            ["EXTREME", false, false, 0],
                                            ["EXTREME", false, false, 0], 
                                            { dmg: expectedDamage.dmg - 1 }
                                        )
                                        
                                        if (ResCPM < baseCPM && ResCPM >= (baseCPM - minCPMRange)) {
                                            if (ResCPM > minimumCPMcontender.cpm) {
                                                minimumCPMcontender = { pokemon: defenderData, cpm: Number(ResCPM.toFixed(9)), level, defenseIV, expectedDamage: expectedDamage.dmg, realDamage: expectedDamage.raw, moveId: moveData.moveId, weatherBoost: WB, spread: SPREAD };
                                            }
                                            minContenderList.push({ pokemon: defenderData, cpm: Number(ResCPM.toFixed(9)), level, defenseIV, expectedDamage: expectedDamage.dmg, realDamage: expectedDamage.raw, moveId: moveData.moveId, weatherBoost: WB, spread: SPREAD });
                                        } 
                                    }
                                }
                            }
                        }
                    });
                }
            }
        }
        minContenderList = minContenderList.sort((a, b) => b.cpm - a.cpm);
        maxContenderList = maxContenderList.sort((a, b) => a.cpm - b.cpm);
        return { minimumCPMcontender, maximumCPMcontender, minContenderList, maxContenderList };
    }
 
    static CpmFinderV2(
        attackPower: number,
        attackType: string,
        weather: string,
        baseCPM: number,
        attackStat: number,
        stabBonus: boolean,
        typeList: any,
        pokemonList: any,
        minCPMRange: number = 0.00005,
        maxCPMRange: number = 0.00005,
        jumpCPM: number = 0.00000001,
    ) {
        let minimumCPMcontender = { pokemon: null, cpm: baseCPM-minCPMRange, level: 0, defenseIV: 0, expectedDamage: 0, realDamage: 0 };
        let maximumCPMcontender = { pokemon: null, cpm: baseCPM+maxCPMRange, level: 0, defenseIV: 0, expectedDamage: 0, realDamage: 0 };

        let minContenderList = [];
        let maxContenderList = [];

        const dynamaxPokemon = Calculator.DynamaxPokemon;

        const jump = jumpCPM;

        for (let ID = 0; ID < dynamaxPokemon.length; ID++) {
            //console.log(dynamaxPokemon[ID]);
            const pokemonData = PoGoAPI.getPokemonPBByID(dynamaxPokemon[ID], pokemonList)[0];
            //console.log(pokemonData);
            for (let level = 20 ; level <= 50 ; level++) {
                for (let defenseIV = 10 ; defenseIV <= 15 ; defenseIV++) {
                    const expectedDamage = Calculator.CalculateDamageFloatValue(
                        attackPower,
                        Calculator.getEffectiveAttackRawCPM(attackStat,15,baseCPM),
                        Calculator.getEffectiveDefenseRawCPM(pokemonData.stats.baseDefense,defenseIV,Calculator.getCPM(level)),
                        stabBonus ? 1.2 : 1,
                        this.getEfectiveness(pokemonData, { type: attackType }, typeList),
                        attackType,
                        1,
                        [weather, false, false, 0],
                        [weather, false, false, 0]
                    )
                    const PokemonHP = Calculator.getEffectiveStaminaRawCPM(pokemonData.stats.baseStamina, 15, Calculator.getCPM(level));
                    if (expectedDamage.dmg < PokemonHP) {
                        let minFound = false;
                        let maxFound = false;
                        for (let val = (baseCPM - minCPMRange); val <= (baseCPM) && !minFound ; val = val + jump) {
                            const damage = Calculator.CalculateDamageFloatValue(attackPower,Calculator.getEffectiveAttackRawCPM(attackStat,15,val),Calculator.getEffectiveDefenseRawCPM(pokemonData.stats.baseDefense,defenseIV,Calculator.getCPM(level)),stabBonus ? 1.2 : 1,this.getEfectiveness(pokemonData, { type: attackType }, typeList),attackType,1,[weather, false, false, 0],[weather, false, false, 0])
                            if (damage.dmg === expectedDamage.dmg) {
                                minFound = true;
                                if (val !== (baseCPM - minCPMRange)) {
                                    if (val > minimumCPMcontender.cpm) {
                                        minimumCPMcontender = { pokemon: pokemonData, cpm: Number(val.toFixed(9)), level, defenseIV, expectedDamage: expectedDamage.dmg, realDamage: damage.raw };
                                    }
                                    minContenderList.push({ pokemon: pokemonData, cpm: Number(val.toFixed(9)), level, defenseIV, expectedDamage: expectedDamage.dmg, realDamage: damage.raw });
                                }
                            }
                        }
                        for (let val = (baseCPM + maxCPMRange); val >= (baseCPM) && !maxFound ; val = val - jump) {
                            const damage = Calculator.CalculateDamageFloatValue(attackPower,Calculator.getEffectiveAttackRawCPM(attackStat,15,val),Calculator.getEffectiveDefenseRawCPM(pokemonData.stats.baseDefense,defenseIV,Calculator.getCPM(level)),stabBonus ? 1.2 : 1,this.getEfectiveness(pokemonData, { type: attackType }, typeList),attackType,1,[weather, false, false, 0],[weather, false, false, 0]);
                            
                            if (damage.dmg === expectedDamage.dmg) {
                                maxFound = true;
                                if (val !== (baseCPM + maxCPMRange)) {
                                    if (val < maximumCPMcontender.cpm) {
                                        maximumCPMcontender = { pokemon: pokemonData, cpm: Number(val.toFixed(9)), level, defenseIV, expectedDamage: expectedDamage.dmg, realDamage: expectedDamage.raw };
                                    }
                                    maxContenderList.push({ pokemon: pokemonData, cpm: Number(val.toFixed(9)), level, defenseIV, expectedDamage: expectedDamage.dmg, realDamage: expectedDamage.raw });
                                }
                            }
                        }
                    }
                }
            }
        }
        minContenderList = minContenderList.sort((a, b) => b.cpm - a.cpm);
        maxContenderList = maxContenderList.sort((a, b) => a.cpm - b.cpm);
        return { minimumCPMcontender, maximumCPMcontender, minContenderList, maxContenderList };
    }

    static CpmFinder(
        attackPower: number,
        attackType: string,
        weather: string,
        baseCPM: number,
        attackStat: number,
        stabBonus: boolean,
        typeList: any,
        pokemonList: any
    ) {
        let minimumCPMcontender = { pokemon: null, cpm: baseCPM-0.05, level: 0, defenseIV: 0, expectedDamage: 0 };
        let maximumCPMcontender = { pokemon: null, cpm: baseCPM+0.05, level: 0, defenseIV: 0, expectedDamage: 0 };

        const dynamaxPokemon = Calculator.DynamaxPokemon;

        for (let ID = 0; ID < dynamaxPokemon.length; ID++) {
            //console.log(dynamaxPokemon[ID]);
            const pokemonData = PoGoAPI.getPokemonPBByID(dynamaxPokemon[ID], pokemonList)[0];
            //console.log(pokemonData);
            for (let level = 20 ; level <= 50 ; level++) {
                for (let defenseIV = 10 ; defenseIV <= 15 ; defenseIV++) {
                    const expectedDamage = Calculator.calculateDamage(
                        attackPower,
                        Calculator.getEffectiveAttackRawCPM(
                            attackStat,
                            15,
                            baseCPM
                        ),
                        Calculator.getEffectiveDefenseRawCPM(
                            pokemonData.stats.baseDefense,
                            defenseIV,
                            Calculator.getCPM(level)
                        ),
                        stabBonus ? 1.2 : 1,
                        this.getEfectiveness(pokemonData, { type: attackType }, typeList),
                        attackType,
                        1, // No additional bonus
                        [weather, false, false, 0],
                        [weather, false, false, 0]
                    )
                    let minFound = false;
                    let maxFound = false;
                    const PokemonHP = Calculator.getEffectiveStaminaRawCPM(pokemonData.stats.baseStamina, 15, Calculator.getCPM(level));
                    if (expectedDamage < PokemonHP) {
                        for (let val = (minimumCPMcontender.cpm); val <= (maximumCPMcontender.cpm) && !maxFound ; val = val + 0.0000001) {
                            const damage = Calculator.calculateDamage(
                                attackPower,
                                Calculator.getEffectiveAttackRawCPM(
                                    attackStat,
                                    15,
                                    val,
                                ),
                                Calculator.getEffectiveDefenseRawCPM(
                                    pokemonData.stats.baseDefense,
                                    defenseIV,
                                    Calculator.getCPM(level),
                                ),
                                stabBonus ? 1.2 : 1,
                                this.getEfectiveness(pokemonData, { type: attackType }, typeList),
                                attackType,
                                1, // No additional bonus
                                [weather, false, false, 0],
                                [weather, false, false, 0]
                            );
                            if (damage == expectedDamage && !minFound) {
                                minFound = true;
                                if (val > minimumCPMcontender.cpm) {
                                    minimumCPMcontender = { pokemon: pokemonData, cpm: val, level, defenseIV, expectedDamage };
                                }
                            }
                            if (minFound && damage > expectedDamage) {
                                maxFound = true;
                                if ( (val) < maximumCPMcontender.cpm) {
                                    maximumCPMcontender = { pokemon: pokemonData, cpm: (val), level, defenseIV, expectedDamage };
                                }
                            }
                        }
                    } else {
                    }
                }
            } 
        }
        return { minimumCPMcontender, maximumCPMcontender };
    }

    static async getDamageAttackDynamax(attackingPokemon: any, defendingPokemon: any, move: any, attackerStats: any, defenderStats: any, bonusAttacker?: any, bonusDefender?: any, raidMode?: any, maxMoveLevel?: any, additionalBonus?: any, shroomBonus?: any, dynamaxCannon: any = false) {
        const raid = raidMode ? raidMode : "normal";
        if (raid !== "normal") {
            defenderStats = this.convertStats(defenderStats, raid, defendingPokemon.pokemonId);
            bonusDefender = [bonusDefender[0], false, false, 0];
        }
        const types = await this.getTypes();
        const effectiveness = this.getEfectiveness(defendingPokemon, move, types);;
        const cannonBonus = attackingPokemon.pokemonId === "ZACIAN_CROWNED_SWORD_FORM" || attackingPokemon.pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM" ? 0 : dynamaxCannon ? ((maxMoveLevel + 1) === 4 ? 100 : 50) : 0;
        return Calculator.calculateDamage(
            move.power + cannonBonus,
            Calculator.getEffectiveAttackRawCPM(attackingPokemon.stats.baseAttack, attackerStats[1], Calculator.getCPM(attackerStats[0])), 
            Calculator.getEffectiveDefenseRawCPM(defendingPokemon.stats.baseDefense, defenderStats[2], (raid === "raid-custom-dmax" || raid === "raid-custom-gmax") ? defenderStats[0] : Calculator.getCPM(defenderStats[0])),
            attackingPokemon.type == move.type || attackingPokemon?.type2 == move.type ? 1.2 : 1, 
            effectiveness,
            move.type,
            additionalBonus ? additionalBonus : 1,
            bonusAttacker,
            bonusDefender,
            shroomBonus
        )
    }

    static async getDamageAttack(attackingPokemon: any, defendingPokemon: any, move: any, attackerStats: any, defenderStats: any, bonusAttacker?: any, bonusDefender?: any, raidMode?: any, additionalBonus?: any, shroomBonus?: any) {
        const raid = raidMode ? raidMode : "normal";
        if (raid !== "normal") {
            defenderStats = this.convertStats(defenderStats, raid, defendingPokemon.pokemonId);
            bonusAttacker = [bonusAttacker[0], this.isShadow(attackingPokemon.pokemonId), bonusAttacker[2], bonusAttacker[3]];
            bonusDefender = [bonusDefender[0], this.isShadow(defendingPokemon.pokemonId), false, 0];
        }
        //console.log(defenderStats, raidMode);
        const types = await this.getTypes();
        const effectiveness = this.getEfectiveness(defendingPokemon, move, types);
        console.log(move.power,
            Calculator.getEffectiveAttackRawCPM(attackingPokemon.stats.baseAttack, attackerStats[1], Calculator.getCPM(attackerStats[0])),
            Calculator.getEffectiveDefenseRawCPM(defendingPokemon.stats.baseDefense, defenderStats[2], (raid === "raid-custom-dmax" || raid === "raid-custom-gmax") ? defenderStats[0] : Calculator.getCPM(defenderStats[0])),
            attackingPokemon.type == move.type || attackingPokemon?.type2 == move.type ? 1.2 : 1,
            effectiveness,
            move.type,
            additionalBonus ? additionalBonus : 1,
            bonusAttacker,
            bonusDefender,
            shroomBonus
        )
        return Calculator.calculateDamage(
            move.power, 
            Calculator.getEffectiveAttackRawCPM(attackingPokemon.stats.baseAttack, attackerStats[1], Calculator.getCPM(attackerStats[0])), 
            Calculator.getEffectiveDefenseRawCPM(defendingPokemon.stats.baseDefense, defenderStats[2], ((raid === "raid-custom-dmax" || raid === "raid-custom-gmax") ? defenderStats[0] : Calculator.getCPM(defenderStats[0]))),
            attackingPokemon.type == move.type || attackingPokemon?.type2 == move.type ? 1.2 : 1, 
            effectiveness,
            move.type,
            additionalBonus ? additionalBonus : 1,
            bonusAttacker,
            bonusDefender,
            shroomBonus
        );
    }

    static getDamageRawCPM(
        attacker: any, 
        defender: any, 
        move: any, 
        types: any, 
        attackerStats: any, 
        defenderStats: any, 
        bonusAttacker?: any, 
        bonusDefender?: any, 
        raidMode?: any,
        shroomBonus?: any,
        damageMultiplier?: any,
        attackBonus?: any
    ) {
        const raid = raidMode ? raidMode : "normal";
        if (raid !== "normal") {
            defenderStats = this.convertStats(defenderStats, raid, defender.pokemonId);
            bonusDefender = [bonusDefender[0], this.isShadow(defender.pokemonId), false, 0];
        }
        //console.log(attacker.pokemonId + " " + defender.pokemonId + " " + move.moveId + " " + types + " " + attackerStats + " " + defenderStats + " " + bonusAttacker + " " + bonusDefender + " " + raidMode + " " + shroomBonus + " " + damageMultiplier);
        const effectiveness = this.getEfectiveness(defender, move, types);
        return Calculator.calculateDamage(
            move.power, 
            Calculator.getEffectiveAttackRawCPM(attacker.stats.baseAttack, attackerStats[1] , attackerStats[0]), 
            Calculator.getEffectiveDefenseRawCPM(defender.stats.baseDefense, defenderStats[2], defenderStats[0]),
            attacker.type == move.type || attacker?.type2 == move.type ? 1.2 : 1, 
            effectiveness,
            move.type,
            damageMultiplier ? damageMultiplier : 1,
            bonusAttacker,
            bonusDefender,
            shroomBonus ? shroomBonus : 1
        );
    }

    static getAllDamageValuesFromTargetMove(
        attacker: any, 
        defender: any, 
        move: any, 
        types: any, 
        attackerStats: any, 
        defenderStats: any, 
        bonusAttacker?: any, 
        bonusDefender?: any, 
        raidMode?: any,
        shroomBonus?: any,
        damageMultiplier?: any,
        isDynamaxBoss = false,
        realRaidMode = "normal"
    ) {
        const raid = raidMode ? raidMode : "normal";
        if (raid !== "normal") {
            defenderStats = this.convertStats(defenderStats, raid, defender.pokemonId);
            bonusDefender = [bonusDefender[0], false, false, 0];
        }
        // console.log(attacker.pokemonId + " " + defender.pokemonId + " " + move.moveId + " " + types + " " + attackerStats + " " + defenderStats + " " + bonusAttacker + " " + bonusDefender + " " + raidMode + " " + shroomBonus + " " + damageMultiplier);
        const effectiveness = this.getEfectiveness(defender, move, types);
        const multiplierArray = realRaidMode === "raid-t6-gmax" || raidMode === "raid-t6-gmax-standard" ? [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 1] : [0.3, 0.4, 0.5, 0.6, 1];
        return multiplierArray.map(mult => Calculator.calculateDamage(
            move.power, 
            Calculator.getEffectiveAttackRawCPM(attacker.stats.baseAttack, attackerStats[1] , isDynamaxBoss ? attackerStats[0] : Calculator.getCPM(attackerStats[0])), 
            Calculator.getEffectiveDefenseRawCPM(defender.stats.baseDefense, defenderStats[2], (raid === "raid-custom-dmax" || raid === "raid-custom-gmax") ? defenderStats[0] : Calculator.getCPM(defenderStats[0])),
            attacker.type == move.type || attacker?.type2 == move.type ? 1.2 : 1,
            effectiveness,
            move.type,
            mult * (damageMultiplier ? damageMultiplier : 1),
            bonusAttacker,
            bonusDefender,
            shroomBonus ? shroomBonus : 1
        ));
    }
    
    static getDamage(
        attacker: any, 
        defender: any, 
        move: any, 
        types: any, 
        attackerStats: any, 
        defenderStats: any, 
        bonusAttacker?: any, 
        bonusDefender?: any, 
        raidMode?: any,
        outsideBonus?: any,
        damageMultiplier?: any,
        isDynamaxBoss = false,
        useDefaultRaidSettings = false
    ) {
        const raid = raidMode ? raidMode : "normal";
        if (raid !== "normal") {
            defenderStats = this.convertStats(defenderStats, raid, defender.pokemonId);
            bonusDefender = [bonusDefender[0], this.isShadow(defender.pokemonId), false, 0];
        }
        //console.log(attacker.pokemonId,defender.pokemonId,move.moveId ,types,attackerStats,defenderStats ,bonusAttacker,bonusDefender , raidMode , damageMultiplier);
        const effectiveness = this.getEfectiveness(defender, move, types, attacker);
        /*
        console.log (move.power,
            Calculator.getEffectiveAttackRawCPM(attacker.stats.baseAttack, attackerStats[1] , isDynamaxBoss ? attackerStats[0] : Calculator.getCPM(attackerStats[0])),
            Calculator.getEffectiveDefenseRawCPM(defender.stats.baseDefense, defenderStats[2], (raid === "raid-custom-dmax" || raid === "raid-custom-gmax") ? defenderStats[0] : Calculator.getCPM(defenderStats[0])),
            attacker.type == move.type || attacker?.type2 == move.type ? 1.2 : 1,
            effectiveness,
            move.type,
            damageMultiplier ? damageMultiplier : 1,
            [bonusAttacker[0], this.isShadow(attacker.pokemonId), bonusAttacker[2], bonusAttacker[3]],
            bonusDefender,
            outsideBonus ? outsideBonus : 1
        )
        */
        return Calculator.calculateDamage(
            move.power, 
            Calculator.getEffectiveAttackRawCPM(attacker.stats.baseAttack, attackerStats[1] , isDynamaxBoss ? attackerStats[0] : Calculator.getCPM(attackerStats[0])), 
            Calculator.getEffectiveDefenseRawCPM(defender.stats.baseDefense, defenderStats[2], (raid === "raid-custom-dmax" || raid === "raid-custom-gmax") ? defenderStats[0] : Calculator.getCPM(defenderStats[0])),
            attacker.type == move.type || attacker?.type2 == move.type ? 1.2 : 1,
            effectiveness,
            move.type,
            damageMultiplier ? damageMultiplier : 1,
            [bonusAttacker[0], this.isShadow(attacker.pokemonId), bonusAttacker[2], bonusAttacker[3]],
            bonusDefender,
            outsideBonus ? outsideBonus : 1,
            useDefaultRaidSettings
        );
    }

    static getDamageEnraged(attacker: any, defender: any, move: any, types: any, attackerStats: any, defenderStats: any, bonusAttacker?: any, bonusDefender?: any, raidMode?: any, attackEnraged?: boolean, damageMultiplier?: any, defMultFactor: any = 2.2, useDefaultRaidSettings = false) {
        const raid = raidMode ? raidMode : "normal";
        if (raid !== "normal") {
            defenderStats = this.convertStats(defenderStats, raid);
            bonusDefender = [bonusDefender[0], this.isShadow(defender.pokemonId), false, 0];
        }
        //console.log(types);
        const effectiveness = this.getEfectiveness(defender, move, types);

        const EnragedBaseAttack = Math.floor(Calculator.getEffectiveAttack(attacker.stats.baseAttack, attackerStats[1] , attackerStats[0]) * 0.8) + Calculator.getEffectiveAttack(attacker.stats.baseAttack, attackerStats[1] , attackerStats[0]); 
        const EnragedBaseDefense = Math.floor(Calculator.getEffectiveDefense(defender.stats.baseDefense, defenderStats[2], defenderStats[0]) * defMultFactor) + Calculator.getEffectiveDefense(defender.stats.baseDefense, defenderStats[2], defenderStats[0]);

        return Calculator.calculateDamage(
            move.power, 
            attackEnraged ? EnragedBaseAttack : Calculator.getEffectiveAttack((attacker.stats.baseAttack) , attackerStats[1] , attackerStats[0]), 
            attackEnraged ? Calculator.getEffectiveDefense((defender.stats.baseDefense), defenderStats[2], defenderStats[0]) : EnragedBaseDefense,
            attacker.type == move.type || attacker?.type2 == move.type ? 1.2 : 1, 
            effectiveness,
            move.type,
            ((damageMultiplier || damageMultiplier !== 0) ? damageMultiplier : 1),
            [bonusAttacker[0], this.isShadow(attacker.pokemonId), bonusAttacker[2], bonusAttacker[3]],
            bonusDefender,
            1,
            useDefaultRaidSettings
        );
    }

    static convertStats(defenderStats: any, raidMode: any, defenderId?: any) {
        if (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") {
            return defenderStats;
        }
        // Mapas para valores fijos
        const baseStats: Record<string, number[]> = {
            "raid-t1": [5001, 15, 15, 600],
            "raid-t3": [5003, 15, 15, 3600],
            "raid-t4": [5005, 15, 15, 9000],
            "raid-mega": [5005, 15, 15, 9000],
            "raid-t5": [5005, 15, 15, 15000],
            "raid-elite": [100, 15, 15, 20000],
            "raid-primal": [5005, 15, 15, 22500],
            "raid-mega-leg": [5005, 15, 15, 22500],
            "raid-t7-supermega": [5005, 15, 15, 25000],
            "raid-t1-dmax": [8001, 15, 15, 1700],
            "raid-t2-dmax": [8002, 15, 15, 5000],
            "raid-t3-dmax": [8003, 15, 15, 10000],
            "raid-t4-dmax": [8004, 15, 15, 20000],
            "raid-t6-gmax-standard": [8006, 15, 15, 115000],
            "raid-t1-shadow": [6001, 15, 15, 600],
            "raid-t3-shadow": [6003, 15, 15, 4000],
            "raid-t5-shadow": [6005, 15, 15, 15000],
        };

        const t5dmaxStats: Record<string, number[]> = {
            DUMMY: [8005243, 15, 15, 20000],
            RAIKOU: [8005243, 15, 15, 25000],
            ENTEI: [8005244, 15, 15, 27000],
            SUICUNE: [8005245, 15, 15, 22000],
            ARTICUNO: [8005144, 15, 15, 17500],
            MOLTRES: [8005144, 15, 15, 20000],
            ZAPDOS: [8005144, 15, 15, 13000],
            LATIOS: [8005244, 15, 15, 22500],   
            LATIAS: [8005144, 15, 15, 28000],
            LUGIA: [8005244, 15, 15, 18000],
            HO_OH: [8005144, 15, 15, 25000],
            REGICE: [8005243, 15, 15, 20000],
            REGIROCK: [8005243, 15, 15, 20000],
            REGISTEEL: [8005245, 15, 15, 18000],
            UXIE: [8005245, 15, 15, 17000],
            MESPRIT: [8006003, 15, 15, 17000],
            AZELF: [8005243, 15, 15, 22000],
            DIALGA: [8003, 15, 15, 17000],
            PALKIA: [8003, 15, 15, 18000],
            REGIDRAGO: [8005243, 15, 15, 40000],
        };

        const t6gmaxStats: Record<string, number[]> = {
            VENUSAUR_GIGANTAMAX: [8006003, 15, 15, 90000],
            CHARIZARD_GIGANTAMAX: [8006003, 15, 15, 70000],
            BLASTOISE_GIGANTAMAX: [8006003, 15, 15, 75000],
            GENGAR_GIGANTAMAX: [8006003, 15, 15, 70000],
            LAPRAS_GIGANTAMAX: [8006003, 15, 15, 80000],
            MACHAMP_GIGANTAMAX: [8005, 15, 15, 100000],
            SNORLAX_GIGANTAMAX: [8006132, 15, 15, 135000],
            KINGLER_GIGANTAMAX: [8006003, 15, 15, 100000],
            TOXTRICITY_AMPED_GIGANTAMAX: [8005245, 15, 15, 100000],
            TOXTRICITY_LOW_KEY_GIGANTAMAX: [8005245, 15, 15, 100000],
            TOXTRICITY_GIGANTAMAX: [8005245, 15, 15, 100000],
            RILLABOOM_GIGANTAMAX: [100, 15, 15, 120000],
            INTELEON_GIGANTAMAX: [8005245, 15, 15, 100000],
            CINDERACE_GIGANTAMAX: [8005243, 15, 15, 80000],
            BUTTERFREE_GIGANTAMAX: [8006003, 15, 15, 100000],
            GARBODOR_GIGANTAMAX: [8006569, 15, 15, 100000],
            GRIMMSNARL_GIGANTAMAX: [8006861, 15, 15, 70000],
            ETERNATUS_ETERNAMAX_FORM: [8005244, 15, 15, 60000],
            MEOWTH_GIGANTAMAX: [8006052, 15, 15, 80000],
            PIKACHU_GIGANTAMAX: [8006025, 15, 15, 80000],
            DURALUDON_GIGANTAMAX: [100, 15, 15, 50000]
        };

        // DMAX Tier 5
        if (raidMode === "raid-t5-dmax") {
            if (defenderId && t5dmaxStats[defenderId]) {
                return t5dmaxStats[defenderId];
            }
            // Default for t5-dmax
            return [8005, 15, 15, defenderId ? 20000 : 22500];
        }

        if (raidMode === "raid-t6-gmax-standard") {
            // Default for t6-gmax-standard
            return [8006003, 15, 15, 100000];
        }

        // GMAX Tier 6
        if (raidMode === "raid-t6-gmax") {
            if (defenderId && t6gmaxStats[defenderId]) {
                return t6gmaxStats[defenderId];
            }
            // Default for t6-gmax
            return [8006003, 15, 15, 100000];
        }

        // Otros modos con valores fijos
        if (baseStats[raidMode]) {
            return baseStats[raidMode];
        }

        // Por defecto, devuelve los stats originales
        return defenderStats;
    }

    static getRaidHealth (raidMode: any) {
        if (raidMode === "raid-t1" || raidMode === "raid-t1-shadow") {
            return 600;
        } else if (raidMode === "raid-t3" || raidMode === "raid-t3-shadow") {
            return 4000;
        } else if (raidMode === "raid-t4" || raidMode === "raid-mega") {
            return 9000;
        } else if (raidMode === "raid-t5" || raidMode === "raid-t5-shadow") {
            return 15000;
        } else if (raidMode === "raid-elite") {
            return 20000;
        } else if (raidMode === "raid-t7-supermega") {
            return 25000;
        } else if (raidMode === "raid-primal" || raidMode === "raid-mega-leg") {
            return 22500;
        } else {
            return 0;
        }
    }

    static getDynamaxDelayAfterMove (raidMode: any, defenderId?: any) {
        if (raidMode === "raid-t5-dmax" || raidMode === "raid-custom-dmax") {
            return [0, 500];
        } else {
            return [0, 0];
        }
    }

    static getDynamaxRaidDelays (raidMode: any, defenderId?: any) {
        if (raidMode === "raid-t1-dmax") {
            return [9500, 10000]
        } else if (raidMode === "raid-t2-dmax") {
            return [9500, 10000]
        } else if (raidMode === "raid-t3-dmax") {
            return [9500, 10000]
        } else if (raidMode === "raid-t4-dmax") {
            return [9500, 10000]
        } else if (raidMode === "raid-t5-dmax") {
            return [6500, 7000]
        } else if (raidMode === "raid-t6-gmax" || raidMode === "raid-t6-gmax-standard") {
            return [2500, 5000]
        } else if (raidMode === "raid-custom-dmax") {
            return [6500, 7000]
        } else if (raidMode === "raid-custom-gmax") {
            return [2500, 5000]
        } else {
            return [9500, 10000]
        }
    }

    static getDynamaxDodgeWindow (raidMode: any, defenderId?: any) {
        if (raidMode === "raid-t6-gmax" || raidMode === "raid-t6-gmax-standard") {
            return 4000;
        } else if (raidMode === "raid-custom-dmax") {
            return 2000;
        } else if (raidMode === "raid-custom-gmax") {
            return 4000;
        } else {
            return 2000;
        }
    }

    /**
     * Simulates a battle between two pokemon
     * 
     * @param attacker 
     * @param defender 
     * @param quickMove 
     * @param chargedMove 
     * @returns 
     */
    static async simulate(attacker: any, defender: any, quickMove: any, chargedMove: any, attackerStats: any, defenderStats: any, raidMode: any, bonusAttacker: any, bonusDefender: any, bladeBoost: boolean = false, dynamicBoost: boolean = false) {
        if (raidMode !== "normal") {
            defenderStats = this.convertStats(defenderStats, raidMode);
        }
        const types = await this.getTypes();
        let energy = 0;
        let time = 0;
        let damage = 0;
        let quickAttackUses = 0;
        let chargedAttackUses = 0;
        let turn = 0;
        let graphic = [];
        let maxHealth = Calculator.getEffectiveStamina(defender.stats.baseStamina, defenderStats[3], defenderStats[0]);
        if (raidMode !== "normal") {
            maxHealth = this.getRaidHealth(raidMode);
        }
        while (damage <= maxHealth) {
            // WARNING: chargedMove.energy is negative
            if (energy >= -chargedMove.energyDelta) {
                const projectedDamageCharged = this.getDamage(attacker, defender, chargedMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, 1, bladeBoost ? Calculator.BladeBoost(raidMode) : (dynamicBoost && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1));
                const projectedDamageQuick = this.getDamage(attacker, defender, quickMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, 1, bladeBoost ? Calculator.BladeBoost(raidMode) : (dynamicBoost && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1));
                if ((damage + (projectedDamageQuick * chargedMove.durationMs / quickMove.durationMs) < maxHealth)) {
                    if ((projectedDamageCharged > (projectedDamageQuick * (Math.floor(chargedMove.durationMs / quickMove.durationMs))))) {
                        energy = energy + chargedMove.energyDelta <= 0 ? 0 : energy + chargedMove.energyDelta;
                        time += chargedMove.durationMs;
                        chargedAttackUses++;
                        damage += this.getDamage(attacker, defender, chargedMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, 1, bladeBoost ? Calculator.BladeBoost(raidMode) : (dynamicBoost && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1));
                        turn++;
                        graphic.push({"turn": turn, "type": "charged"});
                    } else {
                        damage += this.getDamage(attacker, defender, quickMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, 1, bladeBoost ? Calculator.BladeBoost(raidMode) : (dynamicBoost && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1));
                        time += quickMove.durationMs;
                        energy += quickMove.energyDelta;
                        if (energy > 100) {
                            energy = 100;
                        }
                        quickAttackUses++;
                        turn++;
                        graphic.push({"turn": turn, "type": "quick"});
                    }
                    if (damage >= maxHealth) {
                        break;
                    }
                } else {
                    damage += this.getDamage(attacker, defender, quickMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, 1, bladeBoost ? Calculator.BladeBoost(raidMode) : (dynamicBoost && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1));
                    time += quickMove.durationMs;
                    energy += quickMove.energyDelta;
                    if (energy > 100) {
                        energy = 100;
                    }
                    quickAttackUses++;
                    turn++;
                    graphic.push({"turn": turn, "type": "quick"});
                }
                if (damage >= maxHealth) {
                    break;
                }
            }
            else {
                damage += this.getDamage(attacker, defender, quickMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, 1, bladeBoost ? Calculator.BladeBoost(raidMode) : (dynamicBoost && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1));
                time += quickMove.durationMs;
                energy += quickMove.energyDelta;
                if (energy > 100) {
                    energy = 100;
                }
                quickAttackUses++;
                turn++;
                graphic.push({"turn": turn, "type": "quick"});
                if (damage >= maxHealth) {
                    break;
                }
            }
        }
        return {time, quickAttackUses, chargedAttackUses, graphic};
    }

    static simulateBreakpoints(attacker: any, defender: any, quickMove: any, chargedMove: any, attackerStats: any, defenderStats: any, raidMode: any, bonusAttacker: any, bonusDefender: any, types: any) {
        if (raidMode !== "normal") {
            defenderStats = this.convertStats(defenderStats, raidMode);
        }
        let energy = 0;
        let time = 0;
        let damage = 0;
        let quickAttackUses = 0;
        let chargedAttackUses = 0;
        let turn = 0;
        let graphic = [];
        let maxHealth = Calculator.getEffectiveStamina(defender.stats.baseStamina, defenderStats[3], defenderStats[0]);
        if (raidMode !== "normal") {
            maxHealth = this.getRaidHealth(raidMode);
        }
        while (damage <= maxHealth) {
            damage += this.getDamage(attacker, defender, quickMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender);
            time += quickMove.durationMs;
            energy += quickMove.energyDelta;
            if (energy > 100) {
                energy = 100;
            }
            quickAttackUses++;
            turn++;
            graphic.push({"turn": turn, "type": "quick"});
            if (damage >= maxHealth) {
                break;
            }
            
            // WARNING: chargedMove.energy is negative
            if (energy >= -chargedMove.energyDelta) {
                const projectedDamageCharged = this.getDamage(attacker, defender, chargedMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender);
                const projectedDamageQuick = this.getDamage(attacker, defender, quickMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender);
                if ((damage + (projectedDamageQuick * chargedMove.durationMs / quickMove.durationMs) < maxHealth)) {
                    if ((projectedDamageCharged > (projectedDamageQuick * (Math.floor(chargedMove.durationMs / quickMove.durationMs))))) {
                        energy = energy + chargedMove.energyDelta <= 0 ? 0 : energy + chargedMove.energyDelta;
                        time += chargedMove.durationMs;
                        chargedAttackUses++;
                        damage += this.getDamage(attacker, defender, chargedMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender);
                        turn++;
                        graphic.push({"turn": turn, "type": "charged"});
                    }
                }
            }
        }
        return {time, quickAttackUses, chargedAttackUses, graphic};
    }

    static getMegaMoves() {
        return this.megaMoves;
    }

    static megaMoves = [
            "DYNAMIC_PUNCH_PLUS",
            "FUTURE_SIGHT_PLUS",
            "ACID_SPRAY_PLUS",
            "PSYBEAM_PLUS",
            "OUTRAGE_PLUS",
            "BRICK_BREAK_PLUS",
            "DRILL_PECK_PLUS",
            "VOLT_TACKLE_PLUS",
            "ZAP_CANNON_PLUS",
            "LIQUIDATION_PLUS",
            "SEED_BOMB_PLUS",
            "MYSTICAL_FIRE_PLUS",
            "SURF_PLUS",
            "FELL_STINGER_PLUS",
            "DARK_PULSE_PLUS",
            "BRAVE_BIRD_PLUS",
            "DISCHARGE_PLUS",
            "NIGHT_SHADE_PLUS",
            "OMINOUS_WIND_PLUS",
            "FRENZY_PLANT_PLUS",
            "DRAGON_CLAW_PLUS",
            "BLAST_BURN_PLUS",
            "HYDRO_CANNON_PLUS",
            "HURRICANE_PLUS",
            "PSYSHOCK_PLUS",
            "SHADOW_BALL_PLUS",
            "AERIAL_ACE_PLUS",
            "PAYBACK_PLUS",
            "SOLAR_BEAM_PLUS",
            "BREAKING_SWIPE_PLUS",
            "THUNDER_PUNCH_PLUS",
            "GYRO_BALL_PLUS",
            "X_SCISSOR_PLUS",
            "LUNGE_PLUS",
            "STONE_EDGE_PLUS",
            "LEAF_BLADE_PLUS",
            "BLAZE_KICK_PLUS",
            "MUDDY_WATER_PLUS",
            "DAZZLING_GLEAM_PLUS",
            "PLAY_ROUGH_PLUS",
            "HEAVY_SLAM_PLUS",
            "HIGH_JUMP_KICK_PLUS",
            "CRUNCH_PLUS",
            "HEAT_WAVE_PLUS",
            "DISARMING_VOICE_PLUS",
            "SHADOW_PUNCH_PLUS",
            "FLASH_CANNON_PLUS",
            "NIGHT_SLASH_PLUS",
            "SHADOW_SNEAK_PLUS",
            "FLY_PLUS",
            "METEOR_MASH_PLUS",
            "MIST_BALL_PLUS",
            "LUSTER_PURGE_PLUS",
            "DRAGON_ASCENT_PLUS",
            "CLOSE_COMBAT_PLUS",
            "EARTHQUAKE_PLUS",
            "DRACO_METEOR_PLUS",
            "AURA_SPHERE_PLUS",
            "FOCUS_BLAST_PLUS",
            "BLIZZARD_PLUS",
            "MAGMA_STORM_PLUS",
            "FLAME_CHARGE_PLUS",
            "DRILL_RUN_PLUS",
            "DRAINING_KISS_PLUS",
            "MEGAHORN_PLUS",
            "WILD_CHARGE_PLUS",
            "EARTH_POWER_PLUS",
            "FIRE_BLAST_PLUS",
            "PSYCHIC_PLUS",
            "CROSS_CHOP_PLUS",
            "SLUDGE_WAVE_PLUS",
            "FLYING_PRESS_PLUS",
            "POWER_GEM_PLUS",
            "DRAIN_PUNCH_PLUS",
            "IRON_HEAD_PLUS",
            "PLASMA_FISTS_PLUS",
            "FLAMETHROWER_PLUS",
            "METEOR_BEAM_PLUS",
            "DRAGON_PULSE_PLUS",
            "ICICLE_SPEAR_PLUS",
            "ROCK_SLIDE_PLUS",
            "CHILLING_WATER_PLUS",
            "MOONBLAST_PLUS",
            "WEATHER_BALL_ICE_PLUS",
            "ICE_BEAM_PLUS",
            "SACRED_SWORD_PLUS",
            "UPPER_HAND_PLUS",
            "TWISTER_PLUS",
        ];

    static IsMegaChargedMove(moveId: string) {
        if (!moveId) return false;
        
        return this.megaMoves.some((megaMove) => {
            if (moveId.startsWith(megaMove)) {
                return true;
            }
        });
    }

    static HasMegaChargedMove(pokemonId: string, megaLevel: number) {
        let megaMove = null;
        switch (pokemonId) {
            case "MEWTWO_MEGA_X":
                megaMove = "DYNAMIC_PUNCH_PLUS";
                break;
            case "MEWTWO_MEGA_Y":
                megaMove = "FUTURE_SIGHT_PLUS";
                break;
            case "VICTREEBEL_MEGA":
                megaMove = "ACID_SPRAY_PLUS";
                break;
            case "MALAMAR_MEGA":
                megaMove =  "PSYBEAM_PLUS";
                break;
            case "DRAGONITE_MEGA":
                megaMove =  "OUTRAGE_PLUS";
                break;
            case "FALINKS_MEGA":
                megaMove =  "BRICK_BREAK_PLUS";
                break;
            case "SKARMORY_MEGA":
                megaMove =  "DRILL_PECK_PLUS";
                break;
            case "RAICHU_MEGA_X":
                megaMove =  "VOLT_TACKLE_PLUS";
                break;
            case "RAICHU_MEGA_Y":
                megaMove =  "ZAP_CANNON_PLUS";
                break;
            case "STARMIE_MEGA":
                megaMove =  "LIQUIDATION_PLUS";
                break;
            case "CHESNAUGHT_MEGA":
                megaMove =  "SEED_BOMB_PLUS";
                break;
            case "DELPHOX_MEGA":
                megaMove =  "MYSTICAL_FIRE_PLUS";
                break;
            case "GRENINJA_MEGA":
                megaMove =  "SURF_PLUS";
                break;
            case "BEEDRILL_MEGA":
                megaMove =  "FELL_STINGER_PLUS";
                break;
            case "HOUNDOOM_MEGA":
                megaMove =  "DARK_PULSE_PLUS";
                break;
            case "STARAPTOR_MEGA":
                megaMove =  "BRAVE_BIRD_PLUS";
                break;
            case "MANECTRIC_MEGA":
                megaMove =  "DISCHARGE_PLUS";
                break;
            case "SABLEYE_MEGA":
                megaMove = "NIGHT_SHADE_PLUS";
                break;
            case "CHANDELURE_MEGA":
                megaMove = "OMINOUS_WIND_PLUS";
                break;
            case "VENUSAUR_MEGA":
                megaMove = "FRENZY_PLANT_PLUS";
                break;
            case "CHARIZARD_MEGA_X":
                megaMove = "DRAGON_CLAW_PLUS";
                break;
            case "CHARIZARD_MEGA_Y":
                megaMove = "BLAST_BURN_PLUS";
                break;
            case "BLASTOISE_MEGA":
                megaMove = "HYDRO_CANNON_PLUS";
                break;
            case "PIDGEOT_MEGA":
                megaMove = "HURRICANE_PLUS";
                break;
            case "ALAKAZAM_MEGA":
                megaMove = "PSYSHOCK_PLUS";
                break;
            case "GENGAR_MEGA":
                megaMove = "SHADOW_BALL_PLUS";
                break;
            case "PINSIR_MEGA":
                megaMove = "AERIAL_ACE_PLUS";
                break;
            case "GYARADOS_MEGA":
                megaMove = "PAYBACK_PLUS";
                break;
            case "MEGANIUM_MEGA":
                megaMove = "SOLAR_BEAM_PLUS";
                break;
            case "FERALIGATR_MEGA":
                megaMove = "BREAKING_SWIPE_PLUS";
                break;
            case "AMPHAROS_MEGA":
                megaMove = "THUNDER_PUNCH_PLUS";
                break;
            case "STEELIX_MEGA":
                megaMove = "GYRO_BALL_PLUS";
                break;
            case "SCIZOR_MEGA":
                megaMove = "X_SCISSOR_PLUS";
                break;
            case "HERACROSS_MEGA":
                megaMove = "LUNGE_PLUS";
                break;
            case "TYRANITAR_MEGA":
                megaMove = "STONE_EDGE_PLUS";
                break;
            case "SCEPTILE_MEGA":
                megaMove = "LEAF_BLADE_PLUS";
                break;
            case "BLAZIKEN_MEGA":
                megaMove = "BLAZE_KICK_PLUS";
                break;
            case "SWAMPERT_MEGA":
                megaMove = "MUDDY_WATER_PLUS";
                break;
            case "GARDEVOIR_MEGA":
                megaMove = "DAZZLING_GLEAM_PLUS";
                break;
            case "MAWILE_MEGA":
                megaMove = "PLAY_ROUGH_PLUS";
                break;
            case "AGGRON_MEGA":
                megaMove = "HEAVY_SLAM_PLUS";
                break;
            case "MEDICHAM_MEGA":
                megaMove = "HIGH_JUMP_KICK_PLUS";
                break;
            case "SHARPEDO_MEGA":
                megaMove = "CRUNCH_PLUS";
                break;
            case "CAMERUPT_MEGA":
                megaMove = "HEAT_WAVE_PLUS";
                break;
            case "ALTARIA_MEGA":
                megaMove = "DISARMING_VOICE_PLUS";
                break;
            case "BANETTE_MEGA":
                megaMove = "SHADOW_PUNCH_PLUS";
                break;
            case "CHIMECHO_MEGA":
                megaMove = "FLASH_CANNON_PLUS";
                break;
            case "ABSOL_MEGA":
                megaMove = "NIGHT_SLASH_PLUS";
                break;
            case "ABSOL_MEGA_Z":
                megaMove = "SHADOW_SNEAK_PLUS";
                break;
            case "SALAMENCE_MEGA":
                megaMove = "FLY_PLUS";
                break;
            case "METAGROSS_MEGA":
                megaMove = "METEOR_MASH_PLUS";
                break;
            case "LATIAS_MEGA":
                megaMove = "MIST_BALL_PLUS";
                break;
            case "LATIOS_MEGA":
                megaMove = "LUSTER_PURGE_PLUS";
                break;
            case "RAYQUAZA_MEGA":
                megaMove = "DRAGON_ASCENT_PLUS";
                break;
            case "LOPUNNY_MEGA":
                megaMove = "CLOSE_COMBAT_PLUS";
                break;
            case "GARCHOMP_MEGA":
                megaMove = "EARTHQUAKE_PLUS";
                break;
            case "GARCHOMP_MEGA_Z":
                megaMove = "DRACO_METEOR_PLUS";
                break;
            case "LUCARIO_MEGA":
                megaMove = "AURA_SPHERE_PLUS";
                break;
            case "LUCARIO_MEGA_Z":
                megaMove = "FOCUS_BLAST_PLUS";
                break;
            case "ABOMASNOW_MEGA":
                megaMove = "BLIZZARD_PLUS";
                break;
            case "HEATRAN_MEGA":
                megaMove = "MAGMA_STORM_PLUS";
                break;
            case "EMBOAR_MEGA":
                megaMove = "FLAME_CHARGE_PLUS";
                break;
            case "EXCADRILL_MEGA":
                megaMove = "DRILL_RUN_PLUS";
                break;
            case "AUDINO_MEGA":
                megaMove = "DRAINING_KISS_PLUS";
                break;
            case "SCOLIPEDE_MEGA":
                megaMove = "MEGAHORN_PLUS";
                break;
            case "EELEKTROSS_MEGA":
                megaMove = "WILD_CHARGE_PLUS";
                break;
            case "GOLURK_MEGA":
                megaMove = "EARTH_POWER_PLUS";
                break;
            case "PYROAR_MEGA":
                megaMove = "FIRE_BLAST_PLUS";
                break;
            case "MEOWSTIC_MEGA":
                megaMove = "PSYCHIC_PLUS";
                break;
            case "BARBARACLE_MEGA":
                megaMove = "CROSS_CHOP_PLUS";
                break;
            case "DRAGALGE_MEGA":
                megaMove = "SLUDGE_WAVE_PLUS";
                break;
            case "HAWLUCHA_MEGA":
                megaMove = "FLYING_PRESS_PLUS";
                break;
            case "DIANCIE_MEGA":
                megaMove = "POWER_GEM_PLUS";
                break;
            case "CRABOMINABLE_MEGA":
                megaMove = "DRAIN_PUNCH_PLUS";
                break;
            case "GOLISOPOD_MEGA":
                megaMove = "IRON_HEAD_PLUS";
                break;
            case "ZERAORA_MEGA":
                megaMove = "PLASMA_FISTS_PLUS";
                break;
            case "SCOVILLAIN_MEGA":
                megaMove = "FLAMETHROWER_PLUS";
                break;
            case "GLIMMORA_MEGA":
                megaMove = "METEOR_BEAM_PLUS";
                break;
            case "TATSUGIRI_MEGA":
                megaMove = "DRAGON_PULSE_PLUS";
                break;
            case "BAXCALIBUR_MEGA":
                megaMove = "ICICLE_SPEAR_PLUS";
                break;
            case "BAXCALIBUR_3_PERCENT_MEGA":
                megaMove = "ICICLE_SPEAR_PLUS";
                break;
            case "AERODACTYL_MEGA":
                megaMove = "ROCK_SLIDE_PLUS";
                break;
            case "CLEFABLE_MEGA":
                megaMove = "MOONBLAST_PLUS";
                break;
            case "SLOWBRO_MEGA":
                megaMove = "CHILLING_WATER_PLUS";
                break;
            case "GLALIE_MEGA":
                megaMove = "ICE_BEAM_PLUS";
                break;
            case "GALLADE_MEGA":
                megaMove = "SACRED_SWORD_PLUS";
                break;
            case "FROSLASS_MEGA":
                megaMove = "WEATHER_BALL_ICE_PLUS";
                break;
            case "SCRAFTY_MEGA":
                megaMove = "UPPER_HAND_PLUS";
                break;
            case "DRAMPA_MEGA":
                megaMove = "TWISTER_PLUS";
                break;
        }
        if (!megaMove) {
            return null;
        }
        return megaMove + "_" + megaLevel;
    }

    static IsMega(pokemonId: string) {
        if (!pokemonId) {
            return false;
        }
        return pokemonId.endsWith("_MEGA") || pokemonId.endsWith("_MEGA_X") || pokemonId.endsWith("_MEGA_Y") || pokemonId.endsWith("_MEGA_Z") || pokemonId.endsWith("_MEGA_COMPLETE") || pokemonId.endsWith("_MEGA_C") || pokemonId.endsWith("_MEGA_ETERNAL");
    }
    static IsPrimal(pokemonId: string) {
        if (!pokemonId) {
            return false;
        }
        return pokemonId.endsWith("_PRIMAL");
    }
    static IsShadow(pokemonId: string) {
        if (!pokemonId) {
            return false;
        } if (pokemonId.endsWith("_SHADOW_FORM") || pokemonId.endsWith("_S_FORM")) {
            return true;
        }
    }
    static IsGigantamax(pokemonId: string) {
        if (!pokemonId) {
            return false;
        } if (pokemonId.includes("_GIGANTAMAX")) {
            return true;
        }
        return false;
    }

    static MegaShields(pokemonId: string) {
        switch (pokemonId) {
            case "MALAMAR_MEGA":
                return 8;
            case "VICTREEBEL_MEGA":
                return 8;
            case "DRAGONITE_MEGA":
                return 10;
            case "MEWTWO_MEGA_X":
                return 10;
            case "MEWTWO_MEGA_Y":
                return 10;
            case "FALINKS_MEGA":
                return 8;
            case "SKARMORY_MEGA":
                return 7;
            case "RAICHU_MEGA_X":
                return 7;
            case "RAICHU_MEGA_Y":
                return 7;
            case "STARMIE_MEGA":
                return 7;
            default:
                return 7;
        }
    }

    static MegaBoostToApply(pokemonTeam: any[], playerAmount: any, allTypes: any, activePokemonIndex: any, moveType: any, useDefaultRaidSettings = false) {
        let typeBonus: { [type: string]: number } = {};
        for (let i = 0; i < allTypes.length; i++) {
            typeBonus["POKEMON_TYPE_"+(allTypes[i].type).toUpperCase()] = 1;
        }
        let effectIsPassive = false;
        for (let pokemon of pokemonTeam) {
            if (this.IsMega(pokemon.pokemonId) || pokemon.pokemonId.endsWith("_PRIMAL")) {
                typeBonus[pokemon.type] = 1.3;
                if (pokemon.type2) {
                    typeBonus[pokemon.type2] = 1.3;
                }
                if (pokemon.pokemonId === "RAYQUAZA_MEGA") {
                    typeBonus["POKEMON_TYPE_PSYCHIC"] = 1.3;
                    effectIsPassive = true;
                }
                if (pokemon.pokemonId === "KYOGRE_PRIMAL") {
                    typeBonus["POKEMON_TYPE_ELECTRIC"] = 1.3;
                    typeBonus["POKEMON_TYPE_BUG"] = 1.3;
                    effectIsPassive = true;
                }
                if (pokemon.pokemonId === "GROUDON_PRIMAL") {
                    typeBonus["POKEMON_TYPE_GRASS"] = 1.3;
                    effectIsPassive = true;
                }
                for (let type in typeBonus) {
                    if (typeBonus[type] === 1) {
                        typeBonus[type] = 1.1;
                    }
                }
            }
        }
        if (playerAmount === 1 && (useDefaultRaidSettings || localStorage.getItem("selfMegaBoost") === "false")) {
            return 1;
        }
        if (effectIsPassive) {
            return typeBonus[moveType] ? typeBonus[moveType] : 1;
        } else {
            if (activePokemonIndex != null && pokemonTeam[activePokemonIndex] && (this.IsMega(pokemonTeam[activePokemonIndex].pokemonId))) {
                return typeBonus[moveType] ? typeBonus[moveType] : 1;
            } else {
                return 1;
            }
        }
    }

    static async advancedSimulation(
        attacker: any, 
        defender: any,
        quickMoveAttacker: any, 
        chargedMoveAttacker: any, 
        quickMoveDefender: any, 
        chargedMoveDefender: any, 
        attackerStats: any, 
        defenderStats: any,
        raidMode: any, 
        bonusAttacker: any, 
        bonusDefender: any, 
        teamCount: any,
        avoids?: any,
        relobbyTime?: any,
        enraged: boolean = raidMode.endsWith("shadow"),
        peopleCount?: any,
        partyPower?: any,
        boost: string = "none",
        energyResolveBug: boolean = true
    ) {
        if (raidMode !== "normal") {
            defenderStats = this.convertStats(defenderStats, raidMode);
        }
        let partyPowerCounter = 0;
        let partyPowerLimit = (partyPower ? (peopleCount === 2 ? 18 : (peopleCount === 3 ? 9 : (peopleCount > 3 ? 6 : -1))) : -1);
        let partyPowerActivated = false;

        let time = 1;

        // Damage window start, will be -1 if the attacker is not casting a move
        let attackerDamageStart = -1;
        let defenderDamageStart = -1;


        let attackerEnergy = 0;
        let defenderEnergy = 0;
        let attackerHealth = Math.floor(Calculator.getEffectiveStamina(attacker.stats.baseStamina, attackerStats[3], attackerStats[0]));
        let defenderHealth = Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defenderStats[3], defenderStats[0], raidMode);
        
        let attackerFaints = 0;
        let attackerEvades = false;
        let attackerFaint = false;

        let attackerDamage = 0;
        let defenderDamage = 0;
        let tdo = 0;
        let attackerQuickAttackUses = 0;
        let defenderQuickAttackUses = 0;
        let attackerChargedAttackUses = 0;
        let defenderChargedAttackUses = 0;

        //console.log (quickMoveAttacker, chargedMoveAttacker, quickMoveDefender, chargedMoveDefender);

        let attackerMove = null;
        let defenderMove = null;
        
        let battleLog = []

        let firstDmgReduction = false;

        const types = await this.getTypes();

        let hasEnraged = false;
        let isEnraged = false;

        let purifiedGemsCount = 0;

        let purifiedGemsLimit = 5 * peopleCount;

        let purifiedGemCooldown = -1;
        
        let simGoing = true

        let multiplier = 1;

        let superMegaMode = raidMode === "raid-t7-supermega";

        let smChargedRequired = 0;
        let isSuperMegaEnraged = false;
        let isSuperMegaSubdued = false;
        let chargedAttackFromMegaUsed = [];

        if (superMegaMode) {
            smChargedRequired = 8;
            chargedAttackFromMegaUsed = new Array(peopleCount).fill(false);
        }

        let energyResolveCooldown = new Array(2).fill(0);
        let indexAlternator = 0;


        while (attackerDamage <= defenderHealth) {
            // Attacker can cast a move
            if (attackerDamageStart == -1) {
                attackerFaint = false;
                // Defender has casted a charged move, attacker may try to evade it
                if (avoids === true && defenderDamageStart != -1 && !attackerEvades && defenderMove != null) {
                    const projectedDamageDefender = Math.floor(0.25 * this.getDamage(defender, attacker, defenderMove, types, defenderStats, attackerStats, bonusDefender, bonusAttacker, "normal", 1, boost === "bash" ? (1/Calculator.BashBoost(raidMode)) : 1));
                
                    if (defenderMove.energyDelta < 0 && 
                        time < defenderDamageStart + defenderMove.damageWindowStartMs && 
                        (projectedDamageDefender + defenderDamage) < attackerHealth) {
                        // Attacker evades the move
                        //console.log("Attacker evades the next move!")
                        attackerEvades = true;
                        firstDmgReduction = true;

                        attackerDamageStart = -1001;
                        for (let i = 0 ; i < peopleCount ; i++) {
                            battleLog.push({"turn": (time + 500), "attacker": "attacker", "dodge": true});
                        }
                    }
                }
                
                // If the attacker is not evading, it can cast a move
                if (!firstDmgReduction) {
                    // Attacker can select its charged move
                    if (attackerEnergy >= -chargedMoveAttacker.energyDelta) {
                        //console.log("Attacker casts a charged move at time " + time);
                        attackerDamageStart = time - 1;
                        attackerMove = chargedMoveAttacker;
                        attackerEnergy += chargedMoveAttacker.energyDelta;
                        attackerChargedAttackUses++;
                    }
                    // Attacker will cast a quick move
                    else {
                        //console.log("Attacker casts a quick move at time " + time);
                        attackerDamageStart = time - 1;
                        
                        attackerQuickAttackUses++;
                        attackerMove = quickMoveAttacker;

                        energyResolveCooldown[indexAlternator] = time + (energyResolveBug ? 600 : 1);
                        indexAlternator = 1 - indexAlternator;

                        /* Once energy resolve gets fixed, uncomment this
                        attackerEnergy += quickMoveAttacker.energyDelta;
                        if (attackerEnergy > 100) {
                            attackerEnergy = 100;
                        }

                        */
                    }

                    // Attacker has a purified gem and can use it
                    if (enraged && (purifiedGemsCount < purifiedGemsLimit) && isEnraged && purifiedGemCooldown == -1) {
                        for (let i = 0 ; i < peopleCount ; i++) {
                            purifiedGemsCount++;
                            battleLog.push({"turn": time, "attacker": "attacker", "purifiedgem": true});
                        }
                        purifiedGemCooldown = -5001;
                    }

                    // Attacker can activate its Party Power´
                    if (partyPowerCounter === partyPowerLimit && !partyPowerActivated) {
                        partyPowerActivated = true;
                        partyPowerCounter = 0;
                    }

                    // 8 Purified gems have been used, the defender subdues
                    if (enraged && purifiedGemsCount >= 8 && isEnraged) {
                        isEnraged = false;
                        //console.log("Defender subdues at time " + time);
                        battleLog.push({"turn": time, "attacker": "defender", "subdued": true});
                    }
                }
                firstDmgReduction = false;
            }
            // Attacker deals damage
            if (attackerMove !== null && attackerDamageStart > -1 && time === attackerDamageStart + attackerMove.damageWindowStartMs) 
            {
                if (attackerMove.energyDelta < 0 && partyPowerActivated) {
                    partyPowerActivated = false;
                    multiplier = 2;
                } else if (attackerMove.energyDelta >= 0 && partyPowerCounter < partyPowerLimit) {
                    partyPowerCounter++;
                }

                for (let i = 0; i < peopleCount && simGoing; i++) {
                    
                    const projectedDamage = (isEnraged ? 
                        this.getDamageEnraged(attacker, defender, attackerMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, false, multiplier * (boost === "blade" ? Calculator.BladeBoost(raidMode) : 1)) : 
                        isSuperMegaEnraged ? this.getDamage(attacker, defender, attackerMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, 0, multiplier * (boost === "blade" ? Calculator.BladeBoost(raidMode) : 1) * (1/4)) : 
                            this.getDamage(attacker, defender, attackerMove, types, attackerStats, defenderStats, bonusAttacker, bonusDefender, raidMode, 0, multiplier * (boost === "blade" ? Calculator.BladeBoost(raidMode) : 1) )
                    )
                    tdo += projectedDamage / peopleCount;
                    
                    attackerDamage += projectedDamage;
                    //console.log("Attacker deals " + projectedDamage + " damage with move " + attackerMove.moveId + " at time " + time);
                    defenderEnergy += Math.ceil(projectedDamage / 2);
                    if (defenderEnergy > 100) {
                        defenderEnergy = 100;
                    }
                    battleLog.push({"turn": time, "attacker": "attacker", "move": attackerMove.moveId, "damage": projectedDamage, "energy": attackerEnergy, "stackedDamage": attackerDamage, "health": defenderHealth, "partypower": (multiplier == 2)});
                    
                    // The defender was a super mega raid boss and received smChargedRequired charged moves from a mega attacker. It subdues and loses 20% of its max health
                    if (superMegaMode && isSuperMegaEnraged && attackerMove.energyDelta < 0 && this.IsMega(attacker.pokemonId) && !chargedAttackFromMegaUsed[i]) {
                        chargedAttackFromMegaUsed[i] = true;
                        smChargedRequired--;
                        if (smChargedRequired <= 0) {
                            isSuperMegaEnraged = false;
                            isSuperMegaSubdued = true;
                            //console.log("Defender subdues at time " + time);
                            attackerDamage = attackerDamage + (defenderHealth * 0.2);
                            battleLog.push({"turn": time, "attacker": "defender", "subdued": true});
                        }
                    }

                    // End of simulation
                    if (attackerDamage >= defenderHealth) {
                        //console.log("Defender faints at time " + time + ", end of simulation.");
                        battleLog.push({"turn": time, "attacker": "defender", "relobby": false});
                        simGoing = false;
                        break;
                    }
                }
                
                multiplier = 1;

                // Defender is a shadow raid boss and reaches 60% of health, it will enrage
                if (simGoing && enraged && ((defenderHealth - attackerDamage) / defenderHealth) <= 0.6 && !hasEnraged) {
                    hasEnraged = true;
                    isEnraged = true;
                    defenderHealth = defenderHealth * 1.2;
                    //console.log("Defender enrages at time " + time);
                    battleLog.push({"turn": time, "attacker": "defender", "enraged": true});
                }

                // Defender is a Super Mega Raid boss and reaches 80% of health, it enrages
                if (simGoing && superMegaMode && ((defenderHealth - attackerDamage) / defenderHealth) <= 0.8 && (!isSuperMegaEnraged && !isSuperMegaSubdued)) {
                    isSuperMegaEnraged = true;
                    battleLog.push({"turn": time, "attacker": "defender", "enraged": true});
                }

                // Defender reaches 15% of health, it subdues
                if (simGoing && enraged && ((defenderHealth - attackerDamage) / defenderHealth) <= 0.15 && isEnraged) {
                    isEnraged = false;
                    //console.log("Defender subdues at time " + time);
                    battleLog.push({"turn": time, "attacker": "defender", "subdued": true});
                }
            }

            // Attacker has finished casting its move
            if (simGoing && attackerMove != null && attackerDamageStart >= 0 && time >= attackerDamageStart + attackerMove.durationMs) {
                attackerDamageStart = -1;
                attackerMove = null;
                //console.log("Attacker has finished casting its move at time " + time);
            }
            
            // Defender can cast a move
            if (simGoing && defenderDamageStart == -1) {
                defenderDamageStart = time - 1;
                // Defender can select its charged move
                if (defenderEnergy >= -chargedMoveDefender.energyDelta) {
                    if (Math.random() > 0.5) {
                        //console.log("Defender casts a charged move at time " + time);
                        defenderMove = chargedMoveDefender;
                        defenderEnergy += chargedMoveDefender.energyDelta;
                        defenderChargedAttackUses++;
                    } else {
                        //console.log("Defender casts a quick move at time " + time);
                        defenderMove = quickMoveDefender;
                        defenderEnergy += quickMoveDefender.energyDelta;
                        if (defenderEnergy > 100) {
                            defenderEnergy = 100;
                        }
                        defenderQuickAttackUses++;
                    }
                }
                // Defender will cast a quick move
                else {
                    //console.log("Defender casts a quick move at time " + time);
                    defenderMove = quickMoveDefender;
                    defenderEnergy += quickMoveDefender.energyDelta;
                    if (defenderEnergy > 100) {
                        defenderEnergy = 100;
                    }
                    defenderQuickAttackUses++;
                }
            }
            // Defender deals damage
            if (simGoing && defenderDamageStart > -1 && 
                time === defenderDamageStart + defenderMove?.damageWindowStartMs) 
            {
                const projectedDamageDefender = ((isEnraged || isSuperMegaEnraged) ?
                    this.getDamageEnraged(defender, attacker, defenderMove, types, defenderStats, attackerStats, bonusDefender, bonusAttacker, "normal", true, (boost === "bash" ? (1/Calculator.BashBoost(raidMode)) : 1)) :
                    this.getDamage(defender, attacker, defenderMove, types, defenderStats, attackerStats, bonusDefender, bonusAttacker, "normal", 1, (boost === "bash" ? (1/Calculator.BashBoost(raidMode)) : 1))
                )
                const finalDamage = Math.floor(((attackerFaint) ? 0 : (attackerEvades ? 0.25 : 1)) * projectedDamageDefender);
                //console.log("Final damage: " + finalDamage);
                
                defenderDamage += finalDamage
                attackerEnergy += Math.ceil(finalDamage / 2);
                for (let i = 0 ; i < peopleCount ; i++) {
                    
                    if (attackerEnergy > 100) {
                        attackerEnergy = 100;
                    }
                    if (defenderDamage != 0) {
                        battleLog.push({"turn": time, "attacker": "defender", "move": defenderMove.moveId, "damage": finalDamage, "energy": defenderEnergy, "stackedDamage": defenderDamage, "health": attackerHealth});
                    }
                }
                //console.log("Defender deals damage: " + (attackerFaint ? 0 : projectedDamageDefender + (attackerEvades ? " reduced x0.25" : "")) + " with move " + defenderMove.moveId + " at time " + time);
                
                attackerEvades = false;
                // Attacker faints
                if (defenderDamage >= attackerHealth) {
                    attackerEnergy = 0;
                    //console.log("Attacker faints at time " + time);
                    attackerFaints++;
                    defenderDamage = 0;
                    attackerFaint = true
                    // Attacker has a 1.5 second delay before the next attacker is sent.
                    // If the attacker faints teamCount times, the attacker will have a 10 second delay before the next attacker is sent.
                    if ((attackerFaints % teamCount) == 0) {
                        battleLog.push({"turn": time, "attacker": "attacker", "relobby": true, "tdo": tdo});
                        //console.log("Attacker has a 8 second delay before the next attacker is sent.");
                        attackerDamageStart = (relobbyTime * -1000) - 1;
                    } else {
                        battleLog.push({"turn": time, "attacker": "attacker", "relobby": false, "tdo": tdo});
                        attackerDamageStart = -1001;
                    }
                    tdo = 0;
                }
            }
            // Defender has finished casting its move
            if (simGoing && defenderMove !== null && time >= defenderDamageStart + defenderMove.durationMs) {
                defenderDamageStart = (Math.floor(Math.random() * 3) * -500) - 1501;
                defenderMove = null;

            }

            if (energyResolveCooldown[0] == time) {
                attackerEnergy += quickMoveAttacker.energyDelta;
                if (attackerEnergy > 100) {
                    attackerEnergy = 100;
                }
            }

            if (energyResolveCooldown[1] == time) {
                attackerEnergy += quickMoveAttacker.energyDelta;
                if (attackerEnergy > 100) {
                    attackerEnergy = 100;
                }
            }


            if (defenderDamageStart < -1) {
                defenderDamageStart++;
            }
            if (attackerDamageStart < -1) {
                attackerDamageStart++;
            }
            if (purifiedGemCooldown < -1) {
                purifiedGemCooldown++;
            }
            time++;
            if (!simGoing) {
                break;
            }
        }

        return {time, attackerQuickAttackUses, attackerChargedAttackUses, defenderQuickAttackUses, defenderChargedAttackUses, battleLog, attackerFaints, attackerDamage};
        

        // In a raid battle, the defender is the raid boss

        // A raid boss will attack each 1.5/2.5 seconds, chosen randomly

        // Raid Boss has an energy bar of 100, and will have a 50% chance of using a charged move when it has enough energy

        // Each attack has a damage window start and end time, which is the time in which the attack will deal damage

        // Each Pokemon will attack when the damage window is open, and will deal damage based on the damage window

        // damage window parameter on attacks are attack.damageWindowStartMs and attack.damageWindowEndMs

        // When the attacker faints, he will have a 1.5 second delay before the next attacker is sent

        // Both Pokémon will gain energy based on the energyDelta of the attack
        
        // Both Pokémon will gain 50% energy of the damage taken (1 energy per 2 damage taken)

    }

    static async advancedSimulationMultiTeam(
        attacker: any, 
        defender: any,
        quickMoveAttacker: any, 
        chargedMoveAttacker: any, 
        quickMoveDefender: any, 
        chargedMoveDefender: any, 
        attackerStats: any, 
        defenderStats: any,
        raidMode: any, 
        bonusAttacker: any, 
        bonusDefender: any, 
        teamCount: any,
        allTypes: any,
        avoids?: any,
        relobbyTime?: any,
        enraged: boolean = raidMode.endsWith("shadow"),
        peopleCount?: any,
        partyPower?: any,
        boost: string = "none",
        energyResolveBug: boolean = true
    ) {
        if (raidMode !== "normal") {
            defenderStats = this.convertStats(defenderStats, raidMode);
        }

        teamCount = attacker.length;
        //console.log("Team count: " + teamCount);

        //console.log(bonusAttacker);

        let partyPowerCounter = 0;
        let partyPowerLimit = (partyPower ? (peopleCount === 2 ? 18 : (peopleCount === 3 ? 9 : (peopleCount > 3 ? 6 : -1))) : -1);
        let partyPowerActivated = false;

        let time = 1;

        // Damage window start, will be -1 if the attacker is not casting a move
        let attackerDamageStart = -1;
        let defenderDamageStart = -1;


        let attackerEnergy = Array(teamCount).fill(0);
        let defenderEnergy = 0;
        let attackerHealth = Array(teamCount).fill(0).map((_, i) => Math.floor(Calculator.getEffectiveStamina(attacker[i].stats.baseStamina, attackerStats[i][3], attackerStats[i][0])));
        let defenderHealth = Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defenderStats[3], defenderStats[0], raidMode);
        
        let attackerFaints = 0;
        let attackerEvades = false;
        let attackerFaint = Array(teamCount).fill(false);

        let attackerDamage = 0;
        let defenderDamage = Array(teamCount).fill(0);
        let tdo = 0;
        let attackerQuickAttackUses = 0;
        let defenderQuickAttackUses = 0;
        let attackerChargedAttackUses = 0;
        let defenderChargedAttackUses = 0;

        let currentAttackerIndex = 0;

        //console.log (quickMoveAttacker, chargedMoveAttacker, quickMoveDefender, chargedMoveDefender);

        let attackerMove = null;
        let defenderMove = null;
        
        let battleLog = []

        let firstDmgReduction = false;

        const types = allTypes;

        let hasEnraged = false;
        let isEnraged = false;

        let purifiedGemsCount = 0;

        let purifiedGemsLimit = 5 * peopleCount;

        let purifiedGemCooldown = -1;
        
        let simGoing = true

        let multiplier = 1;

        let superMegaMode = raidMode === "raid-t7-supermega";

        let smChargedRequired = 0;
        let isSuperMegaEnraged = false;
        let isSuperMegaSubdued = false;
        let chargedAttackFromMegaUsed = [];

        if (superMegaMode) {
            smChargedRequired = 8;
            chargedAttackFromMegaUsed = new Array(peopleCount).fill(false);
        }

        let energyResolveCooldown = new Array(2).fill(0);
        let indexAlternator = 0;

        let neededRelobbies = 0;

        const gemless = localStorage.getItem("gemless") === "true";

        while (attackerDamage <= defenderHealth) {
            // Attacker can cast a move
            if (attackerDamageStart == -1) {
                attackerFaint[currentAttackerIndex] = false;
                // Defender has casted a charged move, attacker may try to evade it
                if (avoids === true && defenderDamageStart != -1 && !attackerEvades && defenderMove != null) {
                    const projectedDamageDefender = Math.floor(0.25 * this.getDamage(defender, attacker[currentAttackerIndex], defenderMove, types, defenderStats, attackerStats[currentAttackerIndex], bonusDefender, bonusAttacker[currentAttackerIndex], "normal", 1, boost === "bash" ? (1/Calculator.BashBoost(raidMode)) : 1));
                
                    if (defenderMove.energyDelta < 0 && 
                        time < defenderDamageStart + defenderMove.damageWindowStartMs && 
                        (projectedDamageDefender + defenderDamage[currentAttackerIndex]) < attackerHealth[currentAttackerIndex]) {
                        // Attacker evades the move
                        //console.log("Attacker evades the next move!")
                        attackerEvades = true;
                        firstDmgReduction = true;

                        attackerDamageStart = -1001;
                        for (let i = 0 ; i < peopleCount ; i++) {
                            battleLog.push({"turn": (time + 500), "attacker": "attacker", "dodge": true, "currentAttackerIndex": currentAttackerIndex});
                        }
                    }
                }
                
                // If the attacker is not evading, it can cast a move
                if (!firstDmgReduction) {
                    // Attacker can select its charged move
                    if (attackerEnergy[currentAttackerIndex] >= -chargedMoveAttacker[currentAttackerIndex].energyDelta) {
                        //console.log("Attacker casts a charged move at time " + time);
                        attackerDamageStart = time - 1;
                        attackerMove = chargedMoveAttacker[currentAttackerIndex];
                        attackerEnergy[currentAttackerIndex] += chargedMoveAttacker[currentAttackerIndex].energyDelta;
                        attackerChargedAttackUses++;
                    }
                    // Attacker will cast a quick move
                    else {
                        //console.log("Attacker casts a quick move at time " + time);
                        attackerDamageStart = time - 1;
                        
                        attackerQuickAttackUses++;
                        attackerMove = quickMoveAttacker[currentAttackerIndex];

                        energyResolveCooldown[indexAlternator] = time + (energyResolveBug ? 600 : 1);
                        indexAlternator = 1 - indexAlternator;

                        /* Once energy resolve gets fixed, uncomment this
                        attackerEnergy += quickMoveAttacker.energyDelta;
                        if (attackerEnergy > 100) {
                            attackerEnergy = 100;
                        }

                        */
                    }

                    // Attacker has a purified gem and can use it
                    if (enraged && !gemless && (purifiedGemsCount < purifiedGemsLimit) && isEnraged && purifiedGemCooldown == -1) {
                        for (let i = 0 ; i < peopleCount ; i++) {
                            purifiedGemsCount++;
                            battleLog.push({"turn": time, "attacker": "attacker", "purifiedgem": true});
                        }
                        purifiedGemCooldown = -5001;
                    }

                    // Attacker can activate its Party Power´
                    if (partyPowerCounter === partyPowerLimit && !partyPowerActivated) {
                        partyPowerActivated = true;
                        partyPowerCounter = 0;
                    }

                    // 8 Purified gems have been used, the defender subdues
                    if (enraged && purifiedGemsCount >= 8 && isEnraged) {
                        isEnraged = false;
                        //console.log("Defender subdues at time " + time);
                        battleLog.push({"turn": time, "attacker": "defender", "subdued": true});
                    }
                }
                firstDmgReduction = false;
            }
            // Attacker deals damage
            if (attackerMove !== null && attackerDamageStart > -1 && time === attackerDamageStart + attackerMove.damageWindowStartMs) 
            {
                if (attackerMove.energyDelta < 0 && partyPowerActivated) {
                    partyPowerActivated = false;
                    multiplier = 2;
                } else if (attackerMove.energyDelta >= 0 && partyPowerCounter < partyPowerLimit) {
                    partyPowerCounter++;
                }

                for (let i = 0; i < peopleCount && simGoing; i++) {
                    
                    const projectedDamage = (isEnraged ? 
                        this.getDamageEnraged(attacker[currentAttackerIndex], defender, attackerMove, types, attackerStats[currentAttackerIndex], defenderStats, bonusAttacker[currentAttackerIndex], bonusDefender, raidMode, false, multiplier * this.MegaBoostToApply(attacker, peopleCount, types, currentAttackerIndex, attackerMove.type) * (boost === "blade" ? Calculator.BladeBoost(raidMode) : (boost === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1))) : 
                        isSuperMegaEnraged ? this.getDamage(attacker[currentAttackerIndex], defender, attackerMove, types, attackerStats[currentAttackerIndex], defenderStats, bonusAttacker[currentAttackerIndex], bonusDefender, raidMode, 0, multiplier * this.MegaBoostToApply(attacker, peopleCount, types, currentAttackerIndex, attackerMove.type) * (boost === "blade" ? Calculator.BladeBoost(raidMode) : (boost === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * (1/4)) : 
                            this.getDamage(attacker[currentAttackerIndex], defender, attackerMove, types, attackerStats[currentAttackerIndex], defenderStats, bonusAttacker[currentAttackerIndex], bonusDefender, raidMode, 0, multiplier * this.MegaBoostToApply(attacker, peopleCount, types, currentAttackerIndex, attackerMove.type) * (boost === "blade" ? Calculator.BladeBoost(raidMode) : (boost === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) )
                    )
                    tdo += projectedDamage / peopleCount;
                    
                    attackerDamage += projectedDamage;
                    //console.log("Attacker deals " + projectedDamage + " damage with move " + attackerMove.moveId + " at time " + time);
                    defenderEnergy += Math.ceil(projectedDamage / 2);
                    if (defenderEnergy > 100) {
                        defenderEnergy = 100;
                    }
                    battleLog.push({"turn": time, "attacker": "attacker", "move": attackerMove.moveId, "damage": projectedDamage, "energy": attackerEnergy[currentAttackerIndex], "stackedDamage": attackerDamage, "health": defenderHealth, "partypower": (multiplier == 2), "currentAttackerIndex": currentAttackerIndex});
                    
                    // The defender was a super mega raid boss and received smChargedRequired charged moves from a mega attacker. It subdues and loses 20% of its max health
                    if (superMegaMode && isSuperMegaEnraged && attackerMove.energyDelta < 0 && this.IsMega(attacker[currentAttackerIndex].pokemonId) && !chargedAttackFromMegaUsed[i]) {
                        chargedAttackFromMegaUsed[i] = true;
                        smChargedRequired--;
                        if (boost === "dynamic") smChargedRequired--;
                        if (smChargedRequired <= 0) {
                            isSuperMegaEnraged = false;
                            isSuperMegaSubdued = true;
                            //console.log("Defender subdues at time " + time);
                            attackerDamage = attackerDamage + (defenderHealth * 0.2);
                            battleLog.push({"turn": time, "attacker": "defender", "subdued": true, "currentAttackerIndex": currentAttackerIndex});
                        }
                    }

                    // End of simulation
                    if (attackerDamage >= defenderHealth) {
                        //console.log("Defender faints at time " + time + ", end of simulation.");
                        battleLog.push({"turn": time, "attacker": "defender", "relobby": false, "currentAttackerIndex": currentAttackerIndex});
                        simGoing = false;
                        break;
                    }
                }
                
                multiplier = 1;

                // Defender is a shadow raid boss and reaches 60% of health, it will enrage
                if (simGoing && enraged && ((defenderHealth - attackerDamage) / defenderHealth) <= 0.6 && !hasEnraged) {
                    hasEnraged = true;
                    isEnraged = true;
                    defenderHealth = defenderHealth * 1.2;
                    //console.log("Defender enrages at time " + time);
                    battleLog.push({"turn": time, "attacker": "defender", "enraged": true});
                }

                // Defender is a Super Mega Raid boss and reaches 80% of health, it enrages
                if (simGoing && superMegaMode && ((defenderHealth - attackerDamage) / defenderHealth) <= 0.8 && (!isSuperMegaEnraged && !isSuperMegaSubdued)) {
                    isSuperMegaEnraged = true;
                    battleLog.push({"turn": time, "attacker": "defender", "enraged": true});
                }

                // Defender reaches 15% of health, it subdues
                if (simGoing && enraged && ((defenderHealth - attackerDamage) / defenderHealth) <= 0.15 && isEnraged) {
                    isEnraged = false;
                    //console.log("Defender subdues at time " + time);
                    battleLog.push({"turn": time, "attacker": "defender", "subdued": true});
                }
            }

            // Attacker has finished casting its move
            if (simGoing && attackerMove != null && attackerDamageStart >= 0 && time >= attackerDamageStart + attackerMove.durationMs) {
                attackerDamageStart = -1;
                attackerMove = null;
                //console.log("Attacker has finished casting its move at time " + time);
            }
            
            // Defender can cast a move
            if (simGoing && defenderDamageStart == -1) {
                defenderDamageStart = time - 1;
                // Defender can select its charged move
                if (defenderEnergy >= -chargedMoveDefender.energyDelta) {
                    if (Math.random() > 0.5) {
                        //console.log("Defender casts a charged move at time " + time);
                        defenderMove = chargedMoveDefender;
                        defenderEnergy += chargedMoveDefender.energyDelta;
                        defenderChargedAttackUses++;
                    } else {
                        //console.log("Defender casts a quick move at time " + time);
                        defenderMove = quickMoveDefender;
                        defenderEnergy += quickMoveDefender.energyDelta;
                        if (defenderEnergy > 100) {
                            defenderEnergy = 100;
                        }
                        defenderQuickAttackUses++;
                    }
                }
                // Defender will cast a quick move
                else {
                    //console.log("Defender casts a quick move at time " + time);
                    defenderMove = quickMoveDefender;
                    defenderEnergy += quickMoveDefender.energyDelta;
                    if (defenderEnergy > 100) {
                        defenderEnergy = 100;
                    }
                    defenderQuickAttackUses++;
                }
            }
            // Defender deals damage
            if (simGoing && defenderDamageStart > -1 && 
                time === defenderDamageStart + defenderMove?.damageWindowStartMs) 
            {
                const projectedDamageDefender = ((isEnraged || isSuperMegaEnraged) ?
                    this.getDamageEnraged(defender, attacker[currentAttackerIndex], defenderMove, types, defenderStats, attackerStats[currentAttackerIndex], bonusDefender, bonusAttacker[currentAttackerIndex], "normal", true, (boost === "bash" ? (1/Calculator.BashBoost(raidMode)) : 1)) :
                    this.getDamage(defender, attacker[currentAttackerIndex], defenderMove, types, defenderStats, attackerStats[currentAttackerIndex], bonusDefender, bonusAttacker[currentAttackerIndex], "normal", 1, (boost === "bash" ? (1/Calculator.BashBoost(raidMode)) : 1))
                )
                const finalDamage = Math.floor(((attackerFaint[currentAttackerIndex]) ? 0 : (attackerEvades ? 0.25 : 1)) * projectedDamageDefender);
                //console.log("Final damage: " + finalDamage);
                
                defenderDamage[currentAttackerIndex] += finalDamage
                attackerEnergy[currentAttackerIndex] += Math.ceil(finalDamage / 2);
                if (attackerEnergy[currentAttackerIndex] > 100) {
                    attackerEnergy[currentAttackerIndex] = 100;
                }
                for (let i = 0 ; i < peopleCount ; i++) {
                    if (defenderDamage[currentAttackerIndex] != 0) {
                        battleLog.push({"turn": time, "attacker": "defender", "move": defenderMove.moveId, "damage": finalDamage, "energy": defenderEnergy, "stackedDamage": defenderDamage[currentAttackerIndex], "health": attackerHealth[currentAttackerIndex], "currentAttackerIndex": currentAttackerIndex});
                    }
                }
                //console.log("Defender deals damage: " + (attackerFaint ? 0 : projectedDamageDefender + (attackerEvades ? " reduced x0.25" : "")) + " with move " + defenderMove.moveId + " at time " + time);
                
                attackerEvades = false;
                // Attacker faints
                if (defenderDamage[currentAttackerIndex] >= attackerHealth[currentAttackerIndex]) {
                    attackerEnergy[currentAttackerIndex] = 0;
                    //console.log("Attacker faints at time " + time);
                    attackerFaints++;
                    defenderDamage[currentAttackerIndex] = 0;
                    attackerFaint[currentAttackerIndex] = true;
                    attackerMove = null;
                    // Attacker has a 1.5 second delay before the next attacker is sent.
                    // If the attacker faints teamCount times, the attacker will have a 10 second delay before the next attacker is sent.
                    if ((!attackerFaint.includes(false))) {
                        battleLog.push({"turn": time, "attacker": "attacker", "relobby": true, "tdo": tdo, "currentAttackerIndex": currentAttackerIndex});
                        neededRelobbies++;
                        //console.log("Attacker has a 8 second delay before the next attacker is sent.");
                        attackerDamageStart = (relobbyTime * -1000) - 1;
                        attackerFaint = Array(teamCount).fill(false);
                    } else {
                        battleLog.push({"turn": time, "attacker": "attacker", "relobby": false, "tdo": tdo, "currentAttackerIndex": currentAttackerIndex});
                        attackerDamageStart = -1001;
                    }
                    currentAttackerIndex = (currentAttackerIndex + 1) % teamCount;
                    tdo = 0;
                }
            }
            // Defender has finished casting its move
            if (simGoing && defenderMove !== null && time >= defenderDamageStart + defenderMove.durationMs) {
                defenderDamageStart = (Math.floor(Math.random() * 3) * -500) - 1501;
                defenderMove = null;

            }

            if (energyResolveCooldown[0] == time) {
                attackerEnergy[currentAttackerIndex] += quickMoveAttacker[currentAttackerIndex].energyDelta;
                if (attackerEnergy[currentAttackerIndex] > 100) {
                    attackerEnergy[currentAttackerIndex] = 100;
                }
            }

            if (energyResolveCooldown[1] == time) {
                attackerEnergy[currentAttackerIndex] += quickMoveAttacker[currentAttackerIndex].energyDelta;
                if (attackerEnergy[currentAttackerIndex] > 100) {
                    attackerEnergy[currentAttackerIndex] = 100;
                }
            }


            if (defenderDamageStart < -1) {
                defenderDamageStart++;
            }
            if (attackerDamageStart < -1) {
                attackerDamageStart++;
            }
            if (purifiedGemCooldown < -1) {
                purifiedGemCooldown++;
            }
            time++;
            if (!simGoing) {
                break;
            }
        }

        console.log("sim done")

        return {time, attackerQuickAttackUses, attackerChargedAttackUses, defenderQuickAttackUses, defenderChargedAttackUses, battleLog, attackerFaints, attackerDamage, neededRelobbies};
        

        // In a raid battle, the defender is the raid boss

        // A raid boss will attack each 1.5/2.5 seconds, chosen randomly

        // Raid Boss has an energy bar of 100, and will have a 50% chance of using a charged move when it has enough energy

        // Each attack has a damage window start and end time, which is the time in which the attack will deal damage

        // Each Pokemon will attack when the damage window is open, and will deal damage based on the damage window

        // damage window parameter on attacks are attack.damageWindowStartMs and attack.damageWindowEndMs

        // When the attacker faints, he will have a 1.5 second delay before the next attacker is sent

        // Both Pokémon will gain energy based on the energyDelta of the attack
        
        // Both Pokémon will gain 50% energy of the damage taken (1 energy per 2 damage taken)

    }

    static sumAllElements(arr: any[][]) {
        return arr.reduce((acc, val) => acc + val.reduce((acc2, val2) => acc2 + val2, 0), 0);
    }

    static everyoneFaints(attackerFaints: any[][]) {
        return attackerFaints.every((team) => team.every((pokemon) => pokemon === true));
    }

    static getEnrageMultiplier(raidMode: any, isEnraged: any) {
        if (!isEnraged) return 1;
        switch (raidMode) {
            case "raid-t5-dmax":
                return 3;
            case "raid-t6-gmax":
                return 6;
            case "raid-t4-dmax":
                return 9;
            case "raid-t3-dmax":
                return 9;
            case "raid-t2-dmax":
                return 3;
            case "raid-t1-dmax":
                return 3;
            case "raid-custom-dmax":
                return 3;
            case "raid-custom-gmax":
                return 6;
            default:
                return 1;
        }
    }

    static getDamageMultiplier(raidMode: any, defender?: any) {
        let actualDefender = defender;
        if (raidMode === "raid-custom-dmax") {
            return 1;
        } if (raidMode === "raid-custom-gmax") {
            return 1;
        }
        if (raidMode === "raid-t5-dmax") {
          return 2;
        } else if (raidMode === "raid-t6-gmax") {
            /*
            if (actualDefender) {
                if (actualDefender === "TOXTRICITY_AMPED_GIGANTAMAX" || actualDefender === "TOXTRICITY_LOW_KEY_GIGANTAMAX" || actualDefender === "TOXTRICITY_GIGANTAMAX") {
                    return 1.2;
                } else if (actualDefender === "MEOWTH_GIGANTAMAX" || actualDefender === "PIKACHU_GIGANTAMAX" || actualDefender === "VENUSAUR_GIGANTAMAX" || actualDefender === "CHARIZARD_GIGANTAMAX" || actualDefender === "BLASTOISE_GIGANTAMAX" || actualDefender === "GENGAR_GIGANTAMAX") {
                    return 1;
                } else {
                    return 0.9;
                }
            } else {
                return 0.9;
            }
                */
            return 1;
        } else if (raidMode === "raid-t4-dmax" || raidMode === "raid-t3-dmax") {
            return 1;
        } else {
            return 1;
        }
    }

    static getDefenseMultiplier(raidMode: any) {
        if (raidMode === "raid-t6-gmax") {
            return (1);
        } else {
            return 1;
        }
    }

    static getHigherElement(arr: any[]) {
        return arr.reduce((acc, val) => Math.max(acc, val), 0);
    }

    static getHigherElementIndex(arr: any[]) {
        return arr.reduce((acc, val, index) => val > arr[acc] ? index : acc, 0);
    }

    static getLowerElementIndex(arr: any[]) {
        return arr.reduce((acc, val, index) => val < arr[acc] ? index : acc, 0);
    }
    
    static getHigherIndexNotDead(arr: any[]) {
        for (let i = 0; i < arr.length; i++) {
            if (arr[i] > 0) {
                return i;
            }
        }
        return arr.length;
    }
    

    static getHigherElementIndexNotDead(arr: any[], faints: any[]) {
        let indexList = [];
        let valueList = [];
        for (let i = 0; i < arr.length; i++) {
            if (faints[i] === false) {
                indexList.push(i);
                valueList.push(arr[i]);
            }
        }
        //console.log(arr)
        if (indexList.length === 0) {
            return arr.length;
        } else {
            return indexList[this.getHigherElementIndex(valueList)];
        }
    }

    static getHigherElementIndexAgainstMoveNotDead(pokemonTeam: any[], moveType: any, faints: any[], types: any, attackerStats: any[]) {
        let indexList = [];
        let valueList = [];
        for (let i = 0; i < pokemonTeam.length; i++) {
            if (faints[i] === false) {
                indexList.push(i);
                const effectiveness = Math.pow(PoGoAPI.getTypeComboWeaknesses(types, PoGoAPI.formatTypeName(pokemonTeam[i].type), pokemonTeam[i].type2 ? PoGoAPI.formatTypeName(pokemonTeam[i].type2) : "???")[PoGoAPI.formatTypeName(moveType)] ?? 1,-1);
                
                const tankValue = Math.pow(Calculator.getCPM(attackerStats[i][0]), 2) * (pokemonTeam[i].stats.baseDefense + attackerStats[i][2]) * (pokemonTeam[i].stats.baseStamina + attackerStats[i][3]) * effectiveness;
                
                valueList.push(tankValue);
            }
        }
        //console.log(indexList)
        if (indexList.length === 0) {
            return 3;
        } else {
            return indexList[this.getHigherElementIndex(valueList)];
        }
    }

    static allActiveMembersFullyHealed(health: any[][], selected: any[]) {
        for (let i = 0; i < selected.length; i++) {
            if (health[i][selected[i]] > 0) {
                return false;
            }
        }
        return true
    }

    static chooseRandomTargetWithShieldsOrAny(shields: any[][], selected: any[]) {
        // Obtener los valores de shields basados en los índices de selected
        let list = [];

        for (let i = 0; i < selected.length; i++) {
            if (shields[i][selected[i]] > 0) {
                list.push(i);
            }
        }

    
        // Si hay atacantes con escudos, elegir uno aleatorio
        if (list.length > 0) {
            const randomIndex = Math.floor(Math.random() * list.length);
            return list[randomIndex];
        }
    
        // Si no hay atacantes con escudos, elegir un atacante aleatorio de selected
        const randomIndex = Math.floor(Math.random() * selected.length);
        return randomIndex;
    }

    static getRevertedHelperBonusDamage(hb: number) {
        switch (hb) {
            case 1:
                return 0;
            case 1.1:
                return 1;
            case 1.15:
                return 2;
            case 1.17:
                return 3;
            case 1.18:
                return 4;
            case 1.187:
                return 5;
            case 1.191:
                return 6;
            case 1.192:
                return 7;
            case 1.193:
                return 8;
            case 1.194:
                return 9;
            case 1.195:
                return 10;
            case 1.196:
                return 11;
            case 1.197:
                return 12;
            case 1.198:
                return 13;
            case 1.199:
                return 14;
            case 1.2:
                return 15;
            default:
                return 0;
        }
    }

    static getHelperBonusDamage(hb: number) {
        // Source: https://github.com/MocTalox/Max-Battle-Tests/tree/main/tests/help
        switch (hb) {
            case 0:
                return 1;
            case 1:
                return 1.1;
            case 2:
                return 1.15;
            case 3:
                return 1.17;
            case 4:
                return 1.18;
            case 5:
                return 1.187;
            case 6:
                return 1.191;
            case 7:
                return 1.192;
            case 8:
                return 1.193;
            case 9:
                return 1.194;
            case 10:
                return 1.195;
            case 11:
                return 1.196;
            case 12:
                return 1.197;
            case 13:
                return 1.198;
            case 14:
                return 1.199;
            case 15:
                return 1.2;
            default:
                return 1;
        }
    }

    static getQuickMoveMatchingType(pokemon: any, boss: any, types: any, raidMode?: string, allMoves?: any, defenderStats: any = [40,15,15,15], typeToCheck?: string) {
        let bestMove: any = null;
        let bestDamage = 0;
        pokemon.quickMoves.forEach((move: any) => {
            let moveData = this.getMovePBByID(move, allMoves);
            if (moveData.type === typeToCheck) {
                moveData.power = 10;
                if (moveData.moveId.startsWith("HIDDEN_POWER_")) {
                    moveData.type = "POKEMON_TYPE_NORMAL";
                }
                const damage = this.getDamage(pokemon, boss, moveData, types, [40,15,15,15], defenderStats, ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], raidMode, 0, 1);
                //console.log("Quick Move: " + moveData.moveId + " Damage: " + damage);
                if (damage > bestDamage) {
                    bestMove = moveData;
                    bestDamage = damage;
                } else if (damage === bestDamage) {
                    if (moveData.durationMs < bestMove!.durationMs) {
                        bestMove = moveData;
                        bestDamage = damage;
                    }
                }
            }
        });
        return bestMove ? bestMove : this.getBestQuickMove(pokemon, boss, types, raidMode, allMoves, defenderStats);
    }

    static getBestQuickMove(pokemon: any, boss: any, types: any, raidMode?: string, allMoves?: any, defenderStats: any = [40,15,15,15]) {
        let bestMove: any = null;
        let bestDamage = 0;
        pokemon.quickMoves.forEach((move: any) => {
            let moveData = this.getMovePBByID(move, allMoves);
            moveData.power = 10;
            if (moveData.moveId.startsWith("HIDDEN_POWER_")) {
                moveData.type = "POKEMON_TYPE_NORMAL";
            }
            const damage = this.getDamage(pokemon, boss, moveData, types, [40,15,15,15], defenderStats, ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], raidMode, 0, 1);
            //console.log("Quick Move: " + moveData.moveId + " Damage: " + damage);
            if (damage > bestDamage) {
                bestMove = moveData;
                bestDamage = damage;
            } else if (damage === bestDamage) {
                if (moveData.durationMs < bestMove!.durationMs) {
                    bestMove = moveData;
                    bestDamage = damage;
                }
            }
        });
        return bestMove;
    }

    static getBestChargedMove(pokemon: any, boss: any, types: any, raidMode: string, customBossHP: number = 1, allMoves?: any, customEGM: number = 4, defenderStats: any = [40,15,15,15], fastMove?: any, weather: string = "EXTREME", level: number = 40, attack: number = 15): {move: any, ept: number, needsMushroom: boolean, cycleDuration: number, cycleTotalME: number, cycleTotalMEWithMushroom: number} {
        
        let bestEPT = 0;
        let bestEPTShroom = 0;
        const movesToCheck = pokemon.cinematicMoves.filter((move: any) => {
            return move != "RETURN" && move != "FRUSTRATION" && move != "AEROBLAST_PLUS_PLUS" && move != "SACRED_FIRE_PLUS_PLUS";
        });
        let damage = this.getDamage(pokemon, boss, fastMove, types, [level,attack,15,15], defenderStats, [weather, false, false, 0], [weather, false, false, 0], raidMode, 0, 1); 
        let MaxEnergyGainFast = Calculator.getMaxEnergyGain(damage, raidMode.startsWith("raid-custom") ? customBossHP : Calculator.getEffectiveDMAXHP(raidMode, boss.pokemonId, this.hasDoubleWeaknesses(boss.type, boss.type2, types)), raidMode, boss.pokemonId, customEGM);
        let MaxEnergyGainFastShroom = Calculator.getMaxEnergyGain(2*damage, raidMode.startsWith("raid-custom") ? customBossHP : Calculator.getEffectiveDMAXHP(raidMode, boss.pokemonId, this.hasDoubleWeaknesses(boss.type, boss.type2, types)), raidMode, boss.pokemonId, customEGM);
        let fastMoveUsesForCharged = 0;
        let bestMove: any = null;
        let energyGain = 0;
        let energyGainShroom = 0;

        let bestEnergyGain = 0;
        let bestEnergyGainShroom = 0;

        // console.log("Calculating best charged move for " + pokemon.pokemonId + " against " + boss.pokemonId + " with fast move " + fastMove.moveId);

        movesToCheck.forEach((move: any) => {
            let moveData = this.getMovePBByID(move, allMoves);
            const damage = this.getDamage(pokemon, boss, moveData, types, [level,attack,15,15], defenderStats, [weather, false, false, 0], [weather, false, false, 0], raidMode, 0, 1);
            energyGain = Calculator.getMaxEnergyGain(damage, raidMode.startsWith("raid-custom") ? customBossHP : Calculator.getEffectiveDMAXHP(raidMode, boss.pokemonId, this.hasDoubleWeaknesses(boss.type, boss.type2, types)), raidMode, boss.pokemonId, customEGM);
            
            energyGainShroom = Calculator.getMaxEnergyGain(2*damage, raidMode.startsWith("raid-custom") ? customBossHP : Calculator.getEffectiveDMAXHP(raidMode, boss.pokemonId, this.hasDoubleWeaknesses(boss.type, boss.type2, types)), raidMode, boss.pokemonId, customEGM);
            
            fastMoveUsesForCharged = fastMove ? Math.ceil(100 / fastMove.energyDelta) : 0;
            
            const ept = ((MaxEnergyGainFast * fastMoveUsesForCharged) + (energyGain * Math.floor(100 / -moveData.energyDelta))) / ((moveData.durationMs * Math.floor(100 / -moveData.energyDelta) + fastMoveUsesForCharged * fastMove.durationMs) / 500);
            const epts = ((MaxEnergyGainFast * fastMoveUsesForCharged) + (energyGainShroom * Math.floor(100 / -moveData.energyDelta))) / ((moveData.durationMs * Math.floor(100 / -moveData.energyDelta) + fastMoveUsesForCharged * fastMove.durationMs) / 500);

            //console.log(pokemon.pokemonId + " - Charged Move: " + moveData.moveId + " Damage: " + damage + " Energy Gain: " + energyGain + " EPT: " + ept);
            if (epts > bestEPTShroom && epts >= 1) {
                bestMove = moveData;
                bestEPT = ept;
                bestEPTShroom = epts;
                bestEnergyGain = energyGain;
                bestEnergyGainShroom = energyGainShroom;
                // console.log("New best charged move for " + pokemon.pokemonId + ": " + moveData.moveId + " with EPT: " + ept + " and EPT with mushroom: " + bestEPTShroom);
            }
        });
        // console.log(bestMove ? pokemon.pokemonId + " - Best Charged Move: " + bestMove.moveId + " EPT: " + bestEPT + " EPT with mushroom: " + bestEPTShroom : pokemon.pokemonId + " - No valid charged moves found.");
        return { move: bestMove, 
            ept: bestEPT, 
            needsMushroom: (bestEPTShroom >= 1 && bestEPT < 1), 
            cycleDuration: fastMoveUsesForCharged * fastMove.durationMs + (bestMove ? bestMove.durationMs * Math.floor(100 / -bestMove.energyDelta) : 0), 
            cycleTotalME: MaxEnergyGainFast * fastMoveUsesForCharged + (bestMove ? bestEnergyGain * Math.floor(100 / -bestMove.energyDelta) : 0), 
            cycleTotalMEWithMushroom: MaxEnergyGainFastShroom * fastMoveUsesForCharged + (bestMove ? bestEnergyGainShroom * Math.floor(100 / -bestMove.energyDelta) : 0) };
    }

    static getDefenderTierList(
        pokemonList: any,
        allMoves: any,
        types: any,
        dmaxDifficulty: string = "raid-t6-gmax",
    ) {

        let allMaxPoke = Calculator.DynamaxPokemon;
        if (localStorage.getItem("showCustomPokemonOnRankings") === "true") {
            allMaxPoke = [...allMaxPoke, ...this.CorrectPokemonFromCustom(pokemonList)];
        } if (localStorage.getItem("showOnlyCustomPokemonOnRankings") === "true") {
            allMaxPoke = this.CorrectPokemonFromCustom(pokemonList);
        } 
        // ignore dupes
        allMaxPoke = allMaxPoke.filter((item, index) => allMaxPoke.indexOf(item) === index); 

        const bossList = Calculator.GetBossesFromBossList(dmaxDifficulty);
        let tierList: { pokemon: any; tier: number, versus: { boss: any; pokemon: any; tier: number}[]; fastMove: any}[] = [];
        allMaxPoke.forEach((defender: string) => {
            const pokemonData = this.getPokemonPBByID(defender, pokemonList)[0];
            const fastAttack = this.getFastestQuickMove(pokemonData, pokemonData, types, dmaxDifficulty, allMoves);
            let average = 0;
            let counter = 0;
            let versusBossList: { boss: any; pokemon: any; tier: number}[] = [];
            bossList.forEach((boss: any) => {  
                const bossData = this.getPokemonPBByID(boss, pokemonList)[0];
                const raidMode = dmaxDifficulty;
                let percentAfterLarge = 0;
                let percentAfterTargetBestCase = 0;
                let percentAfterTargetWorstCase = 0;

                const defenderStat = this.convertStats([40,15,15,15], raidMode, bossData.pokemonId);
                const attackerStat = [40,15,15,15];
                const weather = "EXTREME";

                const bossMoves = bossData.cinematicMoves.map((move: any) => this.getMovePBByID(move, allMoves));
                bossMoves.filter((move: any) => move.moveId !== "RETURN" && move.moveId !== "FRUSTRATION" && move.moveId !== "AEROBLAST_PLUS_PLUS" && move.moveId !== "SACRED_FIRE_PLUS_PLUS");
                for (let i = 0; i < bossMoves.length; i++) {
                    const move = bossMoves[i];
                    //percentAfterLarge = (Math.max(0, ((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                    //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])) + (percentAfterLarge*i)) / (i+1);
                    percentAfterLarge = (this.getDamage(bossData, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode, boss)) + (percentAfterLarge*i)) / (i+1);
                    //percentAfterTargetBestCase = (((((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                    //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.4 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))) + (percentAfterTargetBestCase*i)) / (i+1);
                    percentAfterTargetBestCase = (this.getDamage(bossData, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.29 * this.getDamageMultiplier(raidMode, boss)) + (percentAfterTargetBestCase*i)) / (i+1);
                    //percentAfterTargetWorstCase = (((((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                    //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.7 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))) + (percentAfterTargetWorstCase*i)) / (i+1);
                    percentAfterTargetWorstCase = (this.getDamage(bossData, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.6 * this.getDamageMultiplier(raidMode, boss)) + (percentAfterTargetWorstCase*i)) / (i+1);
                }
                const tankScore = ((Math.max(0, percentAfterLarge + (Math.max(0, (percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  / 2));
                counter++;
                versusBossList.push({
                    boss: bossData,
                    pokemon: pokemonData,
                    tier: tankScore,
                });
                average = (tankScore + (average * (counter - 1))) / counter;
            })
            tierList.push({
                pokemon: pokemonData,
                tier: average,
                versus: versusBossList,
                fastMove: fastAttack,
            });
        })
        return tierList.sort((a, b) => a.tier - b.tier);
    }

    static CorrectPokemonFromCustom(pokemonList: any): string[] {
        let origList = Calculator.tryParseCustomPokemonList();
        let correctedList: string[] = [];
        if (origList.length > 0) {
            origList.forEach((pokemon: string) => {
                const pokemonData = this.getPokemonPBByID(pokemon, pokemonList);
                
                if (pokemonData.length > 0) {
                    correctedList.push(pokemon);
                }
            });
        }
        return correctedList;
    }

    static getAttackerTierList(
        pokemonList: any,
        allMoves: any,
        types: any,
        dmaxDifficulty: string = "raid-t6-gmax",
        showAllGmax: boolean = false,
    ) {
        //console.log("Calculating attacker tier list for " + dmaxDifficulty);
        let allMaxPoke = Calculator.DynamaxPokemon;
        if (localStorage.getItem("showAllGmax") === "true" || showAllGmax) {
            allMaxPoke = [...allMaxPoke, ...Calculator.UpcomingGMaxPokemon];
        } if (localStorage.getItem("showCustomPokemonOnRankings") === "true") {
            allMaxPoke = [...allMaxPoke, ...this.CorrectPokemonFromCustom(pokemonList)];
        } if (localStorage.getItem("showOnlyCustomPokemonOnRankings") === "true") {
            allMaxPoke = this.CorrectPokemonFromCustom(pokemonList);
        } 
        // ignore dupes
        allMaxPoke = allMaxPoke.filter((item, index) => allMaxPoke.indexOf(item) === index); 
        //console.log(allMaxPoke);
        const bossList = Calculator.GetBossesFromBossList(dmaxDifficulty);
        let tierList: { pokemon: any; tier: number, versus: { boss: any; pokemon: any; tier: number}[]}[] = [];
        allMaxPoke.forEach((attacker: string) => {
            //console.log("Calculating for " + attacker);
            //console.log(pokemonList);
            const pokemonData = this.getPokemonPBByID(attacker, pokemonList)[0];
            let average = 0;
            let counter = 0;
            let versusBossList: { boss: any; pokemon: any; tier: number}[] = [];
            bossList.forEach((boss: any) => {
                const bossData = this.getPokemonPBByID(boss, pokemonList)[0];
                const raidMode = dmaxDifficulty;
                const quickMove: any = this.getBestQuickMove(pokemonData, bossData, types, raidMode, allMoves);
                const maxMove = this.getDynamaxAttack(pokemonData.pokemonId, quickMove.type, allMoves, 3, quickMove);
                const damageDone = this.getDamage(pokemonData, bossData, maxMove, types, [40,15,15,15], this.convertStats([40,15,15,15], raidMode, bossData.pokemonId), ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], raidMode, this.getDefenseMultiplier(raidMode), 1);
                counter++;
                versusBossList.push({
                    boss: bossData,
                    pokemon: pokemonData,
                    tier: damageDone,
                });
                average = (damageDone + (average * (counter - 1))) / counter;
            });
            tierList.push({
                pokemon: pokemonData,
                tier: average,
                versus: versusBossList,
            });
        });
        return tierList.sort((a, b) => b.tier - a.tier);
    }
    
    static getDefenderTierForPokemon(
        pokemonId : string,
        pokemonList: any,
        allMoves: any,
        types: any,
        texts?: any,
        dmaxDifficulty: string = "raid-t6-gmax",
    ) {
        const bossList = Calculator.GetBossesFromBossList(dmaxDifficulty);
        let versusBossList: { boss: any; pokemon: any; tier: number; fastMove: any; bossData: any;}[] = [];
        const pokemonData = this.getPokemonPBByID(pokemonId, pokemonList)[0];
        const fastAttack = this.getFastestQuickMove(pokemonData, pokemonData, types, dmaxDifficulty, allMoves);
        bossList.forEach((boss: any) => {
            let percentAfterLarge = 0;
            let percentAfterTargetBestCase = 0;
            let percentAfterTargetWorstCase = 0;
            const bossData = this.getPokemonPBByID(boss, pokemonList)[0];
            const raidMode = dmaxDifficulty;
            const bossMoves = bossData.cinematicMoves.map((move: any) => this.getMovePBByID(move, allMoves));

            const defenderStat = this.convertStats([40,15,15,15], raidMode, bossData.pokemonId);
            const attackerStat = [40,15,15,15];
            const weather = "EXTREME";
            
            bossMoves.filter((move: any) => move.moveId !== "RETURN" && move.moveId !== "FRUSTRATION" && move.moveId !== "AEROBLAST_PLUS_PLUS" && move.moveId !== "SACRED_FIRE_PLUS_PLUS");
            for (let i = 0; i < bossMoves.length; i++) {
                const move = bossMoves[i];
                //percentAfterLarge = (Math.max(0, ((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])) + (percentAfterLarge*i)) / (i+1);
                percentAfterLarge = (this.getDamage(bossData, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode, boss)) + (percentAfterLarge*i)) / (i+1);
                //percentAfterTargetBestCase = (((((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.4 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))) + (percentAfterTargetBestCase*i)) / (i+1);
                percentAfterTargetBestCase = (this.getDamage(bossData, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.29 * this.getDamageMultiplier(raidMode, boss)) + (percentAfterTargetBestCase*i)) / (i+1);
                //percentAfterTargetWorstCase = (((((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.7 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))) + (percentAfterTargetWorstCase*i)) / (i+1);
                percentAfterTargetWorstCase = (this.getDamage(bossData, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.6 * this.getDamageMultiplier(raidMode, boss)) + (percentAfterTargetWorstCase*i)) / (i+1);
            }
            const tankScore = ((Math.max(0, percentAfterLarge + (Math.max(0, (percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  / 2));
            versusBossList.push({
                boss: PoGoAPI.getPokemonNamePB(boss, texts),
                pokemon: pokemonData,
                tier: tankScore,
                fastMove: fastAttack,
                bossData: bossData,
            });

        });
        return versusBossList;
    }

    static getTierForPokemon(
        pokemonId: string,
        pokemonList: any,
        allMoves: any,
        types: any,
        texts?: any,
        dmaxDifficulty: string = "raid-t6-gmax",
    ) {
        const bossList = Calculator.GetBossesFromBossList(dmaxDifficulty);
        let average = 0;
        let counter = 0;
        let versusBossList: { boss: any; pokemon: any; tier: number; maxmove: any; bossData: any;}[] = [];
        const pokemonData = this.getPokemonPBByID(pokemonId, pokemonList)[0];
        bossList.forEach((boss: any) => {
            const bossData = this.getPokemonPBByID(boss, pokemonList)[0];
            //console.log(pokemonId);
            const raidMode = dmaxDifficulty;
            const quickMove: any = this.getBestQuickMove(pokemonData, bossData, types, raidMode, allMoves);
            const maxMove = this.getDynamaxAttack(pokemonData.pokemonId, quickMove.type, allMoves, 3, quickMove);
            const damageDone = this.getDamage(pokemonData, bossData, maxMove, types, [40,15,15,15], this.convertStats([40,15,15,15], raidMode, bossData.pokemonId), ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], raidMode, this.getDefenseMultiplier(raidMode), 1);
            counter++;
            versusBossList.push({
                boss: PoGoAPI.getPokemonNamePB(boss, texts),
                pokemon: pokemonData,
                tier: damageDone,
                maxmove: maxMove,
                bossData: bossData,
            });
            average = (damageDone + (average * (counter - 1))) / counter;
        });
        return versusBossList;
    }

    static getFastestQuickMove(pokemon: any, boss: any, types: any, raidMode: string, allMoves?: any, defenderStats: any = [40,15,15,15], customBossHP: number = 1, customEGM: number = 4) {
        let bestMove = this.getMovePBByID(pokemon.quickMoves[0], allMoves);
        let bestDuration = 99999999;
        let bestDamage = 0;
        let bestEnergy = 0;

        let bestEPT = 0;

        pokemon.quickMoves.forEach((move: any) => {
            let moveData = this.getMovePBByID(move, allMoves);
            const damage = this.getDamage(pokemon, boss, moveData, types, [40,15,15,15], defenderStats, ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], raidMode, 0, 1);
            const energyGain = Calculator.getMaxEnergyGain(damage, raidMode.startsWith("raid-custom") ? customBossHP : Calculator.getEffectiveDMAXHP(raidMode, boss.pokemonId, this.hasDoubleWeaknesses(boss.type, boss.type2, types)), raidMode, boss.pokemonId, customEGM);
            const ept = energyGain / (moveData.durationMs / 500);
            if (ept > bestEPT) {
                bestMove = moveData;
                bestDuration = moveData.durationMs;
                bestDamage = damage;
                bestEnergy = moveData.energyDelta;
                bestEPT = ept;
            } else if (ept === bestEPT) {
                if (moveData.durationMs <= bestDuration) {
                    if (moveData.energyDelta > bestEnergy || (damage >= bestDamage && moveData.energyDelta >= bestEnergy)) {
                        bestMove = moveData;
                        bestDuration = moveData.durationMs;
                        bestDamage = damage;
                        bestEnergy = moveData.energyDelta;
                        bestEPT = ept;
                    }
                }
            }
        });
        return {bestMove: bestMove, ept: bestEPT};
    }


    static getBestDefendersDynamaxType(
        objType: string,
        pokemonList: any,
        dmaxPokemon: any,
        allMoves: any,
        types: any,
        weather: string,
        dCannon: boolean
    ) {
        const boss = {
            pokemonId: "DUMMY",
            type: objType,
            stats: {
                baseAttack: 180,
                baseDefense: 180,
                baseStamina: 180,
            }
        }
        const dummyMove = {
            moveId: "DUMMY_MOVE",
            type: objType,
            power: 100,
            durationMs: 1000,
            energyDelta: -100,
        }
        //console.log("Dummy created with type " + objType);
        let attackerStat = [40,15,15,15]
        const defenderStat = this.convertStats([40,15,15,15], "raid-t5-dmax", "REGICE");
        let defenderStatModified = [...defenderStat];
        
        const bossLargeAttackData = dummyMove;
        let graphic: { pokemon: any; large:number; tankScore: number; fastMove: any; chargedMove: any | null; bulk: number }[] = [];
        
        let allMaxPoke = Calculator.DynamaxPokemon;
        if (localStorage.getItem("showCustomPokemonOnRankings") === "true") {
            allMaxPoke = [...allMaxPoke, ...this.CorrectPokemonFromCustom(pokemonList)];
        } if (localStorage.getItem("showOnlyCustomPokemonOnRankings") === "true") {
            allMaxPoke = this.CorrectPokemonFromCustom(pokemonList);
        }
        // ignore dupes
        allMaxPoke = allMaxPoke.filter((item, index) => allMaxPoke.indexOf(item) === index); 
        
        allMaxPoke.forEach((defender: string) => {
            const pokemonData = this.getPokemonPBByID(defender, pokemonList)[0];

            //console.log("HP of " + pokemonData.pokemonId +": "+ Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]) + " After attack: " + this.getDamage(boss, pokemonData, bossLargeAttackData, types, defenderStat, attackerStat, ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode,false, false, boss)))
            //const percentAfterLarge = Math.max(0, ((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
            //    - Math.max(0, (this.getDamage(boss, pokemonData, bossLargeAttackData, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))
            const percentAfterLarge = 
                this.getDamage(boss, pokemonData, bossLargeAttackData, types, defenderStatModified, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, this.getDamageMultiplier("raid-t5-dmax", boss.pokemonId), false)

            //const percentAfterTargetBestCase = (((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
            //    - Math.max(0, (this.getDamage(boss, pokemonData, bossTargetAttackData, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.4 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))
            
            const tankScore = ((Math.max(0, percentAfterLarge)))
            const fastMove = this.getFastestQuickMove(pokemonData, boss, types, "raid-t5-dmax", allMoves, defenderStatModified, 0, 0);
            //console.log("Pokemon: " + pokemonData.pokemonId + " Tank Score: " + tankScore);
            const bulk = this.GetBulk(pokemonData, [40,15,15,15], types, objType, 0);
            graphic.push({pokemon: pokemonData, large: percentAfterLarge, tankScore: tankScore, fastMove: fastMove.bestMove, chargedMove: this.getBestChargedMove(pokemonData, boss, types, "raid-t5-dmax", 0, allMoves, 0, defenderStatModified, fastMove.bestMove, weather), bulk: bulk});
        })
        //console.log(graphic)
        return graphic.sort((a, b) => {
            if (a.tankScore > b.tankScore) {
                return 1;
            } else {
                return -1;
            }
        }
            
        );
    }

    static GetBulk(
        pokemon: any,
        stats: any,
        types: any,
        objType: string,
        additionalHP: number = 0,
    ) {
        const type1 = pokemon.type;
        const type2 = pokemon.type2;
        
        const defense = pokemon.stats.baseDefense;
        const stamina = pokemon.stats.baseStamina;
        const level = stats[0];

        const effectiveness = (PoGoAPI.getTypeComboWeaknesses(types, this.formatTypeName(type1), this.formatTypeName(type2)))
        //console.log(effectiveness)
        const bulk = (Calculator.getEffectiveStamina(stamina, stats[3], level) + additionalHP) * Calculator.getEffectiveDefense(defense, stats[2], level) * (1/effectiveness[this.formatTypeName(objType)] || 1);
        return bulk;
    }

    static getGeneralBestDefendersDynamax(
        boss: any,
        pokemonList: any,
        availableDmaxPoke: any,
        raidMode: string,
        allMoves: any,
        types: any,
        weather: string,
        customAtkMult: number,
        customCPM: number,
        customBossHP: number,
        customEGM: number,
        level: number = 40,
        pokebox: PBPokemonData[] = []
    ) {
        let attackerStat = [level,15,15,15]
        const defenderStat = this.convertStats([level,15,15,15], raidMode, boss.pokemonId);
        let defenderStatModified = [...defenderStat];
        if (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") {
            defenderStatModified[0] = customCPM;
        }
        let graphic: { pokemon: any; large:number; targetBest:number; targetWorst:number; targetAvg: number; tankScore: number; fastMove: any; chargedMove: any | null; pbID?: number}[] = [];
        const bossMoves = boss.cinematicMoves.map((move: any) => this.getMovePBByID(move, allMoves));
        bossMoves.filter((move: any) => move.moveId !== "RETURN" && move.moveId !== "FRUSTRATION" && move.moveId !== "AEROBLAST_PLUS_PLUS" && move.moveId !== "SACRED_FIRE_PLUS_PLUS");
        
        let allMaxPoke = Calculator.DynamaxPokemon;
        if (localStorage.getItem("showCustomPokemonOnRankings") === "true") {
            allMaxPoke = [...allMaxPoke, ...this.CorrectPokemonFromCustom(pokemonList)];
        } if (localStorage.getItem("showOnlyCustomPokemonOnRankings") === "true") {
            allMaxPoke = this.CorrectPokemonFromCustom(pokemonList);
        } 
        // ignore dupes
        allMaxPoke = allMaxPoke.filter((item, index) => allMaxPoke.indexOf(item) === index);

        //console.log(customBossHP)
        if (localStorage.getItem("usePokeboxOnRankings") === "true") {
            const pokeboxID = localStorage.getItem("pokeboxId");

            if (pokeboxID) {
                const myPokemon = pokebox.filter((pokemon: PBPokemonData) => this.canRank(pokemon, pokemonList, allMoves));

                //console.log("Using pokebox for rankings with " + myPokemon.length + " pokemon.");

                myPokemon.forEach((pokemon: PBPokemonData) => {
                    const pokemonData = this.getPokemonPBByID(pokemon.pokemonId, pokemonList)[0];
                    let percentAfterLarge = 0;
                    let percentAfterTargetBestCase = 0;
                    let percentAfterTargetWorstCase = 0;

                    for (let i = 0; i < bossMoves.length; i++) {
                        const move = bossMoves[i];
                        percentAfterLarge = (this.getDamage(boss, pokemonData, move, types, defenderStatModified, [pokemon.stats.level, pokemon.stats.atk, pokemon.stats.def, pokemon.stats.hp], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode,boss.pokemonId), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax")) + (percentAfterLarge*i)) / (i+1);
                        percentAfterTargetBestCase = (this.getDamage(boss, pokemonData, move, types, defenderStatModified, [pokemon.stats.level, pokemon.stats.atk, pokemon.stats.def, pokemon.stats.hp], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.29 * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode,boss.pokemonId)), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax")) + (percentAfterTargetBestCase*i)) / (i+1);
                        percentAfterTargetWorstCase = (this.getDamage(boss, pokemonData, move, types, defenderStatModified, [pokemon.stats.level, pokemon.stats.atk, pokemon.stats.def, pokemon.stats.hp], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.6 * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode,boss.pokemonId)), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax")) + (percentAfterTargetWorstCase*i)) / (i+1);
                    }
                    
                    const tankScore = ((Math.max(0, percentAfterLarge + (Math.max(0,(percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  / 2))
                    const fastMove = this.getMovePBByID(pokemon.fastAttackId, allMoves);
                    graphic.push({pokemon: pokemonData, large: percentAfterLarge, targetBest: Math.max(0, percentAfterTargetBestCase), targetWorst: Math.max(0, percentAfterTargetWorstCase), targetAvg: ((Math.max(0, (percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  ,tankScore: tankScore, fastMove: fastMove, chargedMove: this.getBestChargedMove(pokemonData, boss, types, raidMode, customBossHP, allMoves, customEGM, defenderStatModified, fastMove, weather, pokemon.stats.level, pokemon.stats.atk), pbID: pokemon.id})
                });

                //console.log(graphic)
                return graphic.sort((a, b) => {
                    if (a.tankScore > b.tankScore) {
                        return 1;
                    } else if (a.tankScore < b.tankScore) {
                        return -1;
                    } else {
                        return b.targetBest - a.targetBest;
                    }
                });
            }
        }
        
        allMaxPoke.forEach((defender: string) => {
            const pokemonData = this.getPokemonPBByID(defender, pokemonList)[0];
            let percentAfterLarge = 0;
            let percentAfterTargetBestCase = 0;
            let percentAfterTargetWorstCase = 0;
            for (let i = 0; i < bossMoves.length; i++) {
                const move = bossMoves[i];
                //percentAfterLarge = (Math.max(0, ((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])) + (percentAfterLarge*i)) / (i+1);
                percentAfterLarge = (this.getDamage(boss, pokemonData, move, types, defenderStatModified, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax")) + (percentAfterLarge*i)) / (i+1);
                //percentAfterTargetBestCase = (((((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.4 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))) + (percentAfterTargetBestCase*i)) / (i+1);
                percentAfterTargetBestCase = (this.getDamage(boss, pokemonData, move, types, defenderStatModified, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.29 * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId)), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax")) + (percentAfterTargetBestCase*i)) / (i+1);
                //percentAfterTargetWorstCase = (((((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
                //    - Math.max(0, (this.getDamage(boss, pokemonData, move, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.7 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))) + (percentAfterTargetWorstCase*i)) / (i+1);
                percentAfterTargetWorstCase = (this.getDamage(boss, pokemonData, move, types, defenderStatModified, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.6 * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId)), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax")) + (percentAfterTargetWorstCase*i)) / (i+1);
            }
            const fastMove = this.getFastestQuickMove(pokemonData, boss, types, raidMode, allMoves, defenderStatModified, customBossHP, customEGM);
            const tankScore = ((Math.max(0, percentAfterLarge + (Math.max(0, (percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  / 2))
            graphic.push({pokemon: pokemonData, large: percentAfterLarge, targetBest: Math.max(0, percentAfterTargetBestCase), targetWorst: Math.max(0, percentAfterTargetWorstCase), targetAvg: ((Math.max(0, (percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  ,tankScore: tankScore, fastMove: fastMove.bestMove, chargedMove: this.getBestChargedMove(pokemonData, boss, types, raidMode, customBossHP, allMoves, customEGM, defenderStatModified, fastMove.bestMove,weather, level)});
        })
        return graphic.sort((a, b) => {
            if (a.tankScore > b.tankScore) {
                return 1;
            } else if (a.tankScore < b.tankScore) {
                return -1;
            } else {
                return b.targetBest - a.targetBest;
            }
        })
    }
    
    static getBestDefendersDynamax(
        boss: any,
        pokemonList: any,
        availableDmaxPoke: any,
        raidMode: string,
        allMoves: any,
        types: any,
        bossLargeAttack: any,
        bossTargetAttack: any,
        weather: string,
        customCPM: number,
        customAtkMult: number,
        customBossHP: number,
        customEGM: number,
        level: number = 40,
        pokebox: PBPokemonData[] = []
    ) {
        let attackerStat = [level,15,15,15]
        const defenderStat = this.convertStats([level,15,15,15], raidMode, boss.pokemonId);
        let defenderStatModified = [...defenderStat];
        if (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") {
            defenderStatModified[0] = customCPM;
        }
        const bossLargeAttackData = this.getMovePBByID(bossLargeAttack, allMoves);
        const bossTargetAttackData = this.getMovePBByID(bossTargetAttack, allMoves);
        let graphic: { pokemon: any; large:number; targetBest:number; targetWorst:number; targetAvg: number; tankScore: number; fastMove: any; chargedMove: any | null; cycle?: {turns: number; energy: number}; pbID?: number}[] = [];
        
        let allMaxPoke = Calculator.DynamaxPokemon;
        if (localStorage.getItem("showCustomPokemonOnRankings") === "true") {
            allMaxPoke = [...allMaxPoke, ...this.CorrectPokemonFromCustom(pokemonList)];
        } if (localStorage.getItem("showOnlyCustomPokemonOnRankings") === "true") {
            allMaxPoke = this.CorrectPokemonFromCustom(pokemonList);
        }
        // ignore dupes
        allMaxPoke = allMaxPoke.filter((item, index) => allMaxPoke.indexOf(item) === index); 

        if (localStorage.getItem("usePokeboxOnRankings") === "true") {
            const pokeboxID = localStorage.getItem("pokeboxId");

            if (pokeboxID) {
                const myPokemon = pokebox.filter((pokemon: PBPokemonData) => this.canRank(pokemon, pokemonList, allMoves));

                myPokemon.forEach((pokemon: PBPokemonData) => {
                    const pokemonData = this.getPokemonPBByID(pokemon.pokemonId, pokemonList)[0];

                    const percentAfterLarge = 
                        this.getDamage(boss, pokemonData, bossLargeAttackData, types, defenderStatModified, [pokemon.stats.level, pokemon.stats.atk, pokemon.stats.def, pokemon.stats.hp], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax"))
                    
                    const percentAfterTargetBestCase = 
                        this.getDamage(boss, pokemonData, bossTargetAttackData, types, defenderStatModified, [pokemon.stats.level, pokemon.stats.atk, pokemon.stats.def, pokemon.stats.hp], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.3 * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId)), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax"))

                    const percentAfterTargetWorstCase = 
                        this.getDamage(boss, pokemonData, bossTargetAttackData, types, defenderStatModified, [pokemon.stats.level, pokemon.stats.atk, pokemon.stats.def, pokemon.stats.hp], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.6 * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId)), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax"))
                    
                    const tankScore = ((Math.max(0, percentAfterLarge + (Math.max(0,(percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  / 2))
                    const fastMove = this.getMovePBByID(pokemon.fastAttackId, allMoves);
                    graphic.push({pokemon: pokemonData, large: percentAfterLarge, targetBest: Math.max(0, percentAfterTargetBestCase), targetWorst: Math.max(0, percentAfterTargetWorstCase), targetAvg: ((Math.max(0, (percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  ,tankScore: tankScore, fastMove: fastMove, chargedMove: this.getBestChargedMove(pokemonData, boss, types, raidMode, customBossHP, allMoves, customEGM, defenderStatModified, fastMove, weather, pokemon.stats.level, pokemon.stats.atk), pbID: pokemon.id})
                });

                //console.log(graphic)
                return graphic.sort((a, b) => {
                    if (a.tankScore > b.tankScore) {
                        return 1;
                    } else if (a.tankScore < b.tankScore) {
                        return -1;
                    } else {
                        return b.targetBest - a.targetBest;
                    }
                });
            }
        }
        
        allMaxPoke.forEach((defender: string) => {
            const pokemonData = this.getPokemonPBByID(defender, pokemonList)[0];

            //console.log("HP of " + pokemonData.pokemonId +": "+ Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]) + " After attack: " + this.getDamage(boss, pokemonData, bossLargeAttackData, types, defenderStat, attackerStat, ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode,false, false, boss)))
            //const percentAfterLarge = Math.max(0, ((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
            //    - Math.max(0, (this.getDamage(boss, pokemonData, bossLargeAttackData, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))
            const percentAfterLarge = 
                this.getDamage(boss, pokemonData, bossLargeAttackData, types, defenderStatModified, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax"))

            //const percentAfterTargetBestCase = (((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
            //    - Math.max(0, (this.getDamage(boss, pokemonData, bossTargetAttackData, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.4 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))
            const percentAfterTargetBestCase = 
                this.getDamage(boss, pokemonData, bossTargetAttackData, types, defenderStatModified, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.3 * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId)), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax"))
            //const percentAfterTargetWorstCase = (((Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0])
            //    - Math.max(0, (this.getDamage(boss, pokemonData, bossTargetAttackData, types, defenderStat, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.7 * this.getDamageMultiplier(raidMode,false, false, boss)))))) / Calculator.getEffectiveStamina(pokemonData.stats.baseStamina, attackerStat[3], attackerStat[0]))
            const percentAfterTargetWorstCase = 
                this.getDamage(boss, pokemonData, bossTargetAttackData, types, defenderStatModified, attackerStat, [weather, false, false, 0], [weather, false, false, 0], "normal", 0, 2 * 0.6 * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customAtkMult : this.getDamageMultiplier(raidMode, boss.pokemonId)), (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax"))
            const tankScore = ((Math.max(0, percentAfterLarge + (Math.max(0,(percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  / 2))
            const fastMove = this.getFastestQuickMove(pokemonData, boss, types, raidMode, allMoves, defenderStatModified, customBossHP, customEGM);
            const chargedMove = this.getBestChargedMove(pokemonData, boss, types, raidMode, customBossHP, allMoves, customEGM, defenderStatModified, fastMove.bestMove, weather, level);
            //console.log("Pokemon: " + pokemonData.pokemonId + " Tank Score: " + tankScore);
            graphic.push({pokemon: pokemonData, large: percentAfterLarge, targetBest: Math.max(0, percentAfterTargetBestCase), targetWorst: Math.max(0, percentAfterTargetWorstCase), targetAvg: ((Math.max(0, (percentAfterTargetBestCase + percentAfterTargetWorstCase)))/2)  ,tankScore: tankScore, fastMove: fastMove.bestMove, chargedMove: chargedMove });
        })
        //console.log(graphic)
        return graphic.sort((a, b) => {
            if (a.tankScore > b.tankScore) {
                return 1;
            } else if (a.tankScore < b.tankScore) {
                return -1;
            } else {
                return b.targetBest - a.targetBest;
            }
        }
            
        );
    }

     static async getRaidDPSChart(
        pokemonList: any[],
        allMoves: any[],
        types: any[],
        objectiveType: string,
        objectiveType2: string | null = null,
        metrics: string = "dps"
    ) {
        const attackerStat = [50, 15, 15, 15];
        const defenderStat = this.convertStats([50, 15, 15, 15], "raid-t5");

        let dpsChart: { pokemon: any; quickMove: any; chargedMove: any | null; result: number }[] = [];
        let dummyBoss = {
            pokemonId: "DUMMY",
            type: objectiveType,
            type2: objectiveType2,
            stats: {
                baseAttack: 180,
                baseDefense: 180,
                baseStamina: 180,
            }
        }
        pokemonList.forEach((attacker: any) => {
            const pokemonData = this.getPokemonPBByID(attacker.pokemonId, pokemonList)[0];
            let bestResult = 0;
            let bestQuickMove: any = null;
            let bestChargedMove: any = null;
            const quickMoves = pokemonData.quickMoves
            let chargedMoves = pokemonData.cinematicMoves
            let megaMove = this.HasMegaChargedMove(pokemonData.pokemonId, 4)
            if (megaMove && !this.getMovePBByID(megaMove, allMoves).unreleased) {
                chargedMoves.push(megaMove)
            }
            pokemonData.quickMoves.forEach((quickMoveId: string) => {
                const quickMove = this.getMovePBByID(quickMoveId, allMoves);
                const fDmg = this.getDamage(pokemonData, dummyBoss, quickMove, types, attackerStat, defenderStat, ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], "normal", 0, this.getDamageMultiplier("raid-t5",false), false);
                pokemonData.cinematicMoves.forEach((chargedMoveId: string) => {
                    const chargedMove = this.getMovePBByID(chargedMoveId, allMoves);
                    const fastMoveUsesForChargedMove = Math.ceil(100 / quickMove.energyDelta);
                    const chargedMoveUses = Math.floor(100 / -chargedMove.energyDelta);
                    const totalTime = (fastMoveUsesForChargedMove * quickMove.durationMs) + (chargedMove.durationMs * chargedMoveUses);
                    const cDmg = this.getDamage(pokemonData, dummyBoss, chargedMove, types, attackerStat, defenderStat, ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], "normal", 0, this.getDamageMultiplier("raid-t5",false), false);
                    const totalDamage = (fastMoveUsesForChargedMove * fDmg) + (chargedMoveUses * cDmg);
                    if (metrics === "dps") {
                        const result = totalDamage / (totalTime / 1000);
                        if (result > bestResult) {
                            bestResult = result;
                            bestQuickMove = quickMove;
                            bestChargedMove = chargedMove;
                        }
                    } else if (metrics === "cdps") {
                        const dps = totalDamage / (totalTime / 1000);
                        const result = dps * (0.5 - 900/15000)*(1340/180);
                        if (result > bestResult) {
                            bestResult = result;
                            bestQuickMove = quickMove;
                            bestChargedMove = chargedMove;
                        }
                    }
                });
            });
            dpsChart.push({pokemon: pokemonData, quickMove: bestQuickMove, chargedMove: bestChargedMove, result: bestResult});
        });
        return dpsChart;
    }
    
    static GetBestAttackersDynamax(
        boss: any,
        pokemonList: any,
        availableDmaxPoke: any,
        raidMode: string,
        allMoves: any,
        types: any,
        weather: string,
        showAllGmax: boolean = false,
        customBossCPM: number = 1,
        isDCannon: boolean = false,
        customBossHP: number = 1,
        customEGM: number = 4,
        level: number = 40,
        pokebox: PBPokemonData[] = []
    ) {
        const attackerStat = [level,15,15,15]
        const defenderStat = this.convertStats([40,15,15,15], raidMode, boss.pokemonId);

        const modDefenderStats = [...defenderStat];
        if (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") {
            modDefenderStats[0] = customBossCPM;
        }

        let attackersStat: { pokemon: any; quickMove: any; maxMove: any; damage: number; fastMove: any, chargedMove: any | null; pbID?: number }[] = [];
        
        let allMaxPoke = Calculator.DynamaxPokemon;
        if (localStorage.getItem("showAllGmax") === "true" || showAllGmax) {
            allMaxPoke = [...allMaxPoke, ...Calculator.UpcomingGMaxPokemon];
        } if (localStorage.getItem("showCustomPokemonOnRankings") === "true") {
            allMaxPoke = [...allMaxPoke, ...this.CorrectPokemonFromCustom(pokemonList)];
        } if (localStorage.getItem("showOnlyCustomPokemonOnRankings") === "true") {
            allMaxPoke = this.CorrectPokemonFromCustom(pokemonList);
        } 
        // ignore dupes
        allMaxPoke = allMaxPoke.filter((item, index) => allMaxPoke.indexOf(item) === index);

        if (localStorage.getItem("usePokeboxOnRankings") === "true") {
            const pokeboxID = localStorage.getItem("pokeboxId");

            if (pokeboxID) {
                const myPokemon = pokebox.filter((pokemon: PBPokemonData) => this.canRank(pokemon, pokemonList, allMoves));

                myPokemon.forEach((pokemon: PBPokemonData) => {
                    const pokemonData = this.getPokemonPBByID(pokemon.pokemonId, pokemonList)[0];
                    const quickMove = this.getMovePBByID(pokemon.fastAttackId, allMoves);
                    const chargedMove: any = this.getBestChargedMove(pokemonData, boss, types, raidMode, customBossHP, allMoves, customEGM, modDefenderStats, quickMove, weather, pokemon.stats.level, pokemon.stats.atk);
                    const maxMove = this.getDynamaxAttack(pokemonData.pokemonId, quickMove.type, allMoves, pokemon.max.attack, quickMove);
                    if (isDCannon && (pokemon.pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" && pokemon.pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                        if (pokemon.max.attack === 1) maxMove.power = maxMove.power === 250 ? 300 : 400;
                        if (pokemon.max.attack === 2) maxMove.power = maxMove.power === 300 ? 350 : 450;
                        if (pokemon.max.attack === 3) maxMove.power = maxMove.power === 350 ? 450 : 550;
                    }
                    //console.log(weather)
                    const damageDone = this.getDamage(pokemonData, boss, maxMove, types, [pokemon.stats.level, pokemon.stats.atk, pokemon.stats.def, pokemon.stats.hp], modDefenderStats, [weather, false, false, 0], [weather, false, false, 0], raidMode, this.getDefenseMultiplier(raidMode), 1);
                    if (isDCannon && (pokemon.pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" && pokemon.pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                        if (pokemon.max.attack === 1) maxMove.power = maxMove.power === 300 ? 250 : 300;
                        if (pokemon.max.attack === 2) maxMove.power = maxMove.power === 350 ? 300 : 350;
                        if (pokemon.max.attack === 3) maxMove.power = maxMove.power === 450 ? 350 : 450;
                    }
                    attackersStat.push({pokemon: pokemonData, quickMove: quickMove, maxMove: maxMove, damage: damageDone, fastMove: this.getBestQuickMove(pokemonData, boss, types, raidMode, allMoves), chargedMove: chargedMove, pbID: pokemon.id});
                })
                
                return attackersStat.sort((a, b) => b.damage - a.damage);
            }
        }

        //console.log(allMaxPoke)
        allMaxPoke.forEach((attacker: string) => {
            const pokemonData = this.getPokemonPBByID(attacker, pokemonList)[0];
            const quickMove: any = pokemonData.pokemonId.endsWith("_GIGANTAMAX") ? this.getFastestQuickMove(pokemonData, boss, types, raidMode, allMoves, modDefenderStats, customBossHP, customEGM).bestMove : this.getBestQuickMove(pokemonData, boss, types, raidMode, allMoves, modDefenderStats);
            const chargedMove: any = this.getBestChargedMove(pokemonData, boss, types, raidMode, customBossHP, allMoves, customEGM, modDefenderStats, quickMove, weather, level);
            //console.log("Pokemon: " + pokemonData.pokemonId + " Quick Move: " + quickMove.moveId + " Type of move: " + quickMove.type);
            const maxMove = this.getDynamaxAttack(pokemonData.pokemonId, quickMove.type, allMoves, 3, quickMove);
            if (isDCannon && (attacker !== "ZACIAN_CROWNED_SWORD_FORM" && attacker !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                maxMove.power = maxMove.power === 350 ? 450 : 550;
            }
            //console.log(weather)
            const damageDone = this.getDamage(pokemonData, boss, maxMove, types, attackerStat, modDefenderStats, [weather, false, false, 0], [weather, false, false, 0], raidMode, this.getDefenseMultiplier(raidMode), 1);
            if (isDCannon && (attacker !== "ZACIAN_CROWNED_SWORD_FORM" && attacker !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                maxMove.power = maxMove.power === 450 ? 350 : 450;
            }
            attackersStat.push({pokemon: pokemonData, quickMove: quickMove, maxMove: maxMove, damage: damageDone, fastMove: this.getBestQuickMove(pokemonData, boss, types, raidMode, allMoves), chargedMove: chargedMove});
        });
        return attackersStat.sort((a, b) => b.damage - a.damage);
    }

    static GetBestAttackersDynamaxTypeSpecific(
        objType: any,
        pokemonList: any,
        availableDmaxPoke: any,
        allMoves: any,
        types: any,
        weather: string,
        isDCannon: boolean = false
    ) {
        const boss = {
            pokemonId: "DUMMY",
            type: "POKEMON_TYPE_BIRD",
            stats: {
                baseAttack: 180,
                baseDefense: 180,
                baseStamina: 180,
            }
        }
        const attackerStat = [40,15,15,15]
        const defenderStat = this.convertStats([40,15,15,15], "raid-t5-dmax", "REGICE");

        const modDefenderStats = [...defenderStat];

        let attackersStat: { pokemon: any; quickMove: any; maxMove: any; damage: number; fastMove: any, chargedMove: any | null;}[] = [];
        
        let allMaxPoke = Calculator.DynamaxPokemon;
        if (localStorage.getItem("showAllGmax") === "true") {
            allMaxPoke = [...allMaxPoke, ...Calculator.UpcomingGMaxPokemon];
        } if (localStorage.getItem("showCustomPokemonOnRankings") === "true") {
            allMaxPoke = [...allMaxPoke, ...this.CorrectPokemonFromCustom(pokemonList)];
        } if (localStorage.getItem("showOnlyCustomPokemonOnRankings") === "true") {
            allMaxPoke = this.CorrectPokemonFromCustom(pokemonList);
        } 
        // ignore dupes
        allMaxPoke = allMaxPoke.filter((item, index) => allMaxPoke.indexOf(item) === index); 
        //console.log(allMaxPoke)
        allMaxPoke.forEach((attacker: string) => {
            const pokemonData = this.getPokemonPBByID(attacker, pokemonList)[0];
            const quickMove: any = pokemonData.pokemonId.endsWith("_GIGANTAMAX") ? this.getFastestQuickMove(pokemonData, boss, types, "raid-t5-dmax", allMoves, modDefenderStats, 0, 0).bestMove : this.getQuickMoveMatchingType(pokemonData, boss, types, "raid-t5-dmax", allMoves, modDefenderStats, objType);
            const chargedMove: any = this.getBestChargedMove(pokemonData, boss, types, "raid-t5-dmax", 0, allMoves, 0, modDefenderStats, quickMove, weather);
            //console.log("Pokemon: " + pokemonData.pokemonId + " Quick Move: " + quickMove.moveId + " Type of move: " + quickMove.type);
            const maxMove = this.getDynamaxAttack(pokemonData.pokemonId, quickMove.type, allMoves, 3, quickMove);
            if (maxMove.type == objType) {
                if (isDCannon && (attacker !== "ZACIAN_CROWNED_SWORD_FORM" && attacker !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                    maxMove.power = maxMove.power === 350 ? 450 : 550;
                }
                //console.log(weather)
                const damageDone = this.getDamage(pokemonData, boss, maxMove, types, attackerStat, modDefenderStats, [weather, false, false, 0], [weather, false, false, 0], "raid-t5-dmax", this.getDefenseMultiplier("raid-t5-dmax"), 1);
                if (isDCannon && (attacker !== "ZACIAN_CROWNED_SWORD_FORM" && attacker !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                    maxMove.power = maxMove.power === 450 ? 350 : 450;
                }
                attackersStat.push({pokemon: pokemonData, quickMove: quickMove, maxMove: maxMove, damage: damageDone, fastMove: this.getBestQuickMove(pokemonData, boss, types, "raid-t5-dmax", allMoves), chargedMove: chargedMove});
            }
        });
        return attackersStat.sort((a, b) => b.damage - a.damage);
    }

    static GetBestAttackersDynamaxType(
        objType: any,
        pokemonList: any,
        availableDmaxPoke: any,
        allMoves: any,
        types: any,
        weather: string,
        isDCannon: boolean = false
    ) {
        const boss = {
            pokemonId: "DUMMY",
            type: objType,
            stats: {
                baseAttack: 180,
                baseDefense: 180,
                baseStamina: 180,
            }
        }
        //console.log("Dummy created with type " + objType);
        const attackerStat = [40,15,15,15]
        const defenderStat = this.convertStats([40,15,15,15], "raid-t5-dmax", "REGICE");

        const modDefenderStats = [...defenderStat];

        let attackersStat: { pokemon: any; quickMove: any; maxMove: any; damage: number; fastMove: any, chargedMove: any | null;}[] = [];
        
        let allMaxPoke = Calculator.DynamaxPokemon;
        if (localStorage.getItem("showAllGmax") === "true") {
            allMaxPoke = [...allMaxPoke, ...Calculator.UpcomingGMaxPokemon];
        } if (localStorage.getItem("showCustomPokemonOnRankings") === "true") {
            allMaxPoke = [...allMaxPoke, ...this.CorrectPokemonFromCustom(pokemonList)];
        } if (localStorage.getItem("showOnlyCustomPokemonOnRankings") === "true") {
            allMaxPoke = this.CorrectPokemonFromCustom(pokemonList);
        } 
        // ignore dupes
        allMaxPoke = allMaxPoke.filter((item, index) => allMaxPoke.indexOf(item) === index); 
        //console.log(allMaxPoke)
        allMaxPoke.forEach((attacker: string) => {
            const pokemonData = this.getPokemonPBByID(attacker, pokemonList)[0];
            const quickMove: any = pokemonData.pokemonId.endsWith("_GIGANTAMAX") ? this.getFastestQuickMove(pokemonData, boss, types, "raid-t5-dmax", allMoves, modDefenderStats, 0, 0).bestMove : this.getBestQuickMove(pokemonData, boss, types, "raid-t5-dmax", allMoves, modDefenderStats);
            const chargedMove: any = this.getBestChargedMove(pokemonData, boss, types, "raid-t5-dmax", 0, allMoves, 0, modDefenderStats, quickMove, weather);
            //console.log("Pokemon: " + pokemonData.pokemonId + " Quick Move: " + quickMove.moveId + " Type of move: " + quickMove.type);
            const maxMove = this.getDynamaxAttack(pokemonData.pokemonId, quickMove.type, allMoves, 3, quickMove);
            if (isDCannon && (attacker !== "ZACIAN_CROWNED_SWORD_FORM" && attacker !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                maxMove.power = maxMove.power === 350 ? 450 : 550;
            }
            //console.log(weather)
            const damageDone = this.getDamage(pokemonData, boss, maxMove, types, attackerStat, modDefenderStats, [weather, false, false, 0], [weather, false, false, 0], "raid-t5-dmax", this.getDefenseMultiplier("raid-t5-dmax"), 1);
            if (isDCannon && (attacker !== "ZACIAN_CROWNED_SWORD_FORM" && attacker !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                maxMove.power = maxMove.power === 450 ? 350 : 450;
            }
            attackersStat.push({pokemon: pokemonData, quickMove: quickMove, maxMove: maxMove, damage: damageDone, fastMove: this.getBestQuickMove(pokemonData, boss, types, "raid-t5-dmax", allMoves), chargedMove: chargedMove});
        });
        return attackersStat.sort((a, b) => b.damage - a.damage);
    }

    static convertedPokeboxData: PBPokemonData[] = [];

    static convertPokeboxData(data: any[]) {
        this.convertedPokeboxData = data.map((pokemon: any) => {
            const megaLevel = pokemon.megaLevel || 0;
            let cinematicMove = pokemon.cinematicMove;
            let cinematicMove2 = pokemon.cinematicMove2;
            if (megaLevel > 0 && this.HasMegaChargedMove(pokemon.pokemonId, 1) == pokemon.cinematicMove + "_1") {
                cinematicMove = this.HasMegaChargedMove(pokemon.pokemonId, megaLevel);
            }
            //console.log(cinematicMove)
            return new PBPokemonData(
                pokemon.id,
                pokemon.name,
                pokemon.pokemonId,
                {
                    level: pokemon.level,
                    atk: pokemon.individualAttack,
                    def: pokemon.individualDefense,
                    hp: pokemon.individualStamina
                },
                pokemon.quickMove,
                cinematicMove,
                cinematicMove2,
                pokemon.shiny,
                pokemon.dynamax,
                {
                    attack: Math.min(Math.max(pokemon.maxPowerLevel, 1), 3),
                    guard: Math.min(Math.max(pokemon.maxShieldLevel, 0), 3),
                    spirit: Math.min(Math.max(pokemon.maxHealLevel, 0), 3)
                },
                pokemon.megaLevel,
                pokemon.highestMegaForm
            );
        });
        return this.convertedPokeboxData;
    }


    static FromID(pokeboxList: PBPokemonData[], pbID: number) {
        let pokemonToReturn: PBPokemonData | null = null;
        pokeboxList.forEach((pokemon: PBPokemonData) => {
            const result = (pokemon.id).toString() == pbID.toString();
            if (result) {
                pokemonToReturn = pokemon;
            }
        })
        return pokemonToReturn || pokeboxList[0];
    }

    static GetMaxOrbEnergy() {
        let boost = localStorage.getItem("maxOrbBoost") || "x1";
        switch (boost) {
            case "x1":
                return 10;
            case "x2":
                return 20;
            default:
                return 10;
        }
    }

    static async AdvancedSimulationDynamax(
        attackers: any[][], 
        defender: any, 
        attackersQuickMove: any[][], 
        attackersCinematicMove: any[][], 
        attackersStats: any[][][], 
        defenderLargeAttack: any, 
        defenderTargetAttack: any, 
        raidMode: any, 
        attackerMaxMoves: any[][],
        strategy: string[] = [],
        shroom: string[] = [],
        weather: string = "EXTREME",
        helperBonus: number = 0,
        friendship: any[] = [0,0,0,0],
        prioritiseEnergy: boolean,
        advEffects: string[] = ["none","none","none","none"],
        customBossHP: number = 1,
        customBossCPM: number = 1,
        customBossAtkMult: number = 1,
        customEnergyGainMult: number = 1,
        attackersSecondCinematicMove: any[][] = []
    ) {
        let defenderStats = this.convertStats([40,15,15,15], raidMode, defender.pokemonId);
        
        const isCustomDmax = raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax";

        if (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") {
            defenderStats[0] = customBossCPM;
        }

        let attackerDamageStart = [-1, -1, -1, -1];
        let defenderDamageStart = -1;

        let attackerEnergy = attackers.map(() => [0, 0, 0]);
        let defenderEnergy = 300;
        let activePokemon = attackers.map(() => 0);

        for (let i = 0; i < attackerMaxMoves.length; i++) {
            if (advEffects[i] === "cannon") {
                for (let j = 1; j < 3; j++) {
                    if (attackers[i][j].pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" && attackers[i][j].pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM") {
                        attackerMaxMoves[i][j][1]++;
                        attackerMaxMoves[i][j][2]++;
                    }
                }
            }
        }
        /*

        const attackerMaxHP = [[
            Math.floor(Calculator.getEffectiveStamina(attackers[0][0].stats.baseStamina, attackersStats[0][0][3], attackersStats[0][0][0])),
            Math.floor(Calculator.getEffectiveStamina(attackers[0][1].stats.baseStamina, attackersStats[0][1][3], attackersStats[0][1][0])),
            Math.floor(Calculator.getEffectiveStamina(attackers[0][2].stats.baseStamina, attackersStats[0][2][3], attackersStats[0][2][0]))
        ], [
            Math.floor(Calculator.getEffectiveStamina(attackers[1][0].stats.baseStamina, attackersStats[1][0][3], attackersStats[1][0][0])),
            Math.floor(Calculator.getEffectiveStamina(attackers[1][1].stats.baseStamina, attackersStats[1][1][3], attackersStats[1][1][0])),
            Math.floor(Calculator.getEffectiveStamina(attackers[1][2].stats.baseStamina, attackersStats[1][2][3], attackersStats[1][2][0]))
        ], [
            Math.floor(Calculator.getEffectiveStamina(attackers[2][0].stats.baseStamina, attackersStats[2][0][3], attackersStats[2][0][0])),
            Math.floor(Calculator.getEffectiveStamina(attackers[2][1].stats.baseStamina, attackersStats[2][1][3], attackersStats[2][1][0])),
            Math.floor(Calculator.getEffectiveStamina(attackers[2][2].stats.baseStamina, attackersStats[2][2][3], attackersStats[2][2][0]))
        ], [
            Math.floor(Calculator.getEffectiveStamina(attackers[3][0].stats.baseStamina, attackersStats[3][0][3], attackersStats[3][0][0])),
            Math.floor(Calculator.getEffectiveStamina(attackers[3][1].stats.baseStamina, attackersStats[3][1][3], attackersStats[3][1][0])),
            Math.floor(Calculator.getEffectiveStamina(attackers[3][2].stats.baseStamina, attackersStats[3][2][3], attackersStats[3][2][0]))
        ]];
        */
        const attackerMaxHP = attackers.map((team, i) => 
            team.map((pokemon, j) => 
            Math.floor(Calculator.getEffectiveStamina(pokemon.stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0]))
            )
        );

        const types = await this.getTypes();
        const allMoves = await this.getAllMovesPB();

        let hasWeakness = this.hasDoubleWeaknesses(defender.type, defender.type2, types);

        let attackerHealth = attackerMaxHP.map(team => team.map(pokemon => pokemon));
        let defenderHealth = (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customBossHP : Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defender.stats.raidCP, defender.stats.raidBossCP, raidMode, defender.pokemonId, hasWeakness);
        
        let attackerEvades = [false, false, false, false];
        let attackerFaint = [false, false, false, false];
        let attackerDamage = attackers.map(() => [0, 0, 0]);
        let defenderDamage = attackers.map(() => [0, 0, 0]);
        let tdo = [0, 0, 0, 0];
        let attackerQuickAttackUses = attackers.map(() => [0, 0, 0]);
        let attackerChargedAttackUses = attackers.map(() => [0, 0, 0]);
        let maxEnergy = 0;
        let maxEnergyGain = 0;
        let defenderLargeAttackUses = 0;
        let defenderTargetAttackUses = 0;
        let battleLog = [];
        let time = 0;
        let firstDmgReduction = [false, false, false, false];
        let attackerMove: (typeof attackersQuickMove[0][0] | typeof attackersCinematicMove[0][0] | null)[] = [null, null, null, null];
        let defenderMove = null;
        let enraged = false;
        let desperate = false;
        let simGoing = true;
        let dealtDamage = false;

        let shieldHP = attackers.map(() => [0, 0, 0]);
        let shieldHPMAX = attackers.map(() => [0, 0, 0]);

        let win = false;
        let dynamaxPhases = 0;

        for (let i = 0 ; i < attackers.length ; i++) {
            for (let j = 0 ; j < 3 ; j++) {
                shieldHP[i][j] = 0;
                shieldHPMAX[i][j] = attackerMaxMoves[i][j][1] * 60;
                if (attackers[i][j].pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM") {
                    shieldHP[i][j] = attackerMaxMoves[i][j][1] * 20;
                    shieldHPMAX[i][j] = attackerMaxMoves[i][j][1] * 80;
                }
            }
        }

        let dmgScore = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
        let tankScore = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
        let healScore = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];


        for (let i = 0 ; i < attackers.length ; i++) {
            for (let j = 0 ; j < 3 ; j++) {
                // Damage that can be done in one max attack
                dmgScore[i][j] = this.getDamage(attackers[i][j], defender, this.getDynamaxAttack(attackers[i][j].pokemonId, attackersQuickMove[i][j].type, allMoves , attackerMaxMoves[i][j][0], attackersQuickMove[i][j]), types, attackersStats[i][j], defenderStats, [weather, false, false, friendship[i]], [weather, false, false, 0], raidMode);
                
                // Percentage of health remaining after one targeted and one large attack
                tankScore[i][j] = ((
                    ((Calculator.getEffectiveStamina(attackers[i][j].stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0])
                    - Math.max(0, - shieldHP[i][j] + (this.getDamage(defender, attackers[i][j], defenderLargeAttack,  types, defenderStats, attackersStats[i][j], [weather, false, false, 0], [weather, false, false, friendship[i]], "normal", 0, (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax" ? customBossAtkMult : this.getDamageMultiplier(raidMode,defender.pokemonId)), isCustomDmax))))) / Calculator.getEffectiveStamina(attackers[i][j].stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0])
                    + ((Calculator.getEffectiveStamina(attackers[i][j].stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0])
                    - Math.max(0, - shieldHP[i][j] + (this.getDamage(defender, attackers[i][j], defenderTargetAttack, types, defenderStats, attackersStats[i][j], [weather, false, false, 0], [weather, false, false, friendship[i]], "normal", 0,  (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax" ? customBossAtkMult : this.getDamageMultiplier(raidMode,defender.pokemonId)), isCustomDmax))))) / Calculator.getEffectiveStamina(attackers[i][j].stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0])
                  )  / 2) * (1 + shieldHPMAX[i][j] / 60);
                  
                // Highest HP
                let healthFactor = (attackerMaxMoves[i][activePokemon[i]][2] === 1) ? 0.08 : (attackerMaxMoves[i][activePokemon[i]][2] === 2 ? 0.12 : (attackerMaxMoves[i][activePokemon[i]][2] === 3 ? 0.16 : (attackerMaxMoves[i][activePokemon[i]][2] === 4 ? 0.2 : 0)));
                let healAmount = Math.floor(healthFactor * Calculator.getEffectiveStamina(attackers[i][activePokemon[i]].stats.baseStamina, attackersStats[i][activePokemon[i]][3], attackersStats[i][activePokemon[i]][0]));
                healScore[i][j] = healAmount
            }
        }
        
        // console.log(tankScore)

        // activePokemon = [this.getHigherElementIndex(tankScore[0]), this.getHigherElementIndex(tankScore[1]), this.getHigherElementIndex(tankScore[2]), this.getHigherElementIndex(tankScore[3])];
        // console.log(activePokemon);

        let targeted = false;
        let target = 0;

        // Roll for the first move of the defender
        targeted = Math.random() > (defenderTargetAttack.power / (defenderLargeAttack.power + defenderTargetAttack.power)) ? true : false;
        defenderMove = !targeted ? defenderLargeAttack : defenderTargetAttack;

        const dynamaxDelays = this.getDynamaxRaidDelays(raidMode, defender.pokemonId);
        defenderDamageStart = -dynamaxDelays[targeted ? 1 : 0];

        //console.log(!targeted ? "Spread":"Target" + " move: " + defenderMove.moveId + " with power: " + defenderMove.power + " and damage window: " + defenderMove.damageWindowStartMs + "ms to " + activePokemon[target] + " of attacker " + target);
        //

        let attackerFaints = attackers.map(() => [false, false, false]);
        let totalfaints = 0;

        const activeDPS = [false, false, false, false];

        let pokemonCanParticipate = attackers.map(() => [true, true, true]);
        // console.log(pokemonCanParticipate)

        let shrooms = shroom.map((shroom) => shroom === "true");
        // console.log(shrooms)

        const getChargedMoveEnergyPerTurn = (i: number, j: number, chargedMove: any) => {
            const damageQuickMove = this.getDamage(attackers[i][j], defender, attackersQuickMove[i][j], types, attackersStats[i][j], defenderStats, [weather, false, false, friendship[i]], [weather, false, false, 0], raidMode, shrooms[i] === true ? 2 : 1, this.getDefenseMultiplier(raidMode) * this.getHelperBonusDamage(helperBonus) * (advEffects[i] === "blade" ? Calculator.BladeBoost(raidMode) : 1));
            const damageChargedMove = this.getDamage(attackers[i][j], defender, chargedMove, types, attackersStats[i][j], defenderStats, [weather, false, false, friendship[i]], [weather, false, false, 0], raidMode, shrooms[i] === true ? 2 : 1, this.getDefenseMultiplier(raidMode) * this.getHelperBonusDamage(helperBonus) * (advEffects[i] === "blade" ? Calculator.BladeBoost(raidMode) : 1));
            const maxEnergyGainQuick = Calculator.getMaxEnergyGain(damageQuickMove, defenderHealth, raidMode, defender.pokemonId, customEnergyGainMult);
            const maxEnergyGainCharged = Calculator.getMaxEnergyGain(damageChargedMove, defenderHealth, raidMode, defender.pokemonId, customEnergyGainMult);
            const quickMovesPerCharge = Math.ceil(-chargedMove.energyDelta / attackersQuickMove[i][j].energyDelta);
            const totalEnergyInCycle = maxEnergyGainQuick * quickMovesPerCharge + maxEnergyGainCharged;
            const totalTurnsInCycle = (attackersQuickMove[i][j].durationMs / 500) * quickMovesPerCharge + chargedMove.durationMs / 500;
            return totalEnergyInCycle / totalTurnsInCycle;
        };

        const getPreferredChargedMove = (i: number, j: number) => {
            const primaryMove = attackersCinematicMove[i][j];
            const secondMove = attackersSecondCinematicMove[i]?.[j];
            return secondMove && getChargedMoveEnergyPerTurn(i, j, secondMove) > getChargedMoveEnergyPerTurn(i, j, primaryMove)
                ? secondMove
                : primaryMove;
        };

        let hasParticle = [false, false, false, false];

        const GetBestChargerNotDead = (i: number) => {
            let bestCharger = 3;
            let bestChargerDamage = -1;
            for (let j = 0; j < 3; j++) {
                if (!pokemonCanParticipate[i][j]) {
                    continue;
                } else {
                    const EnergyPerTurn = getChargedMoveEnergyPerTurn(i, j, getPreferredChargedMove(i, j));
                    if (EnergyPerTurn > bestChargerDamage) {
                        bestChargerDamage = EnergyPerTurn;
                        bestCharger = j;
                    }
                }
            }
            return bestCharger;
        }

        //console.log("Defender health: " + defenderHealth);

        while (this.sumAllElements(attackerDamage) <= defenderHealth) {            
            // Each 15 seconds, one Max Orb generates
            if (time % 15000 === 0 && time > 0) {
                let ellegibleAttackers = [];
                for (let i = 0; i < attackers.length; i++) {
                    if (activePokemon[i] < 3 && !attackerFaints[i][activePokemon[i]] && pokemonCanParticipate[i][activePokemon[i]]) {
                        ellegibleAttackers.push(i);
                    }
                }
                if (ellegibleAttackers.length > 0) {
                    const randomIndex = Math.floor(Math.random() * ellegibleAttackers.length);
                    hasParticle[ellegibleAttackers[randomIndex]] = true;
                    battleLog.push({"turn": time, "attacker": "attacker", "particle": true, "member": ellegibleAttackers[randomIndex]});
                }
            }
            // After 10 seconds of a Max Orb generation, if it was not claimed, it will be lost
            if (time % 15000 === 10000 && time > 0) {
                for (let i = 0; i < attackers.length; i++) {
                    if (hasParticle[i]) {
                        hasParticle[i] = false;
                    }
                }
            }
            for (let i = 0 ; i < attackers.length ; i++) {
                // Actions of each attacker
                // There is a targeted move coming from the defender to i, will try to dodge it
                if (defenderDamageStart != -1 && !attackerEvades[i] && defenderMove != null && time < defenderDamageStart + defenderMove.damageWindowStartMs && activePokemon[i] < 3 && target === i && targeted && !firstDmgReduction[i]) {
                    const projectedDamageDefender = this.getDamage(defender, attackers[i][activePokemon[i]], defenderMove, types, defenderStats, attackersStats[i][activePokemon[i]], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customBossAtkMult : this.getDamageMultiplier(raidMode,defender.pokemonId)), isCustomDmax);
                    //console.log("Attacker " + i + " projected damage from defender's targeted move: " + projectedDamageDefender + " vs current HP: " + attackerHealth[i][activePokemon[i]]);
                    if (projectedDamageDefender < attackerHealth[i][activePokemon[i]] ) {
                        // Attacker i evades the move
                        attackerEvades[i] = true;
                        firstDmgReduction[i] = true;
                        attackerDamageStart[i] = -1002;
                        battleLog.push({"turn": time, "attacker": "attacker", "dodge": true, "member": i});
                        if (hasParticle[i]) {
                            // Attacker i uses the Max Orb
                            battleLog.push({"turn": time, "attacker": "attacker", "maxOrb": true, "member": i});
                            maxEnergy += this.GetMaxOrbEnergy();
                            if (maxEnergy > 100) {
                                maxEnergy = 100;
                            }
                            maxEnergyGain += maxEnergy;
                            hasParticle[i] = false;
                        }
                    }
                } 
                if (hasParticle[i]) {
                    // Attacker i uses the Max Orb
                    attackerDamageStart[i] = -1002;
                    battleLog.push({"turn": time, "attacker": "attacker", "maxOrb": true, "member": i});
                    maxEnergy += this.GetMaxOrbEnergy();
                    if (maxEnergy > 100) {
                        maxEnergy = 100;
                    }
                    maxEnergyGain += maxEnergy;
                    hasParticle[i] = false;
                } 
                if (!firstDmgReduction[i] && time > 0) {
                    if (attackerDamageStart[i] == -1 && activePokemon[i] < 3 ) {
                        // Attacker of member i may cast a move
                        const projectedDamageQuick = Math.floor(this.getDamage(attackers[i][activePokemon[i]], defender, attackersQuickMove[i][activePokemon[i]], types, attackersStats[i][activePokemon[i]], defenderStats, [weather, false, false, friendship[i]], [weather, false, false, 0] , raidMode, shrooms[i] === true ? 2 : 1, this.getDefenseMultiplier(raidMode) * this.getHelperBonusDamage(helperBonus) * (advEffects[i] === "blade" ? Calculator.BladeBoost(raidMode) : 1)));
                        const maxEnergyQuickAttack = Calculator.getMaxEnergyGain(projectedDamageQuick, defenderHealth, raidMode, defender.pokemonId, customEnergyGainMult);
                        const selectedChargedMove = getPreferredChargedMove(i, activePokemon[i]);
                        const projectedDamageCinematic = Math.floor(this.getDamage(attackers[i][activePokemon[i]], defender, selectedChargedMove, types, attackersStats[i][activePokemon[i]], defenderStats, [weather, false, false, friendship[i]], [weather, false, false, 0] , raidMode, shrooms[i] === true ? 2 : 1,  this.getDefenseMultiplier(raidMode) * this.getHelperBonusDamage(helperBonus) * (advEffects[i] === "blade" ? Calculator.BladeBoost(raidMode) : 1)));
                        const maxEnergyCinematicAttack = Calculator.getMaxEnergyGain(projectedDamageCinematic, defenderHealth, raidMode, defender.pokemonId, customEnergyGainMult);
                        if ((attackerEnergy[i][activePokemon[i]] >= -selectedChargedMove.energyDelta) 
                            && (!prioritiseEnergy ||
                                (prioritiseEnergy && (maxEnergyCinematicAttack * (attackersQuickMove[i][activePokemon[i]].durationMs / selectedChargedMove.durationMs) >= maxEnergyQuickAttack))
                            )
                        ) {
                            // Attacker of member i casts a charged move
                                attackerDamageStart[i] = time - 1;
                                attackerMove[i] = selectedChargedMove;
                                attackerEnergy[i][activePokemon[i]] += selectedChargedMove.energyDelta;
                                attackerChargedAttackUses[i][activePokemon[i]]++;
                            }
                            // Attacker of member i casts a quick move
                        else {
                            attackerDamageStart[i] = time - 1;
                            attackerMove[i] = attackersQuickMove[i][activePokemon[i]];
                            //console.log("Attacker " + i + " casts quick move: " + attackerMove[i].moveId + " with energy delta: " + attackerMove[i].energyDelta + " at time " + time);
                            attackerEnergy[i][activePokemon[i]] += attackersQuickMove[i][activePokemon[i]].energyDelta;
                            if (attackerEnergy[i][activePokemon[i]] > 100) {
                                attackerEnergy[i][activePokemon[i]] = 100;
                            }
                            attackerQuickAttackUses[i][activePokemon[i]]++;
                        }    
                    }
                }
                firstDmgReduction[i] = false;
                // Attacker i deals damage
                if (attackerMove[i] !== null && attackerDamageStart[i] > -1 && time === attackerDamageStart[i] + attackerMove[i].damageWindowStartMs && activePokemon[i] < 3) {
                    const projectedDamage = Math.floor(this.getDamage(attackers[i][activePokemon[i]], defender, attackerMove[i], types, attackersStats[i][activePokemon[i]], defenderStats, [weather, false, false, friendship[i]], [weather, false, false, 0] , raidMode, (shrooms[i] === true ? 2 : 1), this.getDefenseMultiplier(raidMode) * this.getHelperBonusDamage(helperBonus) * (advEffects[i] === "blade" ? Calculator.BladeBoost(raidMode) : 1)));
                    tdo[i] += projectedDamage;
                    attackerDamage[i][activePokemon[i]] += projectedDamage;
                    //console.log("Attacker " + i + " deals " + projectedDamage + " damage with move: " + attackerMove[i].moveId + " at time " + time);
                    maxEnergy += Calculator.getMaxEnergyGain(projectedDamage, defenderHealth, raidMode, defender.pokemonId, customEnergyGainMult);
                    if (maxEnergy > 100) {
                        maxEnergy = 100;
                    }
                    maxEnergyGain += maxEnergy;
                    battleLog.push({"turn": time,"attacker":"attacker", "attackerID": attackers[i][activePokemon[i]], "move": attackerMove[i].moveId, "damage": projectedDamage, "energy": attackerEnergy[i][activePokemon[i]], "stackedDamage": this.sumAllElements(attackerDamage), "health": defenderHealth, "member": i});
                    // End of simulation, defender faints
                    if (this.sumAllElements(attackerDamage) >= defenderHealth) {
                        battleLog.push({"turn": time, "attacker": "defender", "relobby": false});
                        simGoing = false;
                        win = true;
                        break;
                    }
                }

                // Attacker i has finished casting its move
                if (activePokemon[i] < 3 && simGoing && attackerMove[i] != null && attackerDamageStart[i] >= 0 && time >= attackerDamageStart[i] + attackerMove[i].durationMs) {
                    attackerDamageStart[i] = -1;
                    attackerMove[i] = null;
                }
            }
            if (maxEnergyGain > 0 && simGoing) {
                battleLog.push({"turn": time, "attacker": "energy", "energyGain": maxEnergy});
                maxEnergyGain = 0;
            }

            // Max Phase
            if (maxEnergy >= 100) {
                maxEnergy = 0;
                attackerDamageStart = [-1, -1, -1, -1];
                dealtDamage = true;
                defenderDamageStart = -1000;
                dynamaxPhases++;
                // Attackers swap their pokemon to match their role
                for (let i = 0 ; i < attackers.length ; i++) {
                    if (strategy[i] === "dmg") {
                        activePokemon[i] = this.getHigherElementIndexNotDead(dmgScore[i], attackerFaints[i]);
                    } else if (strategy[i] === "tank") {
                        activePokemon[i] = this.getHigherElementIndexNotDead(tankScore[i], attackerFaints[i]);
                        // If a tank role has full shield in its best Tank, will swap to its DPS
                        if (activePokemon[i] < 3 && shieldHP[i][activePokemon[i]] >= ((shieldHPMAX[i][activePokemon[i]]) - (50 * attackerMaxMoves[i][activePokemon[i]][1]))) {
                            activePokemon[i] = this.getHigherElementIndexNotDead(dmgScore[i], attackerFaints[i]);
                            activeDPS[i] = true;
                        }
                    } else if (strategy[i] === "heal") {
                        activePokemon[i] = this.getHigherElementIndexNotDead(healScore[i], attackerFaints[i]);
                    }
                }
                // Dynamax phase starts
                // Order for DPS -> Attack
                // Order for Tank -> Shield -> Attack
                // Order for Heal -> Heal -> Shield -> Attack
                for (let turn = 0 ; turn < 3 ; turn++) {
                    for (let i = 0 ; i < attackers.length ; i++) {
                        if (activePokemon[i] < 3) {
                            const dmaxAttack = this.getDynamaxAttack(attackers[i][activePokemon[i]].pokemonId, attackersQuickMove[i][activePokemon[i]].type, allMoves, attackerMaxMoves[i][activePokemon[i]][0], attackersQuickMove[i][activePokemon[i]]);
                            if (advEffects[i] === "cannon" && (attackers[i][activePokemon[i]].pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" && attackers[i][activePokemon[i]].pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                                dmaxAttack.power = dmaxAttack.power + (attackerMaxMoves[i][activePokemon[i]][0] === 3 ? 100 : 50);
                            }
                            const maxMoveDamage = Math.floor(this.getDamage(attackers[i][activePokemon[i]], defender, dmaxAttack, types, attackersStats[i][activePokemon[i]], defenderStats, [weather, false, false, friendship[i]], [weather, false, false, 0] , raidMode, (shrooms[i] === true ? 2 : 1), this.getHelperBonusDamage(helperBonus) * this.getDefenseMultiplier(raidMode) * (advEffects[i] === "blade" ? Calculator.BladeBoost(raidMode) : 1)));
                            if (advEffects[i] === "cannon" && (attackers[i][activePokemon[i]].pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" && attackers[i][activePokemon[i]].pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                                dmaxAttack.power = dmaxAttack.power - (attackerMaxMoves[i][activePokemon[i]][0] === 3 ? 100 : 50);
                            }
                            if (strategy[i] === "dmg") {
                                // Attacker will cast its max move
                                const projectedDamage = maxMoveDamage;
                                tdo[i] += projectedDamage;
                                attackerDamage[i][activePokemon[i]] += projectedDamage;
                                battleLog.push({"turn": time, "attacker": "attacker", "attackerID": attackers[i][activePokemon[i]], "move": dmaxAttack.moveId, "damage": projectedDamage, "energy": attackerEnergy[i][activePokemon[i]], "stackedDamage": this.sumAllElements(attackerDamage), "health": defenderHealth, "member": i, "dynamax": true});
                            } else if (strategy[i] === "tank") {
                                if (!activeDPS[i] && attackerMaxMoves[i][activePokemon[i]][1] > 0 && shieldHP[i][activePokemon[i]] <= ((shieldHPMAX[i][activePokemon[i]]) - (20 * attackerMaxMoves[i][activePokemon[i]][1]))) {
                                    shieldHP[i][activePokemon[i]] += (20 * attackerMaxMoves[i][activePokemon[i]][1]);
                                    battleLog.push({"turn": time, "attacker": "attacker", "attackerID": attackers[i][activePokemon[i]], "shield": true, "member": i, "dynamax": true});
                                } else {  
                                    const projectedDamage = maxMoveDamage;
                                    tdo[i] += projectedDamage;
                                    attackerDamage[i][activePokemon[i]] += projectedDamage;
                                    
                                    battleLog.push({"turn": time, "attacker": "attacker", "attackerID": attackers[i][activePokemon[i]], "move": dmaxAttack.moveId, "damage": projectedDamage, "energy": attackerEnergy[i][activePokemon[i]], "stackedDamage": this.sumAllElements(attackerDamage), "health": defenderHealth, "member": i, "dynamax": true});
                                }
                            } else if (strategy[i] === "heal") {
                                if (attackerMaxMoves[i][activePokemon[i]][2] > 0 && !this.allActiveMembersFullyHealed(defenderDamage, activePokemon)) {
                                    let healthFactor = (attackerMaxMoves[i][activePokemon[i]][2] === 1) ? 0.08 : (attackerMaxMoves[i][activePokemon[i]][2] === 2 ? 0.12 : (attackerMaxMoves[i][activePokemon[i]][2] === 3 ? 0.16 : 0.2));
                                    let healAmount = Math.floor(healthFactor * Calculator.getEffectiveStamina(attackers[i][activePokemon[i]].stats.baseStamina, attackersStats[i][activePokemon[i]][3], attackersStats[i][activePokemon[i]][0]));
                                    for (let j = 0 ; j < attackers.length ; j++) {
                                        defenderDamage[j][activePokemon[j]] -= healAmount;
                                        if (defenderDamage[j][activePokemon[j]] < 0) {
                                            defenderDamage[j][activePokemon[j]] = 0;
                                        }
                                        //console.log("Healed pokémon: " + defenderDamage[j][activePokemon[j]] + "/" + attackerHealth[j][activePokemon[j]]);
                                    }
                                    battleLog.push({"turn": time, "attacker": "attacker", "attackerID": attackers[i][activePokemon[i]], "heal": true, "member": i, "dynamax": true});
                                }
                                else if (attackerMaxMoves[i][activePokemon[i]][1] > 0 && shieldHP[i][activePokemon[i]] < (shieldHPMAX[i][activePokemon[i]]) - (20 * attackerMaxMoves[i][activePokemon[i]][1])) {
                                    shieldHP[i][activePokemon[i]] += (20 * attackerMaxMoves[i][activePokemon[i]][1]);
                                    battleLog.push({"turn": time, "attacker": "attacker", "attackerID": attackers[i][activePokemon[i]], "shield": true, "member": i, "dynamax": true});
                                } else {
                                    const projectedDamage = maxMoveDamage;
                                    tdo[i] += projectedDamage;
                                    attackerDamage[i][activePokemon[i]] += projectedDamage;
                                    
                                battleLog.push({"turn": time, "attacker": "attacker", "attackerID": attackers[i][activePokemon[i]], "move": dmaxAttack.moveId, "damage": projectedDamage, "energy": attackerEnergy[i][activePokemon[i]], "stackedDamage": this.sumAllElements(attackerDamage), "health": defenderHealth, "member": i, "dynamax": true});
                                }
                            }
                        }
                        
                    }
                    // Defender faints, end of simulation
                    if (this.sumAllElements(attackerDamage) >= defenderHealth) {
                        battleLog.push({"turn": time, "attacker": "defender", "relobby": false});
                        simGoing = false;
                        win = true;
                        break;
                    }
                }
                
                // Max phase ends, dead members will cheer
                for (let i = 0 ; i < attackers.length ; i++) {
                    if (activePokemon[i] == 3) {
                        maxEnergy += 25;
                        battleLog.push({"turn": time, "attacker": "attacker", "cheer": true, "member": i});
                        if (maxEnergy > 100) {
                            maxEnergy = 100;
                        }
                    }
                }

                // Tank score gets recalculated.
                for (let i = 0 ; i < attackers.length; i++) {
                    activeDPS[i] = false;
                    for (let j = 0 ; j < 3 ; j++) {
                        tankScore[i][j] = (
                            ((Calculator.getEffectiveStamina(attackers[i][j].stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0])
                            - Math.max(0, - shieldHP[i][j] + (this.getDamage(defender, attackers[i][j], defenderLargeAttack, types, defenderStats, attackersStats[i][j], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, ((raidMode === "raid-custom-dmax" ? customBossAtkMult : this.getDamageMultiplier(raidMode, defender.pokemonId)) * (advEffects[i] === "bash" ? (1/ Calculator.BashBoost(raidMode)) : 1)), isCustomDmax))))) / Calculator.getEffectiveStamina(attackers[i][j].stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0])
                            + ((Calculator.getEffectiveStamina(attackers[i][j].stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0])
                            - Math.max(0, - shieldHP[i][j] + (this.getDamage(defender, attackers[i][j], defenderTargetAttack, types, defenderStats, attackersStats[i][j], [weather, false, false, 0], [weather, false, false, 0], "normal", 0, ((raidMode === "raid-custom-dmax" ? customBossAtkMult : this.getDamageMultiplier(raidMode, defender.pokemonId)) * (advEffects[i] === "bash" ? (1/ Calculator.BashBoost(raidMode)) : 1)), isCustomDmax))))) / Calculator.getEffectiveStamina(attackers[i][j].stats.baseStamina, attackersStats[i][j][3], attackersStats[i][j][0])
                          ) / 2
                    }
                }

                // Attackers swap their pokemon back to their best charger
                for (let i = 0 ; i < attackers.length ; i++) {
                    // Cambia al mejor cargador
                        activePokemon[i] = GetBestChargerNotDead(i);
                        attackerMove[i] = null;
                        attackerDamageStart[i] = -1;
                }
            }

            // Defender can cast a move
            if (simGoing && defenderDamageStart == -1) {
                defenderDamageStart = time - 1;
                if (defenderMove.moveId === defenderTargetAttack.moveId) {
                    defenderTargetAttackUses++;
                    
                    // Will choose a target a random attacker with shields, if there are no attackers with shields, will choose a random attacker
                    target = this.chooseRandomTargetWithShieldsOrAny(shieldHP, activePokemon);
                } else {
                    defenderLargeAttackUses++;
                }
            }

            // Defender deals damage
            if (simGoing && defenderDamageStart > -1 && time === defenderDamageStart + defenderMove.durationMs) {
                
                // Attacker swaps to the best tank before taking damage
                if (!targeted) {
                    for (let i = 0 ; i < attackers.length ; i++) {
                        activePokemon[i] = this.getHigherElementIndexAgainstMoveNotDead(attackers[i], defenderMove.type, attackerFaints[i], types, attackersStats[i]);
                        attackerMove[i] = null;
                        attackerDamageStart[i] = -1;
                    }
                } else {
                    activePokemon[target] = this.getHigherElementIndexAgainstMoveNotDead(attackers[target], defenderMove.type, attackerFaints[target], types, attackersStats[target]);
                    attackerMove[target] = null;
                    attackerDamageStart[target] = -1;
                }

                if (targeted) {
                    if (activePokemon[target] < 3) {
                        const projectedDamageDefender = this.getDamage(
                            defender, 
                            attackers[target][activePokemon[target]], 
                            defenderMove, 
                            types, 
                            defenderStats, 
                            attackersStats[target][activePokemon[target]], 
                            [weather, false, false, 0], 
                            [weather, false, false, 0], 
                            "normal", 
                            this.getEnrageMultiplier(raidMode, desperate), 
                            (attackerEvades[target] ? 1 : 2) * ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? ((advEffects[target] === "bash" ? (1/ Calculator.BashBoost(raidMode)) : 1 ) * customBossAtkMult * this.getDamageMultiplier(raidMode, defender.pokemonId)) : this.getDamageMultiplier(raidMode, defender.pokemonId)) * (advEffects[target] === "bash" ? (1/ Calculator.BashBoost(raidMode)) : 1),
                            isCustomDmax
                        );
                        const finalDamage = Math.floor(projectedDamageDefender);
                        let finalDamageReduced = finalDamage;
                        if (finalDamage > shieldHP[target][activePokemon[target]]) {
                            finalDamageReduced = finalDamage - shieldHP[target][activePokemon[target]];
                            shieldHP[target][activePokemon[target]] = 0;
                        } else {
                            shieldHP[target][activePokemon[target]] -= finalDamage;
                            finalDamageReduced = 0;
                        }
                        defenderDamage[target][activePokemon[target]] += finalDamageReduced;
                        attackerEnergy[target][activePokemon[target]] += Math.ceil(finalDamage / 2);
                        if (attackerEnergy[target][activePokemon[target]] > 100) {
                            attackerEnergy[target][activePokemon[target]] = 100;
                        }
                        battleLog.push({"turn": time, "attacker": "defender", "move": defenderMove.moveId, "damage": finalDamageReduced, "stackedDamage": defenderDamage[target][activePokemon[target]], "health": attackerHealth[target][activePokemon[target]], "remainingShields": shieldHP[target][activePokemon[target]]});
                    }
                } else {
                    for (let i = 0 ; i < attackers.length ; i++) {
                        if (activePokemon[i] < 3) {
                            const projectedDamageDefender = this.getDamage(
                                defender, 
                                attackers[i][activePokemon[i]], 
                                defenderMove, 
                                types, 
                                defenderStats, 
                                attackersStats[i][activePokemon[i]], 
                                [weather, false, false, 0], 
                                [weather, false, false, 0], 
                                "normal", 
                                this.getEnrageMultiplier(raidMode, desperate),
                                ((raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? ((advEffects[target] === "bash" ? (1/ Calculator.BashBoost(raidMode)) : 1 ) * customBossAtkMult * this.getDamageMultiplier(raidMode, defender.pokemonId)) : this.getDamageMultiplier(raidMode, defender.pokemonId  )) * (advEffects[i] === "bash" ? (1/ Calculator.BashBoost(raidMode)) : 1),
                                isCustomDmax
                            );
                            const finalDamage = Math.floor(projectedDamageDefender);
                            let finalDamageReduced = finalDamage;
                            if (finalDamage > shieldHP[i][activePokemon[i]]) {
                                finalDamageReduced = finalDamage - shieldHP[i][activePokemon[i]];
                                shieldHP[i][activePokemon[i]] = 0;
                            } else {
                                shieldHP[i][activePokemon[i]] -= finalDamage;
                                finalDamageReduced = 0;
                            }
                            defenderDamage[i][activePokemon[i]] += finalDamageReduced;
                            attackerEnergy[i][activePokemon[i]] += Math.ceil(finalDamage / 2);
                            if (attackerEnergy[i][activePokemon[i]] > 100) {
                                attackerEnergy[i][activePokemon[i]] = 100;
                            }
                            battleLog.push({"turn": time, "attacker": "defender", "move": defenderMove.moveId, "damage": finalDamageReduced, "stackedDamage": defenderDamage[i][activePokemon[i]], "health": attackerHealth[i][activePokemon[i]], "remainingShields": shieldHP[i][activePokemon[i]]});
                        }
                    }
                }
                // Attacker faints
                for (let i = 0 ; i < attackers.length ; i++) {
                    if (defenderDamage[i][activePokemon[i]] >= attackerHealth[i][activePokemon[i]]) {
                        //console.log(activePokemon)
                        attackerEnergy[i][activePokemon[i]] = 0;
                        attackerFaints[i][activePokemon[i]] = true;
                        defenderDamage[i][activePokemon[i]] = 0;
                        pokemonCanParticipate[i][activePokemon[i]] = false;
                        totalfaints++;
                        attackerFaint[i] = true;
                        battleLog.push({"turn": time, "attacker": "attacker", "relobby": false, "tdo": tdo[i]});
                        activePokemon[i] = this.getHigherElementIndexNotDead(tankScore[i], attackerFaints[i]);
                        attackerDamageStart[i] = -1000;
                        tdo[i] = 0;
                        //console.log(attackerFaints)
                        //console.log("Attacker " + i + " fainted at time " + time);
                        //console.log(activePokemon)
                        console.log(totalfaints + " fainted (pokemon from team " + i + " fainted)");
                        if (activePokemon[0] == 3 && activePokemon[1] == 3 && activePokemon[2] == 3 && activePokemon[3] == 3) {
                            simGoing = false;
                            battleLog.push({"turn": time, "lost": true});
                            win = false;
                            break;
                        }
                    } else {
                        // Cambia al mejor cargador
                        activePokemon[i] = GetBestChargerNotDead(i);
                        attackerMove[i] = null;
                        attackerDamageStart[i] = -1;
                    }
                }
                dealtDamage = true;
            }

            // Defender has finished casting its move
            if (simGoing && dealtDamage && defenderMove !== null && time >= defenderDamageStart + defenderMove.durationMs) {
                // Defender can select its charged move
                let afterCooldown = this.getDynamaxDelayAfterMove(raidMode, defender.pokemonId)[targeted ? 1 : 0];
                defenderDamageStart = -afterCooldown;
                if (Math.random() > defenderTargetAttack.power / (defenderLargeAttack.power + defenderTargetAttack.power)) {
                    defenderMove = defenderTargetAttack;
                    targeted = true;
                } else {
                    defenderMove = defenderLargeAttack;
                    targeted = false;
                }
                defenderDamageStart += -dynamaxDelays[targeted ? 1 : 0];
                target = 33;
                dealtDamage = false;
                // console.log(!targeted ? "Spread":"Target" + " move: " + defenderMove.moveId + " with power: " + defenderMove.power + " and damage window: " + defenderMove.damageWindowStartMs + "ms to " + activePokemon[target] + " of attacker " + target);
            }

            for (let i = 0 ; i < attackers.length ; i++) {
                if (attackerDamageStart[i] < -1) {
                    attackerDamageStart[i]++;
                }
            }

            if (defenderDamageStart < -1) {
                defenderDamageStart++;
            }

            if (this.everyoneFaints(attackerFaints)) {
                simGoing = false;
                battleLog.push({"turn": time, "lost": true});
                win = false;
            }

            
            time++;
            
            // Custom DMAX
            if (raidMode === "raid-custom-dmax") {
                if ((time === 480000)) {
                    simGoing = false;
                    battleLog.push({"turn": time, "lost": true});
                    win = false;
                }

                // Defender is getting desperate
                if ((time === 270000)) {
                    enraged = true;
                    battleLog.push({"turn": time, "enraged": true});
                }

                // Defender' attacks are getting stronger
                if ((time === 300000)) {
                    desperate = true;
                    battleLog.push({"turn": time, "desperate": true});
                }
            } else if (raidMode === "raid-custom-gmax") {
                if ((time === 600000)) {
                    simGoing = false;
                    battleLog.push({"turn": time, "lost": true});
                    win = false;
                }

                // Defender is getting desperate
                if ((time === 190000)) {
                    enraged = true;
                    battleLog.push({"turn": time, "enraged": true});
                }

                // Defender' attacks are getting stronger
                if ((time === 220000)) {
                    desperate = true;
                    battleLog.push({"turn": time, "desperate": true});
                }
            } else {
                if (((raidMode.endsWith("gmax") || raidMode.endsWith("standard")) && time === 600000) || 
                    (raidMode == "raid-t5-dmax" && time === 400000) ||
                    (raidMode.endsWith("dmax") && time === 480000)) {
                    simGoing = false;
                    battleLog.push({"turn": time, "lost": true});
                    win = false;
                }

                // Defender is getting desperate
                if (((raidMode.endsWith("gmax") || raidMode.endsWith("standard")) && time === 190000) || 
                    (raidMode.endsWith("dmax") && time === 270000)) {
                    enraged = true;
                    battleLog.push({"turn": time, "enraged": true});
                }

                // Defender' attacks are getting stronger
                if (((raidMode.endsWith("gmax") || raidMode.endsWith("standard")) && time === 220000) || 
                    (raidMode.endsWith("dmax") && time === 300000)) {
                    desperate = true;
                    battleLog.push({"turn": time, "desperate": true});
                } 
            }
            
            
            if (!simGoing) {
                break;
            }
        }
        //console.log("Simulation was done! " + time);
        //console.log(attackerDamage);
        
        return {time, attackerQuickAttackUses, attackerChargedAttackUses, defenderLargeAttackUses, defenderTargetAttackUses, battleLog, attackerFaints, attackerDamage, win, dynamaxPhases};
    }

    static async RaidSimulatorSTATUS(
        attackers: any,
        defender: any,
        attackersQuickMove: any,
        attackersCinematicMove: any,
        attackersSecondCinematicMove: any,
        defenderQuickMove: any,
        defenderCinematicMove: any,
        attackersStats: any,
        defenderStats: any,
        raidMode: any,
        attackersBonuses: any,
        defenderBonuses: any,
        teamCount: any,
        allTypes: any,
        avoids?: any,
        relobbyTime?: any,
        enraged: boolean = raidMode.endsWith("shadow"),
        peopleCount?: any,
        partyPower?: any,
        advEffects: string = "none",
        enableEnergyResolveBug: boolean = true,
        allMoves?: any,
        roles?: string[]
    ) {
        let gamestatus: RaidStatus | null = null;

        // Quién acaba de lanzar un cargado (null si después ha hecho otra cosa)
        let lanzadoPor: number | null = null;

        const ExecuteAction = (action: string) => {
            if (action.startsWith("charged")) lanzadoPor = gamestatus!.activeAllyIndex;
            else if (action !== "next") lanzadoPor = null;
            gamestatus = this.TurnBasedSimulatorAllyTurnRaid(
                attackers,
                defender,
                attackersQuickMove,
                attackersCinematicMove,
                attackersSecondCinematicMove,
                defenderQuickMove,
                defenderCinematicMove,
                attackersStats,
                attackersBonuses,
                defenderBonuses,
                raidMode,
                attackersBonuses[0][0],
                advEffects,
                action,
                gamestatus,
                allTypes,
                allMoves,
                relobbyTime,
                enableEnergyResolveBug
            )
        }

        //Se inicializa el GS
        ExecuteAction("init");

        // Estado del catch tank
        let volverA: number | null = null;   // atacante que estaba antes de meter el CT
        let golpeAtrapado = false;           // ya hemos decidido quién recibe este cargado

        const DEBUG_CT = false;

        const SEG_POR_TURNO = 0.5;
        const TURNOS_CAMBIO = 1;
        // El daño se aplica cuando enemyCooldown llega a 0
        const AJUSTE_IMPACTO = 0;

        // isAnnounced dice cuándo lo vemos; cargadoEmpezado, cuánto falta para el daño
        let cargadoEmpezado = false;
        let cooldownAnterior = 0;
        const duracionCargadoRival = defenderCinematicMove.durationMs / 1000;

        // Turnos completos que nos quedan antes del turno del impacto (enemyCooldown en segundos)
        const turnosLibres = () =>
            Math.max(0, Math.round((gamestatus!.enemyCooldown + (cargadoEmpezado ? 0 : duracionCargadoRival))
                / SEG_POR_TURNO) - AJUSTE_IMPACTO);
        const turnosMovimiento = (move: any) =>
            Math.ceil(move.durationMs / (SEG_POR_TURNO * 1000));

        const vida = (i: number) =>
            gamestatus!.allyPokemonMaxHealth[i] - gamestatus!.allyPokemonDamage[i];
        const sobreviveCargado = (i: number) =>
            vida(i) > gamestatus!.enemyDamageValues[i][1];
        const esCT = (i: number) => roles?.[i] === "ct";
        // "dpsd": un DPS que además esquiva los cargados
        const esquiva = (i: number) => !!avoids || roles?.[i] === "dpsd";
        // Nombre de la acción del segundo cargado en TurnBasedSimulatorAllyTurnRaid
        const ACCION_SEGUNDO = "charged2";

        // El mejor de los dos cargados de cada atacante: el que más DPS da en su ciclo
        // (rápidos para cargarlo + el cargado). Usa el daño real; si no lo hay, el power.
        const principal = attackers.map((_: any, i: number) => {
            const rapido = attackersQuickMove[i];
            const danios = (gamestatus as any).allyDamageValues?.[i];
            const opciones = [
                { accion: "charged", indice: 1, move: attackersCinematicMove[i] },
                { accion: ACCION_SEGUNDO, indice: 2, move: attackersSecondCinematicMove?.[i] },
            ].filter(o => o.move && o.move.energyDelta < 0);

            const dps = (o: (typeof opciones)[number]) => {
                const n = -o.move.energyDelta / rapido.energyDelta;
                const danioRapido = danios ? danios[0] : rapido.power;
                const danioCargado = danios ? danios[o.indice] : o.move.power;
                return (n * danioRapido + danioCargado) / (n * rapido.durationMs + o.move.durationMs);
            };
            return opciones.reduce((mejor, o) => dps(o) > dps(mejor) ? o : mejor);
        });

        const tieneEnergia = (i: number) =>
            gamestatus!.allyEnergy[i] >= -principal[i].move.energyDelta;


        // Cargado con energía suficiente que remata al jefe; si hay varios, el más rápido.
        // allyDamageValues[i] = [rápido, cargado 1, cargado 2] (daño de cada uno al jefe)
        const cargadoQueRemata = (i: number) => {
            const danios = (gamestatus as any).allyDamageValues?.[i];
            const restante = gamestatus!.enemyPokemonMaxHealth - gamestatus!.enemyPokemonDamage;
            return [
                { accion: "charged", move: attackersCinematicMove[i], danio: danios?.[1] },
                { accion: ACCION_SEGUNDO, move: attackersSecondCinematicMove?.[i], danio: danios?.[2] },
            ]
                .filter(c => c.move && c.danio >= restante
                    && gamestatus!.allyEnergy[i] >= -c.move.energyDelta)
                .sort((a, b) => a.move.durationMs - b.move.durationMs)[0];
        };

        // Ataques rápidos que un CT puede quedarse a dar para llegar a su cargado
        const MAX_RAPIDOS = 3;
        // Lo que cuesta salir y volver a entrar (dos cambios)
        const TURNOS_DOBLE_CT = 2;
        // Segundos que el jefe espera de media entre ataques (ajustar al simulador)
        const ESPERA_JEFE = 2;
        const rapidosNecesarios = (i: number, energia: number = gamestatus!.allyEnergy[i]) =>
            Math.ceil(Math.max(0, -principal[i].move.energyDelta - energia) / attackersQuickMove[i].energyDelta);

        // Daño por ms de gastar n rápidos y un cargado
        const rendimiento = (i: number, n: number, danios: number[]) =>
            (n * danios[0] + danios[principal[i].indice]) /
            (n * attackersQuickMove[i].durationMs + principal[i].move.durationMs);

        // Cuántos rápidos le compensa dar a ESTE CT por otro cargado: mientras rinda
        // al menos tanto como el ciclo del atacante que volvería a entrar.
        const maxRapidos = (i: number) => {
            const tabla = (gamestatus as any).allyDamageValues;
            const activo = gamestatus!.activeAllyIndex;
            const relevo: number = !esCT(activo) ? activo
                : volverA !== null && vida(volverA) > 0 ? volverA
                : attackers.findIndex((_: any, j: number) => !esCT(j) && vida(j) > 0);
            if (relevo === -1) return Infinity;           // no hay a quién volver
            if (!tabla?.[i] || !tabla[relevo]) return MAX_RAPIDOS;  // sin datos de daño

            const ciclo = (j: number) =>
                Math.ceil(-principal[j].move.energyDelta / attackersQuickMove[j].energyDelta);
            const referencia = rendimiento(relevo, ciclo(relevo), tabla[relevo]);
            let mejor = 0;
            for (let n = 1; n <= ciclo(i); n++) {
                if (rendimiento(i, n, tabla[i]) >= referencia) mejor = n;
            }
            return mejor;
        };

        // Ataques rápidos que le faltarán al CT después de recibir el golpe
        const faltanTrasGolpe = (i: number) => {
            const ganada = Math.ceil(gamestatus!.enemyDamageValues[i][1] / 2);
            return rapidosNecesarios(i, Math.min(100, gamestatus!.allyEnergy[i] + ganada));
        };

        // Turnos antes del impacto en los que hay que meter ESTE CT:
        // el cambio más los ataques rápidos que necesita (el último puede acabar tras el golpe).
        const margenCT = (i: number) => {
            const duracion = turnosMovimiento(attackersQuickMove[i]);
            const caben = Math.max(0, Math.floor((turnosLibres() - TURNOS_CAMBIO) / duracion));
            const faltan = faltanTrasGolpe(i);
            // Si ni dando los que caben podrá lanzar pronto, solo absorbe: entra lo más tarde posible
            const rapidos = faltan - caben > maxRapidos(i) ? 0 : faltan;
            return TURNOS_CAMBIO + rapidos * duracion;
        };

        // Entre los CT que aguantan el golpe, el que antes podrá lanzar su cargado.
        // A igualdad, el que más energía tiene acumulada. Devuelve -1 si no hay ninguno.
        const elegirCT = (excluir: number) => {
            let mejor = -1;
            let mejorRapidos = Infinity;
            attackers.forEach((_: any, i: number) => {
                if (i === excluir || !esCT(i) || !sobreviveCargado(i)) return;
                const faltan = faltanTrasGolpe(i);
                if (faltan < mejorRapidos
                    || (faltan === mejorRapidos && gamestatus!.allyEnergy[i] > gamestatus!.allyEnergy[mejor])) {
                    mejor = i;
                    mejorRapidos = faltan;
                }
            });
            return mejor;
        };

        while ((gamestatus!.enemyPokemonDamage < gamestatus!.enemyPokemonMaxHealth) && !gamestatus!.timeout) {

            const esCargado = !!gamestatus!.enemyActiveMove?.isCharged;
            const cooldownRival = gamestatus!.enemyCooldown;
            // El golpe acaba de caer: el siguiente cargado es uno nuevo
            if (cargadoEmpezado && cooldownRival <= 0) golpeAtrapado = false;
            if (!esCargado || cooldownRival <= 0) {
                cargadoEmpezado = false;
            } else if (cooldownRival > cooldownAnterior) {
                cargadoEmpezado = cooldownRival >= duracionCargadoRival - SEG_POR_TURNO;
            }
            cooldownAnterior = cooldownRival;

            // Lo mismo que ve el jugador
            const cargadoRival = esCargado && gamestatus!.enemyActiveMove?.isAnnounced === true;
            if (!cargadoRival) golpeAtrapado = false;

            if (gamestatus!.allyCooldown != 0) {
                ExecuteAction("next");
                continue;
            }

            if (gamestatus!.isRelobby === 2) {
                volverA = null;
                ExecuteAction("relobby");
                continue;
            }

            // Si han caído todos los DPS, relobby aunque queden CT vivos
            if (attackers.some((_: any, i: number) => !esCT(i))
                && !attackers.some((_: any, i: number) => !esCT(i) && vida(i) > 0)) {
                volverA = null;
                ExecuteAction("relobby");
                continue;
            }

            const activo = gamestatus!.activeAllyIndex;

            if (DEBUG_CT) {
                console.log(`activo=${activo} energia=${gamestatus!.allyEnergy[activo]} vida=${vida(activo)} ` +
                    `cargadoRival=${cargadoRival} enemyCooldown=${gamestatus!.enemyCooldown} ` +
                    `atrapando=${golpeAtrapado}`);
            }

            // 0. Si se puede rematar ya, no hay nada más que pensar
            const remate = cargadoQueRemata(activo);
            if (remate) {
                ExecuteAction(remate.accion);
                continue;
            }

            // Acaba de lanzar, no aguanta otro golpe y no tiene energía para repetir: sale ya.
            // Si no hay otro DPS que aguante, se queda solo si un CT puede cubrirle.
            if (lanzadoPor === activo && !esCT(activo) && !tieneEnergia(activo)) {
                const aguanta = (i: number) => vida(i) > (esquiva(i)
                    ? gamestatus!.enemyDamageValuesReduced[i][1]
                    : gamestatus!.enemyDamageValues[i][1]);
                if (!aguanta(activo)) {
                    const otro = attackers.findIndex((_: any, i: number) =>
                        i !== activo && !esCT(i) && vida(i) > 0 && aguanta(i));
                    if (otro !== -1) {
                        ExecuteAction("switch" + otro);
                        continue;
                    }
                    if (elegirCT(activo) === -1) {
                        ExecuteAction("relobby");
                        continue;
                    }
                }
            }

            // ¿Sigue vivo hasta que caiga su próximo cargado, contando los rápidos del jefe?
            const turnosHastaCargado = (i: number) =>
                rapidosNecesarios(i) * turnosMovimiento(attackersQuickMove[i])
                + turnosMovimiento(principal[i].move);
            const llegaALanzar = (i: number) => {
                const segundos = turnosHastaCargado(i) * SEG_POR_TURNO;
                const intervaloJefe = defenderQuickMove.durationMs / 1000 + ESPERA_JEFE;
                const golpes = Math.ceil(segundos / intervaloJefe);
                return vida(i) > golpes * gamestatus!.enemyDamageValues[i][0];
            };
            const hayCT = cargadoRival && !golpeAtrapado && elegirCT(activo) !== -1;

            if (!esCT(activo) && !hayCT && !llegaALanzar(activo)) {
                const otro = attackers.findIndex((_: any, i: number) =>
                    i !== activo && !esCT(i) && vida(i) > 0 && llegaALanzar(i));
                if (otro !== -1) {
                    ExecuteAction("switch" + otro);
                    continue;
                }
                if (elegirCT(activo) === -1) {
                    ExecuteAction("relobby");
                    continue;
                }
                // Queda un CT que cubre: sigue con rápidos, sin empezar un cargado que no llega
                ExecuteAction("fast");
                continue;
            }

            // 1. Meter el CT para atrapar el cargado
            if (cargadoRival && !golpeAtrapado && !esCT(activo) && turnosLibres() >= TURNOS_CAMBIO) {
                const ct = elegirCT(activo);
                if (ct !== -1) {
                    // Turnos que el DPS puede seguir atacando antes de ceder el sitio
                    const holgura = turnosLibres() - margenCT(ct);
                    if (tieneEnergia(activo) && turnosMovimiento(principal[activo].move) <= holgura) {
                        ExecuteAction(principal[activo].accion);
                        continue;
                    }
                    // El DPS puede pasarse un turno: mejor eso que dejar al CT sin atacar
                    const duracionDPS = turnosMovimiento(attackersQuickMove[activo]);
                    if (holgura > 0 && duracionDPS <= holgura + 1
                        && duracionDPS + TURNOS_CAMBIO <= turnosLibres()) {
                        ExecuteAction("fast");
                        continue;
                    }
                    // Su siguiente ataque no cabe: se cambia ya
                    volverA = activo;
                    golpeAtrapado = true;
                    ExecuteAction("switch" + ct);
                    continue;
                }
            }

            // 2. Con el CT dentro
            if (esCT(activo)) {
                // Llega otro cargado: se queda si lo aguanta
                if (cargadoRival && !golpeAtrapado && sobreviveCargado(activo)) {
                    golpeAtrapado = true;
                }

                // No aguanta el nuevo golpe, pero le da tiempo a lanzar antes de salir
                if (cargadoRival && !golpeAtrapado && tieneEnergia(activo)
                    && turnosMovimiento(principal[activo].move) <= turnosLibres()) {
                    ExecuteAction(principal[activo].accion);
                    continue;
                }

                // No aguanta el nuevo golpe: encadenar con otro CT si lo hay
                if (cargadoRival && !golpeAtrapado && turnosLibres() >= TURNOS_CAMBIO) {
                    const relevo = elegirCT(activo);
                    if (relevo !== -1) {
                        golpeAtrapado = true;
                        ExecuteAction("switch" + relevo);
                        continue;
                    }
                }

                // Sale si no aguanta el nuevo golpe, o si le queda demasiado para otro cargado.
                // Mientras tenga energía, o le compense cargarla, se queda y lanza.
                // Doble catch: si aguanta otro golpe y con él se ahorra más de
                // TURNOS_DOBLE_CT turnos de rápidos, sale y lanza en la siguiente entrada.
                const turnosAhorrados = (rapidosNecesarios(activo) - faltanTrasGolpe(activo))
                    * turnosMovimiento(attackersQuickMove[activo]);
                const convieneDoble = !tieneEnergia(activo) && sobreviveCargado(activo)
                    && turnosAhorrados > TURNOS_DOBLE_CT;
                const debeSalir = cargadoRival
                    ? !golpeAtrapado
                    : convieneDoble || rapidosNecesarios(activo) > maxRapidos(activo);
                if (debeSalir) {
                    const destino: number = volverA !== null && vida(volverA) > 0
                        ? volverA
                        : attackers.findIndex((_: any, i: number) => !esCT(i) && vida(i) > 0);
                    if (destino !== -1) {
                        volverA = null;
                        ExecuteAction("switch" + destino);
                        continue;
                    }
                    // Si no queda nadie más, el CT sigue peleando
                }
            }

            // 3. Rescate: viene un cargado que el DPS no aguanta y ningún CT puede absorber.
            // Apura mientras pueda lanzar otro cargado antes del golpe; si no, sale.
            if (cargadoRival && !golpeAtrapado && !esCT(activo) && elegirCT(activo) === -1) {
                const aguanta = (i: number) => vida(i) > (esquiva(i)
                    ? gamestatus!.enemyDamageValuesReduced[i][1]
                    : gamestatus!.enemyDamageValues[i][1]);
                if (!aguanta(activo)) {
                    // Se queda solo si le da tiempo a cargar y lanzar otro ataque cargado
                    const faltan = rapidosNecesarios(activo);
                    const turnosOtro = faltan * turnosMovimiento(attackersQuickMove[activo])
                        + turnosMovimiento(principal[activo].move);
                    if (turnosOtro <= turnosLibres() - TURNOS_CAMBIO) {
                        ExecuteAction(faltan === 0 ? principal[activo].accion : "fast");
                        continue;
                    }
                    const otro = attackers.findIndex((_: any, i: number) =>
                        i !== activo && !esCT(i) && vida(i) > 0 && aguanta(i));
                    ExecuteAction(otro !== -1 ? "switch" + otro : "relobby");
                    continue;
                }
            }

            // 4. Esquivar (nunca el golpe que hemos decidido atrapar)
            if (esquiva(activo) && cargadoRival && cargadoEmpezado && !golpeAtrapado && gamestatus!.damageReduction == 1
                && vida(activo) > gamestatus!.enemyDamageValuesReduced[activo][1]) {
                ExecuteAction("dodge");
                continue;
            }

            // 5. Atacar
            const lanza = tieneEnergia(activo);
            ExecuteAction(lanza ? principal[activo].accion : "fast");
        }

        return {
            success: !gamestatus!.timeout,
            totalTDO: gamestatus!.allyTDO,
            turns: gamestatus!.allyActiveTurns,
            log: gamestatus!.simulationLog,
        };
    }


    static raidSurname = (raidMode: string) => {
        if (raidMode === "raid-t1") {
        return "Tier 1";
        } else if (raidMode === "raid-t3") {
        return "Tier 3";
        } else if (raidMode === "raid-t4") {
        return "Tier 4";
        } else if (raidMode === "raid-mega") {
        return "Mega";
        } else if (raidMode === "raid-t5") {
        return "Tier 5";
        } else if (raidMode === "raid-elite") {
        return "Elite";
        } else if (raidMode === "raid-primal") {
        return "Primal";
        } else if (raidMode === "raid-mega-leg") {
        return "Mega Legendary";
        } else if (raidMode === "raid-t7-supermega") {
        return "Super Mega";
        } else if (raidMode === "raid-t1-shadow") {
        return "Tier 1 Shadow";
        } else if (raidMode === "raid-t3-shadow") {
        return "Tier 3 Shadow";
        } else if (raidMode === "raid-t5-shadow") {
        return "Tier 5 Shadow";
        } else {
        return "Normal";
        }
    }

    private static nextRandom(status: RaidStatus | GameStatus, slot: number): number {
        const turn = Math.floor(status.timer * 2);
        let value = (
            status.rngSeed +
            Math.imul(turn, 2246822519) +
            Math.imul(slot, 3266489917)
        ) >>> 0;

        value ^= value >>> 16;
        value = Math.imul(value, 2246822507) >>> 0;
        value ^= value >>> 13;
        value = Math.imul(value, 3266489909) >>> 0;
        value = (value ^ (value >>> 16)) >>> 0;

        return value / 4294967296;
    }

    private static raidMoveCooldown(raidMode: string): number[] {
        if (raidMode === "raid-t1") {
            return [2, 2.5];
        } else if (raidMode === "raid-t3") {
            return [2, 2.5];
        } else if (raidMode === "raid-t4") {
            return [2, 2.5];
        } else if (raidMode === "raid-mega") {
            return [2, 2.5];
        } else if (raidMode === "raid-t5") {
            return [2, 2.5];
        } else if (raidMode === "raid-elite") {
            return [2, 2.5];
        } else if (raidMode === "raid-primal") {
            return [2, 2.5];
        } else if (raidMode === "raid-mega-leg") {
            return [2, 2.5];
        } else if (raidMode === "raid-t7-supermega") {
            return [2, 2.5];
        } else if (raidMode === "raid-t1-shadow") {
            return [2, 2.5];
        } else if (raidMode === "raid-t3-shadow") {
            return [2, 2.5];
        } else if (raidMode === "raid-t5-shadow") {
            return [2, 2.5];
        } else {
            return [2, 2.5];
        }
    }
    

    static TurnBasedSimulatorAllyTurnRaid(
        attackers: any[],
        defender: any,
        attackersQuickMove: any[],
        attackersCinematicMove: any[],
        attackersSecondCinematicMove: any[],
        defenderQuickMove: any,
        defenderCinematicMove: any,
        attackersStats: any[][],
        attackersBonuses: any[][],
        defenderBonuses: any[],
        raidMode: string,
        weather: string = "EXTREME",
        advEffects: string = "none",
        order: string,
        gamestatus: RaidStatus | null,
        types: any,
        allMoves: any,
        relobbyTimer: number = 8,
        enableEnergyResolveBug: boolean = true,
        enableSubstitute: boolean = false,
    ) {
        //console.log(attackerMaxMoves)
        // Setup gamestatus if first turn
        if (!gamestatus || order === "init") {
            gamestatus = new RaidStatus(attackers.length, relobbyTimer);
            gamestatus.globalCurrentMessage = {
                message: "Battle started!",
                duration: 0,
                color: "#ffffff"
            }
            gamestatus.allyCurrentMessage = {
                message: "Battle started!",
                damage: 0,
                duration: 0,
                color: "#ffffff"
            }
            gamestatus.enemyCurrentMessage = {
                message: "Battle started!",
                damage: 0,
                duration: 0,
                color: "#ffffff"
            }

            gamestatus.enrageCurrentMessage = {
                message: "The Raid Boss is acting normally.",
                duration: 0,
                color: "#ff0000"
            }
        }

        // console.log(attackersSecondCinematicMove)

        let defenderStats = this.convertStats([40,15,15,15], raidMode, defender.pokemonId);

        defenderBonuses[0] = attackersBonuses[0][0];

        gamestatus.lastAllyDamageDone = 0;
        
        if (order === "init") {
            gamestatus.allyPokemonMaxHealth = [];
            for (let i = 0 ; i < attackers.length ; i++) {
                gamestatus.allyPokemonMaxHealth.push(Math.floor(Calculator.getEffectiveStamina(attackers[i].stats.baseStamina, attackersStats[i][3], attackersStats[i][0])));

                gamestatus.allyDamageValues.push([
                    Math.floor(this.getDamage(
                        attackers[i],
                        defender,
                        attackersQuickMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, 1,
                        (gamestatus.enrage ? (raidMode.endsWith("supermega") ? (1/4) : (1/3)) : 1)*(advEffects === "blade" ? Calculator.BladeBoost(raidMode) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersQuickMove[i].type)
                    )),
                    Math.floor(this.getDamage(
                        attackers[i],
                        defender,
                        attackersCinematicMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, 1,
                        (gamestatus.enrage ? (raidMode.endsWith("supermega") ? (1/4) : (1/3)) : 1)*(advEffects === "blade" ? Calculator.BladeBoost(raidMode) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersCinematicMove[i].type)
                    )),
                    attackersSecondCinematicMove[i] != null ?
                    Math.floor(this.getDamage(
                        attackers[i],
                        defender,
                        attackersSecondCinematicMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, 1,
                        (gamestatus.enrage ? (raidMode.endsWith("supermega") ? (1/4) : (1/3)) : 1)*(advEffects === "blade" ? Calculator.BladeBoost(raidMode) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersSecondCinematicMove[i].type)
                    )) : 0
                ])

                gamestatus.allyDamageValuesEnraged.push([
                    Math.floor(this.getDamageEnraged(
                        attackers[i],
                        defender,
                        attackersQuickMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, false,
                        (advEffects === "blade" ? Calculator.BladeBoost(raidMode) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersQuickMove[i].type), raidMode.endsWith("supermega") ? 3.0 : 2.2
                    )),
                    Math.floor(this.getDamageEnraged(
                        attackers[i],
                        defender,
                        attackersCinematicMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, false,
                        (advEffects === "blade" ? Calculator.BladeBoost(raidMode) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersQuickMove[i].type), raidMode.endsWith("supermega") ? 3.0 : 2.2
                    )),
                    attackersSecondCinematicMove[i] != null ?
                    Math.floor(this.getDamageEnraged(
                        attackers[i],
                        defender,
                        attackersSecondCinematicMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, false,
                        (advEffects === "blade" ? Calculator.BladeBoost(raidMode) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersQuickMove[i].type), raidMode.endsWith("supermega") ? 3.0 : 2.2
                    )) : 0
                ])

                gamestatus.enemyDamageValues.push([
                    Math.floor(this.getDamage(
                        defender,
                        attackers[i],
                        defenderQuickMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        defenderBonuses,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        1,
                        (gamestatus.enrage ? 1.8 : 1) * (1 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1))
                    )),
                    Math.floor(this.getDamage(
                        defender,
                        attackers[i],
                        defenderCinematicMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        defenderBonuses,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        1,
                        (gamestatus.enrage ? 1.8 : 1) * (1 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1))
                    ))
                ])

                gamestatus.enemyDamageValuesReduced.push([
                    Math.floor(this.getDamage(
                        defender,
                        attackers[i],
                        defenderQuickMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        defenderBonuses,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        1,
                        (0.25 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1))
                    )),
                    Math.floor(this.getDamage(
                        defender,
                        attackers[i],
                        defenderCinematicMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        defenderBonuses,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        1,
                        (0.25 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1))
                    ))
                ])

                gamestatus.enemyDamageValuesEnraged.push([
                    Math.floor(this.getDamageEnraged(
                        defender,
                        attackers[i],
                        defenderQuickMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        defenderBonuses,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        true,
                        ((advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1))
                    )),
                    Math.floor(this.getDamageEnraged(
                        defender,
                        attackers[i],
                        defenderCinematicMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        defenderBonuses,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        true,
                        ((advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1))
                    ))
                ])

                gamestatus.enemyDamageValuesEnragedReduced.push([
                    Math.floor(this.getDamageEnraged(
                        defender,
                        attackers[i],
                        defenderQuickMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        defenderBonuses,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        true,
                        (0.25 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1))
                    )),
                    Math.floor(this.getDamageEnraged(
                        defender,
                        attackers[i],
                        defenderCinematicMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        defenderBonuses,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        true,
                        (0.25 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1))
                    ))
                ])

            }
            gamestatus.enemyPokemonMaxHealth = Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defender.stats.raidCP, defender.stats.raidBossCP, raidMode);
            //console.log(gamestatus.enemyPokemonMaxHealth);
        }

        let defenderHealth = Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defender.stats.raidCP, defender.stats.raidBossCP, raidMode);
        let landedmove: "c" | "f" | "d" | "r" | "c2" | null = null;
        let landedMoveIndex: number | null = null;
        if (gamestatus.nextEnergyGainTurn && gamestatus.timer >= gamestatus.nextEnergyGainTurn) {
            gamestatus.nextEnergyGainTurn = null;
            gamestatus.allyEnergy[gamestatus.activeAllyIndex] += gamestatus.nextEnergyGainAmount || 0;
            gamestatus.nextEnergyGainAmount = 0;
            if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
            }
        }

        gamestatus.chargedMoveEnd = false;

        // ally can cast a move
        if (gamestatus.allyCooldown == 0 || order === "relobby") {
            switch (order) {
                case "init":
                    //console.log(gamestatus);
                    return {...gamestatus} as RaidStatus;
                // Fast Move
                case "fast":
                    gamestatus.allyActiveMove = {move: attackersQuickMove[gamestatus.activeAllyIndex], isCharged: false};
                    gamestatus.allyCooldown = Math.ceil(attackersQuickMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                    gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;

                    if (!enableEnergyResolveBug) {
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersQuickMove[gamestatus.activeAllyIndex].energyDelta;
                        if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                            gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
                        }
                    } else {
                        // Energy resolve bug: you get the energy one turn later.
                        gamestatus.nextEnergyGainTurn = gamestatus.timer + 0.5;
                        gamestatus.nextEnergyGainAmount = attackersQuickMove[gamestatus.activeAllyIndex].energyDelta;
                    }

                    //console.log(gamestatus.allyCooldown);
                    break;

                // Charged Move
                case "charged":
                    if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) {
                        gamestatus.allyActiveMove = {move: attackersCinematicMove[gamestatus.activeAllyIndex], isCharged: true, isSecondCharged: false};
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta;
                        gamestatus.allyCooldown = Math.ceil(attackersCinematicMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                        gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;
                    } else {
                        gamestatus.allyCurrentMessage = {
                            message: "No move cast",
                            damage: 0,
                            duration: 0,
                            color: "#a2fa85"
                        }
                    }
                    break;

                // Charged Move
                case "charged2":
                    if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersSecondCinematicMove[gamestatus.activeAllyIndex].energyDelta) {
                        gamestatus.allyActiveMove = {move: attackersSecondCinematicMove[gamestatus.activeAllyIndex], isCharged: true, isSecondCharged: true};
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersSecondCinematicMove[gamestatus.activeAllyIndex].energyDelta;
                        gamestatus.allyCooldown = Math.ceil(attackersSecondCinematicMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                        gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;
                    } else {
                        gamestatus.allyCurrentMessage = {
                            message: "No move cast",
                            damage: 0,
                            duration: 0,
                            color: "#a2fa85"
                        }
                    }
                    break;

                // Dodge to the right
                case "dodge":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = 1;

                    if (gamestatus.allyDodgeTurn == 0 && gamestatus.targetDodgeWindow == true) {
                        gamestatus.allyDodgeTurn = gamestatus.timer;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Dodged",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    if (gamestatus.hasDodged != true) {
                        if (gamestatus.allyDodgeTurn >= gamestatus.dodgeWindowStart && gamestatus.allyDodgeTurn <= (gamestatus.dodgeWindowEnd)) {
                            gamestatus.damageReduction = 0.25;
                            gamestatus.hasDodged = true;
                        } else {
                            gamestatus.damageReduction = 1;
                        }
                    }
                    

                    landedmove = "d";
                    landedMoveIndex = gamestatus.activeAllyIndex;

                    break;


                // Switch to pokémon slot 0
                case "switch0":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                    if (gamestatus.activeAllyIndex != 0 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[0] < gamestatus.allyPokemonMaxHealth[0]) {
                        gamestatus.activeAllyIndex = 0;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 0)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    return {...gamestatus} as RaidStatus;


                // Switch to pokémon slot 1
                case "switch1":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                    if (gamestatus.activeAllyIndex != 1 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[1] < gamestatus.allyPokemonMaxHealth[1]) {
                        gamestatus.activeAllyIndex = 1;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 1)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    return {...gamestatus} as RaidStatus;


                // Switch to pokémon slot 2
                case "switch2":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                    if (gamestatus.activeAllyIndex != 2 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[2] < gamestatus.allyPokemonMaxHealth[2]) {
                        gamestatus.activeAllyIndex = 2;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 2)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    return {...gamestatus} as RaidStatus;


                case "switch3":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                        if (gamestatus.activeAllyIndex != 3 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[3] < gamestatus.allyPokemonMaxHealth[3]) {
                            gamestatus.activeAllyIndex = 3;
                        }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 3)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    return {...gamestatus} as RaidStatus;

                case "switch4":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                        if (gamestatus.activeAllyIndex != 4 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[4] < gamestatus.allyPokemonMaxHealth[4]) {
                            gamestatus.activeAllyIndex = 4;
                        }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 4)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    return {...gamestatus} as RaidStatus;


                case "switch5":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                        if (gamestatus.activeAllyIndex != 5 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[5] < gamestatus.allyPokemonMaxHealth[5]) {
                            gamestatus.activeAllyIndex = 5;
                        }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 5)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    return {...gamestatus} as RaidStatus;

                case "relobby":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = gamestatus.relobbyTimer;
                    gamestatus.chargedMoveCooldown = 0;
                    gamestatus.activeAllyIndex = attackers.length > 1 ? enableSubstitute ? 1 : 0 : 0;
                    gamestatus.allyEnergy = Array(attackers.length).fill(0);
                    gamestatus.allyPokemonDamage = Array(attackers.length).fill(0);
                    gamestatus.allyCurrentMessage = {
                        message: "Relobbying...",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    gamestatus.isRelobby = 1;

                    gamestatus.simulationLog[gamestatus.simulationLog.length - 1].landedMove += "r";

                    gamestatus.relobbyWasPerformed = true;
                    
                    return {...gamestatus} as RaidStatus;

            }
        }
        if (gamestatus.chargedMoveCooldown > 0) {
            gamestatus.chargedMoveCooldown -= 0.5;
            if (gamestatus.chargedMoveCooldown < 0) {
                gamestatus.chargedMoveCooldown = 0;
            }
        }
        if (gamestatus.allyCooldown > 0) {
            gamestatus.allyCooldown -= 0.5;
            gamestatus.frozenTime = gamestatus.frozenTime > 0 ? gamestatus.frozenTime - 0.5 : 0;

            if (gamestatus.allyCooldown <= 0) {
                gamestatus.allyCooldown = 0;

                if (gamestatus.isRelobby === 1) {
                    gamestatus.isRelobby = 0;

                    gamestatus.allyCooldown = !gamestatus.enemyPrepPhase ?
                    ((localStorage.getItem("freezeRejoin") === "true") ? (gamestatus.dodgeWindowEnd - gamestatus.timer) : 0 ) : 0;
                    gamestatus.frozenTime = gamestatus.allyCooldown;
                }

                if (gamestatus.allyActiveMove != null) {
                    // ally deals damage
                    const damageIndex = !gamestatus.allyActiveMove.isCharged ? 0 : gamestatus.allyActiveMove.isSecondCharged ? 2 : 1;
                    const projectedDamage = gamestatus.enrage
                        ? gamestatus.allyDamageValuesEnraged[gamestatus.activeAllyIndex][damageIndex]
                        : gamestatus.allyDamageValues[gamestatus.activeAllyIndex][damageIndex];

                    gamestatus.allyTDO[gamestatus.activeAllyIndex] += projectedDamage;
                    gamestatus.chargedMoveEnd = gamestatus.allyActiveMove.isCharged ? true : false;

                    gamestatus.lastAllyDamageDone = projectedDamage;

                    gamestatus.enemyPokemonDamage += (gamestatus.timer >= this.getRaidTime(raidMode) ? 0 : projectedDamage);

                    gamestatus.enemyEnergy += Math.ceil(projectedDamage / 2);
                    if (gamestatus.enemyEnergy > 100) {
                        gamestatus.enemyEnergy = 100;
                    }

                    landedmove = !gamestatus.allyActiveMove.isCharged ? "f" : gamestatus.allyActiveMove.isSecondCharged ? "c2" : "c";
                    landedMoveIndex = gamestatus.activeAllyIndex;

                    if (raidMode.endsWith("shadow") || raidMode.endsWith("supermega")) {
                        const remainingHealthPercentage = (gamestatus.enemyPokemonMaxHealth - gamestatus.enemyPokemonDamage) / gamestatus.enemyPokemonMaxHealth;
                        if ((remainingHealthPercentage <= (raidMode.endsWith("supermega") ? 0.8 : 0.6)) && !gamestatus.isSubdued && !gamestatus.enrage) {
                            gamestatus.enrage = true;
                            gamestatus.enrageCurrentMessage = {
                                message: "The Raid Boss enrages!",
                                duration: 0,
                                color: "#ff0000"
                            }
                        } if (raidMode.endsWith("shadow") && remainingHealthPercentage <= 0.15 && gamestatus.enrage) {
                            gamestatus.enrage = false;
                            gamestatus.isSubdued = true;
                            gamestatus.enrageCurrentMessage = {
                                message: "The Raid Boss subdued.",
                                duration: 0,
                                color: "#a2fa85"
                            }
                        }
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Your Pokémon used " + PoGoAPI.formatMoveName(gamestatus.allyActiveMove.move.moveId) + " for " + projectedDamage + " damage!",
                        damage: projectedDamage,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    gamestatus.allyActiveMove = null;
                }
            }
            else {
                if (gamestatus.isRelobby === 1) {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Relobbying...",
                        damage: 0,
                        color: "#575757"
                    };
                } else if (gamestatus.allyActiveMove != null) {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Using " + PoGoAPI.formatMoveName(gamestatus.allyActiveMove.move.moveId),
                        damage: 0,
                        color: "#575757"
                    };
                } else if (gamestatus.allyDodgeTurn > 0) {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Dodging...",
                        damage: 0,
                        color: "#575757"
                    };
                } else {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Swapping...",
                        damage: 0,
                        color: "#575757"
                    };
                }
            }
        }

        this.TurnBasedSimulatorEnemyTurnRaid(
            attackers,
            defender,
            attackersQuickMove,
            attackersCinematicMove,
            attackersStats,
            attackersBonuses,
            defenderQuickMove,
            defenderCinematicMove,
            defenderBonuses,
            raidMode,
            weather,
            advEffects,
            gamestatus,
            types,
            allMoves
        );

        gamestatus.timer += 0.5;
        gamestatus.allyActiveTurns[gamestatus.activeAllyIndex] += gamestatus.isRelobby === 0 ? (gamestatus.frozenTime > 0 ? 0 : 0.5) : 0;

        if (gamestatus.timer >= (gamestatus.lastHitTime > PoGoAPI.getRaidTime(raidMode) ? gamestatus.lastHitTime : PoGoAPI.getRaidTime(raidMode))) {
            gamestatus.globalCurrentMessage = {
                message: "Timeout reached.",
                duration: 0,
                color: "#fa8585"
            }
            gamestatus.timeout = true;
        }

        if (gamestatus.enemyPokemonDamage >= defenderHealth) {
            gamestatus.globalCurrentMessage = {
                message: "The Raid Boss has been defeated!",
                duration: 0,
                color: "#a2fa85"
            }
        }

        gamestatus.simulationLog.push({
            turn: gamestatus.timer,
            activeAllyIndex: gamestatus.activeAllyIndex,
            currentDPS: gamestatus.allyTDO.reduce((a, b) => a + b, 0) / gamestatus.timer,
            isRelobbying: gamestatus.isRelobby === 1,
            allyHP: gamestatus.allyPokemonMaxHealth[gamestatus.activeAllyIndex] - gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] + "/" + gamestatus.allyPokemonMaxHealth[gamestatus.activeAllyIndex],
            allyEnergy: gamestatus.allyEnergy[gamestatus.activeAllyIndex] + "/100",
            enemyHP: gamestatus.enemyPokemonMaxHealth - gamestatus.enemyPokemonDamage + "/" + gamestatus.enemyPokemonMaxHealth,
            hasUsedChargedMove: gamestatus.chargedMoveEnd,
            allyMessage: gamestatus.allyCurrentMessage?.message || null,
            enemyMessage: gamestatus.enemyCurrentMessage?.message || null,
            currentEnemySelectedType: gamestatus.lastEnemyMoveType?.split("_").pop()?.toLowerCase() || null,
            landedMove: landedmove,
            landedMoveIndex,
            receivedDodgedDamage: false,
            lastDamageReceivedFromEnemy: gamestatus.lastEnemyDamageReceived,
            lastDamageDoneToEnemy: gamestatus.lastAllyDamageDone,
        });


        const next = {...gamestatus} as RaidStatus;

        //console.log(next);
        return next;
    }

    static TurnBasedSimulatorEnemyTurnRaid(
        attackers: any[],
        defender: any,
        attackersQuickMove: any[],
        attackersCinematicMove: any[],
        attackersStats: any[][],
        attackersBonuses: any[][],
        defenderQuickAttack: any,
        defenderCinematicAttack: any,
        defenderBonuses: any[],
        raidMode: string,
        weather: string = "EXTREME",
        advEffects: string = "none",
        gamestatus: RaidStatus,
        types: any = null,
        allMoves: any = null,
    ) {
        let defenderStats = this.convertStats([40,15,15,15], raidMode, defender.pokemonId);

        gamestatus.enemyAttackWasDodged = false;
        gamestatus.lastEnemyDamageReceived = 0;
        gamestatus.lastEnemyMoveType = null;

        // enemy can cast a move
        if (gamestatus.enemyCooldown == 0) {
            if (gamestatus.enemyActiveMove == null) {
                // Choose move
                gamestatus.dodgeWindowStart = gamestatus.timer;
                gamestatus.enemyPrepPhase = true;
                //console.log(gamestatus.chargedMoveChance);
                const cooldowns = this.raidMoveCooldown(raidMode);
                if (gamestatus.enemyEnergy >= -defenderCinematicAttack.energyDelta && this.nextRandom(gamestatus, 0) < gamestatus.chargedMoveChance) {
                    gamestatus.enemyActiveMove = {move: defenderCinematicAttack, isCharged: true, isAnnounced: false};
                    if (gamestatus.timer != 0) {
                        if (gamestatus.enemyAttackAmount == 1) {
                            // The cooldown of the second move of the boss is a random value of original values, minus the fast attack duration, and minimum of 0.5s.
                            gamestatus.enemyCooldown = Math.max(0.5, cooldowns[Math.floor(this.nextRandom(gamestatus, 1)*cooldowns.length)] - (defenderQuickAttack.durationMs / 1000));
                        } else {
                            gamestatus.enemyCooldown = gamestatus.prevWasCharged ? (defenderCinematicAttack.durationMs <= 2000 ? (Math.floor(this.nextRandom(gamestatus, 2)*2))*0.5+0.5 : 0.5) : cooldowns[Math.floor(this.nextRandom(gamestatus, 1)*cooldowns.length)];
                        }
                    } else {
                        gamestatus.enemyCooldown = 0.5;
                    }
                } else {
                    gamestatus.enemyActiveMove = {move: defenderQuickAttack, isCharged: false, isAnnounced: false};
                    if (gamestatus.timer != 0) {
                        if (gamestatus.enemyAttackAmount == 1) {
                            // The cooldown of the second move of the boss is a random value of original values, minus the fast attack duration, and minimum of 0.5s.
                            gamestatus.enemyCooldown = Math.max(0.5, cooldowns[Math.floor(this.nextRandom(gamestatus, 1)*cooldowns.length)] - (defenderQuickAttack.durationMs / 1000));
                        } else {
                            gamestatus.enemyCooldown = gamestatus.prevWasCharged ? (defenderCinematicAttack.durationMs <= 2000 ? (Math.floor(this.nextRandom(gamestatus, 2)*2))*0.5+0.5 : 0.5) : cooldowns[Math.floor(this.nextRandom(gamestatus, 1)*cooldowns.length)];
                        }
                    } else {
                        gamestatus.enemyCooldown = 0.5;
                    }
                }

                gamestatus.targetDodgeWindow = true;
                gamestatus.allyDodgeTurn = 0;
                gamestatus.enemyCurrentMessage = {
                    duration: gamestatus.enemyCooldown,
                    message: "Move being prepared...",
                    damage: 0,
                    color: "#575757"
                }
                gamestatus.dodgeWindowEnd = gamestatus.timer + gamestatus.enemyCooldown + (Math.ceil((gamestatus.enemyActiveMove.move.durationMs) * 2 / 1000) / 2);
            } else {
                // Enemy starts to cast move
                gamestatus.enemyCooldown = Math.ceil((gamestatus.enemyActiveMove.move.durationMs) * 2 / 1000) / 2;
            }
        }
        if (gamestatus.enemyCooldown > 0) {
            gamestatus.enemyCooldown -= 0.5;
            if (gamestatus.enemyCooldown <= 0) {
                gamestatus.enemyCooldown = 0;
                gamestatus.lastEnemyMoveType = gamestatus.enemyActiveMove?.move.type;
                if (gamestatus.enemyPrepPhase === true) {
                    gamestatus.enemyPrepPhase = false;
                    gamestatus.enemyActiveMove!.isAnnounced = true;
                    if (gamestatus.enemyActiveMove?.isCharged) {
                        gamestatus.enemyEnergy += defenderCinematicAttack.energyDelta;
                    }
                } else {
                    // Enemy deals damage
                    //console.log(attackers[gamestatus.activeAllyIndex].pokemonId + " is " + (this.isShadow(attackers[gamestatus.activeAllyIndex].pokemonId) ? "a shadow Pokémon" : "not a shadow Pokémon"));
                    let projectedDamage = gamestatus.damageReduction == 1 ?
                        gamestatus.enrage ? gamestatus.enemyDamageValuesEnraged[gamestatus.activeAllyIndex][gamestatus.enemyActiveMove?.isCharged ? 1 : 0] : gamestatus.enemyDamageValues[gamestatus.activeAllyIndex][gamestatus.enemyActiveMove?.isCharged ? 1 : 0] :
                        gamestatus.enrage ? gamestatus.enemyDamageValuesEnragedReduced[gamestatus.activeAllyIndex][gamestatus.enemyActiveMove?.isCharged ? 1 : 0] : gamestatus.enemyDamageValuesReduced[gamestatus.activeAllyIndex][gamestatus.enemyActiveMove?.isCharged ? 1 : 0];
                    let proDamageReal = projectedDamage;

                    gamestatus.lastEnemyDamageReceived = proDamageReal;
                    gamestatus.enemyAttackWasDodged = gamestatus.damageReduction < 1 ? true : false;
                    gamestatus.enemyAttackAmount = gamestatus.enemyAttackAmount + 1;
                    gamestatus.allyDodgeTurn = 0;
                    if (!gamestatus.enemyActiveMove?.isCharged) {
                        gamestatus.enemyEnergy += gamestatus.enemyActiveMove?.move.energyDelta || 0;
                        if (gamestatus.enemyEnergy > 100) {
                            gamestatus.enemyEnergy = 100;
                        }
                    }

                    if (!gamestatus.isRelobby) {
                        gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] += proDamageReal;
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += Math.ceil(proDamageReal / 2);
                        if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                            gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
                        }
                    }

                    gamestatus.hasDodged = false;

                    // mon fucking dies
                    if (gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] >= gamestatus.allyPokemonMaxHealth[gamestatus.activeAllyIndex]) {
                        gamestatus.allyActiveMove = null;
                        gamestatus.nextEnergyGainTurn = null;
                        gamestatus.nextEnergyGainAmount = 0;
                        gamestatus.allyCooldown = 0;
                        gamestatus.activeAllyIndex = this.getHigherIndexNotDead(gamestatus.allyPokemonMaxHealth.map((max, idx) => max - gamestatus.allyPokemonDamage[idx]));
                        if (gamestatus.activeAllyIndex === attackers.length) {
                            // all fainted
                            gamestatus.activeAllyIndex = 0;
                            gamestatus.allyActiveMove = null;
                            gamestatus.globalCurrentMessage = {
                                message: "All your Pokémon have fainted!",
                                duration: 0,
                                color: "#fa8585"
                            }
                            gamestatus.isRelobby = 2;
                        }
                    }
                    gamestatus.enemyCurrentMessage = {
                        message: "The Raid Boss uses " + PoGoAPI.formatMoveName(gamestatus.enemyActiveMove?.move.moveId) + " for " + projectedDamage + " damage!",
                        damage: projectedDamage,
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.damageReduction = 1;
                    gamestatus.prevWasCharged = !!gamestatus.enemyActiveMove?.isCharged;
                    gamestatus.enemyActiveMove = null;
                    gamestatus.enemyPrepPhase = true;
                }
            }
            else {
                if (gamestatus.enemyActiveMove != null) {
                    if (gamestatus.enemyActiveMove.isCharged) {
                        if (!gamestatus.enemyPrepPhase) {
                            gamestatus.enemyCurrentMessage = {
                                duration: gamestatus.enemyCooldown,
                                message: "The Raid Boss prepares " + PoGoAPI.formatMoveName(gamestatus.enemyActiveMove.move.moveId) + "!",
                                damage: 0,
                                color: "#575757"
                            }
                        }
                    } else {
                        if (!gamestatus.enemyPrepPhase) {
                            gamestatus.enemyCurrentMessage = {
                                duration: gamestatus.enemyCooldown,
                                message: "The Raid Boss prepares " + PoGoAPI.formatMoveName(gamestatus.enemyActiveMove.move.moveId) + "!",
                                damage: 0,
                                color: "#575757"
                            }
                        }
                    }
                }
            }
        }
    }

    static RealTimeSimulatorAllyTurnRaid(
        attackers: any[],
        defender: any,
        attackersQuickMove: any[],
        attackersCinematicMove: any[],
        attackersSecondCinematicMove: any[],
        defenderQuickMove: any,
        defenderCinematicMove: any,
        attackersStats: any[][],
        attackersBonuses: any[][],
        defenderBonuses: any[],
        raidMode: string,
        weather: string = "EXTREME",
        advEffects: string = "none",
        order: string,
        gamestatus: RaidStatus | null,
        types: any,
        allMoves: any,
        relobbyTimer: number = 8,
        enableEnergyResolveBug: boolean = true,
        useDefaultRaidSettings = false,
        enableSubstitute: boolean = false,
    ) {
        const getRaidDamage = (
            attacker: any,
            defender: any,
            move: any,
            types: any,
            attackerStats: any,
            defenderStats: any,
            bonusAttacker?: any,
            bonusDefender?: any,
            raidMode?: any,
            outsideBonus?: any,
            damageMultiplier?: any,
        ) => this.getDamage(
            attacker,
            defender,
            move,
            types,
            attackerStats,
            defenderStats,
            bonusAttacker,
            bonusDefender,
            raidMode,
            outsideBonus,
            damageMultiplier,
            false,
            useDefaultRaidSettings,
        );
        const getRaidDamageEnraged = (
            attacker: any,
            defender: any,
            move: any,
            types: any,
            attackerStats: any,
            defenderStats: any,
            bonusAttacker?: any,
            bonusDefender?: any,
            raidMode?: any,
            attackEnraged?: boolean,
            damageMultiplier?: any,
            defMultFactor: any = 2.2,
        ) => this.getDamageEnraged(
            attacker,
            defender,
            move,
            types,
            attackerStats,
            defenderStats,
            bonusAttacker,
            bonusDefender,
            raidMode,
            attackEnraged,
            damageMultiplier,
            defMultFactor,
            useDefaultRaidSettings,
        );
        //console.log(attackerMaxMoves)
        // Setup gamestatus if first turn
        if (!gamestatus || order === "init") {
            gamestatus = new RaidStatus(attackers.length, relobbyTimer);
            gamestatus.globalCurrentMessage = {
                message: "Battle started!",
                duration: 0,
                color: "#ffffff"
            }
            gamestatus.allyCurrentMessage = {
                message: "Battle started!",
                damage: 0,
                duration: 0,
                color: "#ffffff"
            }
            gamestatus.enemyCurrentMessage = {
                message: "Battle started!",
                damage: 0,
                duration: 0,
                color: "#ffffff"
            }

            gamestatus.enrageCurrentMessage = {
                message: "The Raid Boss is acting normally.",
                duration: 0,
                color: "#ff0000"
            }
        }

        // console.log(attackersSecondCinematicMove)

        let defenderStats = this.convertStats([40,15,15,15], raidMode, defender.pokemonId);

        defenderBonuses[0] = attackersBonuses[0][0];

        if (order === "init") {
            gamestatus.allyPokemonMaxHealth = [];
            for (let i = 0 ; i < attackers.length ; i++) {
                gamestatus.allyPokemonMaxHealth.push(Math.floor(Calculator.getEffectiveStamina(attackers[i].stats.baseStamina, attackersStats[i][3], attackersStats[i][0])));

                gamestatus.allyDamageValues.push([
                    Math.floor(getRaidDamage(
                        attackers[i],
                        defender,
                        attackersQuickMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, 1,
                        (gamestatus.enrage ? (raidMode.endsWith("supermega") ? (1/4) : (1/3)) : 1)*(advEffects === "blade" ? Calculator.BladeBoost(raidMode, useDefaultRaidSettings) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersQuickMove[i].type, useDefaultRaidSettings)
                    )),
                    Math.floor(getRaidDamage(
                        attackers[i],
                        defender,
                        attackersCinematicMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, 1,
                        (gamestatus.enrage ? (raidMode.endsWith("supermega") ? (1/4) : (1/3)) : 1)*(advEffects === "blade" ? Calculator.BladeBoost(raidMode, useDefaultRaidSettings) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersCinematicMove[i].type, useDefaultRaidSettings)
                    )),
                    attackersSecondCinematicMove[i] != null ?
                    Math.floor(getRaidDamage(
                        attackers[i],
                        defender,
                        attackersSecondCinematicMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, 1,
                        (gamestatus.enrage ? (raidMode.endsWith("supermega") ? (1/4) : (1/3)) : 1)*(advEffects === "blade" ? Calculator.BladeBoost(raidMode, useDefaultRaidSettings) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersSecondCinematicMove[i].type, useDefaultRaidSettings)
                    )) : 0
                ])

                gamestatus.allyDamageValuesEnraged.push([
                    Math.floor(getRaidDamageEnraged(
                        attackers[i],
                        defender,
                        attackersQuickMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, false,
                        (advEffects === "blade" ? Calculator.BladeBoost(raidMode, useDefaultRaidSettings) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersQuickMove[i].type, useDefaultRaidSettings), raidMode.endsWith("supermega") ? 3.0 : 2.2
                    )),
                    Math.floor(getRaidDamageEnraged(
                        attackers[i],
                        defender,
                        attackersCinematicMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, false,
                        (advEffects === "blade" ? Calculator.BladeBoost(raidMode, useDefaultRaidSettings) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersQuickMove[i].type, useDefaultRaidSettings), raidMode.endsWith("supermega") ? 3.0 : 2.2
                    )),
                    attackersSecondCinematicMove[i] != null ?
                    Math.floor(getRaidDamageEnraged(
                        attackers[i],
                        defender,
                        attackersSecondCinematicMove[i],
                        types,
                        attackersStats[i],
                        defenderStats,
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        defenderBonuses,
                        raidMode, false,
                        (advEffects === "blade" ? Calculator.BladeBoost(raidMode, useDefaultRaidSettings) : (advEffects === "dynamic" && this.IsMega(defender.pokemonId) ? Calculator.DynamicBoost(raidMode) : 1)) * this.MegaBoostToApply(attackers, 1, types, i, attackersQuickMove[i].type, useDefaultRaidSettings), raidMode.endsWith("supermega") ? 3.0 : 2.2
                    )) : 0
                ])

                gamestatus.enemyDamageValues.push([
                    Math.floor(getRaidDamage(
                        defender,
                        attackers[i],
                        defenderQuickMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        [weather, this.isShadow(defender.pokemonId), false, 0],
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        1,
                        (gamestatus.enrage ? 1.8 : 1) * (1 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode, useDefaultRaidSettings) : 1))
                    )),
                    Math.floor(getRaidDamage(
                        defender,
                        attackers[i],
                        defenderCinematicMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        [weather, this.isShadow(defender.pokemonId), false, 0],
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        1,
                        (gamestatus.enrage ? 1.8 : 1) * (1 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode, useDefaultRaidSettings) : 1))
                    ))
                ])

                gamestatus.enemyDamageValuesReduced.push([
                    Math.floor(getRaidDamage(
                        defender,
                        attackers[i],
                        defenderQuickMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        [weather, this.isShadow(defender.pokemonId), false, 0],
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        1,
                        (0.25 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode, useDefaultRaidSettings) : 1))
                    )),
                    Math.floor(getRaidDamage(
                        defender,
                        attackers[i],
                        defenderCinematicMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        [weather, this.isShadow(defender.pokemonId), false, 0],
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        1,
                        (0.25 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode, useDefaultRaidSettings) : 1))
                    ))
                ])

                gamestatus.enemyDamageValuesEnraged.push([
                    Math.floor(getRaidDamageEnraged(
                        defender,
                        attackers[i],
                        defenderQuickMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        [weather, this.isShadow(defender.pokemonId), false, 0],
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        true,
                        ((advEffects === "bash" ? 1/Calculator.BashBoost(raidMode, useDefaultRaidSettings) : 1))
                    )),
                    Math.floor(getRaidDamageEnraged(
                        defender,
                        attackers[i],
                        defenderCinematicMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        [weather, this.isShadow(defender.pokemonId), false, 0],
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        true,
                        ((advEffects === "bash" ? 1/Calculator.BashBoost(raidMode, useDefaultRaidSettings) : 1))
                    ))
                ])

                gamestatus.enemyDamageValuesEnragedReduced.push([
                    Math.floor(getRaidDamageEnraged(
                        defender,
                        attackers[i],
                        defenderQuickMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        [weather, this.isShadow(defender.pokemonId), false, 0],
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        true,
                        (0.25 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode, useDefaultRaidSettings) : 1))
                    )),
                    Math.floor(getRaidDamageEnraged(
                        defender,
                        attackers[i],
                        defenderCinematicMove,
                        types,
                        defenderStats,
                        attackersStats[i],
                        [weather, this.isShadow(defender.pokemonId), false, 0],
                        [weather, this.isShadow(attackers[i].pokemonId), false, 0],
                        "normal",
                        true,
                        (0.25 * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode, useDefaultRaidSettings) : 1))
                    ))
                ])

            }
            gamestatus.enemyPokemonMaxHealth = Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defender.stats.raidCP, defender.stats.raidBossCP, raidMode);
            //console.log(gamestatus.enemyPokemonMaxHealth);
        }

        let defenderHealth = Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defender.stats.raidCP, defender.stats.raidBossCP, raidMode);
        let landedmove: "c" | "f" | "d" | "r" | "c2" | null = null;
        let landedMoveIndex: number | null = null;
        if (gamestatus.nextEnergyGainTurn && gamestatus.timer >= gamestatus.nextEnergyGainTurn) {
            gamestatus.nextEnergyGainTurn = null;
            gamestatus.allyEnergy[gamestatus.activeAllyIndex] += gamestatus.nextEnergyGainAmount || 0;
            gamestatus.nextEnergyGainAmount = 0;
            if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
            }
        }

        if (order === "relobby" && (gamestatus.timer < 1 || gamestatus.simulationLog.length === 0)) {
            return {...gamestatus} as RaidStatus;
        }

        gamestatus.chargedMoveEnd = false;
        gamestatus.lastAllyDamageDone = 0;

        // ally can cast a move
        if (gamestatus.allyCooldown == 0 || order === "relobby") {
            switch (order) {
                case "init":
                    //console.log(gamestatus);
                    return {...gamestatus} as RaidStatus;
                case "rt-fast":
                    gamestatus.allyActiveMove = {move: attackersQuickMove[gamestatus.activeAllyIndex], isCharged: false};
                    gamestatus.allyCooldown = Math.ceil(attackersQuickMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                    gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;

                    if (!enableEnergyResolveBug) {
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersQuickMove[gamestatus.activeAllyIndex].energyDelta;
                        if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                            gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
                        }
                    } else {
                        gamestatus.nextEnergyGainTurn = gamestatus.timer + 0.5;
                        gamestatus.nextEnergyGainAmount = attackersQuickMove[gamestatus.activeAllyIndex].energyDelta;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Using " + PoGoAPI.formatMoveName(attackersQuickMove[gamestatus.activeAllyIndex].moveId),
                        damage: 0,
                        duration: gamestatus.allyCooldown,
                        color: "#575757"
                    };
                    return {...gamestatus} as RaidStatus;
                case "rt-charged":
                    if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) {
                        gamestatus.allyActiveMove = {move: attackersCinematicMove[gamestatus.activeAllyIndex], isCharged: true, isSecondCharged: false};
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta;
                        gamestatus.allyCooldown = Math.ceil(attackersCinematicMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                        gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;
                    }
                    return {...gamestatus} as RaidStatus;
                case "rt-charged2":
                    if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersSecondCinematicMove[gamestatus.activeAllyIndex].energyDelta) {
                        gamestatus.allyActiveMove = {move: attackersSecondCinematicMove[gamestatus.activeAllyIndex], isCharged: true, isSecondCharged: true};
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersSecondCinematicMove[gamestatus.activeAllyIndex].energyDelta;
                        gamestatus.allyCooldown = Math.ceil(attackersSecondCinematicMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                        gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;
                    }
                    return {...gamestatus} as RaidStatus;
                case "rt-dodge":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = 1;

                    if (gamestatus.allyDodgeTurn == 0 && gamestatus.targetDodgeWindow == true) {
                        gamestatus.allyDodgeTurn = gamestatus.timer;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Dodged",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    };
                    if (gamestatus.hasDodged != true) {
                        if (gamestatus.allyDodgeTurn >= gamestatus.dodgeWindowStart && gamestatus.allyDodgeTurn <= (gamestatus.dodgeWindowEnd)) {
                            gamestatus.damageReduction = 0.25;
                            gamestatus.hasDodged = true;
                        } else {
                            gamestatus.damageReduction = 1;
                        }
                    }
                    
                    return {...gamestatus} as RaidStatus;
                // Fast Move
                case "fast":
                    gamestatus.allyActiveMove = {move: attackersQuickMove[gamestatus.activeAllyIndex], isCharged: false};
                    gamestatus.allyCooldown = Math.ceil(attackersQuickMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                    gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;

                    if (!enableEnergyResolveBug) {
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersQuickMove[gamestatus.activeAllyIndex].energyDelta;
                        if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                            gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
                        }
                    } else {
                        // Energy resolve bug: you get the energy one turn later.
                        gamestatus.nextEnergyGainTurn = gamestatus.timer + 0.5;
                        gamestatus.nextEnergyGainAmount = attackersQuickMove[gamestatus.activeAllyIndex].energyDelta;
                    }

                    //console.log(gamestatus.allyCooldown);
                    break;

                // Charged Move
                case "charged":
                    if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) {
                        gamestatus.allyActiveMove = {move: attackersCinematicMove[gamestatus.activeAllyIndex], isCharged: true, isSecondCharged: false};
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta;
                        gamestatus.allyCooldown = Math.ceil(attackersCinematicMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                        gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;
                    } else {
                        gamestatus.allyCurrentMessage = {
                            message: "No move cast",
                            damage: 0,
                            duration: 0,
                            color: "#a2fa85"
                        }
                    }
                    break;

                // Charged Move
                case "charged2":
                    if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersSecondCinematicMove[gamestatus.activeAllyIndex].energyDelta) {
                        gamestatus.allyActiveMove = {move: attackersSecondCinematicMove[gamestatus.activeAllyIndex], isCharged: true, isSecondCharged: true};
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersSecondCinematicMove[gamestatus.activeAllyIndex].energyDelta;
                        gamestatus.allyCooldown = Math.ceil(attackersSecondCinematicMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                        gamestatus.lastHitTime = gamestatus.timer + gamestatus.allyCooldown;
                    } else {
                        gamestatus.allyCurrentMessage = {
                            message: "No move cast",
                            damage: 0,
                            duration: 0,
                            color: "#a2fa85"
                        }
                    }
                    break;

                // Dodge to the right
                case "dodge":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = 1;

                    if (gamestatus.allyDodgeTurn == 0 && gamestatus.targetDodgeWindow == true) {
                        gamestatus.allyDodgeTurn = gamestatus.timer;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Dodged",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    if (gamestatus.hasDodged != true) {
                        if (gamestatus.allyDodgeTurn >= gamestatus.dodgeWindowStart && gamestatus.allyDodgeTurn <= (gamestatus.dodgeWindowEnd+1)) {
                            gamestatus.damageReduction = 0.25;
                            gamestatus.hasDodged = true;
                        } else {
                            gamestatus.damageReduction = 1;
                        }
                    }

                    landedmove = "d";
                    landedMoveIndex = gamestatus.activeAllyIndex;

                    break;


                // Switch to pokémon slot 0
                case "switch0":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = !useDefaultRaidSettings && localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                    if (gamestatus.activeAllyIndex != 0 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[0] < gamestatus.allyPokemonMaxHealth[0]) {
                        gamestatus.activeAllyIndex = 0;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    return {...gamestatus} as RaidStatus;


                // Switch to pokémon slot 1
                case "switch1":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = !useDefaultRaidSettings && localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                    if (gamestatus.activeAllyIndex != 1 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[1] < gamestatus.allyPokemonMaxHealth[1]) {
                        gamestatus.activeAllyIndex = 1;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    return {...gamestatus} as RaidStatus;


                // Switch to pokémon slot 2
                case "switch2":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = !useDefaultRaidSettings && localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                    if (gamestatus.activeAllyIndex != 2 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[2] < gamestatus.allyPokemonMaxHealth[2]) {
                        gamestatus.activeAllyIndex = 2;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    return {...gamestatus} as RaidStatus;


                case "switch3":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = !useDefaultRaidSettings && localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                        if (gamestatus.activeAllyIndex != 3 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[3] < gamestatus.allyPokemonMaxHealth[3]) {
                            gamestatus.activeAllyIndex = 3;
                        }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    return {...gamestatus} as RaidStatus;

                case "switch4":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = !useDefaultRaidSettings && localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                        if (gamestatus.activeAllyIndex != 4 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[4] < gamestatus.allyPokemonMaxHealth[4]) {
                            gamestatus.activeAllyIndex = 4;
                        }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    return {...gamestatus} as RaidStatus;


                case "switch5":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = !useDefaultRaidSettings && localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    gamestatus.chargedMoveCooldown = (gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -attackersCinematicMove[gamestatus.activeAllyIndex].energyDelta) ? 0 : 1;
                        if (gamestatus.activeAllyIndex != 5 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[5] < gamestatus.allyPokemonMaxHealth[5]) {
                            gamestatus.activeAllyIndex = 5;
                        }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    return {...gamestatus} as RaidStatus;

                case "relobby":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = gamestatus.relobbyTimer;
                    gamestatus.chargedMoveCooldown = 0;
                    gamestatus.activeAllyIndex = attackers.length > 1 ? enableSubstitute ? 1 : 0 : 0;
                    gamestatus.allyEnergy = Array(attackers.length).fill(0);
                    gamestatus.allyPokemonDamage = Array(attackers.length).fill(0);
                    gamestatus.allyCurrentMessage = {
                        message: "Relobbying...",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    gamestatus.isRelobby = 1;

                    const lastLogEntry = gamestatus.simulationLog[gamestatus.simulationLog.length - 1];
                    if (lastLogEntry?.landedMove) {
                        lastLogEntry.landedMove += "r";
                    }

                    gamestatus.relobbyWasPerformed = true;

                    return {...gamestatus} as RaidStatus;

            }
        }
        if (gamestatus.chargedMoveCooldown > 0) {
            gamestatus.chargedMoveCooldown -= 0.5;
            if (gamestatus.chargedMoveCooldown < 0) {
                gamestatus.chargedMoveCooldown = 0;
            }
        }
        if (gamestatus.allyCooldown > 0) {
            gamestatus.allyCooldown -= 0.5;
            gamestatus.frozenTime = gamestatus.frozenTime > 0 ? gamestatus.frozenTime - 0.5 : 0;

            if (gamestatus.allyCooldown <= 0) {
                gamestatus.allyCooldown = 0;

                if (gamestatus.isRelobby === 1) {
                    gamestatus.isRelobby = 0;

                    gamestatus.allyCooldown = !gamestatus.enemyPrepPhase ?
                    ((useDefaultRaidSettings || localStorage.getItem("freezeRejoin") === "true") ? (gamestatus.dodgeWindowEnd - gamestatus.timer) : 0 ) : 0;
                    gamestatus.frozenTime = gamestatus.allyCooldown;
                }

                if (gamestatus.allyActiveMove != null) {
                    // ally deals damage
                    const damageIndex = !gamestatus.allyActiveMove.isCharged ? 0 : gamestatus.allyActiveMove.isSecondCharged ? 2 : 1;
                    const projectedDamage = gamestatus.enrage
                        ? gamestatus.allyDamageValuesEnraged[gamestatus.activeAllyIndex][damageIndex]
                        : gamestatus.allyDamageValues[gamestatus.activeAllyIndex][damageIndex];

                    gamestatus.allyTDO[gamestatus.activeAllyIndex] += projectedDamage;
                    gamestatus.chargedMoveEnd = gamestatus.allyActiveMove.isCharged ? true : false;

                    gamestatus.lastAllyDamageDone = projectedDamage;

                    gamestatus.enemyPokemonDamage += (gamestatus.timer >= this.getRaidTime(raidMode) ? 0 : projectedDamage);

                    gamestatus.enemyEnergy += Math.ceil(projectedDamage / 2);
                    if (gamestatus.enemyEnergy > 100) {
                        gamestatus.enemyEnergy = 100;
                    }

                    landedmove = !gamestatus.allyActiveMove.isCharged ? "f" : gamestatus.allyActiveMove.isSecondCharged ? "c2" : "c";
                    landedMoveIndex = gamestatus.activeAllyIndex;

                    if (raidMode.endsWith("shadow") || raidMode.endsWith("supermega")) {
                        const remainingHealthPercentage = (gamestatus.enemyPokemonMaxHealth - gamestatus.enemyPokemonDamage) / gamestatus.enemyPokemonMaxHealth;
                        if ((remainingHealthPercentage <= (raidMode.endsWith("supermega") ? 0.8 : 0.6)) && !gamestatus.isSubdued && !gamestatus.enrage) {
                            gamestatus.enrage = true;
                            gamestatus.enrageCurrentMessage = {
                                message: "The Raid Boss enrages!",
                                duration: 0,
                                color: "#ff0000"
                            }
                        } if (raidMode.endsWith("shadow") && remainingHealthPercentage <= 0.15 && gamestatus.enrage) {
                            gamestatus.enrage = false;
                            gamestatus.isSubdued = true;
                            gamestatus.enrageCurrentMessage = {
                                message: "The Raid Boss subdued.",
                                duration: 0,
                                color: "#a2fa85"
                            }
                        }
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Your Pokémon used " + PoGoAPI.formatMoveName(gamestatus.allyActiveMove.move.moveId) + " for " + projectedDamage + " damage!",
                        damage: projectedDamage,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    gamestatus.allyActiveMove = null;
                }
            }
            else {
                if (gamestatus.isRelobby === 1) {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Relobbying...",
                        damage: 0,
                        color: "#575757"
                    };
                } else if (gamestatus.allyActiveMove != null) {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Using " + PoGoAPI.formatMoveName(gamestatus.allyActiveMove.move.moveId),
                        damage: 0,
                        color: "#575757"
                    };
                } else if (gamestatus.allyDodgeTurn > 0) {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Dodging...",
                        damage: 0,
                        color: "#575757"
                    };
                } else {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Swapping...",
                        damage: 0,
                        color: "#575757"
                    };
                }
            }
        }

        this.RealTimeSimulatorEnemyTurnRaid(
            attackers,
            defender,
            attackersQuickMove,
            attackersCinematicMove,
            attackersStats,
            attackersBonuses,
            defenderQuickMove,
            defenderCinematicMove,
            defenderBonuses,
            raidMode,
            weather,
            advEffects,
            gamestatus,
            types,
            allMoves,
            order === "tick"
        );

        gamestatus.timer += 0.5;
        gamestatus.allyActiveTurns[gamestatus.activeAllyIndex] += gamestatus.isRelobby === 0 ? (gamestatus.frozenTime > 0 ? 0 : 0.5) : 0;

        if (gamestatus.timer >= (gamestatus.lastHitTime > PoGoAPI.getRaidTime(raidMode) ? gamestatus.lastHitTime : PoGoAPI.getRaidTime(raidMode))) {
            gamestatus.globalCurrentMessage = {
                message: "Timeout reached.",
                duration: 0,
                color: "#fa8585"
            }
            gamestatus.timeout = true;
        }

        if (gamestatus.enemyPokemonDamage >= defenderHealth) {
            gamestatus.globalCurrentMessage = {
                message: "The Raid Boss has been defeated!",
                duration: 0,
                color: "#a2fa85"
            }
        }

        gamestatus.simulationLog.push({
            turn: gamestatus.timer,
            activeAllyIndex: gamestatus.activeAllyIndex,
            currentDPS: gamestatus.allyTDO.reduce((a, b) => a + b, 0) / gamestatus.timer,
            isRelobbying: gamestatus.isRelobby === 1,
            allyHP: gamestatus.allyPokemonMaxHealth[gamestatus.activeAllyIndex] - gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] + "/" + gamestatus.allyPokemonMaxHealth[gamestatus.activeAllyIndex],
            allyEnergy: gamestatus.allyEnergy[gamestatus.activeAllyIndex] + "/100",
            enemyHP: gamestatus.enemyPokemonMaxHealth - gamestatus.enemyPokemonDamage + "/" + gamestatus.enemyPokemonMaxHealth,
            hasUsedChargedMove: gamestatus.chargedMoveEnd,
            allyMessage: gamestatus.allyCurrentMessage?.message || null,
            enemyMessage: gamestatus.enemyCurrentMessage?.message || null,
            currentEnemySelectedType: gamestatus.enemyActiveMove?.move.type || null,
            landedMove: landedmove,
            landedMoveIndex,
            receivedDodgedDamage: gamestatus.enemyAttackWasDodged,
            lastDamageReceivedFromEnemy: gamestatus.lastEnemyDamageReceived,
            lastDamageDoneToEnemy: gamestatus.lastAllyDamageDone,
        });


        const next = {...gamestatus} as RaidStatus;

        //console.log(next);
        return next;
    }

    static RealTimeSimulatorEnemyTurnRaid(
        attackers: any[],
        defender: any,
        attackersQuickMove: any[],
        attackersCinematicMove: any[],
        attackersStats: any[][],
        attackersBonuses: any[][],
        defenderQuickAttack: any,
        defenderCinematicAttack: any,
        defenderBonuses: any[],
        raidMode: string,
        weather: string = "EXTREME",
        advEffects: string = "none",
        gamestatus: RaidStatus,
        types: any = null,
        allMoves: any = null,
        deferDamageForRealTime = false,
    ) {
        let defenderStats = this.convertStats([40,15,15,15], raidMode, defender.pokemonId);

        gamestatus.enemyAttackWasDodged = false;
        gamestatus.lastEnemyDamageReceived = 0;

        // enemy can cast a move
        if (gamestatus.enemyCooldown == 0 && !gamestatus.enemyMovePendingHit) {
            if (gamestatus.enemyActiveMove == null) {
                // Choose move
                gamestatus.dodgeWindowStart = gamestatus.timer;
                gamestatus.enemyPrepPhase = true;
                gamestatus.enemyMoveHitIn = null;
                gamestatus.enemyMoveHasHit = false;
                gamestatus.enemyMoveHitAt = null;
                gamestatus.enemyMoveHitAtRealTime = 0;
                gamestatus.enemyMovePendingHit = false;
                const cooldowns = this.raidMoveCooldown(raidMode);
                if (gamestatus.enemyEnergy >= -defenderCinematicAttack.energyDelta && this.nextRandom(gamestatus, 0) < gamestatus.chargedMoveChance) {
                    gamestatus.enemyActiveMove = {move: defenderCinematicAttack, isCharged: true};
                    if (gamestatus.timer != 0) {
                        if (gamestatus.enemyAttackAmount == 1) {
                            // The cooldown of the second move of the boss is a random value of original values, minus the fast attack duration, and minimum of 0.5s.
                            gamestatus.enemyCooldown = Math.max(0.5, cooldowns[Math.floor(this.nextRandom(gamestatus, 1)*cooldowns.length)] - (defenderQuickAttack.durationMs / 1000));
                        } else {
                            gamestatus.enemyCooldown = gamestatus.prevWasCharged ? (defenderCinematicAttack.durationMs <= 2000 ? (Math.floor(this.nextRandom(gamestatus, 2)*2))*0.5+0.5 : 0.5) : cooldowns[Math.floor(this.nextRandom(gamestatus, 1)*cooldowns.length)];
                        }
                    } else {
                        gamestatus.enemyCooldown = 0.5;
                    }                    
                    gamestatus.enemyMoveHitAtRealTime = PoGoAPI.getTimeSeconds() + gamestatus.enemyCooldown + Math.ceil((gamestatus.enemyActiveMove.move.durationMs) * 2 / 1000) / 2;
                } else {
                    gamestatus.enemyActiveMove = {move: defenderQuickAttack, isCharged: false};
                    if (gamestatus.timer != 0) {
                        if (gamestatus.enemyAttackAmount == 1) {
                            // The cooldown of the second move of the boss is a random value of original values, minus the fast attack duration, and minimum of 0.5s.
                            gamestatus.enemyCooldown = Math.max(0.5, cooldowns[Math.floor(this.nextRandom(gamestatus, 1)*cooldowns.length)] - (defenderQuickAttack.durationMs / 1000));
                        } else {
                            gamestatus.enemyCooldown = gamestatus.prevWasCharged ? (defenderCinematicAttack.durationMs <= 2000 ? (Math.floor(this.nextRandom(gamestatus, 2)*2))*0.5+0.5 : 0.5) : cooldowns[Math.floor(this.nextRandom(gamestatus, 1)*cooldowns.length)];
                        }
                    } else {
                        gamestatus.enemyCooldown = 0.5;
                    }
                    gamestatus.enemyMoveHitAtRealTime = PoGoAPI.getTimeSeconds() + gamestatus.enemyCooldown + Math.ceil((gamestatus.enemyActiveMove.move.durationMs) * 2 / 1000) / 2;
                }

                gamestatus.targetDodgeWindow = true;
                gamestatus.allyDodgeTurn = 0;
                gamestatus.enemyCurrentMessage = {
                    duration: gamestatus.enemyCooldown,
                    message: "Move being prepared...",
                    damage: 0,
                    color: "#575757"
                }
                gamestatus.dodgeWindowEnd = gamestatus.timer + gamestatus.enemyCooldown + Math.ceil((gamestatus.enemyActiveMove.move.durationMs) * 2 / 1000) / 2;
            } else {
                // Enemy starts to cast move
                gamestatus.enemyCooldown = Math.ceil((gamestatus.enemyActiveMove.move.durationMs) * 2 / 1000) / 2;
                gamestatus.enemyMoveHitIn = gamestatus.enemyCooldown;
                gamestatus.enemyMoveHasHit = false;
                gamestatus.enemyMoveHitAt = gamestatus.timer + Math.max(0, gamestatus.enemyCooldown - 0.5);
                //console.log("Enemy move will hit in " + gamestatus.enemyMoveHitIn + " seconds at " + gamestatus.enemyMoveHitAt + " (real time: " + gamestatus.enemyMoveHitAtRealTime + ")");
            }
        }
        if (gamestatus.enemyCooldown > 0) {
            gamestatus.enemyCooldown -= 0.5;
            if (gamestatus.enemyCooldown <= 0) {
                gamestatus.enemyCooldown = 0;
                if (gamestatus.enemyPrepPhase === true) {
                    gamestatus.enemyPrepPhase = false;
                    gamestatus.enemyMoveHitAtRealTime = PoGoAPI.getTimeSeconds() + gamestatus.enemyCooldown + Math.ceil((gamestatus.enemyActiveMove?.move.durationMs) * 2 / 1000) / 2;
                    if (gamestatus.enemyActiveMove?.isCharged) {
                        gamestatus.enemyEnergy += defenderCinematicAttack.energyDelta;
                    }
                }
            }
        }

        const enemyMoveIsDue = gamestatus.enemyPrepPhase === false &&
            gamestatus.enemyMoveHitAt != null &&
            (deferDamageForRealTime
                ? gamestatus.timer + 0.5 >= gamestatus.enemyMoveHitAt
                : gamestatus.timer >= gamestatus.enemyMoveHitAt) &&
            !gamestatus.enemyMoveHasHit;

        if (gamestatus.enemyMovePendingHit || enemyMoveIsDue) {
            if (
                deferDamageForRealTime &&
                !gamestatus.enemyMovePendingHit &&
                (gamestatus.enemyMoveHitIn ?? 0) > 0.5
            ) {
                gamestatus.enemyMovePendingHit = true;
                gamestatus.enemyMoveHasHit = true;
                gamestatus.enemyMoveHitIn = null;
                gamestatus.enemyMoveHitAt = null;
                return;
            }

            gamestatus.enemyMovePendingHit = false;
            gamestatus.enemyMoveHitIn = null;
            gamestatus.enemyMoveHitAt = null;
            gamestatus.enemyMoveHasHit = true;
                    // Enemy deals damage
                    //console.log(attackers[gamestatus.activeAllyIndex].pokemonId + " is " + (this.isShadow(attackers[gamestatus.activeAllyIndex].pokemonId) ? "a shadow Pokémon" : "not a shadow Pokémon"));
                    let projectedDamage = gamestatus.damageReduction == 1 ?
                        gamestatus.enrage ? gamestatus.enemyDamageValuesEnraged[gamestatus.activeAllyIndex][gamestatus.enemyActiveMove?.isCharged ? 1 : 0] : gamestatus.enemyDamageValues[gamestatus.activeAllyIndex][gamestatus.enemyActiveMove?.isCharged ? 1 : 0] :
                        gamestatus.enrage ? gamestatus.enemyDamageValuesEnragedReduced[gamestatus.activeAllyIndex][gamestatus.enemyActiveMove?.isCharged ? 1 : 0] : gamestatus.enemyDamageValuesReduced[gamestatus.activeAllyIndex][gamestatus.enemyActiveMove?.isCharged ? 1 : 0];
                    let proDamageReal = projectedDamage;

                    gamestatus.lastEnemyDamageReceived = projectedDamage;
                    gamestatus.enemyAttackWasDodged = gamestatus.damageReduction < 1;
                    gamestatus.enemyAttackAmount = gamestatus.enemyAttackAmount + 1;

                    gamestatus.allyDodgeTurn = 0;
                    if (!gamestatus.enemyActiveMove?.isCharged) {
                        gamestatus.enemyEnergy += gamestatus.enemyActiveMove?.move.energyDelta || 0;
                        if (gamestatus.enemyEnergy > 100) {
                            gamestatus.enemyEnergy = 100;
                        }
                    }

                    if (!gamestatus.isRelobby) {
                        gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] += proDamageReal;
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += Math.ceil(proDamageReal / 2);
                        if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                            gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
                        }
                    }

                    gamestatus.hasDodged = false;

                    // mon fucking dies
                    if (gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] >= gamestatus.allyPokemonMaxHealth[gamestatus.activeAllyIndex]) {
                        gamestatus.allyActiveMove = null;
                        gamestatus.nextEnergyGainTurn = null;
                        gamestatus.nextEnergyGainAmount = 0;
                        gamestatus.allyCooldown = 0;
                        gamestatus.activeAllyIndex = this.getHigherIndexNotDead(gamestatus.allyPokemonMaxHealth.map((max, idx) => max - gamestatus.allyPokemonDamage[idx]));
                        if (gamestatus.activeAllyIndex === attackers.length) {
                            // all fainted
                            gamestatus.activeAllyIndex = 0;
                            gamestatus.allyActiveMove = null;
                            gamestatus.globalCurrentMessage = {
                                message: "All your Pokémon have fainted!",
                                duration: 0,
                                color: "#fa8585"
                            }
                            gamestatus.isRelobby = 2;
                        }
                    }
                    gamestatus.enemyCurrentMessage = {
                        message: "The Raid Boss uses " + PoGoAPI.formatMoveName(gamestatus.enemyActiveMove?.move.moveId) + " for " + projectedDamage + " damage!",
                        damage: projectedDamage,
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.damageReduction = 1;
                    gamestatus.prevWasCharged = !!gamestatus.enemyActiveMove?.isCharged;
                    gamestatus.enemyActiveMove = null;
                    gamestatus.enemyPrepPhase = true;
                }

        if (gamestatus.enemyActiveMove != null && !gamestatus.enemyPrepPhase) {
            gamestatus.enemyCurrentMessage = {
                duration: gamestatus.enemyMoveHitIn ?? gamestatus.enemyCooldown,
                message: "The Raid Boss prepares " + PoGoAPI.formatMoveName(gamestatus.enemyActiveMove.move.moveId) + "!",
                damage: 0,
                color: "#575757"
            }
        }
    }


    static isShadow(pokemonId: string) {
        return pokemonId.endsWith("_SHADOW_FORM") || pokemonId.endsWith("_S_FORM");
    }

    static TurnBasedSimulatorAllyTurn(
        attackers: any[], 
        defender: any, 
        attackersQuickMove: any[], 
        attackersCinematicMove: any[],
        defenderTargetAttack: any, 
        defenderLargeAttack: any,
        attackersStats: any[][], 
        raidMode: any, 
        attackerMaxMoves: any[][],
        shroom: string = "false",
        weather: string = "EXTREME",
        helperBonus: number = 0,
        advEffects: string = "none",
        customBossHP: number = 1,
        customBossCPM: number = 1,
        customBossAtkMult: number = 1,
        customEnergyGainMult: number = 1,
        order: string,
        gamestatus: GameStatus | null,
        types: any,
        allMoves: any,
        attackersSecondCinematicMove: any[] = []
    ) {
        //console.log(attackerMaxMoves)
        // Setup gamestatus if first turn
        if (!gamestatus || order === "init") {
            gamestatus = new GameStatus();
            gamestatus.globalCurrentMessage = {
                message: "Battle started!",
                duration: 0,
                color: "#ffffff"
            }
            gamestatus.allyCurrentMessage = {
                message: "Battle started!",
                damage: 0,
                duration: 0,
                color: "#ffffff"
            }
            gamestatus.enemyCurrentMessage = {
                message: "Battle started!",
                damage: 0,
                duration: 0,
                color: "#ffffff"
            }
            
            gamestatus.enrageCurrentMessage = {
                message: "The Max Battle Boss is acting normally.",
                duration: 0,
                color: "#ff0000"
            }
        }

        if (gamestatus.allyPokemonMaxHealth.length === 0) {
            gamestatus.allyPokemonMaxHealth = [];
            for (let i = 0 ; i < attackers.length ; i++) {
                gamestatus.allyPokemonMaxHealth.push(Math.floor(Calculator.getEffectiveStamina(attackers[i].stats.baseStamina, attackersStats[i][3], attackersStats[i][0])));
                if (attackers[i].pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM" && attackerMaxMoves[i][1] > 0) {
                    gamestatus.allyPokemonShields[i] += 20 * attackerMaxMoves[i][1];
                    gamestatus.allyPokemonMaxShields[i] += 20 * attackerMaxMoves[i][1];
                }
                gamestatus.allyPokemonMaxShields[i] += 3 * 20 * (attackerMaxMoves[i][1] + (advEffects === "cannon" && (attackers[i].pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" && attackers[i].pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM") ? 1 : 0)); 
            }
            gamestatus.enemyPokemonMaxHealth = (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? customBossHP : Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defender.stats.raidCP, defender.stats.raidBossCP, raidMode, defender.pokemonId, this.hasDoubleWeaknesses(defender.type, defender.type2, types));
        }
        
        let defenderStats = this.convertStats([40,15,15,15], raidMode, defender.pokemonId);
        
        const isCustomDmax = raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax";


        let hasWeakness = this.hasDoubleWeaknesses(defender.type, defender.type2, types);
        let defenderHealth = raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax" ? customBossHP : Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defender.stats.raidCP, defender.stats.raidBossCP, raidMode, defender.pokemonId, hasWeakness);

        if (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") {
            defenderStats[0] = customBossCPM;
        }

        // ally can cast a move
        if (gamestatus.allyCooldown == 0) {
            switch (order) {
                case "init":
                    return {...gamestatus} as GameStatus;
                // Fast Move
                case "fast":
                    gamestatus.allyActiveMove = {move: attackersQuickMove[gamestatus.activeAllyIndex], isCharged: false};    
                    gamestatus.allyCooldown = Math.ceil(attackersQuickMove[gamestatus.activeAllyIndex].durationMs * 2 / 1000) / 2;
                    //console.log(gamestatus.allyCooldown);
                    break;

                // Charged Move
                case "charged":
                case "charged2": {
                    const selectedChargedMove = order === "charged2"
                        ? attackersSecondCinematicMove[gamestatus.activeAllyIndex]
                        : attackersCinematicMove[gamestatus.activeAllyIndex];
                    if (selectedChargedMove && gamestatus.allyEnergy[gamestatus.activeAllyIndex] >= -selectedChargedMove.energyDelta) {
                        gamestatus.allyActiveMove = {move: selectedChargedMove, isCharged: true};
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += selectedChargedMove.energyDelta;

                        gamestatus.allyCooldown = Math.ceil(selectedChargedMove.durationMs * 2 / 1000) / 2;
                    } else {
                        gamestatus.allyCurrentMessage = {
                            message: "No move cast",
                            damage: 0,
                            duration: 0,
                            color: "#a2fa85"
                        }
                    }
                    break;
                }
                
                // Dodge to the right
                case "dodgeright":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = 1;
                    gamestatus.allyDodgeDirection = "right";

                    if (gamestatus.enemyActiveMove?.isTarget && gamestatus.allyDodgeTurn == 0 && gamestatus.targetDodgeWindow == true) {
                        gamestatus.allyDodgeTurn = gamestatus.timer;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Dodged to the right",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    break;
                
                // Dodge to the left
                case "dodgeleft":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = 1;
                    gamestatus.allyDodgeDirection = "left";
                    
                    if (gamestatus.enemyActiveMove?.isTarget && gamestatus.allyDodgeTurn == 0 && gamestatus.targetDodgeWindow == true) {
                        gamestatus.allyDodgeTurn = gamestatus.timer;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Dodged to the left",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    break;
                
                // Switch to pokémon slot 0
                case "switch0":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = (gamestatus.maxPhaseCounter == 4) ? 0 : localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5
                    
                    if (gamestatus.maxPhaseCounter == 4) {
                        gamestatus.maxPhaseCounter = 3;
                        if (gamestatus.activeAllyIndex == 0) {
                            gamestatus.timer = gamestatus.timer + 4;
                        }
                    }
                    
                    if (gamestatus.activeAllyIndex != 0 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[0] < gamestatus.allyPokemonMaxHealth[0]) {
                        gamestatus.activeAllyIndex = 0;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 0)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }

                    
                    return {...gamestatus} as GameStatus;

                // Switch to pokémon slot 1
                case "switch1":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = (gamestatus.maxPhaseCounter == 4) ? 0 : localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    
                    if (gamestatus.maxPhaseCounter == 4) {
                        gamestatus.maxPhaseCounter = 3;
                        if (gamestatus.activeAllyIndex == 1) {
                            gamestatus.timer = gamestatus.timer + 4;
                        }
                    }
                    
                    if (gamestatus.activeAllyIndex != 1 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[1] < gamestatus.allyPokemonMaxHealth[1]) {
                        gamestatus.activeAllyIndex = 1;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 1)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    
                    return {...gamestatus} as GameStatus;
                
                // Switch to pokémon slot 2
                case "switch2":
                    gamestatus.allyActiveMove = null;
                    gamestatus.allyCooldown = (gamestatus.maxPhaseCounter == 4) ? 0 : localStorage.getItem("slowerSwaps") === "true" ? 1 : 0.5;
                    

                    if (gamestatus.maxPhaseCounter == 4) {
                        gamestatus.maxPhaseCounter = 3;
                        if (gamestatus.activeAllyIndex == 2) {
                            gamestatus.timer = gamestatus.timer + 4;
                        }
                    }
                    
                    if (gamestatus.activeAllyIndex != 2 && gamestatus.allyPokemonMaxHealth && gamestatus.allyPokemonDamage[2] < gamestatus.allyPokemonMaxHealth[2]) {
                        gamestatus.activeAllyIndex = 2;
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Switched Pokémon (slot 2)",
                        damage: 0,
                        duration: 0,
                        color: "#a2fa85"
                    } 
                    
                    return {...gamestatus} as GameStatus;
                
                // Cast Dynamax Move - Attack
                case "maxattack":
                    
                    if (attackerMaxMoves[gamestatus.activeAllyIndex][0] > 0 && gamestatus.maxPhaseCounter >= 1) {
                        gamestatus.allyActiveMove = {move: this.getDynamaxAttack(attackers[gamestatus.activeAllyIndex].pokemonId, attackersQuickMove[gamestatus.activeAllyIndex].type, allMoves, attackerMaxMoves[gamestatus.activeAllyIndex][0], attackersQuickMove[gamestatus.activeAllyIndex]), isCharged: false};
                        gamestatus.allyCooldown = 0;
                        
                        // Cannon fix
                        if (advEffects === "cannon" && (attackers[gamestatus.activeAllyIndex].pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" && attackers[gamestatus.activeAllyIndex].pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                            gamestatus.allyActiveMove.move.power = gamestatus.allyActiveMove.move.power + (attackerMaxMoves[gamestatus.activeAllyIndex][0] === 3 ? 100 : 50);
                        }

                        const projectedDamage = Math.floor(this.getDamage(
                            attackers[gamestatus.activeAllyIndex], 
                            defender,
                            gamestatus.allyActiveMove.move, 
                            types, 
                            attackersStats[gamestatus.activeAllyIndex],
                            defenderStats,
                            [weather, false, false, 0],
                            [weather, false, false, 0] ,
                            raidMode, (shroom === "true" ? 2 : 1),
                            this.getDefenseMultiplier(raidMode) * this.getHelperBonusDamage(helperBonus) * (advEffects === "blade" ? Calculator.BladeBoost(raidMode) : 1)
                        ));

                        // Cannon fix
                        if (advEffects === "cannon" && (attackers[gamestatus.activeAllyIndex].pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" && attackers[gamestatus.activeAllyIndex].pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM")) {
                            gamestatus.allyActiveMove.move.power = gamestatus.allyActiveMove.move.power - (attackerMaxMoves[gamestatus.activeAllyIndex][0] === 3 ? 100 : 50);
                        }

                        gamestatus.allyCurrentMessage = {
                            message: "Your Pokémon used " + PoGoAPI.formatMoveName(gamestatus.allyActiveMove.move.moveId) + " for " + projectedDamage + " damage!",
                            damage: projectedDamage,
                            duration: 0,
                            color: "#fa8585"
                        }

                        gamestatus.enemyPokemonDamage += projectedDamage;
                        gamestatus.allyActiveMove = null;
                        gamestatus.maxPhaseCounter -= 1;
                        if (gamestatus.maxPhaseCounter==0) {
                            gamestatus.maxEnergy = 0;
                            gamestatus.timer = gamestatus.timer + 4.5;
                        }
                    }

                    if (gamestatus.enemyPokemonDamage >= defenderHealth) {
                        gamestatus.globalCurrentMessage = {
                            message: "The Max Battle Boss has been defeated!",
                            duration: 0,
                            color: "#85fa8c"
                        }
                    }

                    return {...gamestatus} as GameStatus;
                
                // Cast Dynamax Move - Barrier
                case "maxbarrier":
                    if ((attackerMaxMoves[gamestatus.activeAllyIndex][1] > 0 || advEffects === "cannon" && !(attackers[gamestatus.activeAllyIndex].pokemonId === "ZACIAN_CROWNED_SWORD_FORM" || attackers[gamestatus.activeAllyIndex].pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM")) && gamestatus.maxPhaseCounter >= 1) {
                        gamestatus.allyActiveMove = null;
                        gamestatus.allyCooldown = 0;
                        gamestatus.allyPokemonShields[gamestatus.activeAllyIndex] += (20 * (attackerMaxMoves[gamestatus.activeAllyIndex][1] + (advEffects === "cannon" && !(attackers[gamestatus.activeAllyIndex].pokemonId === "ZACIAN_CROWNED_SWORD_FORM" || attackers[gamestatus.activeAllyIndex].pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM") ? 1 : 0)));
                        if (gamestatus.allyPokemonShields[gamestatus.activeAllyIndex] > ((attackers[gamestatus.activeAllyIndex].pokemonId == "ZAMAZENTA_CROWNED_SHIELD_FORM" ? 4 : 3) * 20 * (attackerMaxMoves[gamestatus.activeAllyIndex][1] + (advEffects === "cannon" && !(attackers[gamestatus.activeAllyIndex].pokemonId === "ZACIAN_CROWNED_SWORD_FORM" || attackers[gamestatus.activeAllyIndex].pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM") ? 1 : 0)))) {
                            gamestatus.allyPokemonShields[gamestatus.activeAllyIndex] = ((attackers[gamestatus.activeAllyIndex].pokemonId == "ZAMAZENTA_CROWNED_SHIELD_FORM" ? 4 : 3) * 20 * (attackerMaxMoves[gamestatus.activeAllyIndex][1] + (advEffects === "cannon" && !(attackers[gamestatus.activeAllyIndex].pokemonId === "ZACIAN_CROWNED_SWORD_FORM" || attackers[gamestatus.activeAllyIndex].pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM") ? 1 : 0)));
                        }
                        gamestatus.maxPhaseCounter -= 1;
                        if (gamestatus.maxPhaseCounter==0) {
                            gamestatus.maxEnergy = 0;
                        }

                        if (gamestatus.maxPhaseCounter==0) {
                            gamestatus.maxEnergy = 0;
                            gamestatus.timer = gamestatus.timer + 4.5;
                        }

                        gamestatus.allyCurrentMessage = {
                            message: "Your Pokémon used Max Guard!",
                            damage: 0,
                            duration: 0,
                            color: "#fa8585"
                        }
                    }
                    
                    return {...gamestatus} as GameStatus;

                // Cast Dynamax Move - Spirit
                case "maxspirit":
                    if ((attackerMaxMoves[gamestatus.activeAllyIndex][2] > 0 || advEffects === "cannon" && !(attackers[gamestatus.activeAllyIndex].pokemonId === "ZACIAN_CROWNED_SWORD_FORM" || attackers[gamestatus.activeAllyIndex].pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM")) && gamestatus.maxPhaseCounter >= 1) {
                        gamestatus.allyActiveMove = null;
                        gamestatus.allyCooldown = 0;
                        let healPercentage = 0.08 + (0.04 * (attackerMaxMoves[gamestatus.activeAllyIndex][2] - (advEffects === "cannon" && !(attackers[gamestatus.activeAllyIndex].pokemonId === "ZACIAN_CROWNED_SWORD_FORM" || attackers[gamestatus.activeAllyIndex].pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM") ? 0 : 1)));
                        let healAmount = Math.floor(healPercentage * gamestatus.allyPokemonMaxHealth[gamestatus.activeAllyIndex]);
                        gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] -= healAmount;
                        if (gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] < 0) {
                            gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] = 0;
                        }
                        gamestatus.maxPhaseCounter -= 1;
                        if (gamestatus.maxPhaseCounter==0) {
                            gamestatus.maxEnergy = 0;
                        }

                        if (gamestatus.maxPhaseCounter==0) {
                            gamestatus.maxEnergy = 0;
                            gamestatus.timer = gamestatus.timer + 4.5;
                        }

                        gamestatus.allyCurrentMessage = {
                            message: "Your Pokémon used Max Spirit!",
                            damage: -healAmount,
                            duration: 0,
                            color: "#fa8585"
                        }
                    }
                    
                    return {...gamestatus} as GameStatus;
            }
        } 
        if (gamestatus.allyCooldown > 0) {
            gamestatus.allyCooldown -= 0.5;
            if (gamestatus.allyCooldown <= 0) {
                gamestatus.allyCooldown = 0;
                if (gamestatus.allyDodgeDirection != "none") {
                    if (gamestatus.spawnedOrb.location == gamestatus.allyDodgeDirection && gamestatus.spawnedOrb.timeLeft > 0) {
                        // collected orb
                        gamestatus.maxEnergy += this.GetMaxOrbEnergy();
                        if (gamestatus.maxEnergy >= 100) {
                            gamestatus.maxEnergy = 100;
                            gamestatus.maxPhaseCounter = 4;
                        }

                        gamestatus.globalCurrentMessage = {
                            message: "Orb collected! (+"+this.GetMaxOrbEnergy()+" Max Meter)",
                            duration: 0,
                            color: "#85d2fa"
                        }

                        gamestatus.spawnedOrb = {
                            location: "none",
                            timeLeft: 0
                        }

                    }
                    gamestatus.allyDodgeDirection = "none";
                }
                if (gamestatus.allyActiveMove != null) {
                    // ally deals damage
                    const projectedDamage = Math.floor(this.getDamage(
                        attackers[gamestatus.activeAllyIndex], 
                        defender, 
                        gamestatus.allyActiveMove.move, 
                        types, 
                        attackersStats[gamestatus.activeAllyIndex], 
                        defenderStats, 
                        [weather, false, false, 0], 
                        [weather, false, false, 0] , 
                        raidMode, (shroom === "true" ? 2 : 1), 
                        this.getDefenseMultiplier(raidMode) * this.getHelperBonusDamage(helperBonus) * (advEffects === "blade" ? Calculator.BladeBoost(raidMode) : 1)
                    ));
                    gamestatus.enemyPokemonDamage += projectedDamage;
                    gamestatus.maxEnergy += Calculator.getMaxEnergyGain(projectedDamage, defenderHealth, raidMode, defender.pokemonId, customEnergyGainMult);
                    if (gamestatus.maxEnergy >= 100) {
                        gamestatus.maxEnergy = 100;
                        gamestatus.maxPhaseCounter = 4;
                    }

                    
                    if (!gamestatus.allyActiveMove.isCharged) {
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] += attackersQuickMove[gamestatus.activeAllyIndex].energyDelta;
                        if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                            gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
                        }
                    }

                    gamestatus.allyCurrentMessage = {
                        message: "Your Pokémon used " + PoGoAPI.formatMoveName(gamestatus.allyActiveMove.move.moveId) + " for " + projectedDamage + " damage!",
                        damage: projectedDamage,
                        duration: 0,
                        color: "#a2fa85"
                    }
                    gamestatus.allyActiveMove = null;
                }
            }
            else {
                if (gamestatus.allyActiveMove != null) {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Using " + PoGoAPI.formatMoveName(gamestatus.allyActiveMove.move.moveId),
                        damage: 0,
                        color: "#575757"
                    };
                } else {
                    gamestatus.allyCurrentMessage = {
                        duration: gamestatus.allyCooldown,
                        message: "Dodging " + (gamestatus.allyDodgeDirection === "left" ? "left" : "right"),
                        damage: 0,
                        color: "#575757"
                    };
                }
            }
        }

        this.TurnBasedSimulatorEnemyTurn(
            attackers, 
            defender, 
            attackersQuickMove, 
            attackersCinematicMove, 
            attackersStats, 
            defenderLargeAttack, 
            defenderTargetAttack, 
            raidMode, 
            attackerMaxMoves,
            shroom, 
            weather, 
            helperBonus, 
            advEffects, 
            customBossHP, 
            customBossCPM,
            customBossAtkMult, 
            gamestatus, 
            types, 
            allMoves
        );
        


        gamestatus.timer += 0.5;

        if (gamestatus.spawnedOrb.timeLeft > 0) {
            gamestatus.spawnedOrb.timeLeft -= 0.5;
            if ((gamestatus.spawnedOrb.timeLeft == 0 && gamestatus.spawnedOrb.location != "none") || gamestatus.maxPhaseCounter == 4) {
                gamestatus.spawnedOrb = {
                    location: "none",
                    timeLeft: 0
                }

                gamestatus.globalCurrentMessage = {
                    message: "The orb has disappeared...",
                    duration: 0,
                    color: "#fa8585"
                }
            }
        }

        if (gamestatus.timer % 15 === 0 && gamestatus.timer > 0) {
            // Spawn orb
            const dodgeDirection = this.nextRandom(gamestatus, 10) > 0.5 ? "left" : "right";
            gamestatus.spawnedOrb = {
                location: dodgeDirection,
                timeLeft: 10
            }

            gamestatus.globalCurrentMessage = {
                message: "An orb has spawned on the " + dodgeDirection + " side!",
                duration: 10,
                color: "#85d2fa"
            }
        }

        // Custom DMAX
            if (raidMode === "raid-custom-dmax") {
                if ((gamestatus.timer >= 480)) {
                    gamestatus.globalCurrentMessage = {
                        message: "Timeout reached.",
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.timeout = true;
                }

                // Defender is getting desperate
                if (!gamestatus.enrage && (gamestatus.timer >= 270)) {
                    gamestatus.enrageCurrentMessage = {
                        message: "The Max Battle Boss is getting desperate!",
                        duration: 0,
                        color: "#fa8585"
                    }
                }

                // Defender' attacks are getting stronger
                if ((gamestatus.bossCastedMove) && (gamestatus.timer >= 300)) {
                    gamestatus.enrageCurrentMessage = {
                        message: "The Max Battle Boss' attacks are getting stronger!",
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.enrage = true;
                }
            } else if (raidMode === "raid-custom-gmax") {
                if ((gamestatus.timer >= 600)) {
                    gamestatus.globalCurrentMessage = {
                        message: "Timeout reached.",
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.timeout = true;
                }

                // Defender is getting desperate
                if (!gamestatus.enrage && (gamestatus.timer >= 190)) {
                    gamestatus.enrageCurrentMessage = {
                        message: "The Max Battle Boss is getting desperate!",
                        duration: 0,
                        color: "#fa8585"
                    }
                }

                // Defender' attacks are getting stronger
                if ((gamestatus.bossCastedMove) && (gamestatus.timer >= 220)) {
                    gamestatus.enrageCurrentMessage = {
                        message: "The Max Battle Boss' attacks are getting stronger!",
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.enrage = true;
                }
            } 
            
            else {
                if (((raidMode.endsWith("gmax") || raidMode.endsWith("standard")) && gamestatus.timer >= 600) || 
                    (raidMode == "raid-t5-dmax" && gamestatus.timer >= 400) ||
                    (raidMode.endsWith("dmax") && gamestatus.timer >= 480)) {
                    gamestatus.globalCurrentMessage = {
                        message: "Timeout reached.",
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.timeout = true;
                }

                // Defender is getting desperate
                if (!gamestatus.enrage && ((raidMode.endsWith("gmax") || raidMode.endsWith("standard")) && gamestatus.timer >= 190) || 
                    (raidMode.endsWith("dmax") && gamestatus.timer >= 270)) {
                    gamestatus.enrageCurrentMessage = {
                        message: "The Max Battle Boss is getting desperate!",
                        duration: 0,
                        color: "#fa8585"
                    }
                }

                // Defender' attacks are getting stronger
                if ((gamestatus.bossCastedMove) && ((raidMode.endsWith("gmax") || raidMode.endsWith("standard")) && gamestatus.timer >= 220) || 
                    (raidMode.endsWith("dmax") && gamestatus.timer >= 300)) {
                    gamestatus.enrageCurrentMessage = {
                        message: "The Max Battle Boss' attacks are getting stronger!",
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.enrage = true;
                } 
            }

        if (gamestatus.enemyPokemonDamage >= defenderHealth) {
            gamestatus.globalCurrentMessage = {
                message: "The Max Battle Boss has been defeated!",
                duration: 0,
                color: "#a2fa85"
            }
        }

        gamestatus.bossCastedMove = false;


        const next = {...gamestatus} as GameStatus;
        
        //console.log(next);
        return next;
    }

    static TurnBasedSimulatorEnemyTurn(
        attackers: any[], 
        defender: any, 
        attackersQuickMove: any[], 
        attackersCinematicMove: any[], 
        attackersStats: any[][], 
        defenderLargeAttack: any, 
        defenderTargetAttack: any, 
        raidMode: any, 
        attackerMaxMoves: any[],
        shroom: string = "none",
        weather: string = "EXTREME",
        helperBonus: number = 0,
        advEffects: string = "none",
        customBossHP: number = 1,
        customBossCPM: number = 1,
        customBossAtkMult: number = 1,
        gamestatus: GameStatus,
        types: any = null,
        allMoves: any = null,
    ) {        
        let defenderStats = this.convertStats([40,15,15,15], raidMode, defender.pokemonId);
        
        const isCustomDmax = raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax";

        let hasWeakness = this.hasDoubleWeaknesses(defender.type, defender.type2, types);
        let defenderHealth = isCustomDmax ? customBossHP : Calculator.getEffectiveStaminaForRaid(defender.stats.baseStamina, defender.stats.raidCP, defender.stats.raidBossCP, raidMode, defender.pokemonId, hasWeakness);

        if (isCustomDmax) {
            defenderStats[0] = customBossCPM;
        }
        
        const largeCooldown = this.getDynamaxRaidDelays(raidMode, defender.pokemonId)[0];
        const targetCooldown = this.getDynamaxRaidDelays(raidMode, defender.pokemonId)[1];

        const largeAfterCooldown = this.getDynamaxDelayAfterMove(raidMode, defender.pokemonId)[0];
        const targetAfterCooldown = this.getDynamaxDelayAfterMove(raidMode, defender.pokemonId)[1];

        if (gamestatus.maxPhaseCounter == 4) {
            gamestatus.enemyCooldown = 0;
            gamestatus.enemyActiveMove = null;
            gamestatus.enemyPrepPhase = false;
            gamestatus.damageReduction = 1;
        }

        // enemy can cast a move
        if (gamestatus.enemyCooldown == 0) {
            if (gamestatus.enemyActiveMove == null) {
                // Choose move
                gamestatus.enemyPrepPhase = true;
                if (this.nextRandom(gamestatus, 0) > 0.5 || (gamestatus.allyPokemonShields[gamestatus.activeAllyIndex] != 0 && this.nextRandom(gamestatus, 1) > 0.33)) {
                    gamestatus.enemyActiveMove = {move: defenderTargetAttack, isTarget: true};
                    gamestatus.enemyCooldown = Math.ceil(targetCooldown * 2 / 1000) / 2;
                } else {
                    gamestatus.enemyActiveMove = {move: defenderLargeAttack, isTarget: false};
                    gamestatus.enemyCooldown = Math.ceil(largeCooldown * 2 / 1000) / 2;
                }
            } else {
                // Enemy starts to cast move
                gamestatus.enemyCooldown = Math.ceil((gamestatus.enemyActiveMove.move.durationMs) * 2 / 1000) / 2;
                if (gamestatus.enemyActiveMove.isTarget) {
                    const dodgeWindowEnd = gamestatus.timer;
                    const dodgeWindowStart = dodgeWindowEnd - this.getDynamaxDodgeWindow(raidMode, defender.pokemonId) / 1000;
                    if (gamestatus.allyDodgeTurn >= dodgeWindowStart && gamestatus.allyDodgeTurn <= dodgeWindowEnd) {
                        let redux = gamestatus.allyDodgeTurn - dodgeWindowStart;
                        gamestatus.damageReduction = ((this.getDynamaxDodgeWindow(raidMode, defender.pokemonId) == 2000) ? 
                        (0.6 - (redux) * 0.2) :
                        (0.65 - (redux) * 0.1));

                        if (this.getDynamaxDodgeWindow(raidMode, defender.pokemonId) == 2000 && gamestatus.damageReduction < 0.3) {
                            gamestatus.damageReduction = 0.3;
                        } 

                        if (this.getDynamaxDodgeWindow(raidMode, defender.pokemonId) == 4000 && gamestatus.damageReduction < 0.3) {
                            gamestatus.damageReduction = 0.3;
                        }

                    }
                } else {
                    gamestatus.damageReduction = 1;
                }
            }
        } 
        if (gamestatus.enemyCooldown > 0) {
            gamestatus.enemyCooldown -= 0.5;
            if (gamestatus.enemyCooldown <= 0) {
                gamestatus.enemyCooldown = 0;
                if (gamestatus.enemyPrepPhase === true) {
                    gamestatus.enemyPrepPhase = false;
                } else {
                    // Enemy deals damage
                    let projectedDamage = Math.floor(this.getDamage(
                        defender,
                        attackers[gamestatus.activeAllyIndex], 
                        gamestatus.enemyActiveMove?.move, 
                        types,
                        defenderStats,  
                        attackersStats[gamestatus.activeAllyIndex], 
                        [weather, false, false, 0], 
                        [weather, false, false, 0] , 
                        "normal", 
                        this.getEnrageMultiplier(raidMode, gamestatus.enrage),
                        (gamestatus.damageReduction * (gamestatus.enemyActiveMove?.isTarget ? 2 : 1)) * this.getDamageMultiplier(raidMode, defender.pokemonId) * ((raidMode == "raid-custom-dmax" || raidMode == "raid-custom-gmax") ? customBossAtkMult : 1) * (advEffects === "bash" ? 1/Calculator.BashBoost(raidMode) : 1),
                        isCustomDmax
                    ));
                    let proDamageReal = projectedDamage;
                    if (gamestatus.allyPokemonShields[gamestatus.activeAllyIndex] >= projectedDamage) {
                        gamestatus.allyPokemonShields[gamestatus.activeAllyIndex] -= projectedDamage;
                        proDamageReal = 0;
                    } else {
                        proDamageReal -= gamestatus.allyPokemonShields[gamestatus.activeAllyIndex];
                        gamestatus.allyPokemonShields[gamestatus.activeAllyIndex] = 0;
                    }

                    gamestatus.enemyCooldown = Math.ceil((gamestatus.enemyActiveMove?.isTarget ? targetAfterCooldown : largeAfterCooldown) * 2 / 1000) / 2;
                    
                    gamestatus.allyDodgeTurn = 0;

                    gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] += proDamageReal;
                    gamestatus.allyEnergy[gamestatus.activeAllyIndex] += Math.ceil(proDamageReal / 2);
                    if (gamestatus.allyEnergy[gamestatus.activeAllyIndex] > 100) {
                        gamestatus.allyEnergy[gamestatus.activeAllyIndex] = 100;
                    }

                    // mon fucking dies
                    if (gamestatus.allyPokemonDamage[gamestatus.activeAllyIndex] >= gamestatus.allyPokemonMaxHealth[gamestatus.activeAllyIndex]) {
                        gamestatus.allyActiveMove = null;
                        gamestatus.allyCooldown = 0;
                        gamestatus.activeAllyIndex = this.getHigherIndexNotDead(gamestatus.allyPokemonMaxHealth.map((max, idx) => max - gamestatus.allyPokemonDamage[idx]));
                        if (gamestatus.activeAllyIndex === 3) {
                            // all fainted
                            gamestatus.allyActiveMove = null;
                            gamestatus.globalCurrentMessage = {
                                message: "All your Pokémon have fainted!",
                                duration: 0,
                                color: "#fa8585"
                            }
                            return;
                        }
                    }
                    gamestatus.enemyCurrentMessage = {
                        message: "The Max Battle Boss uses " + PoGoAPI.formatMoveName(gamestatus.enemyActiveMove?.move.moveId) + " for " + projectedDamage + " damage!",
                        damage: projectedDamage,
                        duration: 0,
                        color: "#fa8585"
                    }
                    gamestatus.damageReduction = 1;
                    gamestatus.enemyActiveMove = null;
                    gamestatus.enemyPrepPhase = true;
                    gamestatus.bossCastedMove = true;
                }
            }
            else {
                if (gamestatus.enemyActiveMove != null) {
                    if (gamestatus.enemyActiveMove.isTarget) {
                        if (gamestatus.enemyPrepPhase) {
                            const dodgeWindowEnd = gamestatus.timer + gamestatus.enemyCooldown;
                            const dodgeWindowStart = dodgeWindowEnd - this.getDynamaxDodgeWindow(raidMode, defender.pokemonId) / 1000;
                            if (gamestatus.timer >= dodgeWindowStart && gamestatus.timer <= dodgeWindowEnd) {
                                gamestatus.targetDodgeWindow = true;
                                gamestatus.enemyCurrentMessage = {
                                    duration: gamestatus.enemyCooldown,
                                    message: "Move incoming!",
                                    damage: 0,
                                    color: "#ffcc00"
                                }
                            } else {
                                gamestatus.targetDodgeWindow = false;
                                gamestatus.allyDodgeTurn = 0;
                                gamestatus.enemyCurrentMessage = {
                                    duration: gamestatus.enemyCooldown,
                                    message: "Target move being prepared...",
                                    damage: 0,
                                    color: "#575757"
                                }
                            }
                        } else {
                            
                            gamestatus.targetDodgeWindow = false;
                            gamestatus.enemyCurrentMessage = {
                                duration: gamestatus.enemyCooldown,
                                message: "The Max Battle Boss prepares " + PoGoAPI.formatMoveName(gamestatus.enemyActiveMove.move.moveId) + "!",
                                damage: 0,
                                color: "#575757"
                            }
                        }
                    } else {
                        if (gamestatus.enemyPrepPhase) {
                            gamestatus.targetDodgeWindow = false;
                            gamestatus.allyDodgeTurn = 0;
                            gamestatus.enemyCurrentMessage = {
                                duration: gamestatus.enemyCooldown,
                                message: "Spread move being prepared...",
                                damage: 0,
                                color: "#575757"
                            }
                        } else {
                            gamestatus.enemyCurrentMessage = {
                                duration: gamestatus.enemyCooldown,
                                message: "The Max Battle Boss prepares " + PoGoAPI.formatMoveName(gamestatus.enemyActiveMove.move.moveId) + "!",
                                damage: 0,
                                color: "#575757"
                            }
                        }
                    }
                }
            }
        }
    }

    static formatMoveName(moveName: string) {
        if (!moveName) return "???";
        return moveName.replace("_FAST", "").replaceAll("_", " ").replaceAll("PLUS", "+").toLowerCase().split(" ").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
    }

    static formatTypeName(typeName: string) {
        if (!typeName) return "???";
        const formattedType = typeName.replace("POKEMON_TYPE_", "").toLowerCase();
        return formattedType.charAt(0).toUpperCase() + formattedType.slice(1);
      }

    static formatWeatherName(weatherName: string) {
        if (!weatherName) return "???";
        const formattedWeather = weatherName.replace("_", " ").toLowerCase();
        return formattedWeather.charAt(0).toUpperCase() + formattedWeather.slice(1);
      }
    
    static GetSimulationSummary(gamestatus: RaidStatus): {
        activeIndex: number;
        moveSequence: string;
        startingTurn: number | null;
        endingTurn: number | null;
    }[] {
        const simLog = gamestatus.simulationLog;
        const simList: {
            activeIndex: number;
            moveSequence: string;
            startingTurn: number | null;
            endingTurn: number | null;
        }[] = [];

        let currentIndex = 0;

        while (currentIndex < simLog.length) {
            const activeIndex = simLog[currentIndex].activeAllyIndex;

            simList.push({
                activeIndex,
                moveSequence: "",
                startingTurn: null,
                endingTurn: null
            });

            while (
                currentIndex < simLog.length &&
                simLog[currentIndex].activeAllyIndex === activeIndex
            ) {
                const landedMove = simLog[currentIndex].landedMove;
                if (landedMove) {
                    const moveActorIndex = simLog[currentIndex].landedMoveIndex ?? activeIndex;
                    let actorSummary: typeof simList[number] | null = null;
                    for (let summaryIndex = simList.length - 1; summaryIndex >= 0; summaryIndex--) {
                        if (simList[summaryIndex].activeIndex === moveActorIndex) {
                            actorSummary = simList[summaryIndex];
                            break;
                        }
                    }

                    if (!actorSummary) {
                        actorSummary = {
                            activeIndex: moveActorIndex,
                            moveSequence: "",
                            startingTurn: null,
                            endingTurn: currentIndex
                        };
                        simList.splice(simList.length - 1, 0, actorSummary);
                    }

                    if (actorSummary.startingTurn === null) {
                        actorSummary.startingTurn = currentIndex;
                    }
                    if (actorSummary !== simList[simList.length - 1]) {
                        actorSummary.endingTurn = currentIndex;
                    }
                    actorSummary.moveSequence += landedMove;
                }

                currentIndex++;
                if (currentIndex >= simLog.length || simLog[currentIndex].activeAllyIndex !== activeIndex) {
                    simList[simList.length - 1].endingTurn = currentIndex - 1;
                }
            }
        }

        return simList;
    }

    static GetTotalMovesOnSimulationSummary(gamestatus: {
            activeIndex: number;
            moveSequence: string;
            startingTurn: number | null;
            endingTurn: number | null;
        }[])  {
            
        }
    
    static getTimeSeconds() {
        const now = new Date();
        return now.getTime() / 1000;
    }
}