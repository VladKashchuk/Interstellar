import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { ScaleObject as ScaleObjectType } from '../../data/scaleData'

type ScaleObjectProps = {
  data: ScaleObjectType
  active: boolean
  /** Localized name for the in-scene chip (passed in: context isn't bridged
   *  into the R3F Canvas, so the parent resolves the translation). */
  label: string
}

/**
 * ScaleObject — premium, texture-free renderings of each comparison body.
 *
 * Procedural (value-noise fbm) so there are no assets, yet each object reads
 * instantly. Lighting is baked into the shaders (fixed world key light +
 * fresnel rim + ambient) for consistent, physically-inspired shading.
 *
 * Focal hierarchy: a per-object `uDim` (eased toward 1 when active, ~0.4 when
 * not) keeps the active object the clear focal point while previous objects
 * stay visible only as dim references. Purely visual — no navigation, camera,
 * data, panel or scale logic is touched here.
 */

/** Shared world-space key-light direction (upper-right-front). */
const KEY_DIR = new THREE.Vector3(0.6, 0.42, 0.66).normalize()
/** Brightness of inactive objects (focal hierarchy). */
const DIM = 0.4

/** Eased dim value (1 = active focal, DIM = backgrounded). Smooth on nav. */
function useDim(active: boolean) {
  const ref = useRef(active ? 1 : DIM)
  const activeRef = useRef(active)
  activeRef.current = active
  useFrame((_, dt) => {
    const target = activeRef.current ? 1 : DIM
    ref.current += (target - ref.current) * Math.min(1, dt * 3.5)
  })
  return ref
}

/* ---- shared GLSL ---------------------------------------------------------- */
const NOISE = /* glsl */ `
  float hash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float vnoise(vec3 x){
    vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i+vec3(0,0,0)), hash(i+vec3(1,0,0)), f.x),
                   mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
                   mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p){
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++){ s += a*vnoise(p); p *= 2.03; a *= 0.5; }
    return s;
  }
`

const SURFACE_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vWP; varying vec3 vOP;
  void main(){
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWP = wp.xyz; vOP = position;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

/* ---- fresnel shell (atmosphere halo / corona), dimmable ------------------ */
const SHELL_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vWP;
  void main(){
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWP = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`
const SHELL_FRAG = /* glsl */ `
  uniform vec3 uColor; uniform float uPower; uniform float uStrength; uniform float uDim;
  varying vec3 vN; varying vec3 vWP;
  void main(){
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vWP);
    float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), uPower);
    gl_FragColor = vec4(uColor * rim * uStrength * uDim, rim * uDim);
  }
