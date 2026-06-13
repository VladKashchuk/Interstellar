type BlackHoleModelProps = {
  /** Event horizon radius in world units */
  radius?: number
}

/**
 * The physical core of the black hole.
 *
 * Counter-intuitively this sphere is rendered SMALLER than the event
 * horizon (radius 2): the visible shadow is painted analytically by the
 * lensing pass, and light passing "through" the horizon's screen area in
 * the raw frame is what the lens warps into the halo wrapping around the
 * shadow — exactly how a real hole bends the far side of its disk into
 * view. A full-size opaque sphere would punch a dead black gap into that
 * light. The small core stays as a safety occluder: everything it hides
 * lies deep inside the painted shadow anyway.
 */
export function BlackHoleModel({ radius = 0.9 }: BlackHoleModelProps) {
  return (
    <mesh>
      <sphereGeometry args={[radius, 64, 64]} />
      <meshBasicMaterial color="#000000" toneMapped={false} />
    </mesh>
  )
}
