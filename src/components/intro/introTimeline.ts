import * as THREE from 'three'
import type { Spherical } from '../../state/introState'

/**
 * IntroTimeline — the single source of truth for the cinematic intro's timing
 * and camera path. Both the camera driver (IntroCamera) and the DOM overlay
 * (IntroOverlay) import these constants so the visuals stay in lock-step.
 *
 * The whole "reveal" (distant glow → disk → full black hole) is produced by
 * the camera path alone: it starts far out among the stars, where the hole is
 * a tiny bloom, and eases inward to the normal viewing distance. Nothing about
 * the black hole rendering is touched.
 */

const DEG = Math.PI / 180

// --- master timing (milliseconds) ------------------------------------------
export const TRAVEL_MS = 9000 // camera flight, far → final framing
export const HOLD_MS = 2400 // "absorb the scene" pause at the end
export const TOTAL_MS = TRAVEL_MS + HOLD_MS
export const SKIP_MS = 1300 // graceful fast-forward when Skip is pressed

// --- overlay timing (milliseconds, relative to start) ----------------------
export const BACKDROP_FADE_MS = 2000 // black screen lifting to reveal stars
export const TITLE_IN_AT = 1500
export const TITLE_OUT_AT = 5400
export const TITLE_FADE_MS = 1300
export const SKIP_APPEAR_AT = 600
export const UI_FADE_MS = 900 // educational UI fade-in after the intro

// --- camera path (orbit-spherical around the origin) -----------------------
// START: high and far, the hole a distant glow among the star shells.
export const START: Spherical = { radius: 150, polar: 66 * DEG, azimuth: -24 * DEG }
// END: exactly the scene's default camera (0, 3, 13.5) so the hand-off to
// OrbitControls is seamless.  radius=√(3²+13.5²), polar=acos(3/radius).
export const END: Spherical = {
  radius: Math.sqrt(3 * 3 + 13.5 * 13.5),
  polar: Math.acos(3 / Math.sqrt(3 * 3 + 13.5 * 13.5)),
  azimuth: 0,
}

// --- easing -----------------------------------------------------------------
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/**
 * Interpolate radius in LOG space so the approach feels perceptually even
 * (covering 150→14 units linearly would rush at first, then crawl). Angles
 * lerp linearly. `easeFn` shapes the overall progress.
 */
function blend(from: Spherical, to: Spherical, t: number, easeFn: (t: number) => number): Spherical {
  const e = easeFn(clamp01(t))
  return {
    radius: Math.exp(lerp(Math.log(from.radius), Math.log(to.radius), e)),
    polar: lerp(from.polar, to.polar, e),
    azimuth: lerp(from.azimuth, to.azimuth, e),
  }
}

/** Camera pose at travel fraction `t` (0 = far START, 1 = final END). */
export function cameraAt(t: number): Spherical {
  return blend(START, END, t, easeInOutCubic)
}

/** Camera pose during a Skip: ease from the captured pose straight to END. */
export function skipTo(from: Spherical, t: number): Spherical {
  return blend(from, END, t, easeOutCubic)
}

// Scratch objects so the per-frame writers never allocate.
const _sph = new THREE.Spherical()
const _vec = new THREE.Vector3()

/** Position a camera at an orbit-spherical pose looking at `target`. */
export function applyPose(camera: THREE.Camera, pose: Spherical, target: THREE.Vector3) {
  _sph.set(pose.radius, pose.polar, pose.azimuth)
  _sph.makeSafe()
  camera.position.setFromSpherical(_sph).add(target)
  camera.lookAt(target)
}

/** Read a camera's current orbit-spherical pose relative to `target`. */
export function readPose(camera: THREE.Camera, target: THREE.Vector3): Spherical {
  _vec.copy(camera.position).sub(target)
  _sph.setFromVector3(_vec)
  return { radius: _sph.radius, polar: _sph.phi, azimuth: _sph.theta }
}
