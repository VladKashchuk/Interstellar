import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { inSphere } from 'maath/random'

/**
 * Deep-space star field, built from two independent shells:
 *
 *  - a far, dense layer (most of the sky)
 *  - a near, sparse layer that drifts slightly faster → real depth parallax
 *    on top of the natural parallax from orbiting the camera
 *
 * Each star carries its own size, tint and twinkle phase as vertex
 * attributes; a custom point shader renders soft round sprites (no square
 * GL_POINTS artifacts) with a gentle luminosity flicker. A small fraction
 * of stars is promoted to "hero" stars — larger, brighter, bloom-friendly.
 */

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute vec3  aColor;
  attribute float aPhase;

  uniform float uScale; // converts world size → screen pixels

  varying vec3  vColor;
  varying float vPhase;

  void main() {
    vColor = aColor;
    vPhase = aPhase;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // Perspective attenuation: nearer stars render larger
    gl_PointSize = aSize * uScale / max(-mv.z, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`

const fragmentShader = /* glsl */ `
  uniform float uTime;

  varying vec3  vColor;
  varying float vPhase;

  void main() {
    // Soft circular falloff: bright core, feathered edge
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(1.0, 0.0, d);
    core *= core * core;

    // Subtle twinkle, desynchronized per star
    float tw = 0.82 + 0.18 * sin(uTime * 1.7 + vPhase);

    gl_FragColor = vec4(vColor * core * tw, core);
  }
`

// Realistic-ish stellar palette: mostly cool whites, some warm, a few blue
const PALETTE: [number, number, number][] = [
  [0.78, 0.82, 1.0], // cool white-blue (common)
  [0.92, 0.93, 1.0], // white
  [1.0, 0.91, 0.78], // warm yellow-white
  [1.0, 0.78, 0.62], // orange dwarf
  [0.62, 0.72, 1.0], // hot blue
]

type StarLayerProps = {
  count: number
  minRadius: number
  maxRadius: number
  baseSize: number
  /** Fraction of stars promoted to large bright "hero" stars */
  heroChance: number
  /** Slow whole-layer drift speed (differential per layer → parallax) */
  driftSpeed: number
  seed: number
}

function StarLayer({ count, minRadius, maxRadius, baseSize, heroChance, driftSpeed, seed }: StarLayerProps) {
  const ref = useRef<THREE.Points>(null)
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  const { positions, sizes, colors, phases } = useMemo(() => {
    const positions = inSphere(new Float32Array(count * 3), { radius: 1 }) as Float32Array
    const sizes = new Float32Array(count)
    const colors = new Float32Array(count * 3)
    const phases = new Float32Array(count)

    // Deterministic pseudo-random stream so layers differ but stay stable
    let s = seed
    const rand = () => {
      s = (s * 16807) % 2147483647
      return (s - 1) / 2147483646
    }

    for (let i = 0; i < count; i++) {
      // Remap unit-sphere points into a [min..max] shell — keeps the
      // immediate neighborhood of the black hole star-free
      const x = positions[i * 3]
      const y = positions[i * 3 + 1]
      const z = positions[i * 3 + 2]
      const len = Math.sqrt(x * x + y * y + z * z) || 1
      const newLen = minRadius + rand() * (maxRadius - minRadius)
      const k = newLen / len
      positions[i * 3] *= k
      positions[i * 3 + 1] *= k
      positions[i * 3 + 2] *= k

      // Size distribution skewed toward small, with rare hero stars
      const hero = rand() < heroChance
      sizes[i] = hero ? baseSize * (2.6 + rand() * 1.8) : baseSize * (0.5 + Math.pow(rand(), 2.2) * 1.1)

      const [r, g, b] = PALETTE[Math.floor(rand() * PALETTE.length)]
      const brightness = hero ? 1.0 : 0.5 + rand() * 0.5
      colors[i * 3] = r * brightness
      colors[i * 3 + 1] = g * brightness
      colors[i * 3 + 2] = b * brightness

      phases[i] = rand() * Math.PI * 2
    }
    return { positions, sizes, colors, phases }
  }, [count, minRadius, maxRadius, baseSize, heroChance, seed])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: 300 },
    }),
    [],
  )

  useFrame(({ size, viewport }, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * driftSpeed
    }
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta
      // Keep point sizes proportional to actual framebuffer height
      materialRef.current.uniforms.uScale.value = size.height * viewport.dpr * 0.28
    }
  })

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aColor" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export function StarField() {
  return (
    <group>
      {/* Far shell: the bulk of the sky, slow drift */}
      <StarLayer
        count={5500}
        minRadius={120}
        maxRadius={220}
        baseSize={2.2}
        heroChance={0.012}
        driftSpeed={0.0035}
        seed={1234567}
      />
      {/* Near shell: sparse, larger, drifts faster → depth parallax */}
      <StarLayer
        count={1300}
        minRadius={55}
        maxRadius={110}
        baseSize={2.9}
        heroChance={0.03}
        driftSpeed={0.007}
        seed={7654321}
      />
    </group>
  )
}
