import { motion } from 'framer-motion'
import { useI18n } from '../i18n/LanguageProvider'

export type ViewMode = 'realistic' | 'educational'

type ModeToggleProps = {
  mode: ViewMode
  onChange: (mode: ViewMode) => void
}

/**
 * Top-right segmented switch between the pure cinematic view (Realistic) and
 * the annotated exploration view (Educational). The active pill slides between
 * options with a shared layout animation.
 */
export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  const { t } = useI18n()
  const modes: { id: ViewMode; label: string }[] = [
    { id: 'realistic', label: t.ui.modeRealistic },
    { id: 'educational', label: t.ui.modeEducational },
  ]
  return (
    <div className="exp-mode" role="tablist" aria-label="View mode">
      {modes.map((m) => {
        const active = mode === m.id
        return (
          <button
            key={m.id}
            role="tab"
            aria-selected={active}
            className={`exp-mode-btn ${active ? 'is-active' : ''}`}
            onClick={() => onChange(m.id)}
          >
            {active && (
              <motion.span
                layoutId="exp-mode-pill"
                className="exp-mode-pill"
                style={{ left: 4, right: 4 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            {m.label}
          </button>
        )
      })}
    </div>
  )
}
