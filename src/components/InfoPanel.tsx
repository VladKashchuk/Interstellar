import { AnimatePresence, motion } from 'framer-motion'
import type { Feature } from '../data/educationalData'
import { useI18n } from '../i18n/LanguageProvider'

type InfoPanelProps = {
  feature: Feature | null
  /** Total feature count, for the "0X / 0N" readout. */
  total: number
  onClose: () => void
}

/**
 * Right-side mission-control panel. Slides in when a feature is selected and
 * presents the full briefing: description, scientific explanation, and a
 * highlighted fact. Styled like a readout from an observatory instrument.
 * All copy comes from the active language's dictionary, keyed by feature id.
 */
export function InfoPanel({ feature, total, onClose }: InfoPanelProps) {
  const { t } = useI18n()
  const text = feature ? t.features[feature.id] : null

  return (
    <AnimatePresence>
      {feature && text && (
        <motion.aside
          className="exp-panel"
          key="info-panel"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <header className="exp-panel-head">
            <div>
              <p className="exp-panel-eyebrow">
                <span className="exp-panel-dot" />
                {t.ui.feature} {feature.index} / {String(total).padStart(2, '0')}
              </p>
              {/* Keyed remount on feature change → enter animation. */}
              <motion.h2
                key={feature.id}
                className="exp-panel-title"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28 }}
              >
                {text.title}
              </motion.h2>
            </div>
            <button className="exp-panel-close" onClick={onClose} aria-label={t.ui.closePanel}>
              ✕
            </button>
          </header>

          <motion.div
            key={feature.id}
            className="exp-panel-body"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.04 }}
          >
            <div className="exp-section">
              <p className="exp-section-label">{t.ui.overview}</p>
              <p className="exp-section-text">{text.description}</p>
            </div>

            <div className="exp-section">
              <p className="exp-section-label">{t.ui.science}</p>
              <p className="exp-section-text">{text.scientific}</p>
            </div>

            <div className="exp-fact-card">
              <p className="exp-section-label">{t.ui.didYouKnow}</p>
              <p className="exp-section-text">{text.fact}</p>
            </div>
          </motion.div>

          <footer className="exp-panel-foot">
            <span>{t.ui.atlasFooter}</span>
            <span>{text.title}</span>
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