`
function Shell({ r, color, scale, power, strength, dim }: {
  r: number; color: string; scale: number; power: number; strength: number; dim: { current: number }
}) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color(color) }, uPower: { value: power }, uStrength: { value: strength }, uDim: { value: 1 } }),
    [color, power, strength],
  )
  useFrame(() => { if (mat.current) mat.current.uniforms.uDim.value = dim.current })
  return (
    <mesh scale={scale}>
      <sphereGeometry args={[r, 48, 48]} />
      <shaderMaterial
        ref={mat}
        vertexShader={SHELL_VERT}
        fragmentShader={SHELL_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}

/* ======================================================== EARTH =========== */
// Sharper coastlines, elevation-tinted land, depth-defined oceans, a two-layer
// cloud system and a bright atmospheric-scattering limb. Stylised, not satellite.
const EARTH_FRAG = /* glsl */ `
  uniform float uTime; uniform vec3 uKey; uniform float uDim;
  varying vec3 vN; varying vec3 vWP; varying vec3 vOP;
  ${NOISE}
  void main(){
    vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vWP);
    vec3 sp = normalize(vOP);

    // Continents with crisper coastlines. Threshold sits above the fbm mean
    // so oceans dominate (~70%) — a blue marble with scattered landmasses,
    // not a land-covered planet.
    float landMask = fbm(sp*1.9 + 3.1) + fbm(sp*4.5 + 7.0) * 0.12;
    float land = smoothstep(0.55, 0.60, landMask);

    // Land colour by elevation.
    float elev = fbm(sp*5.5 + 21.0);
    vec3 col_land = mix(vec3(0.07,0.21,0.10), vec3(0.13,0.31,0.13), smoothstep(0.30,0.55,elev));
    col_land = mix(col_land, vec3(0.45,0.38,0.22), smoothstep(0.58,0.74,elev));

    // Oceans with depth.
    float odep = fbm(sp*3.0 + 1.7);
    vec3 ocean = mix(vec3(0.012,0.05,0.17), vec3(0.04,0.20,0.36), smoothstep(0.35,0.62,odep));
    ocean = mix(ocean, vec3(0.06,0.26,0.42), smoothstep(0.46,0.49,landMask)); // coastal shelf

    vec3 surf = mix(ocean, col_land, land);

    // Polar ice.
    float ice = smoothstep(0.72, 0.86, abs(sp.y) + fbm(sp*6.0)*0.06);
    surf = mix(surf, vec3(0.88,0.92,0.97), ice);

    // Two drifting cloud layers.
    float c1 = fbm(sp*2.2 + vec3(uTime*0.012, 0.0, uTime*0.004));
    float c2 = fbm(sp*4.2 - vec3(uTime*0.02, 0.0, 0.0));
    float clouds = smoothstep(0.52, 0.74, c1*0.7 + c2*0.45);
    surf = mix(surf, vec3(0.97,0.98,1.0), clouds*0.9);

    float ndl = dot(N, normalize(uKey));
    float day = smoothstep(-0.12, 0.30, ndl);
    vec3 col = surf * (0.06 + day*1.08);

    // Ocean sun-glint (no land / clouds).
    vec3 H = normalize(normalize(uKey) + V);
    float spec = pow(max(dot(N,H),0.0), 80.0) * (1.0-land) * (1.0-clouds) * day;
    col += vec3(0.7,0.8,0.95) * spec * 0.6;

    // Atmospheric scattering: broad blue rim + a bright thin day-limb.
    float fres = pow(1.0 - max(dot(N,V),0.0), 2.4);
    float limb = pow(1.0 - max(dot(N,V),0.0), 6.0);
    col += vec3(0.30,0.50,1.0) * fres * (0.20 + 0.85*day);
    col += vec3(0.55,0.72,1.0) * limb * day * 0.7;
    col += vec3(0.05,0.11,0.30) * fres * (1.0-day); // soft blue night rim

    gl_FragColor = vec4(col * uDim, 1.0);
  }
`
function EarthBody({ r, active }: { r: number; active: boolean }) {
  const g = useRef<THREE.Group>(null)
  const mat = useRef<THREE.ShaderMaterial>(null)
  const dim = useDim(active)
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uKey: { value: KEY_DIR }, uDim: { value: 1 } }), [])
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.04
    if (mat.current) { mat.current.uniforms.uTime.value += dt; mat.current.uniforms.uDim.value = dim.current }
  })
  return (
    <group ref={g}>
      <mesh>
        <sphereGeometry args={[r, 96, 96]} />
        <shaderMaterial ref={mat} vertexShader={SURFACE_VERT} fragmentShader={EARTH_FRAG} uniforms={uniforms} />
      </mesh>
      <Shell r={r} color="#5fa0ff" scale={1.18} power={2.4} strength={0.95} dim={dim} />
    </group>
  )
}

/* ======================================================== MOON ============ */
// Light touch: maria, surface variation, relief via gradient normal, plus a
// subtle rim catch-light on crater edges.
const MOON_FRAG = /* glsl */ `
  uniform vec3 uKey; uniform float uDim;
  varying vec3 vN; varying vec3 vWP; varying vec3 vOP;
  ${NOISE}
  void main(){
    vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vWP);
    vec3 sp = normalize(vOP);

    float maria = smoothstep(0.42, 0.52, fbm(sp*1.6 + 5.0));
    float base = mix(0.60, 0.30, maria);
    base *= 0.85 + 0.30 * fbm(sp*7.0);
    float crater = abs(fbm(sp*4.0)*2.0 - 1.0);
    base -= crater * 0.12;

    float e = 0.012;
    float h0 = fbm(sp*9.0);
    float hx = fbm((sp + vec3(e,0,0))*9.0);
    float hy = fbm((sp + vec3(0,e,0))*9.0);
    vec3 Np = normalize(N + vec3(h0-hx, h0-hy, 0.0) * 0.8);

    float ndl = dot(Np, normalize(uKey));
    float day = smoothstep(-0.10, 0.26, ndl);
    vec3 col = vec3(clamp(base,0.0,1.0)) * (0.04 + day*1.0);
    // Crater-rim catch-light where the relief gradient is steep.
    col += vec3(0.16) * length(vec2(h0-hx, h0-hy)) * day * 0.7;
    float fres = pow(1.0 - max(dot(N,V),0.0), 3.0);
    col += vec3(0.18,0.2,0.26) * fres * 0.12 * day;
    gl_FragColor = vec4(col * uDim, 1.0);
  }
