import * as THREE from 'three'

/**
 * EducationalData — the structural source of truth for the exploration layer.
 *
 * Each annotated feature lives here as id + 3D anchor + label offset + the
 * camera pose used when it's focused. All *text* (title, descriptions, fact)
 * lives in the translation dictionary, keyed by the same id (see
 * src/i18n/translations.ts → features[id]). That keeps copy in one place and
 * makes every language a single dictionary entry.
 *
 * Scale reminder (matches the scene): event horizon sphere radius = 2 world
 * units, accretion disk spans radius ~2.05 → 9 in the y = 0 plane.
 */

/** A camera framing, expressed in orbit-spherical terms around the origin. */
export type CameraView = {
  /** Azimuth in degrees, measured around +Y from the +Z axis toward +X. */
  azimuth: number
  /** Polar angle in degrees from +Y. Clamped to OrbitControls' limits. */
  polar: number
  /** Orbit radius (distance from the hole) in world units. */
  radius: number
}

/** Preferred on-screen direction for a label, in screen pixels (y is down). */
export type LabelOffset = { x: number; y: number }

export type Feature = {
  id: string
  /** Sequence number shown in the marker chip, e.g. "01". */
  index: string
  /** Anchor point in world space the marker attaches to. */
  position: THREE.Vector3
  /** Default label offset from the anchor (screen px); auto-flips near edges. */
  labelOffset: LabelOffset
  /** Camera pose used when this feature is focused via click / navigation. */
  view: CameraView
}

// Text (title/short/description/scientific/fact) lives in translations,
// keyed by the same `id`.
export const FEATURES: Feature[] = [
  {
    id: 'event-horizon',
    index: '01',
    position: new THREE.Vector3(-1.5, 1.12, 0.55),
    labelOffset: { x: -154, y: 58 }, // lower-left (sits below the lensing label)
    view: { azimuth: -8, polar: 80, radius: 7 },
  },
  {
    id: 'accretion-disk',
    index: '02',
    position: new THREE.Vector3(5.6, 0, 2.4),
    labelOffset: { x: 150, y: 92 },
    view: { azimuth: 24, polar: 60, radius: 12 },
  },
  {
    id: 'photon-ring',
    index: '03',
    position: new THREE.Vector3(1.62, 1.18, 0.2),
    labelOffset: { x: 168, y: -70 },
    view: { azimuth: 2, polar: 82, radius: 5.6 },
  },
  {
    id: 'gravitational-lensing',
    index: '04',
    position: new THREE.Vector3(-2.9, 2.25, 0),
    labelOffset: { x: -150, y: -60 }, // upper-left (sits above the horizon label)
    view: { azimuth: -18, polar: 74, radius: 9 },
  },
  {
    id: 'relativistic-beaming',
    index: '05',
    position: new THREE.Vector3(5.4, 0, -1.1),
    labelOffset: { x: 158, y: -88 },
    view: { azimuth: 30, polar: 82, radius: 9 },
  },
  {
    id: 'singularity',
    index: '06',
    position: new THREE.Vector3(0, 0, 0),
    labelOffset: { x: 0, y: 150 },
    view: { azimuth: 0, polar: 80, radius: 5 },
  },
]

/** Convenience lookups. */
export const FEATURE_IDS = FEATURES.map((f) => f.id)
export const getFeature = (id: string | null) =>
  id ? FEATURES.find((f) => f.id === id) ?? null : null
