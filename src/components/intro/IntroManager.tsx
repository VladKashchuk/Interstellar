import { useEffect, useRef, useState } from 'react'
import { beginIntro, endIntro, requestSkip } from '../../state/introState'
import { IntroOverlay } from './IntroOverlay'
import { TOTAL_MS, SKIP_MS } from './introTimeline'

type IntroManagerProps = {
  /**
   * Called when the intro finishes (naturally or via Skip). App decides what
   * comes next. Today that's the exploration view; a future phase can route
   * first-time visitors through the Guided Tour here instead:
   *
   *   onComplete={() => (firstVisit ? startGuidedTour() : enterExploration())}
   */
  onComplete: () => void
}

/**
 * Owns one intro run's lifecycle. Mounting it (or remounting via a changed
 * React key on replay) starts the flight; it drives `introState` for the
 * in-Canvas IntroCamera, schedules completion, handles Skip, and renders the
 * overlay. It holds NO camera logic itself — that lives in IntroCamera — which
 * keeps the DOM and 3D concerns cleanly separated and easy to extend.
 */
export function IntroManager({ onComplete }: IntroManagerProps) {
  const [skipping, setSkipping] = useState(false)
  const completeTimer = useRef<number | undefined>(undefined)
  const done = useRef(false)

  // Start (or restart, on remount) the run.
  useEffect(() => {
    beginIntro()
    completeTimer.current = window.setTimeout(finish, TOTAL_MS)

    return () => {
      // Safety on unmount: stop the run and clear timers.
      clearTimeout(completeTimer.current)
      endIntro()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function finish() {
    if (done.current) return
    done.current = true
    clearTimeout(completeTimer.current)
    endIntro() // IntroCamera restores OrbitControls on its next frame
    onComplete()
  }

  function handleSkip() {
    if (skipping || done.current) return
    setSkipping(true)
    requestSkip() // IntroCamera fast-forwards to the final pose
    clearTimeout(completeTimer.current)
    completeTimer.current = window.setTimeout(finish, SKIP_MS)
  }

  return <IntroOverlay skipping={skipping} onSkip={handleSkip} />
}
