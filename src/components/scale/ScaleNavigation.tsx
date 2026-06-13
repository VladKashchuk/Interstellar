import { motion } from 'framer-motion'
import { SCALE_OBJECTS } from '../../data/scaleData'
import { useI18n } from '../../i18n/LanguageProvider'

type ScaleNavigationProps = {
  index: number
  onPrev: () => void
  onNext: () => void
}

/**
 * Previous / Next stepper for the Scale Explorer, plus a live readout of the
 * current object. Mirrors the educational MarkerNavigation styling.
 */
export function ScaleNavigation({ index, onPrev, onNext }: ScaleNavigationProps) {
  const { t } = useI18n()
  const current = SCALE_OBJECTS[index]
  const total = String(SCALE_OBJECTS.length).padStart(2, '0')

  return (
    <motion.div
      className="exp-nav"
      style={{ x: '-50%' }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <button className="exp-nav-btn" onClick={onPrev} disabled={index === 0} aria-label={t.ui.prev}>
        <span className="exp-nav-arrow">‹</span>
        <span>{t.ui.prev}</span>
      </button>

      <div className="exp-nav-center">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <span className="exp-nav-index">
            {String(index + 1).padStart(2, '0')} / {total}
          </span>
          <span className="exp-nav-name">{t.scale.objects[current.id].name}</span>
        </motion.div>
      </div>

      <button
        className="exp-nav-btn"
        onClick={onNext}
        disabled={index === SCALE_OBJECTS.length - 1}
        aria-label={t.ui.next}
      >
        <span>{t.ui.next}</span>
        <span className="exp-nav-arrow">›</span>
      </button>
    </motion.div>
  )
}
