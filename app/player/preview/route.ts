import { ImageResponse } from "next/og";
import { createElement as h } from "react";
import {
  createPlayerPreviewParams,
  formatPreviewName,
  type PreviewText,
} from "../../../lib/player-preview";

export const runtime = "edge";
export const dynamic = "force-dynamic";

type PokemonImageManifest = {
  pokemon?: Record<string, { base?: string }>;
};

type MoveManifest = {
  move?: Array<{ moveId?: string; energyDelta?: number }>;
};

type ContourGroup = {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  count: number;
  stepX: number;
  stepY: number;
  phase: number;
};

function getPokemonSprite(id: string | null, manifest: PokemonImageManifest): string | undefined {
  if (!id) {
    return undefined;
  }

  const candidates = [id];
  if (id === "BAXCALIBUR_SHADOW_FORM" || id === "BAXCALIBUR_3_PERCENT_MEGA") {
    candidates.push("BAXCALIBUR");
  }
  if (id.startsWith("MEGA_")) {
    const form = id.slice(5);
    candidates.push(
      form.endsWith("_X") || form.endsWith("_Y")
        ? `${form.slice(0, -2)}_MEGA${form.slice(-2)}`
        : `${form}_MEGA`,
    );
  }
  if (id.endsWith("_SHADOW_FORM") || id.endsWith("_PRIMAL")) {
    candidates.push(id.replace(/_(SHADOW_FORM|PRIMAL)$/, ""));
  }
  if (id.endsWith("_MEGA") || id.endsWith("_MEGA_X") || id.endsWith("_MEGA_Y")) {
    candidates.push(id.replace(/_MEGA(_[XY])?$/, ""));
  }

  const image = candidates
    .map((candidate) => manifest.pokemon?.[candidate])
    .find((candidate) => candidate?.base);
  return image?.base;
}

function createContourPath(
  group: ContourGroup,
  ring: number,
): string {
  const radiusX = group.radiusX + ring * group.stepX;
  const radiusY = group.radiusY + ring * group.stepY;
  const points = Array.from({ length: 96 }, (_, index) => {
    const angle = (index / 96) * Math.PI * 2;
    const wobble =
      1 +
      Math.sin(angle * 3 + group.phase) * 0.14 +
      Math.cos(angle * 5 - group.phase) * 0.08 +
      Math.sin(angle * 8 + group.phase * 2) * 0.05 +
      Math.cos(angle * 11 - group.phase * 0.7) * 0.025;
    const x = group.x + Math.cos(angle) * radiusX * wobble;
    const y = group.y + Math.sin(angle) * radiusY * wobble;
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  });

  return `${points.join(" ")} Z`;
}

const contourGroups: ContourGroup[] = [
  { x: 190, y: 560, radiusX: 12, radiusY: 18, count: 20, stepX: 8, stepY: 12, phase: 0.4 },
  { x: 350, y: 155, radiusX: 10, radiusY: 14, count: 13, stepX: 9, stepY: 11, phase: 1.7 },
  { x: 8, y: 775, radiusX: 12, radiusY: 14, count: 13, stepX: 8, stepY: 10, phase: 2.4 },
  { x: 30, y: 300, radiusX: 12, radiusY: 16, count: 9, stepX: 10, stepY: 14, phase: 3.3 },
];

