import type { Skin } from "./types";

/**
 * THE single place to edit / add cosmetic skins. All skins are FREE.
 *
 * Each skin varies the player dot color + trail style; the rest of the field
 * (orbs, hazards, grid, particles) is kept consistent for readable gameplay.
 * Trails can be a solid `color` or a `colors` gradient (sampled head -> tail).
 *
 * To add a skin: add an entry to SKINS. The id is what's persisted in
 * profiles.selected_skin and validated server-side, so no DB change is needed.
 */

// Shared, skin-independent visuals.
const base = {
  background: "#05060a",
  gridColor: "rgba(0, 240, 255, 0.06)",
  orb: { radius: 8, color: "#ff2bd6", glow: "rgba(255, 43, 214, 0.95)" },
  hazard: {
    colors: ["#ff3b5c", "#ffae00", "#b14bff", "#3bd6ff"],
    glow: "rgba(255, 59, 92, 0.8)",
  },
  particleColors: ["#00f0ff", "#ff2bd6", "#ffffff", "#ffae00"],
};

export const DEFAULT_SKIN_ID = "default";

export const SKINS: Record<string, Skin> = {
  default: {
    id: "default",
    name: "Default",
    ...base,
    player: { radius: 9, color: "#00f0ff", glow: "rgba(0, 240, 255, 0.95)" },
    trail: { color: "#00f0ff", maxPoints: 22, width: 9 },
  },
  plasma: {
    id: "plasma",
    name: "Plasma",
    ...base,
    player: { radius: 9, color: "#ff45c8", glow: "rgba(255, 69, 200, 0.95)" },
    trail: { color: "#ff2bd6", maxPoints: 24, width: 10 },
  },
  aurora: {
    id: "aurora",
    name: "Aurora",
    ...base,
    player: { radius: 9, color: "#7cffb2", glow: "rgba(124, 255, 178, 0.9)" },
    trail: {
      color: "#7cffb2",
      colors: ["#00f0ff", "#6cff9e", "#c77dff"],
      maxPoints: 28,
      width: 11,
    },
  },
  voltage: {
    id: "voltage",
    name: "Voltage",
    ...base,
    player: { radius: 9, color: "#3b82ff", glow: "rgba(59, 130, 255, 0.95)" },
    trail: {
      color: "#3b82ff",
      colors: ["#9ad8ff", "#3b82ff", "#6a3bff"],
      maxPoints: 20,
      width: 8,
    },
  },
};

export const SKIN_IDS = Object.keys(SKINS);

/** Skins in display order, for rendering the picker. */
export const SKIN_LIST: Skin[] = SKIN_IDS.map((id) => SKINS[id]);

/** Resolve a (possibly null/unknown) id to a Skin, falling back to Default. */
export function getSkin(id: string | null | undefined): Skin {
  return (id && SKINS[id]) || SKINS[DEFAULT_SKIN_ID];
}

export function isValidSkinId(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(SKINS, id);
}

/** Back-compat: the engine's fallback skin. */
export const defaultSkin: Skin = SKINS[DEFAULT_SKIN_ID];
