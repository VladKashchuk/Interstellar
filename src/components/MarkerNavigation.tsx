import { AnimatePresence, motion } from 'framer-motion'
import { FEATURES } from '../data/educationalData'
import { useI18n } from '../i18n/LanguageProvider'

type MarkerNavigationProps = {
  activeId: string | null
  onPrev: () => void
  onNext: () => void
}

/**
 * Bottom-center Previous / Next stepper for cycling through features. Selecting
 * via these buttons highlights the marker, flies the camera to its framing
 * (handled upstream) and updates the InfoPanel. Shows a live "0X / NAME"
 * readout of the current selection.
 */
export function MarkerNavigation({ activeId, onPrev, onNext }: MarkerNavigationProps) {
  const { t } = useI18n()
  const current = FEATURES.find((f) => f.id === activeId) ?? null
  const total = String(FEATURES.length).padStart(2, '0')

  return (
    <motion.div
      className="exp-nav"
      // Centered via Framer x (not a CSS transform) so the entrance y-animation
      // composes with the −50% centering instead of overwriting it.
      style={{ x: '-50%' }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <button className="exp-nav-btn" onClick={onPrev} aria-label={t.ui.prev}>
        <span className="exp-nav-arrow">‹</span>
        <span>{t.ui.prev}</span>
      </button>

      <div className="exp-nav-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={current?.id ?? 'none'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <span className="exp-nav-index">
              {current ? `${current.index} / ${total}` : `— / ${total}`}
            </span>
            <span className="exp-nav-name">
              {current ? t.features[current.id].title : t.ui.selectFeature}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>

      <button className="exp-nav-btn" onClick={onNext} aria-label={t.ui.next}>
        <span>{t.ui.next}</span>
        <span className="exp-nav-arrow">›</span>
      </button>
    </motion.div>
  )
}
