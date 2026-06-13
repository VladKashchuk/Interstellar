/**
 * ScaleData — the comparison objects for the Scale Explorer, plus the
 * scale-compression and layout math that turns their real diameters into a
 * viewable row.
 *
 * Why compression: real diameters span ~60 km (a stellar black hole's event
 * horizon) to ~3.9×10¹¹ km (TON 618) — a ratio of ~6 billion. Shown linearly,
 * everything but the largest object becomes a sub-pixel speck. We instead map
 * the *logarithm* of each diameter into a fixed display range, which keeps the
 * ordering, keeps every object comfortably visible, and gives a steady
 * "each step grows" progression. The eye-opening true ratios live in the panel
 * (e.g. "a million Earths fit in the Sun"), exactly as the brief asks:
 * educational clarity over absolute precision.
 */

export type ScaleKind = 'moon' | 'planet' | 'gas' | 'star' | 'blackhole'

export type ScaleObjectData = {
  id: string
  kind: ScaleKind
  /** Real diameter in km — drives the compression (event-horizon ⌀ for holes). */
  diameterKm: number
  /** Visual palette / style hints consumed by <ScaleObject>. */
  visual: {
    colorA: string
    colorB?: string
    /** Latitude banding (gas giants). */
    bands?: boolean
    /** Atmosphere / corona rim color + strength. */
    glow?: string
    glowStrength?: number
    /** Black-hole accretion / photon-ring tint. */
    ring?: string
  }
}

// Text (name / diameter / mass / fact) lives in translations, keyed by `id`
// (src/i18n/translations.ts → scale.objects[id]). The size LABEL ("Diameter"
// vs "Event horizon") is derived from `kind` in the panel.
// Authoring order = the narrative progression the brief specifies.
const RAW: ScaleObjectData[] = [
  { id: 'earth', kind: 'planet', diameterKm: 12_742, visual: { colorA: '#2b6fd6', colorB: '#3f8f6b', glow: '#6ab8ff', glowStrength: 0.9 } },
  { id: 'moon', kind: 'moon', diameterKm: 3_474, visual: { colorA: '#9a9aa2', colorB: '#6e6e77' } },
  { id: 'jupiter', kind: 'gas', diameterKm: 139_820, visual: { colorA: '#caa36e', colorB: '#8c5e3c', bands: true, glow: '#e8c79a', glowStrength: 0.3 } },
  { id: 'sun', kind: 'star', diameterKm: 1_391_000, visual: { colorA: '#ffd27a', colorB: '#ff7a1a', glow: '#ffb347', glowStrength: 1.0 } },
  { id: 'stellar', kind: 'blackhole', diameterKm: 59, visual: { colorA: '#000000', ring: '#ffd9a8' } }, // event horizon ⌀ ~10 M☉
  { id: 'sgra', kind: 'blackhole', diameterKm: 2.4e7, visual: { colorA: '#000000', ring: '#ffcf9a' } }, // ~0.17 AU
  { id: 'm87', kind: 'blackhole', diameterKm: 3.8e10, visual: { colorA: '#000000', ring: '#ffc78f' } }, // ~250 AU
  { id: 'ton618', kind: 'blackhole', diameterKm: 3.9e11, visual: { colorA: '#000000', ring: '#ffbf86' } }, // ~2,600 AU
]

/** Display-size range (world units) the log scale maps into. */
const R_MIN = 0.6
const R_MAX = 30

/**
 * Visual footprint multiplier per kind — the rendered extent relative to the
 * body radius, including atmosphere/corona/disk/glow. Black holes are by far
 * the largest because their accretion disk reaches ~3× the shadow radius; if
 * spacing ignored that, the supermassive holes' disks would blend together.
 * Planets/stars keep ~their original spacing so neighbours still read.
 */
const FOOTPRINT: Record<ScaleKind, number> = {
  moon: 1.15,
  planet: 1.25,
  gas: 1.15,
  star: 1.4,
  blackhole: 3.2,
}

export type ScaleObject = ScaleObjectData & {
  /** Compressed display radius in world units. */
  displayRadius: number
  /** Rendered visual radius (disk/corona/glow included) — drives spacing. */
  footprint: number
  /** Center position along the row (X axis). */
  x: number
}

/** Build the laid-out, compressed objects once at module load. */
export const SCALE_OBJECTS: ScaleObject[] = (() => {
  const logs = RAW.map((o) => Math.log10(o.diameterKm))
  const lMin = Math.min(...logs)
  const lMax = Math.max(...logs)

  const objs = RAW.map((o, i) => {
    const displayRadius = R_MIN + (R_MAX - R_MIN) * ((logs[i] - lMin) / (lMax - lMin))
    return { ...o, displayRadius, footprint: displayRadius * FOOTPRINT[o.kind], x: 0 }
  })

  // Adaptive spacing: lay objects edge-to-edge by FOOTPRINT (not just radius),
  // plus a proportional breathing gap. This guarantees no two rendered
  // footprints — accretion disks, glow and all — ever overlap.
  for (let i = 1; i < objs.length; i++) {
    const a = objs[i - 1]
    const b = objs[i]
    const gap = 0.3 * (a.footprint + b.footprint) + 3
    b.x = a.x + a.footprint + gap + b.footprint
  }
  return objs
})()

export const SCALE_COUNT = SCALE_OBJECTS.length

/**
 * Relationship between object `index` and the previous one, by real diameter.
 * Returns null for the first object. Used by the panel's scale indicator so
 * users grasp jumps that are impossible to show together visually (e.g. the
 * ~1,600× leap from Sagittarius A* to M87*). The previous object's NAME is
 * resolved from translations via `prevId`.
 */
export function scaleComparison(index: number) {
  if (index <= 0) return null
  const cur = SCALE_OBJECTS[index]
  const prev = SCALE_OBJECTS[index - 1]
  const ratio = cur.diameterKm / prev.diameterKm
  const larger = ratio >= 1
  return { factor: larger ? ratio : 1 / ratio, larger, prevId: prev.id }
}

/** Format a multiplier compactly: "3.7", "40", "1,600", "410,000". */
export function formatFactor(f: number, locale = 'en-US'): string {
  if (f < 10) {
    const s = f.toFixed(1)
    return s.endsWith('.0') ? s.slice(0, -2) : s
  }
  if (f < 1000) return String(Math.round(f))
  const exp = Math.floor(Math.log10(f))
  const rounded = Math.round(f / Math.pow(10, exp - 1)) * Math.pow(10, exp - 1)
  return Math.round(rounded).toLocaleString(locale)
}
