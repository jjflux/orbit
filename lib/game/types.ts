/**
 * Shared types for the Orbit game. The render/skin config lives in one place
 * (see `skins.ts`) so a "Pro skin" can be passed in later without touching the
 * engine.
 */

export type Vec2 = { x: number; y: number };

/**
 * All visual configuration for a run. Swap this object to reskin the game —
 * the engine reads colors/sizes exclusively from here.
 */
export interface Skin {
  /** Stable id persisted in profiles.selected_skin. */
  id: string;
  name: string;
  background: string;
  gridColor: string;
  player: {
    radius: number;
    color: string;
    /** shadowColor used for the canvas glow. */
    glow: string;
  };
  trail: {
    /** Solid trail color (used when `colors` is absent). */
    color: string;
    /**
     * Optional gradient stops sampled head -> tail. When present the trail
     * blends between these colors instead of using the solid `color`.
     */
    colors?: string[];
    /** Max number of trail samples retained. */
    maxPoints: number;
    width: number;
  };
  orb: {
    radius: number;
    color: string;
    glow: string;
  };
  hazard: {
    /** Cycled per hazard for variety. */
    colors: string[];
    glow: string;
  };
  /** Colors picked from at random for pickup/death particle bursts. */
  particleColors: string[];
}

export type GamePhase = "idle" | "playing" | "gameover";

/**
 * Callbacks the engine fires outward. `onGameOver` is the clean hook the host
 * app uses (e.g. to POST a score later). `onScoreChange` fires only when the
 * score actually changes, so it's cheap to map onto React state.
 */
export interface GameCallbacks {
  onScoreChange?: (score: number) => void;
  onPhaseChange?: (phase: GamePhase) => void;
  onGameOver?: (score: number) => void;
}
