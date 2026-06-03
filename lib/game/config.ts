/**
 * Gameplay tunables, kept separate from visuals (skins.ts). All time values are
 * in seconds and all speeds in pixels/second, so behavior is resolution- and
 * frame-rate-independent.
 */
export const GAME_CONFIG = {
  /** Max delta-time per frame; clamps huge jumps after tab-switches. */
  maxDt: 0.05,

  player: {
    /** Follow stiffness. Higher = snappier tracking of the cursor/finger. */
    smoothing: 13,
    /** Forgiveness factor applied to the player radius for collisions. */
    hitForgiveness: 0.7,
  },

  orbs: {
    target: 4,
    points: 10,
    /** Don't spawn an orb closer than this to the player (px). */
    minPlayerDistance: 90,
  },

  hazards: {
    baseCount: 3,
    /** Add one more hazard to the target every N seconds survived. */
    addEverySec: 7,
    maxCount: 40,
    minSpeed: 70,
    maxSpeed: 150,
    /** Fractional speed increase per second survived (0.02 = +2%/s). */
    speedRampPerSec: 0.02,
    minSize: 16,
    maxSize: 34,
    /** Collision uses this fraction of the hazard's half-size. */
    hitScale: 0.46,
  },

  shake: {
    hitMagnitude: 20,
    hitDuration: 0.5,
  },

  grid: {
    spacing: 48,
    /** How strongly the grid parallaxes with player movement. */
    parallax: 0.06,
  },
} as const;
