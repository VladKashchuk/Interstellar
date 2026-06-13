import * as THREE from 'three'

/**
 * Bridge between the R3F scene (inside <Canvas>) and the DOM marker overlay
 * (outside it). The overlay can't call hooks like useThree, so a tiny
 * <CameraBridge> inside the Canvas publishes the live camera here, and the
 * overlay's animation loop reads it to project world anchors to the screen.
 *
 * This is deliberately NOT React state: marker screen positions change every
 * frame as the camera moves, and we update the DOM imperatively (via refs) to
 * avoid 100+ React re-renders per second.
 */

let camera: THREE.Camera | null = null
let domElement: HTMLCanvasElement | null = null

export function publishCamera(cam: THREE.Camera, el: HTMLCanvasElement) {
  camera = cam
  domElement = el
}

export function clearCamera() {
  camera = null
  domElement = null
}

/** Scratch objects reused across projection calls (no per-frame allocation). */
const v = new THREE.Vector3()
const camSpace = new THREE.Vector3()
const tmp = new THREE.Vector3()
const holeCenter = new THREE.Vector3(0, 0, 0)
const right = new THREE.Vector3()

/** Event horizon radius in world units — must match BlackHoleModel. */
const HORIZON_RADIUS = 2.0
/** Apparent shadow radius as a multiple of the horizon's screen radius. */
const SHADOW_FACTOR = 1.34

export type ProjectedMarker = {
  /** Screen position in CSS pixels, relative to the viewport. */
  x: number
  y: number
  /** False when the anchor is behind the camera (don't draw). */
  onScreen: boolean
  /** 0..1 visibility weight — fades anchors tucked behind the shadow. */
  visibility: number
}

const OFFSCREEN: ProjectedMarker = { x: 0, y: 0, onScreen: false, visibility: 0 }

/**
 * Project a world-space anchor to screen pixels and estimate how occluded it
 * is by the black hole's shadow. `exempt` keeps a marker (e.g. the
 * Singularity, which lives at the center) fully visible on purpose.
 */
export function projectMarker(worldPos: THREE.Vector3, exempt = false): ProjectedMarker {
  if (!camera || !domElement) return OFFSCREEN

  const rect = domElement.getBoundingClientRect()

  // Camera-space test: negative z is in front of the camera.
  camSpace.copy(worldPos).applyMatrix4(camera.matrixWorldInverse)
  const markerZ = camSpace.z
  if (markerZ >= -0.05) return OFFSCREEN

  // NDC → screen pixels.
  v.copy(worldPos).project(camera)
  const x = (v.x * 0.5 + 0.5) * rect.width + rect.left
  const y = (-v.y * 0.5 + 0.5) * rect.height + rect.top

  let visibility = 1
  if (!exempt) {
    // Hole center depth + its screen radius, derived the same way the lensing
    // pass sizes the shadow so this fade lines up with the visible silhouette.
    const centerZ = tmp.copy(holeCenter).applyMatrix4(camera.matrixWorldInverse).z
    right.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(HORIZON_RADIUS).add(holeCenter)
    const cCenter = projectToPixels(holeCenter, rect)
    const cEdge = projectToPixels(right, rect)
    const shadowR = Math.hypot(cEdge.x - cCenter.x, cEdge.y - cCenter.y) * SHADOW_FACTOR
    const screenDist = Math.hypot(x - cCenter.x, y - cCenter.y)

    // Behind the hole center AND within the shadow disc → occluded.
    // Camera looks down -Z, so a point FARTHER from the camera has a MORE
    // negative z: "behind the center" means markerZ < centerZ.
    const behind = markerZ < centerZ
    if (behind && shadowR > 0) {
      const inside = 1 - smoothstep(shadowR * 0.85, shadowR * 1.15, screenDist)
      visibility = 1 - inside * 0.92
    }
  }

  return { x, y, onScreen: true, visibility }
}

function projectToPixels(world: THREE.Vector3, rect: DOMRect) {
  v.copy(world).project(camera!)
  return {
    x: (v.x * 0.5 + 0.5) * rect.width + rect.left,
    y: (-v.y * 0.5 + 0.5) * rect.height + rect.top,
  }
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}
