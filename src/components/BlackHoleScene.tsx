import { useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { BlackHoleModel } from './BlackHoleModel'
import { AccretionDisk } from './AccretionDisk'
import { StarField } from './StarField'
import { Effects } from './Effects'
import { CameraRig } from './CameraRig'
import { IntroCamera } from './intro/IntroCamera'
import type { CameraView } from '../data/educationalData'

type BlackHoleSceneProps = {
  /** Camera framing to fly to when a feature is focused (null = no flight). */
  focusView?: CameraView | null
  /** Bump to (re)trigger a flight toward focusView. */
  focusNonce?: number
}

/**
 * Root 3D scene: camera, controls and every object in space.
 *
 * Scale convention: 1 world unit ≈ 1 Schwarzschild radius of the hole
 * (event horizon sphere has radius 2 → everything is sized relative to it).
 */
export function BlackHoleScene({ focusView = null, focusNonce = 0 }: BlackHoleSceneProps) {
  // Ref to the underlying three OrbitControls, shared with the CameraRig so
  // it can animate focus flights and yield to user input.
  const controlsRef = useRef<OrbitControlsImpl | null>(null)

  return (
    <Canvas
      // Slightly elevated start position so the disk reads as an ellipse
      camera={{ position: [0, 3.0, 13.5], fov: 55, near: 0.1, far: 800 }}
      // Cap device-pixel-ratio at 2 — retina-sharp without melting mobile GPUs
      dpr={[1, 2]}
      // Canvas MSAA is pointless once EffectComposer renders to its own
      // HDR buffers — disabling it saves fillrate
      gl={{ antialias: false }}
    >
      {/* Deep-space background: not pure black so the lensed shadow
          stays readable against it */}
      <color attach="background" args={['#020208']} />

      <StarField />
      {/* Small core sphere — the visible horizon is painted by the lens
          (see BlackHoleModel for why it must be smaller than the horizon) */}
      <BlackHoleModel radius={0.9} />
      {/* Inner radius hugs the horizon: any visible gap between it and the
          plasma would be smeared into dark wedges by the lens */}
      <AccretionDisk innerRadius={2.05} outerRadius={9} />

      {/* Lensing + photon ring + bloom + ACES + vignette */}
      <Effects />

      {/* Publishes the camera to the marker overlay and runs focus flights */}
      <CameraRig controls={controlsRef} focusView={focusView} focusNonce={focusNonce} />

      {/* Cinematic intro flight (self-activates from introState; disables
          OrbitControls while playing and restores them when it ends) */}
      <IntroCamera controls={controlsRef} />

      {/* Drag-to-rotate + scroll/pinch-to-zoom with inertia.
          Damping is what gives the camera its smooth "weighted" feel.
          Polar clamp keeps the camera a few degrees above the disk plane:
          the zero-thickness disk and the screen-space lens both degrade
          in the exact edge-on view, so we steer around it. */}
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        minDistance={3.4}
        maxDistance={45}
        rotateSpeed={0.6}
        zoomSpeed={0.7}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI / 2 - 0.12}
      />
    </Canvas>
  )
}
