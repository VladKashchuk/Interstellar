import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

type AccretionDiskProps = {
  innerRadius?: number
  outerRadius?: number
}

/**
 * Accretion disk — superheated plasma spiraling into the hole.
 *
 * Shader breakdown:
 *  - fbm value-noise turbulence, sheared by differential (Keplerian)
 *    rotation: inner radii rotate faster than outer ones, which naturally
 *    stretches noise blobs into tangential plasma filaments
 *  - the shear is driven by two phase-offset fields cross-faded in a loop,
 *    so it can run forever without the noise smearing into mush
 *  - radial temperature gradient: white-hot → gold → ember → dark red
 *  - noise also breaks up radial banding so no ring looks perfectly uniform
 *  - Doppler beaming: the side of the disk rotating toward the camera is
 *    visibly brighter (computed against the camera's right vector)
 *  - HDR output (values > 1) feeds the bloom pass downstream
 */

const vertexShader = /* glsl */ `
  varying vec2 vPos;
  varying vec3 vWorldPos;

  void main() {
    vPos = position.xy; // RingGeometry lies in the XY plane
    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uInner;
  uniform float uOuter;
  uniform vec2  uCamRight; // camera right axis projected into the disk plane

  varying vec2 vPos;
  varying vec3 vWorldPos;

  // --- cheap value noise + fbm -------------------------------------------
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = p * 2.07 + vec2(13.7, 9.1);
      amp *= 0.5;
    }
    return v;
  }

  vec2 rotate(vec2 p, float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c) * p;
  }

  // Turbulence field sampled in a domain rotated by the local orbital
  // angle — rotating the *domain* instead of using polar coords avoids
  // any seam at ±180°.
  float plasma(vec2 p, float shear, float seed) {
    vec2 q = rotate(p, shear) * 0.85;
    float n1 = fbm(q + seed);
    float n2 = fbm(q * 2.3 - n1 * 1.6 + seed * 2.0); // domain-warped detail
    return n1 * 0.62 + n2 * 0.38;
  }

  void main() {
    float r = length(vPos);
    // t: 0 at the inner edge, 1 at the outer edge
    float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
    vec2 dir = vPos / max(r, 1e-4);

    // --- differential rotation (Kepler: omega ~ r^-1.5) ------------------
    float kepler = pow(uInner / r, 1.5);
    // Two shear phases looping out of sync; cross-fade hides the reset
    float cycle = uTime * 0.045;
    float ph1 = fract(cycle);
    float ph2 = fract(cycle + 0.5);
    float blend = abs(ph1 * 2.0 - 1.0);
    float rigid = uTime * 0.14; // slow solid-body drift on top
    float n1 = plasma(vPos, rigid + (ph1 - 0.5) * 4.5 * kepler, 0.0);
    float n2 = plasma(vPos, rigid + (ph2 - 0.5) * 4.5 * kepler, 7.3);
    float turb = mix(n1, n2, blend);

    // --- fast-moving fine streaks (orbital motion cue) --------------------
    float angle = atan(vPos.y, vPos.x);
    float streaks = 0.88 + 0.12 * sin(angle * 11.0 + r * 4.0 - uTime * (0.6 + 2.6 * kepler));

    // --- broken radial banding (no perfect rings) -------------------------
    float bands = 0.86 + 0.14 * sin(r * 7.0 + turb * 6.5 + uTime * 0.25);

    // --- temperature gradient, nudged by turbulence -----------------------
    float tt = clamp(t - (turb - 0.5) * 0.16, 0.0, 1.0);
    vec3 hot   = vec3(1.00, 0.97, 0.90);
    vec3 gold  = vec3(1.00, 0.66, 0.20);
    vec3 ember = vec3(0.94, 0.33, 0.07);
    vec3 cold  = vec3(0.18, 0.04, 0.015);
    vec3 color = mix(hot,  gold,  smoothstep(0.00, 0.16, tt));
    color      = mix(color, ember, smoothstep(0.16, 0.50, tt));
    color      = mix(color, cold,  smoothstep(0.50, 1.00, tt));

    // --- relativistic Doppler beaming -------------------------------------
    // The orbital velocity points tangentially; its component toward the
    // camera (approach) is +1 on the side rushing at us, -1 on the receding
    // side. Real beaming scales the observed flux as the Doppler factor δ
    // raised to ~3, so the asymmetry is strongly non-linear — one limb is
    // many times brighter than the other, not a gentle gradient.
    float approach = dot(dir, uCamRight);
    float doppler = 1.0 + 0.52 * approach;        // δ, ranges ~0.48 .. 1.52
    float beam = pow(doppler, 3.0);               // flux ∝ δ³ (≈ 0.11 .. 3.5)
    // ...and a matching colour-temperature shift: the approaching limb blue-
    // shifts toward white-blue, the receding limb red-shifts and dims.
    vec3 dopplerTint = mix(vec3(1.18, 0.74, 0.52),  // receding: cooler, redder
                           vec3(0.82, 0.88, 1.12),  // approaching: hotter, bluer
                           clamp(0.5 + 0.5 * approach, 0.0, 1.0));
    color *= dopplerTint;

    // --- grazing-angle boost ----------------------------------------------
    // An optically thin disk seen edge-on packs more emitting plasma into
    // each pixel. cameraPosition is a three.js built-in; the disk plane
    // normal is world +Y, so |viewDir.y| is the view angle off the plane.
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float grazing = 1.0 / max(abs(viewDir.y), 0.32);

    // --- brightness composition ------------------------------------------
    // Lower peak than before so broad areas of the disk no longer blow out
    // to white; the photon ring (painted later) stays the brightest element.
    float radial = mix(0.12, 1.15, pow(1.0 - t, 2.1));
    // White-hot inner rim, broken up by the same turbulence so the front
    // band crossing the shadow keeps visible plasma structure
    float rim = smoothstep(0.10, 0.0, t) * 0.6 * (0.65 + 0.7 * turb);
    float intensity = (radial * (0.5 + 0.8 * turb) * bands * streaks + rim) * beam * grazing;

    // --- alpha: crisp inner cutoff, noise-ragged outer fade ---------------
    float outerEdge = t + (turb - 0.5) * 0.28;
    float alpha = (1.0 - smoothstep(0.52, 0.98, outerEdge)) * smoothstep(0.0, 0.02, t);

    // Cap the HDR peak so bloom picks up only genuine highlights and the
    // bright (approaching) limb keeps some warm colour instead of clipping
    // to a flat white blob.
    gl_FragColor = vec4(min(color * intensity, vec3(1.7)), alpha);
  }
`

