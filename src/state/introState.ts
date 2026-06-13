/**
 * Mutable bridge for the cinematic intro, mirroring the projection store: the
 * in-Canvas <IntroCamera> reads it every frame, while <IntroManager> (outside
 * the Canvas) drives it. Kept off React state so the camera flight never
 * depends on re-renders.
 */

export type Spherical = { radius: number; polar: number; azimuth: number }

export const introState: {
  /** True while the intro is driving the camera (controls are disabled). */
  active: boolean
  /** performance.now() timestamp when the current run started. */
  startTime: number
  /** True once the user pressed Skip — camera fast-forwards to the end. */
  skipping: boolean
  /** Timestamp the skip began. */
  skipStartTime: number
  /** Camera pose captured at the moment of skipping (filled by IntroCamera). */
  skipFrom: Spherical | null
} = {
  active: false,
  startTime: 0,
  skipping: false,
  skipStartTime: 0,
  skipFrom: null,
}

/** Begin (or restart) an intro run. Called by IntroManager on mount/replay.
 *  startTime is intentionally left 0 — IntroCamera stamps it on its first
 *  active frame, so the flight clock and the read clock are always the same
 *  performance.now() source (no cross-boundary drift). */
export function beginIntro() {
  introState.active = true
  introState.startTime = 0
  introState.skipping = false
  introState.skipStartTime = 0
  introState.skipFrom = null
}

/** Flag a skip; IntroCamera captures the current pose and eases to the end. */
export function requestSkip() {
  if (introState.skipping) return
  introState.skipping = true
  introState.skipFrom = null // IntroCamera fills this on its next frame
}

/** End the run; IntroCamera hands control back to OrbitControls. */
export function endIntro() {
  introState.active = false
}
