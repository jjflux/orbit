import type { Skin } from "./types";

/**
 * The single source of truth for the game's look. Pro skins later will just be
 * additional `Skin` objects passed into <OrbitGame skin={...} />.
 */
export const defaultSkin: Skin = {
  name: "neon",
  background: "#05060a",
  gridColor: "rgba(0, 240, 255, 0.06)",
  player: {
    radius: 9,
    color: "#00f0ff",
    glow: "rgba(0, 240, 255, 0.95)",
  },
  trail: {
    color: "#00f0ff",
    maxPoints: 22,
    width: 9,
  },
  orb: {
    radius: 8,
    color: "#ff2bd6",
    glow: "rgba(255, 43, 214, 0.95)",
  },
  hazard: {
    colors: ["#ff3b5c", "#ffae00", "#b14bff", "#3bd6ff"],
    glow: "rgba(255, 59, 92, 0.8)",
  },
  particleColors: ["#00f0ff", "#ff2bd6", "#ffffff", "#ffae00"],
};