`
function MoonBody({ r, active }: { r: number; active: boolean }) {
  const g = useRef<THREE.Group>(null)
  const mat = useRef<THREE.ShaderMaterial>(null)
  const dim = useDim(active)
  const uniforms = useMemo(() => ({ uKey: { value: KEY_DIR }, uDim: { value: 1 } }), [])
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.022
    if (mat.current) mat.current.uniforms.uDim.value = dim.current
  })
  return (
    <group ref={g}>
      <mesh>
        <sphereGeometry args={[r, 96, 96]} />
        <shaderMaterial ref={mat} vertexShader={SURFACE_VERT} fragmentShader={MOON_FRAG} uniforms={uniforms} />
      </mesh>
    </group>
  )
}

/* ======================================================== JUPITER ========= */
// Domain-warped turbulent bands, multi-frequency band structure, drifting
// storm spots and a swirling Great Red Spot.
const JUPITER_FRAG = /* glsl */ `
  uniform float uTime; uniform vec3 uKey; uniform float uDim;
  varying vec3 vN; varying vec3 vWP; varying vec3 vOP;
  ${NOISE}
  void main(){
    vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vWP);
    vec3 sp = normalize(vOP);

    // Turbulent latitude bands.
    float warp = fbm(sp*2.5 + vec3(uTime*0.02, 0.0, 0.0)) - 0.5;
    float lat = sp.y + warp * 0.25;
    float band = sin(lat*16.0)*0.6 + sin(lat*34.0)*0.25;

    vec3 cDark = vec3(0.46,0.30,0.19);
    vec3 cMid  = vec3(0.74,0.56,0.38);
    vec3 cLight= vec3(0.88,0.78,0.60);
    vec3 cCream= vec3(0.95,0.90,0.78);
    vec3 col = mix(cDark, cMid, smoothstep(-0.6, 0.0, band));
    col = mix(col, cLight, smoothstep(0.0, 0.5, band));
    col = mix(col, cCream, smoothstep(0.6, 1.0, band) * 0.6);

    // Cloud turbulence + drifting storm spots.
    col *= 0.82 + 0.30*fbm(sp*7.0 + vec3(uTime*0.04,0.0,0.0)) + 0.12*fbm(sp*16.0 - vec3(uTime*0.03,0.0,0.0));
    float storms = smoothstep(0.62, 0.74, fbm(sp*9.0 + vec3(0.0,0.0,uTime*0.02)));
    col = mix(col, cCream*1.04, storms*0.30);

    // Great Red Spot with a swirl.
    vec2 lp = vec2(atan(sp.z, sp.x), asin(clamp(sp.y, -1.0, 1.0)));
    vec2 d = lp - vec2(2.2, -0.32); d.x *= 0.5;
    float dist = length(d);
    float rs = smoothstep(0.27, 0.07, dist);
    float swirl = sin(atan(d.y, d.x)*3.0 + dist*28.0 - uTime*0.6);
    vec3 spotCol = mix(vec3(0.78,0.34,0.18), vec3(0.58,0.20,0.12), 0.5+0.5*swirl);
    col = mix(col, spotCol, rs*0.9);

    float ndl = dot(N, normalize(uKey));
    float day = smoothstep(-0.15, 0.32, ndl);
    col *= (0.10 + day*1.05);
    float fres = pow(1.0 - max(dot(N,V),0.0), 3.0);
    col += vec3(0.5,0.4,0.3) * fres * 0.22 * day;
    gl_FragColor = vec4(col * uDim, 1.0);
  }