export function AccretionDisk({ innerRadius = 2.2, outerRadius = 9.0 }: AccretionDiskProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)
  const camRight = useMemo(() => new THREE.Vector3(), [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uInner: { value: innerRadius },
      uOuter: { value: outerRadius },
      uCamRight: { value: new THREE.Vector2(1, 0) },
    }),
    [innerRadius, outerRadius],
  )

  // Accumulating delta (instead of absolute clock time) keeps the door
  // open for a time-speed slider later.
  useFrame(({ camera }, delta) => {
    const mat = materialRef.current
    if (!mat) return
    mat.uniforms.uTime.value += delta

    // Project the camera's right axis into the disk plane (world XZ —
    // the ring's local XY after its -90° X rotation) for Doppler beaming.
    camRight.setFromMatrixColumn(camera.matrixWorld, 0)
    const len = Math.hypot(camRight.x, camRight.z)
    if (len > 0.05) {
      // local Y looks down world -Z after the mesh rotation, hence -z
      mat.uniforms.uCamRight.value.set(camRight.x / len, -camRight.z / len)
    }
  })

  return (
    // -90° around X lays the ring flat into the horizontal plane
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[innerRadius, outerRadius, 256, 1]} />
      {/* depthWrite ON (unusual for additive blending): the lens effect
          reads the depth buffer to tell foreground plasma apart from the
          background — that's what lets the disk's near side stay visible
          in front of the shadow instead of being swallowed by the mask */}
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}
