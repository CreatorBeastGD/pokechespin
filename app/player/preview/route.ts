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
  { x: 610, y: 390, radiusX: 34, radiusY: 24, count: 18, stepX: 23, stepY: 14, phase: 0.4 },
  { x: 1115, y: 115, radiusX: 22, radiusY: 18, count: 13, stepX: 18, stepY: 12, phase: 1.7 },
  { x: 28, y: 650, radiusX: 18, radiusY: 14, count: 10, stepX: 18, stepY: 13, phase: 2.4 },
  { x: 155, y: 220, radiusX: 22, radiusY: 16, count: 8, stepX: 22, stepY: 16, phase: 3.3 },
  { x: 1050, y: 525, radiusX: 18, radiusY: 14, count: 8, stepX: 19, stepY: 14, phase: 5.1 },
];

const contourMarkers = [
  [74, 575], [124, 548], [296, 473], [428, 329], [523, 292], [697, 410],
  [765, 508], [915, 292], [1015, 463], [1140, 558], [1154, 176], [1050, 95],
  [300, 225], [465, 190], [840, 152], [934, 119], [88, 339], [1093, 384],
];

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const params = createPlayerPreviewParams((key) => requestUrl.searchParams.get(key));
  const [imagesResponse, namesResponse] = await Promise.all([
    fetch(new URL("/api/pokemonImages", request.url), { next: { revalidate: 86400 } }),
    fetch(new URL("/api/pokemonNames", request.url), { next: { revalidate: 86400 } }),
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

  const attacker = params.get("attacker1");
  const defender = params.get("defender");
  const attackerName = formatPreviewName(attacker, "Pokémon", textList);
  const defenderName = formatPreviewName(defender, "Raid Boss", textList);
  const attackerSprite = attacker ? manifest.pokemon?.[attacker]?.base : undefined;
  const defenderSprite = defender ? manifest.pokemon?.[defender]?.base : undefined;
  const moves = [
    params.get("attacker_cinematic_attack1"),
    params.get("attacker_cinematic_attack1_2"),
  ]
    .filter((move): move is string => Boolean(move))
    .map((move) => formatPreviewName(move, "Charged Move", textList, "moves"));

  const topography = h(
    "svg",
    {
      width: 1200,
      height: 675,
      viewBox: "0 0 1200 675",
      style: { position: "absolute", left: 0, top: 0 },
    },
    h("ellipse", {
      cx: 198,
      cy: 448,
      rx: 100,
      ry: 22,
      fill: "#101010",
      fillOpacity: 0.24,
    }),
    h("ellipse", {
      cx: 1090,
      cy: 263,
      rx: 88,
      ry: 20,
      fill: "#101010",
      fillOpacity: 0.2,
    }),
    ...contourGroups.flatMap((group) =>
      Array.from({ length: group.count }, (_, ring) =>
        h("path", {
          key: `contour-${group.x}-${ring}`,
          d: createContourPath(group, ring),
          fill: "none",
          stroke: "#567776",
          strokeWidth: 1,
          opacity: 0.34,
        }),
      ),
    ),
    ...contourMarkers.map(([cx, cy], index) =>
      h("circle", {
        key: `marker-${index}`,
        cx,
        cy,
        r: index % 4 === 0 ? 2 : 1.3,
        fill: "#6d9998",
        opacity: 0.62,
      }),
    ),
  );

  const button = (label: string, width: number) =>
    h(
      "div",
      {
        style: {
          width,
          height: 43,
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

  const moveButton = (move: string, index: number) =>
    h(
      "div",
      {
        key: `${move}-${index}`,
        style: {
          position: "absolute",
          bottom: "12%",
          ...(index === 0 ? { left: "22.5%" } : { right: "22.5%" }),
          width: 70,
          height: 70,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 8,
          borderRadius: 6,
          background: "rgba(12, 12, 12, 0.82)",
          color: "#b9b5b4",
          fontSize: 10,
          lineHeight: 1.25,
          textAlign: "center",
        },
      },
      h(
        "div",
        { style: { position: "relative", display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center" } },
        move,
        index === 1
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
              "0/3",
            )
          : null,
      ),
    );

  const healthBar = (width: string) =>
    h(
      "div",
      {
        style: {
          width,
          height: 10,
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

  const content = h(
    "div",
    {
      style: {
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        color: "#ffffff",
        fontFamily: "Arial, Helvetica, sans-serif",
      },
    },
    h(
      "div",
      {
        style: {
          height: 66,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          padding: "12px 14px 0",
        },
      },
      h(
        "div",
        { style: { height: 31, display: "flex", alignItems: "flex-start", justifyContent: "space-between" } },
        h(
          "div",
          { style: { width: "34%", display: "flex", flexDirection: "column" } },
          h("div", { style: { color: "#ffffff", fontSize: 12, fontWeight: 700 } }, defenderName),
          h("div", { style: { marginTop: 2, color: "#d0cdca", fontSize: 10 } }, "Raid Boss"),
        ),
        h(
          "div",
          {
            style: {
              width: "32%",
              display: "flex",
              justifyContent: "center",
              alignItems: "flex-start",
            },
          },
          h(
            "div",
            {
              style: {
                minWidth: 44,
                height: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 20,
                background: "#e9e6de",
                color: "#171717",
                fontSize: 10,
                fontWeight: 700,
              },
            },
            "299s",
          ),
        ),
        h(
          "div",
          { style: { width: "34%", display: "flex", justifyContent: "flex-end", gap: 7 } },
          button("Restart", 50),
          button("Exit", 37),
        ),
      ),
      healthBar("100%"),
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
        { style: { position: "absolute", left: 13, top: 7, display: "flex", flexDirection: "column", gap: 7 } },
        button("Relobby", 44),
        button("Pause", 44),
      ),
      h(
        "div",
        {
          style: {
            position: "absolute",
            top: 4,
            right: 12,
            color: "#a9a4a0",
            fontSize: 8,
          },
        },
        "Battle started!",
      ),
      defenderSprite
        ? h("img", {
            src: `https://static.pokebattler.com/assets/pokemon/256/${defenderSprite}`,
            width: 176,
            height: 155,
            style: {
              position: "absolute",
              top: "23%",
              right: "7.5%",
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
            width: 164,
            display: "flex",
            flexDirection: "column",
          },
        },
        h("div", { style: { marginBottom: 5, fontSize: 9, fontWeight: 700 } }, attackerName),
        healthBar("100%"),
      ),
      attackerSprite
        ? h("img", {
            src: `https://static.pokebattler.com/assets/pokemon/256/${attackerSprite}`,
            width: 184,
            height: 142,
            style: {
              position: "absolute",
              top: "55%",
              left: "6.5%",
              objectFit: "contain",
            },
          })
        : null,
      ...moves.slice(0, 2).map(moveButton),
    ),
    h(
      "div",
      {
        style: {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          color: "#d0cdca",
          fontSize: 9,
          textAlign: "center",
        },
      },
      h("div", null, "Tap the battlefield to attack · Swipe sideways to dodge"),
      h("div", { style: { marginTop: 1, fontSize: 7 } }, "PokéChespin Realtime Raid Player"),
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
    { width: 1200, height: 675 },
  );
}
