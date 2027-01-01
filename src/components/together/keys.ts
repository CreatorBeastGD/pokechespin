/** The keys of a battle. Where an action is the same, they are those of the realtime raid player. */

export type GameAction = "fast" | "charged" | "charged2" | "dodge" | "swap1" | "swap2" | "swap3" | "orb";

/** Action, the name the raid player saves it under, its usual key. */
const KEYS: [GameAction, string, string][] = [
  ["fast", "fastAttack", "W"],
  ["charged", "chargedAttack1", "Q"],
  ["charged2", "chargedAttack2", "E"],
  ["dodge", "dodgeLeft", "A"],
  ["dodge", "dodgeRight", "D"],
  ["swap1", "swapPokemonSlot1", "U"],
  ["swap2", "swapPokemonSlot2", "I"],
  ["swap3", "swapPokemonSlot3", "O"],
];
/** The raid player has no Max orbs, so this is a key that it leaves free. */
const ORB_KEYS = ["S", "X", "Z"];

const keyName = (key: string) => (key === " " ? "SPACE" : key.toUpperCase());

export type Keys = { actionOf: (key: string) => GameAction | undefined; nameOf: (action: GameAction) => string };

/** Key to action, as the visitor has set them for the realtime raid player. */
export function readKeys(saved: string | null): Keys {
  let own: Record<string, unknown> = {};
  try {
    own = JSON.parse(saved || "{}") ?? {};
  } catch {
    // Unreadable: the usual ones.
  }
  const actions = new Map<string, GameAction>();
  for (const [action, name, usual] of KEYS) {
    const key = own[name];
    actions.set(keyName(typeof key === "string" && key ? key : usual), action);
  }
  const orb = ORB_KEYS.find((key) => !actions.has(key));
  if (orb) actions.set(orb, "orb");
  return {
    actionOf: (key) => actions.get(keyName(key)),
    nameOf: (action) => [...actions].filter(([, a]) => a === action).map(([key]) => key).join("/"),
  };
}
