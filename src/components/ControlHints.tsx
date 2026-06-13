import { motion } from 'framer-motion'
import { useI18n } from '../i18n/LanguageProvider'

/**
 * Bottom-left control hints. Fades in with Educational mode (in Realistic mode
 * the experience is left clean), and disabled for pointer events so it never
 * blocks a drag that starts over it.
 */
export function ControlHints() {
  const { t } = useI18n()
  const hints = [
    { key: t.ui.hints.dragKey, text: t.ui.hints.drag },
    { key: t.ui.hints.scrollKey, text: t.ui.hints.scroll },
    { key: t.ui.hints.clickKey, text: t.ui.hints.click },
  ]
  return (
    <motion.div
      className="exp-hints"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {hints.map((h) => (
        <div className="exp-hint" key={h.key}>
          <span className="exp-hint-key">{h.key}</span>
          <span>{h.text}</span>
        </div>
      ))}
    </motion.div>
  )
}