`
function JupiterBody({ r, active }: { r: number; active: boolean }) {
  const g = useRef<THREE.Group>(null)
  const mat = useRef<THREE.ShaderMaterial>(null)
  const dim = useDim(active)
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uKey: { value: KEY_DIR }, uDim: { value: 1 } }), [])
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.05
    if (mat.current) { mat.current.uniforms.uTime.value += dt; mat.current.uniforms.uDim.value = dim.current }
  })
  return (
    <group ref={g}>
      <mesh>
        <sphereGeometry args={[r, 96, 96]} />
        <shaderMaterial ref={mat} vertexShader={SURFACE_VERT} fragmentShader={JUPITER_FRAG} uniforms={uniforms} />
      </mesh>
      <Shell r={r} color="#e8c79a" scale={1.06} power={3.4} strength={0.26} dim={dim} />
    </group>
  )
}

/* ======================================================== SUN ============= */
// Flowing plasma (domain-warped), granulation cells, faculae sparkle, limb
// darkening and animated edge prominences. HDR → blooms downstream.
const SUN_FRAG = /* glsl */ `
  uniform float uTime; uniform float uDim;
  varying vec3 vN; varying vec3 vWP; varying vec3 vOP;
  ${NOISE}
  void main(){
    vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vWP);
    vec3 sp = normalize(vOP);
    float ndv = clamp(dot(N, V), 0.0, 1.0);

    // Flowing plasma via domain warping.
    vec3 q = sp*5.0;
    vec3 warp = vec3(fbm(q + uTime*0.06), fbm(q + 5.2 - uTime*0.05), fbm(q + 9.1));
    float plasma = fbm(q*1.2 + warp*1.5 + vec3(0.0, uTime*0.08, 0.0));
    float gran = fbm(sp*16.0 + warp*0.6 - vec3(uTime*0.05, 0.0, 0.0));
    float cells = fbm(sp*28.0 + vec3(0.0, 0.0, uTime*0.07));
    float surface = plasma*0.6 + gran*0.3 + cells*0.15;

    vec3 deep = vec3(1.2,0.42,0.08);
    vec3 mid  = vec3(1.7,0.85,0.25);
    vec3 hot  = vec3(2.1,1.6,0.85);
    vec3 col = mix(deep, mid, smoothstep(0.25,0.55,surface));
    col = mix(col, hot, smoothstep(0.55,0.85,surface));

    // Faculae.
    col += vec3(1.2,1.0,0.6) * pow(max(surface-0.72, 0.0), 2.0) * 6.0;

    // Limb darkening.
    col *= (0.45 + 0.62 * pow(ndv, 0.5));

    // Animated edge prominences / energy.
    float edge = pow(1.0 - ndv, 3.0);
    float flare = fbm(sp*8.0 + vec3(uTime*0.15, uTime*0.10, 0.0));
    col += vec3(1.6,0.6,0.15) * edge * (0.4 + 0.8*flare);

    gl_FragColor = vec4(col * uDim, 1.0);
  }
