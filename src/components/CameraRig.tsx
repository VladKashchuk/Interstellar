import { useEffect, useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { CameraView } from '../data/educationalData'
import { publishCamera, clearCamera } from '../state/projection'

type CameraRigProps = {
  controls: React.RefObject<OrbitControlsImpl | null>
  /** The pose to fly to; bump `focusNonce` to (re)trigger the flight. */
  focusView: CameraView | null
  focusNonce: number
}

const DURATION = 1.7 // seconds for a focus flight
const deg = THREE.MathUtils.degToRad
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

/**
 * CameraRig lives inside the Canvas and does two jobs:
 *
 *  1. Publishes the live camera to the projection store so the DOM marker
 *     overlay (outside the Canvas) can project anchors to screen pixels.
 *  2. Flies the camera to a feature's framing when one is selected, by
 *     interpolating OrbitControls' own spherical coordinates so the move
 *     arcs smoothly around the hole. The flight yields the instant the user
 *     grabs the controls, so it never feels like it's fighting them.
 *
 * It does not change any existing control configuration — it only animates.
 */
export function CameraRig({ controls, focusView, focusNonce }: CameraRigProps) {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  // Publish camera to the projection bridge for the lifetime of the scene.
  useEffect(() => {
    publishCamera(camera, gl.domElement)
    return () => clearCamera()
  }, [camera, gl])

  // Animation state held in refs (never triggers React re-renders).
  const anim = useRef({
    active: false,
    t: 0,
    from: new THREE.Spherical(),
    to: new THREE.Spherical(),
  })

  // Cancel any in-progress flight as soon as the user starts dragging/zooming.
  useEffect(() => {
    const c = controls.current
    if (!c) return
    const cancel = () => {
      if (anim.current.active) {
        anim.current.active = false
        c.enableDamping = true
      }
    }
    c.addEventListener('start', cancel)
    return () => c.removeEventListener('start', cancel)
  }, [controls])

  // Begin a new flight whenever focusNonce changes.
  useEffect(() => {
    const c = controls.current
    if (!c || !focusView) return

    const offset = new THREE.Vector3().copy(camera.position).sub(c.target)
    anim.current.from.setFromVector3(offset)

    // Respect the controls' configured limits so we never fly out of bounds.
    const polar = THREE.MathUtils.clamp(
      deg(focusView.polar),
      c.minPolarAngle + 0.02,
      c.maxPolarAngle - 0.02,
    )
    const radius = THREE.MathUtils.clamp(focusView.radius, c.minDistance, c.maxDistance)

    // Choose the shortest way around in azimuth so it never spins the long way.
    let theta = deg(focusView.azimuth)
    const cur = anim.current.from.theta
    theta = cur + Math.atan2(Math.sin(theta - cur), Math.cos(theta - cur))

    anim.current.to.set(radius, polar, theta)
    anim.current.t = 0
    anim.current.active = true
    c.enableDamping = false // we drive position directly during the flight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNonce])

  const scratch = useRef(new THREE.Spherical()).current

  useFrame((_, delta) => {
    const a = anim.current
    const c = controls.current
    if (!a.active || !c) return

    a.t = Math.min(1, a.t + delta / DURATION)
    const e = easeInOutCubic(a.t)

    // Interpolate radius and angles independently → a smooth orbital arc.
    scratch.radius = THREE.MathUtils.lerp(a.from.radius, a.to.radius, e)
    scratch.phi = THREE.MathUtils.lerp(a.from.phi, a.to.phi, e)
    scratch.theta = THREE.MathUtils.lerp(a.from.theta, a.to.theta, e)
    scratch.makeSafe()

    camera.position.setFromSpherical(scratch).add(c.target)
    c.update()

    if (a.t >= 1) {
      a.active = false
      c.enableDamping = true // hand smooth inertia back to the user
    }
  })

  return null
}
