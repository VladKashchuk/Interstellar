import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Effect, EffectAttribute } from 'postprocessing'
import * as THREE from 'three'

/**
 * Screen-space gravitational lensing, split into TWO effects:
 *
 *  1. <LensWarp> — runs BEFORE bloom. Warps every sample of the rendered
 *     frame with the weak-lens equation  β = θ − s·R²/θ : pixels near the
 *     silhouette show light that originated much closer to the hole, so
 *     background stars stretch into tangential arcs and the disk smears
 *     around the shadow.
 *
 *  2. <ShadowAndPhotonRing> — runs AFTER bloom. Paints the hard black
 *     shadow disc and the analytic photon ring on top.
 *
 * Why the split: postprocessing merges adjacent effects into one pass and
 * samples bloom's blur texture at the warped UV. If the shadow mask lived
 * in the same pass as the warp, bloom would add (un-maskable) glow from
 * the pre-lens frame back over the shadow — a bright radial smear leaking
 * from the Doppler-hot side of the disk into the black disc. Masking after
 * bloom keeps the shadow truly black, and the ring carries its own halo
 * since it can no longer rely on bloom.
 *
 * Both stages are depth-aware: fragments that sit CLOSER to the camera
 * than the hole (the near side of the accretion disk) emit light that
 * never passes near the hole, so they are neither warped nor masked —
 * that's what keeps the bright plasma band crossing *in front of* the
 * shadow, Interstellar-style. (The disk material writes depth for this.)
 *
 * Shadow geometry: the apparent shadow is where β crosses the rendered
 * sphere radius R:  θ_shadow = R · (1 + √(1 + 4s)) / 2.
 */

/** World radius of the event horizon sphere (must match BlackHoleModel). */
const HORIZON_RADIUS = 2.0
/**
 * Apparent shadow radius in units of the sphere's screen radius. A real
 * Schwarzschild shadow is ~1.3 r_s across; we nudge it a touch larger so
 * there's a generous black disc for the lensed arcs to wrap around.
 */
const SHADOW_FACTOR = 1.34
/**
 * Deflection multiplier. The warp samples from β = θ − k·θ_E²/θ, with the
 * Einstein radius θ_E pinned to the SHADOW edge (not buried inside the
 * silhouette as before). That places the zone of huge tangential
 * magnification — where point stars smear into arcs — right where it's
 * visible, hugging the photon ring, and lets it fade smoothly outward.
 * k≈1 makes a pixel one shadow-radius out sample from roughly half that in.
 */
const LENS_STRENGTH = 1.05
/** How far (in shadow radii) the bending stays strong before fading out. */
const LENS_REACH = 2.7

// ---------------------------------------------------------------------------
// Shared screen-space uniforms + the per-frame projection that feeds them
// ---------------------------------------------------------------------------

function makeHoleUniforms() {
  return new Map<string, THREE.Uniform>([
    ['uCenter', new THREE.Uniform(new THREE.Vector2(0.5, 0.5))],
    ['uHoleR', new THREE.Uniform(0.15)],
    ['uShadowR', new THREE.Uniform(0.15 * SHADOW_FACTOR)],
    ['uAspect', new THREE.Uniform(1)],
    ['uStrength', new THREE.Uniform(LENS_STRENGTH)],
    ['uReach', new THREE.Uniform(LENS_REACH)],
    // Depth linearization + foreground split (set per frame)
    ['uNear', new THREE.Uniform(0.1)],
    ['uFar', new THREE.Uniform(800)],
    ['uFrontDist', new THREE.Uniform(10)],
  ])
}

/** GLSL helpers shared by both stages (depth → view distance). */
const depthHelpers = /* glsl */ `
  uniform float uNear;
  uniform float uFar;
  uniform float uFrontDist;

  // Perspective depth buffer value → distance from camera along view ray
  float viewDistance(const in float depth) {
    return uNear * uFar / (uFar - depth * (uFar - uNear));
  }
`

/**
 * Re-projects the hole into screen space every frame so both lens stages
 * track camera orbit, zoom and window resizes exactly.
 */
export function useHoleScreenTracking(effect: Effect) {
  // Scratch vectors reused every frame (no per-frame allocations)
  const center = useMemo(() => new THREE.Vector3(), [])
  const edge = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ camera, size }) => {
    center.set(0, 0, 0).project(camera)

    // A world point one horizon-radius to the camera's right of the hole —
    // its screen distance from the center gives the sphere's screen radius
    edge.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(HORIZON_RADIUS).project(camera)

    const aspect = size.width / size.height
    const cx = center.x * 0.5 + 0.5
    const cy = center.y * 0.5 + 0.5
    const dx = (edge.x * 0.5 + 0.5 - cx) * aspect
    const dy = edge.y * 0.5 + 0.5 - cy
    const holeR = Math.hypot(dx, dy)

    const u = effect.uniforms
    ;(u.get('uCenter')!.value as THREE.Vector2).set(cx, cy)
    u.get('uHoleR')!.value = holeR
    u.get('uShadowR')!.value = holeR * SHADOW_FACTOR
    u.get('uAspect')!.value = aspect

    const persp = camera as THREE.PerspectiveCamera
    u.get('uNear')!.value = persp.near
    u.get('uFar')!.value = persp.far
    // Anything closer than (distance to hole − horizon) is foreground
    const camDist = Math.hypot(camera.position.x, camera.position.y, camera.position.z)
    u.get('uFrontDist')!.value = camDist - HORIZON_RADIUS * 1.15
  })
}

