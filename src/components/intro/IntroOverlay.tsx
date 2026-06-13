import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useI18n } from '../../i18n/LanguageProvider'
import {
  BACKDROP_FADE_MS,
  TITLE_IN_AT,
  TITLE_OUT_AT,
  TITLE_FADE_MS,
  SKIP_APPEAR_AT,
} from './introTimeline'

type IntroOverlayProps = {
  /** True once Skip was pressed — everything fades out quickly. */
  skipping: boolean
  onSkip: () => void
}

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * The cinematic overlay: an opaque black backdrop that lifts to reveal the
 * star field (Stage 1), the staged title card (Stage 2), and an always-present
 * Skip control. The camera flythrough (Stages 3–7) happens behind it in 3D.
 *
 * Timing comes entirely from IntroTimeline so the fades line up with the
 * camera path. Pressing Skip flips `skipping`, collapsing every element fast.
 */
export function IntroOverlay({ skipping, onSkip }: IntroOverlayProps) {
  const { t } = useI18n()
  const [showTitle, setShowTitle] = useState(false)
  const [showSkip, setShowSkip] = useState(false)

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setShowTitle(true), TITLE_IN_AT),
      window.setTimeout(() => setShowTitle(false), TITLE_OUT_AT),
      window.setTimeout(() => setShowSkip(true), SKIP_APPEAR_AT),
    ]
    return () => timers.forEach(clearTimeout)
  }, [])

  const titleVisible = showTitle && !skipping

  return (
    <div className="intro-root">
      {/* Stage 1 — black screen lifting to reveal stars + distant glow. */}
      <motion.div
        className="intro-backdrop"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={
          skipping
            ? { duration: 0.45, ease: 'easeInOut' }
            : { duration: BACKDROP_FADE_MS / 1000, delay: 0.25, ease: 'easeInOut' }
        }
      />

      {/* Stage 2 — title card (wrapper centers, inner animates). */}
      <div className="intro-title-wrap">
        <motion.div
          className="intro-title"
          initial={false}
          animate={{
            opacity: titleVisible ? 1 : 0,
            y: titleVisible ? 0 : 14,
            filter: titleVisible ? 'blur(0px)' : 'blur(6px)',
          }}
          transition={{
            duration: (skipping ? 350 : TITLE_FADE_MS) / 1000,
            ease: EASE,
          }}
        >
          <p className="intro-kicker">{t.ui.kicker}</p>
          <h1 className="intro-heading">{t.ui.title}</h1>
          <p className="intro-sub">{t.ui.subtitle}</p>
        </motion.div>
      </div>

      {/* Skip — discreet, but available the whole time. */}
      <motion.button
        className="intro-skip"
        type="button"
        onClick={onSkip}
        initial={{ opacity: 0 }}
        animate={{ opacity: showSkip && !skipping ? 1 : 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        aria-label={t.ui.skipIntro}
      >
        <span>{t.ui.skipIntro}</span>
        <span className="intro-skip-arrow">→</span>
      </motion.button>
    </div>
  )
}
