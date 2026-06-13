import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n/LanguageProvider'
import { TOUR_STEPS, TOUR_COUNT } from './TourData'
import { TourOverlay } from './TourOverlay'

type GuidedTourProps = {
  /** Focus a constellation marker (flies camera, highlights, opens panel). */
  onFocusFeature: (featureId: string) => void
  /** Clear the current selection (welcome / finish steps). */
  onClearFocus: () => void
  /** Open or close the Scale Explorer. */
  onScale: (open: boolean) => void
  /** Tour finished or skipped — persist completion + return to exploration. */
  onFinish: () => void
}

/**
 * GuidedTour — orchestrates the cinematic walkthrough. It owns the current
 * step and, whenever the step changes, drives the EXISTING systems through the
 * callbacks above:
 *
 *   feature step → onFocusFeature(id)  (reuses the marker focus flight + panel)
 *   scale step   → onScale(true)       (opens the Scale Explorer)
 *   message step → onClearFocus()      (welcome / free-exploration cards)
 *
 * It renders only the TourOverlay; all camera, marker, panel and scale work is
 * the same machinery the rest of the app uses, so transitions stay consistent.
 */
export function GuidedTour({ onFocusFeature, onClearFocus, onScale, onFinish }: GuidedTourProps) {
  const { t } = useI18n()
  const [index, setIndex] = useState(0)
  const step = TOUR_STEPS[index]

  // Apply the step's side effects whenever the step changes.
  useEffect(() => {
    if (step.kind === 'feature' && step.featureId) {
      onScale(false)
      onFocusFeature(step.featureId)
    } else if (step.kind === 'scale') {
      onClearFocus()
      onScale(true)
    } else {
      onScale(false)
      onClearFocus()
    }
    // Callbacks are stable (memoised in App); re-run only on step change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  const next = () => {
    if (index >= TOUR_COUNT - 1) onFinish()
    else setIndex((i) => i + 1)
  }
  const back = () => setIndex((i) => Math.max(0, i - 1))

  const text = t.tour.steps[step.id]

  return (
    <TourOverlay
      stepId={step.id}
      stepIndex={index}
      title={text.title}
      body={text.body}
      raised={step.kind === 'scale'}
      onBack={back}
      onNext={next}
      onSkip={onFinish}
    />
  )
}
