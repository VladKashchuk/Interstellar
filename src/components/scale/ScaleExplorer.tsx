import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { motion } from 'framer-motion'
import * as THREE from 'three'
import { SCALE_OBJECTS, SCALE_COUNT } from '../../data/scaleData'
import { useI18n } from '../../i18n/LanguageProvider'
import { ScaleObject } from './ScaleObject'
import { ScalePanel } from './ScalePanel'
import { ScaleNavigation } from './ScaleNavigation'

type ScaleExplorerProps = {
  /** Leave the Scale Explorer and return to the exploration view. */
  onClose: () => void
  /**
   * Object to open on. Future Guided Tour can deep-link here, e.g.
   * <ScaleExplorer startIndex={indexOf('m87')} onClose={...} />.
   */
  startIndex?: number
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Camera framing for object i: centered, far enough to fill ~the same screen
 *  fraction, with a slight elevation. Neighbours then read at their true
 *  compressed sizes, which is what conveys the relative scale. */
function framing(i: number) {
  const o = SCALE_OBJECTS[i]
  const r = o.displayRadius
  return {
    pos: new THREE.Vector3(o.x, r * 0.32 + 1.4, r * 4.6 + 3),
    target: new THREE.Vector3(o.x, 0, 0),
  }
}

/* ---- guided camera that flies between objects ---------------------------- */
function ScaleCameraRig({ index }: { index: number }) {
  const camera = useThree((s) => s.camera)
  const fromPos = useRef(new THREE.Vector3())
  const toPos = useRef(new THREE.Vector3())
  const fromTgt = useRef(new THREE.Vector3())
  const toTgt = useRef(new THREE.Vector3())
  const lookAt = useRef(new THREE.Vector3())
  const t = useRef(1)
  const inited = useRef(false)

  useEffect(() => {
    const f = framing(index)
    if (!inited.current) {
      // Snap to the first framing on open.
      camera.position.copy(f.pos)
      lookAt.current.copy(f.target)
      camera.lookAt(f.target)
      inited.current = true
      t.current = 1
      return
    }
    // Animate from wherever we are to the new framing.
    fromPos.current.copy(camera.position)
    toPos.current.copy(f.pos)
    fromTgt.current.copy(lookAt.current)
    toTgt.current.copy(f.target)
    t.current = 0
  }, [index, camera])

  useFrame((_, dt) => {
    if (t.current >= 1) return
    t.current = Math.min(1, t.current + dt / 1.7) // ~1.7s cinematic glide
    const e = easeInOutCubic(t.current)
    camera.position.lerpVectors(fromPos.current, toPos.current, e)
    lookAt.current.lerpVectors(fromTgt.current, toTgt.current, e)
    camera.lookAt(lookAt.current)
  })

  return null
}

/* ---- premium star backdrop -----------------------------------------------
   Matches the main scene's star language: soft round points, a stellar tint
   palette, occasional bright "hero" stars, gentle twinkle, and two depth
   layers that drift at different rates for subtle parallax. Self-contained,
   sits far behind everything, and is deliberately understated. */
const STAR_VERT = /* glsl */ `
  attribute float aSize; attribute vec3 aColor; attribute float aPhase;
  uniform float uScale;
  varying vec3 vColor; varying float vPhase;
  void main(){
    vColor = aColor; vPhase = aPhase;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / max(-mv.z, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`
const STAR_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vColor; varying float vPhase;
  void main(){
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(1.0, 0.0, d); core *= core * core;
    float tw = 0.8 + 0.2 * sin(uTime * 1.6 + vPhase);
    gl_FragColor = vec4(vColor * core * tw, core);
  }
`
const STAR_PALETTE: [number, number, number][] = [
  [0.78, 0.82, 1.0],
  [0.92, 0.93, 1.0],
  [1.0, 0.91, 0.78],
  [1.0, 0.8, 0.64],
  [0.64, 0.74, 1.0],
]

function StarLayer({ count, rMin, rMax, baseSize, heroChance, drift, seed }: {
  count: number; rMin: number; rMax: number; baseSize: number; heroChance: number; drift: number; seed: number
}) {
  const group = useRef<THREE.Points>(null)
  const mat = useRef<THREE.ShaderMaterial>(null)
  const cx = SCALE_OBJECTS[Math.floor(SCALE_COUNT / 2)].x

  const { positions, sizes, colors, phases } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const colors = new Float32Array(count * 3)
    const phases = new Float32Array(count)
    let s = seed
    const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
    for (let i = 0; i < count; i++) {
      const u = rand() * 2 - 1
      const th = rand() * Math.PI * 2
      const rxy = Math.sqrt(1 - u * u)
      const rad = rMin + rand() * (rMax - rMin)
      positions[i * 3] = cx + Math.cos(th) * rxy * rad
      positions[i * 3 + 1] = u * rad
      positions[i * 3 + 2] = Math.sin(th) * rxy * rad
      const hero = rand() < heroChance
      sizes[i] = hero ? baseSize * (2.8 + rand() * 1.8) : baseSize * (0.5 + Math.pow(rand(), 2.2) * 1.1)
      const [r, g, b] = STAR_PALETTE[Math.floor(rand() * STAR_PALETTE.length)]
      const br = hero ? 1.0 : 0.5 + rand() * 0.5
      colors[i * 3] = r * br; colors[i * 3 + 1] = g * br; colors[i * 3 + 2] = b * br
      phases[i] = rand() * Math.PI * 2
    }
    return { positions, sizes, colors, phases }
  }, [count, rMin, rMax, baseSize, heroChance, seed, cx])

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uScale: { value: 320 } }), [])

  useFrame(({ size, viewport }, dt) => {
    if (group.current) group.current.rotation.y += dt * drift
    if (mat.current) {
      mat.current.uniforms.uTime.value += dt
      mat.current.uniforms.uScale.value = size.height * viewport.dpr * 0.3
    }
  })

  return (
    <points ref={group} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aColor" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={STAR_VERT}
        fragmentShader={STAR_FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function ScaleStars() {
  return (
    <group>
      <StarLayer count={3200} rMin={900} rMax={1700} baseSize={2.0} heroChance={0.012} drift={0.0035} seed={9281} />
      <StarLayer count={1100} rMin={450} rMax={820} baseSize={2.6} heroChance={0.03} drift={0.0075} seed={4127} />
    </group>
  )
}

/* ---- post-processing: matches the main scene's cinematic grade ----------- */
function ScaleEffects() {
  return (
    <EffectComposer multisampling={0}>
      {/* Picks up the HDR Sun + photon rings; planets stay below threshold */}
      <Bloom mipmapBlur intensity={0.7} luminanceThreshold={0.85} luminanceSmoothing={0.22} radius={0.6} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.24} darkness={0.58} eskil={false} />
    </EffectComposer>
  )
}

/**
 * ScaleExplorer — a dedicated comparison experience rendered in its own Canvas
 * overlaid (with a crossfade) above the untouched black-hole scene. Objects are
 * laid in a row at log-compressed sizes; a guided camera glides between them as
 * the user steps with Prev/Next (or the arrow keys).
 */
export function ScaleExplorer({ onClose, startIndex = 0 }: ScaleExplorerProps) {
  const { t } = useI18n()
  const [index, setIndex] = useState(startIndex)
  const obj = SCALE_OBJECTS[index]

  const prev = () => setIndex((i) => Math.max(0, i - 1))
  const next = () => setIndex((i) => Math.min(SCALE_COUNT - 1, i + 1))

  // Keyboard navigation for a premium feel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <motion.div
      className="scale-root"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7, ease: 'easeInOut' }}
    >
      <Canvas
        camera={{ fov: 45, position: [0, 4, 40], near: 0.1, far: 4000 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#02030a']} />
        <ScaleStars />
        {SCALE_OBJECTS.map((o, i) => (
          <ScaleObject key={o.id} data={o} active={i === index} label={t.scale.objects[o.id].name} />
        ))}
        <ScaleCameraRig index={index} />
        <ScaleEffects />
      </Canvas>

      {/* DOM UI layer (pointer-events:none except on controls) */}
      <div className="scale-ui">
        <div className="exp-header scale-header">
          <p className="exp-header-kicker">{t.scale.kicker}</p>
          <h1 className="exp-title">{t.scale.title}</h1>
          <p className="exp-subtitle">{t.scale.subtitle}</p>
        </div>

        <button className="scale-close" onClick={onClose} aria-label={t.scale.exit}>
          <span className="scale-close-icon">‹</span> {t.scale.exit}
        </button>

        <ScalePanel object={obj} index={index} total={SCALE_COUNT} />
        <ScaleNavigation index={index} onPrev={prev} onNext={next} />
      </div>
    </motion.div>
  )
}