// ---------------------------------------------------------------------------
// Stage 1: UV warp (before bloom)
// ---------------------------------------------------------------------------

const warpFragment = /* glsl */ `
  uniform vec2  uCenter;
  uniform float uHoleR;
  uniform float uShadowR;
  uniform float uAspect;
  uniform float uStrength;
  uniform float uReach;

  ${depthHelpers}

  void mainUv(inout vec2 uv) {
    // 1 where the fragment is foreground plasma in front of the hole —
    // its light reaches the camera in a straight line, so it must not be
    // warped. Soft transition avoids a hard seam at the depth boundary.
    float front = smoothstep(uFrontDist + 0.8, uFrontDist - 0.8, viewDistance(readDepth(uv)));

    vec2 d = uv - uCenter;
    d.x *= uAspect; // work in a space where the hole is circular
    float dist = max(length(d), 1e-5);

    // Lens equation  β = θ − k·θ_E²/θ , with the Einstein radius θ_E pinned
    // to the shadow edge. At θ = θ_E the deflection nearly cancels θ, so the
    // source angle β → 0 and tangential magnification (θ/β) blows up: point
    // stars there smear into bright arcs wrapping the shadow. Outside, the
    // 1/θ tail naturally weakens — multiplied by a smooth window so distant
    // stars are barely touched and the warp never reaches the screen edges.
    float er = uShadowR;
    float reach = uReach * uShadowR;
    float window = exp(-pow(dist / reach, 2.0));
    float defl = uStrength * er * er / dist * window;

    // Source distance from center. Clamp just above 0 so we never flip past
    // the center; pixels that would map inside the shadow are painted black
    // by the later pass anyway, so this region is never actually seen.
    float srcDist = max(dist - defl, uHoleR * 0.06);

    vec2 dir = d / dist;
    vec2 nd = dir * srcDist;
    nd.x /= uAspect;
    // Inward pull keeps the sampled point between center and the pixel, so
    // it can never leave the frame — the clamp is just a hard safety net.
    uv = mix(clamp(uCenter + nd, 0.0, 1.0), uv, front);
  }
`

export class LensWarpEffect extends Effect {
  constructor() {
    super('LensWarp', warpFragment, {
      uniforms: makeHoleUniforms(),
      attributes: EffectAttribute.DEPTH, // exposes depthBuffer + readDepth()
    })
  }
}

// ---------------------------------------------------------------------------
// Stage 2: shadow disc + photon ring (after bloom)
// ---------------------------------------------------------------------------

const shadowRingFragment = /* glsl */ `
  uniform vec2  uCenter;
  uniform float uHoleR;
  uniform float uShadowR;
  uniform float uAspect;
  uniform float uStrength; // unused here, kept for a uniform layout shared with stage 1

  ${depthHelpers}

  void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
    vec2 d = vUv - uCenter; // vUv: original (unwarped) screen coordinates
    d.x *= uAspect;
    float dist = max(length(d), 1e-5);

    // 1 where the fragment is foreground plasma in front of the hole
    // (same soft transition as the warp stage)
    float front = smoothstep(uFrontDist + 0.8, uFrontDist - 0.8, viewDistance(depth));

    // Hard black shadow disc, anti-aliased with a screen-derivative-sized
    // feather (fwidth) instead of a fixed percentage. This keeps the edge a
    // clean ~1px all the way from far away to extreme close-up — no faceted
    // or stair-stepped silhouette when the shadow fills the screen.
    float aa = max(fwidth(dist), 1e-5);
    float shadow = smoothstep(uShadowR - aa, uShadowR + aa, dist);
    shadow = max(shadow, front);
    vec3 col = inputColor.rgb * shadow;

    // Photon ring: a thin, intense core plus a soft outer halo (the halo is
    // the ring's own glow, since the real bloom pass already ran). The core
    // width is held to a fixed fraction of the shadow radius and AA-clamped,
    // so it stays smooth and never thinner than a pixel at any zoom.
    float x = (dist - uShadowR) / max(uShadowR, 1e-5); // signed, shadow-relative
    float coreW = max(0.018, aa / max(uShadowR, 1e-5) * 1.5);
    float core = exp(-(x * x) / (coreW * coreW));
    // Tighter outward halo so it doesn't drown the thin ring of lensed stars
    // (the Einstein-ring magnification) that forms just outside the shadow.
    float halo = exp(-abs(x) * 9.0) * (x > 0.0 ? 0.22 : 0.15); // dim inward bleed
    // Relativistic asymmetry: the approaching (screen-right) limb is brighter
    float aniso = 1.0 + 0.34 * (d.x / dist);
    vec3 ringColor = vec3(1.0, 0.92, 0.78);
    col += ringColor * (core * 2.1 + halo) * aniso * (1.0 - front * 0.85);

    outputColor = vec4(col, inputColor.a);
  }
`

export class ShadowRingEffect extends Effect {
  constructor() {
    super('ShadowAndPhotonRing', shadowRingFragment, {
      uniforms: makeHoleUniforms(),
      attributes: EffectAttribute.DEPTH,
    })
  }
}