const contourMarkers = [
  [24, 558], [63, 524], [110, 447], [306, 492], [338, 346], [278, 235],
  [214, 305], [142, 715], [77, 762], [345, 610], [325, 81], [180, 90],
];

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const params = createPlayerPreviewParams((key) => requestUrl.searchParams.get(key));
  const pokebattlerBase = process.env.NEXT_PUBLIC_POKEBATTLER_API;
  const movesUrl = pokebattlerBase
    ? new URL("moves", pokebattlerBase.endsWith("/") ? pokebattlerBase : `${pokebattlerBase}/`)
    : null;
  const [imagesResponse, namesResponse, movesResponse] = await Promise.all([
    fetch(new URL("/api/pokemonImages", request.url), { next: { revalidate: 86400 } }),
    fetch(new URL("/api/pokemonNames", request.url), { next: { revalidate: 86400 } }),
    movesUrl ? fetch(movesUrl, { next: { revalidate: 86400 } }) : Promise.resolve(null),
  ]);

  let manifest: PokemonImageManifest = {};
  if (imagesResponse.ok) {
    manifest = (await imagesResponse.json()) as PokemonImageManifest;
  } else {
    console.error("Could not load Pokémon sprites for the player embed image:", imagesResponse.status);
  }

  let textList: PreviewText = {};
  if (namesResponse.ok) {
    textList = (await namesResponse.json()) as PreviewText;
  } else {
    console.error("Could not load Pokémon names for the player embed image:", namesResponse.status);
  }

  const moveEnergyById = new Map<string, number>();
  if (movesResponse?.ok) {
    const moveManifest = (await movesResponse.json()) as MoveManifest;
    for (const move of moveManifest.move ?? []) {
      if (move.moveId && typeof move.energyDelta === "number") {
        moveEnergyById.set(move.moveId, move.energyDelta);
      }
    }
  } else {
    console.error(
      "Could not load move energy data for the player embed image:",
      movesResponse?.status ?? "Pokebattler API URL is not configured",
    );
  }

  const attacker = params.get("attacker1");
  const defender = params.get("defender");
  const attackerName = formatPreviewName(attacker, "Pokémon", textList);
  const defenderName = formatPreviewName(defender, "Raid Boss", textList);
  const attackerSprite = getPokemonSprite(attacker, manifest);
  const defenderSprite = getPokemonSprite(defender, manifest);
  const moves = [
    params.get("attacker_cinematic_attack1"),
    params.get("attacker_cinematic_attack1_2"),
  ]
    .filter((move): move is string => Boolean(move))
    .map((moveId) => {
      const energyDelta = moveEnergyById.get(moveId);
      const energyCost = energyDelta === undefined ? undefined : Math.abs(energyDelta);
      return {
        name: formatPreviewName(moveId, "Charged Move", textList, "moves"),
        segmentCount: energyCost === 33 ? 3 : energyCost === 50 ? 2 : null,
      };
    });

  const topography = h(
    "svg",
    {
      width: 280,
      height: 620,
      viewBox: "0 0 360 800",
      style: { position: "absolute", left: 0, top: 0 },
    },
    ...contourGroups.flatMap((group) =>
      Array.from({ length: group.count }, (_, ring) =>
        h("path", {
          key: `contour-${group.x}-${ring}`,
          d: createContourPath(group, ring),
          fill: "none",
          stroke: "#16739a",
          strokeWidth: 1.2,
          opacity: 0.42,
        }),
      ),
    ),
    ...contourMarkers.map(([cx, cy], index) =>
      h("circle", {
        key: `marker-${index}`,
        cx,
        cy,
        r: index % 4 === 0 ? 2 : 1.3,
        fill: "#40b2d8",
        opacity: 0.68,
      }),
    ),
  );

  const button = (label: string, width: number, height = 43) =>
    h(
      "div",
      {
        style: {
          width,
          height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 7,
          border: "1px solid #c8c0aa",
          background: "#fffbed",
          color: "#171717",
          fontSize: 9,
          fontWeight: 700,
        },
      },
      label,
    );

  const moveButton = (move: (typeof moves)[number], index: number) =>
    h(
      "div",
      {
        key: `${move.name}-${index}`,
        style: {
          position: "absolute",
          bottom: "15%",
          ...(index === 0 ? { left: "9%" } : { right: "9%" }),
          width: 64,
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 8,
          borderRadius: 6,
          background: "rgba(12, 12, 12, 0.82)",
          color: "#b9b5b4",
          fontSize: 8,
          lineHeight: 1.25,
          textAlign: "center",
        },
      },
      h(
        "div",
        { style: { position: "relative", display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center" } },
        move.name,
        move.segmentCount !== null
          ? h(
              "span",
              {
                style: {
                  position: "absolute",
                  top: 0,
                  right: 0,
                  color: "#b9b5b4",
                  fontSize: 7,
                },
              },
              `0/${move.segmentCount}`,
            )
          : null,
      ),
    );

  const healthBar = (width: string, height = 7) =>
    h(
      "div",
      {
        style: {
          width,
          height,
          display: "flex",
          overflow: "hidden",
          borderRadius: 8,
          background: "#b9b9b5",
        },
      },
      h("div", {
        style: {
          width: "100%",
          height: "100%",
          background: "#20c85a",
        },
      }),
    );

  const mobileScreen = h(
    "div",
    {
      style: {
        position: "relative",
        width: 280,
        height: 620,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        border: "1px solid rgba(151, 177, 190, 0.3)",
        background: "#070a0d",
        color: "#ffffff",
        fontFamily: "Arial, Helvetica, sans-serif",
      },
    },
    topography,
    h(
      "div",
      {
        style: {
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "7px 7px 5px",
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
            paddingBottom: 4,
          },
        },
        h(
          "div",
          {
            style: {
              height: 31,
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
            },
          },
          h(
            "div",
            { style: { width: "34%", display: "flex", flexDirection: "column" } },
            h("div", { style: { color: "#ffffff", fontSize: 8, fontWeight: 700 } }, defenderName),
            h("div", { style: { marginTop: 2, color: "#d0cdca", fontSize: 7 } }, "Raid Boss"),
          ),
          h(
            "div",
            { style: { width: "30%", display: "flex", justifyContent: "center" } },
            h(
              "div",
              {
                style: {
                  minWidth: 36,
                  height: 17,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 20,
                  background: "#e9e6de",
                  color: "#171717",
                  fontSize: 7,
                  fontWeight: 700,
                },
              },
              "299s",
            ),
          ),
          h(
            "div",
            { style: { width: "36%", display: "flex", justifyContent: "flex-end", gap: 4 } },
            button("Restart", 37, 21),
            button("Exit", 25, 21),
          ),
        ),
        healthBar("100%", 6),
      ),
      h(
        "div",
        {
          style: {
            position: "relative",
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minHeight: 0,
          },
        },
        h(
          "div",
          { style: { position: "absolute", left: 0, top: 12, display: "flex", flexDirection: "column", gap: 6 } },
          button("Relobby", 35, 32),
          button("Pause", 35, 32),
        ),
        h(
          "div",
          { style: { position: "absolute", top: 3, right: 2, color: "#aaa6a4", fontSize: 6 } },
          "Battle started!",
        ),
        defenderSprite
          ? h("img", {
              src: `https://static.pokebattler.com/assets/pokemon/256/${defenderSprite}`,
              width: 132,
              height: 124,
              style: {
                position: "absolute",
                top: "27%",
                left: "50%",
                marginLeft: -66,
                objectFit: "contain",
              },
            })
          : null,
        h(
          "div",
          {
            style: {
              position: "absolute",
              top: "52%",
              left: "7%",
              width: "86%",
              display: "flex",
              flexDirection: "column",
            },
          },
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between", marginBottom: 3 } },
            h("div", { style: { color: "#ffffff", fontSize: 7, fontWeight: 700 } }, attackerName),
            h("div", { style: { color: "#d0cdca", fontSize: 6 } }, "100%"),
          ),
          healthBar("100%", 6),
        ),
        attackerSprite
          ? h("img", {
              src: `https://static.pokebattler.com/assets/pokemon/256/${attackerSprite}`,
              width: 146,
              height: 122,
              style: {
                position: "absolute",
                top: "56%",
                left: "50%",
                marginLeft: -73,
                objectFit: "contain",
              },
            })
          : null,
        ...moves.slice(0, 2).map(moveButton),
        h(
          "div",
          {
            style: {
              position: "absolute",
              bottom: "4%",
              right: "5%",
              width: 39,
              height: 35,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 6,
              border: "1px solid #c8c0aa",
              background: "#fffbed",
              color: "#171717",
              fontSize: 7,
              fontWeight: 700,
            },
          },
          "Pokémon",
        ),
      ),
      h(
        "div",
        {
          style: {
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            color: "#d0cdca",
            fontSize: 6,
            textAlign: "center",
          },
        },
        h("div", null, "Tap the battlefield to attack · Swipe sideways to dodge"),
        h("div", { style: { marginTop: 1, fontSize: 5 } }, "PokéChespin Realtime Raid Player"),
      ),
    ),
  );

  const content = h(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
        background: "linear-gradient(125deg, #090b0e 0%, #11171c 55%, #090b0e 100%)",
        color: "#f7f8fa",
        fontFamily: "Arial, Helvetica, sans-serif",
      },
    },
    h(
      "div",
      {
        style: {
          width: 520,
          height: "100%",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          paddingRight: 20,
        },
      },
      mobileScreen,
    ),
    h(
      "div",
      {
        style: {
          flex: 1,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 40px 0 100px",
        },
      },
      h("div", { style: { fontSize: 58, fontWeight: 500, lineHeight: 1.08 } }, "PokéChespin"),
      h("div", { style: { marginTop: 8, color: "#d5d9de", fontSize: 34, lineHeight: 1.15 } }, "Realtime Raid Player"),
    ),
  );
  return new ImageResponse(
    h(
      "div",
      {
        style: {
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          overflow: "hidden",
          background: "linear-gradient(115deg, #211b1b 0%, #2c2321 52%, #241d1c 100%)",
        },
      },
      topography,
      content,
    ),
    {
      width: 1200,
      height: 675,
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800",
      },
    },
  );
}
