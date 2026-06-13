/**
 * TourData — the Guided Tour sequence (structure only; copy lives in
 * translations under `tour.steps[id]`).
 *
 * Each step declares how it drives the existing systems:
 *  - 'feature' → select a constellation marker (flies the camera, highlights
 *    the marker, opens the info panel) using the matching feature id.
 *  - 'scale'   → open the Scale Explorer overlay.
 *  - 'message' → a narrative card with no specific focus (welcome / finish).
 *
 * Extend the tour by adding an entry here + a matching `tour.steps[id]` in the
 * translation dictionary. Nothing else needs to change.
 */
export type TourStepKind = 'message' | 'feature' | 'scale'

export type TourStep = {
  /** Matches the translation key in tour.steps[id]. */
  id: string
  kind: TourStepKind
  /** Feature id to focus, for kind === 'feature'. */
  featureId?: string
}

export const TOUR_STEPS: TourStep[] = [
  { id: 'welcome', kind: 'message' },
  { id: 'event-horizon', kind: 'feature', featureId: 'event-horizon' },
  { id: 'accretion-disk', kind: 'feature', featureId: 'accretion-disk' },
  { id: 'photon-ring', kind: 'feature', featureId: 'photon-ring' },
  { id: 'gravitational-lensing', kind: 'feature', featureId: 'gravitational-lensing' },
  { id: 'relativistic-beaming', kind: 'feature', featureId: 'relativistic-beaming' },
  { id: 'singularity', kind: 'feature', featureId: 'singularity' },
  { id: 'scale', kind: 'scale' },
  { id: 'finish', kind: 'message' },
]

export const TOUR_COUNT = TOUR_STEPS.length
