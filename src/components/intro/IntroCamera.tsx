import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { introState } from '../../state/introState'
import { applyPose, readPose, cameraAt, skipTo, TRAVEL_MS, SKIP_MS } from './introTimeline'

type IntroCameraProps = {
  controls: React.RefObject<OrbitControlsImpl | null>
}

/**
 * Drives the camera during the cinematic intro and hands control back to
 * OrbitControls when it ends. Self-activating: it reads `introState` every
 * frame (set by IntroManager), so it needs no props beyond the controls ref.
 *
 *  - On activation it disables OrbitControls and snaps to the far START pose.
 *  - Each frame it eases along the timeline path toward END.
 *  - On Skip it captures the current pose and eases that → END quickly.
 *  - On deactivation it re-enables OrbitControls, already sitting at END,
 *    so the transition into free interaction is seamless.
 */
export function IntroCamera({ controls }: IntroCameraProps) {
  const camera = useThree((s) => s.camera)
  const wasActive = useRef(false)
  const target = useRef(new THREE.Vector3(0, 0, 0))

  useFrame(() => {
    const c = controls.current

    if (!introState.active) {
      // Just finished → restore interaction once.
      if (wasActive.current) {
        wasActive.current = false
        if (c) {
          c.enabled = true
          c.target.copy(target.current)
          c.update()
        }
      }
      return
    }

    // Use the controls' target if available (origin), else our fallback.
    if (c) target.current.copy(c.target)

    const now = performance.now()

    if (!wasActive.current) {
      // Activation: take over, stamp the start time on OUR clock, and jump to
      // the far starting pose immediately (hidden under the opaque backdrop).
      wasActive.current = true
      introState.startTime = now
      if (c) c.enabled = false
      applyPose(camera, cameraAt(0), target.current)
    }

    if (introState.skipping) {
      // Capture the pose the user skipped from, then ease it to END.
      if (!introState.skipFrom) {
        introState.skipFrom = readPose(camera, target.current)
        introState.skipStartTime = now
      }
      const k = Math.min(1, (now - introState.skipStartTime) / SKIP_MS)
      applyPose(camera, skipTo(introState.skipFrom, k), target.current)
      return
    }

    // Normal flight along the timeline.
    const t = Math.min(1, (now - introState.startTime) / TRAVEL_MS)
    applyPose(camera, cameraAt(t), target.current)
  })

  return null
}