`
function SunBody({ r, active }: { r: number; active: boolean }) {
  const g = useRef<THREE.Group>(null)
  const mat = useRef<THREE.ShaderMaterial>(null)
  const dim = useDim(active)
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uDim: { value: 1 } }), [])
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.012
    if (mat.current) { mat.current.uniforms.uTime.value += dt; mat.current.uniforms.uDim.value = dim.current }
  })
  return (
    <group>
      <group ref={g}>
        <mesh>
          <sphereGeometry args={[r, 96, 96]} />
          <shaderMaterial ref={mat} vertexShader={SURFACE_VERT} fragmentShader={SUN_FRAG} uniforms={uniforms} />
        </mesh>
      </group>
      <Shell r={r} color="#ffb24a" scale={1.34} power={2.2} strength={1.5} dim={dim} />
      <Shell r={r} color="#ff7a1a" scale={1.72} power={1.5} strength={0.5} dim={dim} />
    </group>
  )
}

/* ======================================================== BLACK HOLE ======
   Direction unchanged (per brief) — only the dim hook is added so previous
   black holes recede. Photon ring (HDR) + tilted accretion disk + shadow. */
const RING_VERT = /* glsl */ `
  varying vec3 vLP;
  void main(){ vLP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`
const RING_FRAG = /* glsl */ `
  uniform vec3 uColor; uniform float uR; uniform float uDim;
  varying vec3 vLP;
  void main(){
    float d = length(vLP.xy);
    float x = (d - uR*1.06) / uR;
    float core = exp(-x*x*650.0);
    float halo = exp(-abs(x)*7.0) * 0.42;
    vec3 col = uColor * (core*3.2 + halo);
    float a = clamp(core*3.2 + halo, 0.0, 1.0);
    gl_FragColor = vec4(col * uDim, a * uDim);
  }
`
const DISK_FRAG = /* glsl */ `
  uniform float uTime; uniform vec3 uColor; uniform float uInner; uniform float uOuter; uniform float uDim;
  varying vec3 vLP;
  ${NOISE}
  void main(){
    float r = length(vLP.xy);
    float t = clamp((r - uInner)/(uOuter - uInner), 0.0, 1.0);
    float ang = atan(vLP.y, vLP.x);
    float speed = mix(2.4, 0.5, t);
    float streak = 0.7 + 0.3 * sin(ang*9.0 + r*3.0 - uTime*speed*2.0);
    float n = 0.6 + 0.6 * fbm(vec3(cos(ang), sin(ang), 0.0) * 4.0 + vec3(0.0,0.0,uTime*0.1));
    vec3 hot = vec3(1.6,1.2,0.9);
    vec3 warm = mix(uColor, vec3(0.7,0.18,0.05), smoothstep(0.4,1.0,t));
    vec3 col = mix(hot, warm, smoothstep(0.0,0.35,t));
    float alpha = (1.0 - smoothstep(0.65,1.0,t)) * smoothstep(0.0,0.06,t) * streak * n;
    gl_FragColor = vec4(col * (1.1*streak) * uDim, alpha * 0.9 * uDim);
  }
`
function BlackHoleBody({ r, ring, active }: { r: number; ring: string; active: boolean }) {
  const dim = useDim(active)
  const ringMat = useRef<THREE.ShaderMaterial>(null)
  const diskMat = useRef<THREE.ShaderMaterial>(null)
  const ringU = useMemo(() => ({ uColor: { value: new THREE.Color(ring) }, uR: { value: r }, uDim: { value: 1 } }), [ring, r])
  const diskU = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(ring) },
      uInner: { value: r * 1.35 },
      uOuter: { value: r * 3.0 },
      uDim: { value: 1 },
    }),
    [ring, r],
  )
  useFrame((_, dt) => {
    if (diskMat.current) { diskMat.current.uniforms.uTime.value += dt; diskMat.current.uniforms.uDim.value = dim.current }
    if (ringMat.current) ringMat.current.uniforms.uDim.value = dim.current
  })

  return (
    <group>
      <mesh>
        <sphereGeometry args={[r, 64, 64]} />
        <meshBasicMaterial color="#000000" toneMapped={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2.6, 0, 0]}>
        <ringGeometry args={[r * 1.35, r * 3.0, 160, 1]} />
        <shaderMaterial
          ref={diskMat}
          vertexShader={RING_VERT}
          fragmentShader={DISK_FRAG}
          uniforms={diskU}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh>
        <ringGeometry args={[r * 0.96, r * 1.7, 160]} />
        <shaderMaterial
          ref={ringMat}
          vertexShader={RING_VERT}
          fragmentShader={RING_FRAG}
          uniforms={ringU}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}

/* ======================================================== DISPATCH ======== */
export function ScaleObject({ data, active, label }: ScaleObjectProps) {
  const r = data.displayRadius

  let body: React.ReactNode
  switch (data.kind) {
    case 'star':
      body = <SunBody r={r} active={active} />
      break
    case 'gas':
      body = <JupiterBody r={r} active={active} />
      break
    case 'moon':
      body = <MoonBody r={r} active={active} />
      break
    case 'blackhole':
      body = <BlackHoleBody r={r} ring={data.visual.ring ?? '#ffd0a0'} active={active} />
      break
    default:
      body = <EarthBody r={r} active={active} />
  }

  return (
    <group position={[data.x, 0, 0]}>
      {body}
      <Html position={[0, r * 1.18 + 1.4, 0]} center zIndexRange={[5, 0]}>
        <div className={`scale-label ${active ? 'is-active' : ''}`}>{label}</div>
      </Html>
    </group>
  )
}
