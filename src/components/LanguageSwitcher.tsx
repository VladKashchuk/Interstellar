import { motion } from 'framer-motion'
import { useI18n } from '../i18n/LanguageProvider'
import type { Lang } from '../i18n/translations'

const OPTIONS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'ua', label: 'UA' },
]

/**
 * Minimal EN / UA segmented toggle, styled like the view-mode switch. Writes
 * the choice through to localStorage via the language provider and updates all
 * translated text live. Not visually dominant — a small chip among the top
 * controls.
 */
export function LanguageSwitcher() {
  const { lang, setLang } = useI18n()
  return (
    <div className="exp-lang" role="group" aria-label="Language">
      {OPTIONS.map((o) => {
        const active = lang === o.id
        return (
          <button
            key={o.id}
            className={`exp-lang-btn ${active ? 'is-active' : ''}`}
            aria-pressed={active}
            onClick={() => setLang(o.id)}
          >
            {active && (
              <motion.span
                layoutId="exp-lang-pill"
                className="exp-lang-pill"
                style={{ inset: 3 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
