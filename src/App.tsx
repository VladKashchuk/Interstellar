import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BlackHoleScene } from './components/BlackHoleScene'
import { ConstellationLayer } from './components/markers/ConstellationLayer'
import { InfoPanel } from './components/InfoPanel'
import { ModeToggle, type ViewMode } from './components/ModeToggle'
import { MarkerNavigation } from './components/MarkerNavigation'
import { HeaderHud } from './components/HeaderHud'
import { ControlHints } from './components/ControlHints'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import { IntroManager } from './components/intro/IntroManager'
import { ScaleExplorer } from './components/scale/ScaleExplorer'
import { GuidedTour } from './components/tour/GuidedTour'
import { UI_FADE_MS } from './components/intro/introTimeline'
import { FEATURES, getFeature } from './data/educationalData'
import { isTourCompleted, markTourCompleted } from './state/tourProgress'
import { useI18n } from './i18n/LanguageProvider'
import './styles/exploration.css'
import './styles/intro.css'
import './styles/scale.css'
import './styles/tour.css'

/** Top-level experience phase: intro → (guided tour, first visit only) → exploration. */
type Phase = 'intro' | 'tour' | 'exploration'

/**
 * App shell + state hub.
 *
 * Owns the experience phase, the educational UI state (view mode, selection,
 * hover, focus nonce) and whether the Scale Explorer is open. The Guided Tour
 * is purely a director: it calls the SAME selection/scale handlers the user's
 * own controls use, so camera flights, markers, panel and scale behave
 * identically whether driven by hand or by the tour.
 *
 * First-visit logic: the intro always plays; afterwards the tour autostarts
 * only if it hasn't been completed before (localStorage). Completing/skipping
 * marks it done; the user can still replay it from the top controls.
 */
export default function App() {
  const { t } = useI18n()

  const [phase, setPhase] = useState<Phase>('intro')
  const [scaleOpen, setScaleOpen] = useState(false)

  const [mode, setMode] = useState<ViewMode>('educational')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  // Bumped on every selection so CameraRig (re)starts a flight, even when
  // re-selecting the same feature.
  const [focusNonce, setFocusNonce] = useState(0)

  const educational = mode === 'educational'
  const activeFeature = getFeature(activeId)
  const focusView = activeFeature?.view ?? null
  const inTour = phase === 'tour'

  /** Select a feature: highlight it, open the panel, and fly the camera in. */
  const selectFeature = useCallback((id: string) => {
    setActiveId(id)
    setFocusNonce((n) => n + 1)
  }, [])

  const clearFocus = useCallback(() => setActiveId(null), [])
  const openScale = useCallback((open: boolean) => setScaleOpen(open), [])

  /** Begin the guided tour (annotations on, clean slate). */
  const startTour = useCallback(() => {
    setMode('educational')
    setActiveId(null)
    setScaleOpen(false)
    setPhase('tour')
  }, [])

  /** Tour finished or skipped — never autostart again; back to exploration. */
  const finishTour = useCallback(() => {
    markTourCompleted()
    setScaleOpen(false)
    setActiveId(null)
    setPhase('exploration')
  }, [])

  /** Intro hand-off: first-time visitors get the tour, returning ones don't. */
  const enterAfterIntro = useCallback(() => {
    if (isTourCompleted()) setPhase('exploration')
    else startTour()
  }, [startTour])

  const changeMode = useCallback((next: ViewMode) => {
    setMode(next)
    if (next === 'realistic') {
      setActiveId(null)
      setHoveredId(null)
    }
  }, [])

  /** Step through features in order (wraps around); starts at the first. */
  const step = useCallback(
    (dir: 1 | -1) => {
      const i = FEATURES.findIndex((f) => f.id === activeId)
      const next = i === -1 ? (dir === 1 ? 0 : FEATURES.length - 1) : (i + dir + FEATURES.length) % FEATURES.length
      selectFeature(FEATURES[next].id)
    },
    [activeId, selectFeature],
  )

  const showOverlay = phase !== 'intro'
  const showFreeControls = phase === 'exploration'

  return (
    <>
      {/* The 3D experience — drives camera flights from focusView/focusNonce. */}
      <BlackHoleScene focusView={focusView} focusNonce={focusNonce} />

      {/* Educational overlay — shown during the tour AND exploration. During
          the tour (or with the Scale Explorer open) it's inert: the markers and
          info panel are display-only and driven by the tour. */}
      <AnimatePresence>
        {showOverlay && (
          <motion.div
            key="overlay"
            className="exp-overlay"
            inert={scaleOpen || inTour || undefined}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: UI_FADE_MS / 1000, ease: 'easeOut' }}
          >
            <HeaderHud />

            {/* Top-right control cluster — free exploration only. */}
            {showFreeControls && (
              <div className="exp-topbar">
                <LanguageSwitcher />
                <button className="exp-scale-btn" onClick={() => setScaleOpen(true)}>
                  <span className="exp-scale-btn-icon" aria-hidden>
                    ⊙
                  </span>
                  {t.ui.scaleExplorer}
                </button>
                <button className="exp-replay-tour" onClick={startTour}>
                  <span className="exp-replay-tour-icon" aria-hidden>
                    ↻
                  </span>
                  {t.ui.replayTour}
                </button>
                <ModeToggle mode={mode} onChange={changeMode} />
              </div>
            )}

            <AnimatePresence>
              {showFreeControls && educational && <ControlHints key="hints" />}
            </AnimatePresence>

            <ConstellationLayer
              visible={educational}
              activeId={activeId}
              hoveredId={hoveredId}
              onHover={setHoveredId}
              onSelect={selectFeature}
            />

            <InfoPanel
              feature={educational ? activeFeature : null}
              total={FEATURES.length}
              onClose={clearFocus}
            />

            <AnimatePresence>
              {showFreeControls && educational && (
                <MarkerNavigation key="nav" activeId={activeId} onPrev={() => step(-1)} onNext={() => step(1)} />
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scale Explorer — separate Canvas overlay (used by both the user and
          the tour's scale step). */}
      <AnimatePresence>
        {scaleOpen && <ScaleExplorer key="scale" onClose={() => setScaleOpen(false)} />}
      </AnimatePresence>

      {/* Guided Tour director + card (mounts only during the tour phase). */}
      {inTour && (
        <GuidedTour
          onFocusFeature={selectFeature}
          onClearFocus={clearFocus}
          onScale={openScale}
          onFinish={finishTour}
        />
      )}

      {/* Cinematic intro — always first; refresh to replay it. */}
      {phase === 'intro' && <IntroManager onComplete={enterAfterIntro} />}
    </>
  )
}
