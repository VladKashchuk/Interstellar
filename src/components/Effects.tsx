import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { EffectComposer } from '@react-three/postprocessing'
import {
  BloomEffect,
  EffectPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing'
import { LensWarpEffect, ShadowRingEffect, useHoleScreenTracking } from './GravitationalLensing'

/**
 * Post-processing chain with EXPLICIT pass boundaries.
 *
 * The composer normally merges adjacent effects into a single fullscreen
 * pass — but merging the lens warp with bloom makes bloom composite its
 * blur (built from the PRE-warp frame) at warped coordinates, spraying
 * disk light back inside the shadow. Hand-built EffectPass instances pin
 * the order down:
 *
 *  1. LensWarp        — bends the raw HDR frame around the hole
 *  2. Bloom           — blurs the *already warped* frame (HDR threshold:
 *                       only the white-hot rim and lensed highlights glow)
 *  3. Shadow + ring,  — hard black shadow disc and the photon ring on top
 *     ToneMapping,      of everything, then ACES filmic for cinematic
 *     Vignette          contrast and a subtle corner falloff
 *
 * multisampling=0: MSAA is wasted here — hard geometry edges are hidden
 * by the shadow mask and faded disk edges, and skipping it keeps the
 * HDR buffers cheap on mobile GPUs.
 */
export function Effects() {
  const camera = useThree((s) => s.camera)

  const { warp, shadowRing, passes } = useMemo(() => {
    const warp = new LensWarpEffect()
    const shadowRing = new ShadowRingEffect()

    const bloom = new BloomEffect({
      mipmapBlur: true,
      // Lower intensity + higher threshold: only the hot inner rim and the
      // magnified lensed highlights bloom, so the bulk of the disk keeps its
      // warm detail instead of washing out to white.
      intensity: 0.38,
      luminanceThreshold: 1.18,
      luminanceSmoothing: 0.22,
      radius: 0.5,
    })
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })
    const vignette = new VignetteEffect({ offset: 0.22, darkness: 0.62, eskil: false })

    return {
      warp,
      shadowRing,
      passes: [
        new EffectPass(camera, warp),
        new EffectPass(camera, bloom),
        new EffectPass(camera, shadowRing, tone, vignette),
      ],
    }
    // Classes in the deps: on Vite HMR the module re-evaluates and produces
    // new class objects, forcing a rebuild of the compiled shaders instead
    // of serving stale memoized instances.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, LensWarpEffect, ShadowRingEffect])

  useEffect(() => {
    return () => {
      for (const pass of passes) pass.dispose()
    }
  }, [passes])

  useHoleScreenTracking(warp)
  useHoleScreenTracking(shadowRing)

  return (
    <EffectComposer multisampling={0}>
      {passes.map((pass, i) => (
        <primitive key={i} object={pass} />
      ))}
    </EffectComposer>
  )
}
