import { motion } from 'framer-motion'
import { useI18n } from '../../i18n/LanguageProvider'
import { TOUR_COUNT } from './TourData'
import { TourStepCard } from './TourStepCard'
import { TourControls } from './TourControls'

type TourOverlayProps = {
  stepId: string
  stepIndex: number
  title: string
  body: string
  /** Raise the card above the Scale Explorer's bottom nav for the scale step. */
  raised: boolean
  onBack: () => void
  onNext: () => void
  onSkip: () => void
}

/**
 * The premium tour card: a dark glass panel pinned bottom-center, holding the
 * step text and controls. Positioned so the scene (and the black hole) stays
 * the visual focus; raised a little during the Scale Explorer step so it
 * clears that mode's own bottom navigation.
 */
export function TourOverlay({
  stepId,
  stepIndex,
  title,
  body,
  raised,
  onBack,
  onNext,
  onSkip,
}: TourOverlayProps) {
  const { t } = useI18n()
  const eyebrow = `${t.tour.step} ${stepIndex + 1} ${t.tour.of} ${TOUR_COUNT}`

  return (
    <div className="tour-root">
      <motion.div
        className={`tour-card ${raised ? 'is-raised' : ''}`}
        // Centered via Framer x so the entrance y-animation composes with it.
        style={{ x: '-50%' }}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <TourStepCard stepId={stepId} eyebrow={eyebrow} title={title} body={body} />
        <TourControls
          isFirst={stepIndex === 0}
          isLast={stepIndex === TOUR_COUNT - 1}
          onBack={onBack}
          onNext={onNext}
          onSkip={onSkip}
        />
      </motion.div>
    </div>
  )
}
