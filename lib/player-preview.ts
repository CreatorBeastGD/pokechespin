const MAX_TEAM_SIZE = 6;

export function createPlayerPreviewParams(
  getValue: (key: string) => string | null,
): URLSearchParams {
  const params = new URLSearchParams();
  const requestedSize = Number.parseInt(getValue("num_pokemon") ?? "1", 10);
  const teamSize = Number.isFinite(requestedSize)
    ? Math.max(1, Math.min(MAX_TEAM_SIZE, requestedSize))
    : 1;

  for (const key of ["defender", "raid_mode", "weather"]) {
    const value = getValue(key)?.trim().slice(0, 80);
    if (value && /^[a-zA-Z0-9_-]+$/.test(value)) {
      params.set(key, value);
    }
  }

  params.set("num_pokemon", String(teamSize));

  for (let slot = 1; slot <= teamSize; slot++) {
    for (const key of [
      `attacker${slot}`,
      `attacker_fast_attack${slot}`,
      `attacker_cinematic_attack${slot}`,
      `attacker_cinematic_attack${slot}_2`,
    ]) {
      const value = getValue(key)?.trim().slice(0, 80);
      if (value && /^[a-zA-Z0-9_-]+$/.test(value)) {
        params.set(key, value);
      }
    }
  }

  return params;
}

export type PreviewText = {
  pokemon?: Record<string, string>;
  moves?: Record<string, string>;
};

export function formatPreviewName(
  id: string | null,
  fallback: string,
  textList?: PreviewText,
  category: "pokemon" | "moves" = "pokemon",
): string {
  if (!id) {
    return fallback;
  }

  const template = textList?.[category]?.[id];
  if (template) {
    const placeholderRegex =
      category === "pokemon"
        ? /\$t\(constants:pokemon[:\.](\w+)\)/g
        : /\$t\(constants:moves[:\.](\w+)\)/g;
    const translations = textList[category];
    return template.replace(placeholderRegex, (_, key: string) => translations?.[key] ?? key);
  }

  const specialForm = id.match(/^(.*)_(MEGA_X|MEGA_Y|MEGA|PRIMAL|BLACK_FORM|WHITE_FORM|SHADOW_FORM)$/);
  if (specialForm) {
    const baseName = specialForm[1]
      .replace(/_FORM$/, "")
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
    const formName: Record<string, string> = {
      MEGA_X: "Mega",
      MEGA_Y: "Mega",
      MEGA: "Mega",
      PRIMAL: "Primal",
      BLACK_FORM: "Black",
      WHITE_FORM: "White",
      SHADOW_FORM: "Shadow",
    };
    const suffix = specialForm[2] === "MEGA_X" ? " X" : specialForm[2] === "MEGA_Y" ? " Y" : "";
    return `${formName[specialForm[2]]} ${baseName}${suffix}`;
  }

  return id
    .replace(/_SHADOW_FORM$/, " SHADOW")
    .replace(/_FORM$/, "")
    .replace(/_FAST$/, "")
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}
