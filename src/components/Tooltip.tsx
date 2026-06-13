import { motion } from 'framer-motion'
import type { Feature } from '../data/educationalData'
import { useI18n } from '../i18n/LanguageProvider'

type TooltipProps = {
  feature: Feature
  /** Whether to open below the label ('below') or above it ('above'). */
  placement: 'above' | 'below'
}

/**
 * Premium glassmorphism tooltip shown on hover / selection of a marker.
 * Compact: title, one-line description, and a "did you know" fact. The fuller
 * scientific write-up lives in the InfoPanel. Mounting/unmounting is animated
 * by the parent's <AnimatePresence>.
 */
export function Tooltip({ feature, placement }: TooltipProps) {
  const { t } = useI18n()
  const text = t.features[feature.id]
  return (
    <motion.div
      className={`exp-tooltip ${placement}`}
      initial={{ opacity: 0, y: placement === 'below' ? -8 : 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: placement === 'below' ? -6 : 6, scale: 0.97 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      style={{ x: '-50%' }}
    >
      <h4 className="exp-tooltip-title">{text.title}</h4>
      <p className="exp-tooltip-desc">{text.short}</p>
      <p className="exp-tooltip-fact">
        <b>{t.ui.didYouKnow}</b>
        {text.fact}
      </p>
    </motion.div>
  )
}
