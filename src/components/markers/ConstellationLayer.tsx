import { createRef, useEffect, useRef } from 'react'
import { FEATURES } from '../../data/educationalData'
import { projectMarker } from '../../state/projection'
import { useI18n } from '../../i18n/LanguageProvider'
import { ConstellationMarker } from './ConstellationMarker'

type ConstellationLayerProps = {
  /** True in Educational mode — markers fade in; false fades them out. */
  visible: boolean
  activeId: string | null
  hoveredId: string | null
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
}

/** Clamp helper. */
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/**
 * ConstellationLayer renders all markers + a shared SVG for the connector
 * lines, and runs ONE requestAnimationFrame loop that:
 *
 *   1. projects each feature's 3D anchor to screen pixels (via the camera
 *      published by CameraRig),
 *   2. writes the anchor + label shell transforms imperatively,
 *   3. lays the label out with edge-awareness (flips the offset so labels
 *      never run off-screen), and
 *   4. updates the connector line endpoints + occlusion fade.
 *
 * Doing positions imperatively keeps React out of the per-frame path, so the
 * overlay adds no measurable cost to the 120fps scene.
 */
export function ConstellationLayer({
  visible,
  activeId,
  hoveredId,
  onHover,
  onSelect,
}: ConstellationLayerProps) {
  // Stable ref triples (anchor shell, label shell, connector line) per feature.
  const refs = useRef(
    FEATURES.map(() => ({
      anchor: createRef<HTMLDivElement>(),
      label: createRef<HTMLDivElement>(),
      line: createRef<SVGLineElement>(),
    })),
  ).current

  const { lang } = useI18n()

  // Cached label box sizes; re-measured on resize (labels don't otherwise move).
  const sizes = useRef<{ w: number; h: number }[]>(FEATURES.map(() => ({ w: 150, h: 34 })))
  const labelEls = useRef<(HTMLElement | null)[]>(FEATURES.map(() => null))

  // Label widths change with language → drop the cache so the rAF loop
  // re-measures them on the next frame.
  useEffect(() => {
    labelEls.current = FEATURES.map(() => null)
  }, [lang])

  // Latest `visible` for the rAF closure (which is created once on mount).
  const visibleRef = useRef(visible)
  visibleRef.current = visible

  useEffect(() => {
    const measureAll = () => {
      refs.forEach((r, i) => {
        const el = labelEls.current[i] ?? r.label.current?.querySelector<HTMLElement>('.exp-label')
        labelEls.current[i] = el ?? null
        if (el) sizes.current[i] = { w: el.offsetWidth, h: el.offsetHeight }
      })
    }
    window.addEventListener('resize', measureAll)

    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const vw = window.innerWidth
      const vh = window.innerHeight
      const isVisible = visibleRef.current

      for (let i = 0; i < FEATURES.length; i++) {
        const f = FEATURES[i]
        const { anchor, label, line } = refs[i]
        const aShell = anchor.current
        const lShell = label.current
        const lineEl = line.current
        if (!aShell || !lShell || !lineEl) continue

        const proj = projectMarker(f.position, f.id === 'singularity')

        if (!proj.onScreen || !isVisible) {
          // Off-screen (behind camera) is hidden hard; mode-hidden fades via
          // the markers' own opacity, but we still drop the connector line.
          aShell.style.display = proj.onScreen ? '' : 'none'
          lShell.style.display = proj.onScreen ? '' : 'none'
          lineEl.style.opacity = '0'
          if (!isVisible) continue
          if (!proj.onScreen) continue
        }

        aShell.style.display = ''
        lShell.style.display = ''

        // Measure the label once it exists (cheap, cached).
        if (!labelEls.current[i]) {
          const el = lShell.querySelector<HTMLElement>('.exp-label')
          labelEls.current[i] = el
          if (el) sizes.current[i] = { w: el.offsetWidth, h: el.offsetHeight }
        }
        const { w: lw, h: lh } = sizes.current[i]

        const { x, y } = proj
        aShell.style.transform = `translate(${x}px, ${y}px)`
        aShell.style.opacity = String(proj.visibility)

        // Edge-aware label placement: flip the offset toward screen-center
        // when the default side would clip, then clamp inside the viewport.
        const halfW = lw / 2 + 10
        const halfH = lh / 2 + 10
        let ox = f.labelOffset.x
        let oy = f.labelOffset.y
        if (x + ox - halfW < 8 && ox < 0) ox = -ox
        if (x + ox + halfW > vw - 8 && ox > 0) ox = -ox
        if (y + oy - halfH < 8 && oy < 0) oy = -oy
        if (y + oy + halfH > vh - 8 && oy > 0) oy = -oy
        const cx = clamp(x + ox, halfW + 8, vw - halfW - 8)
        const cy = clamp(y + oy, halfH + 8, vh - halfH - 8)
        lShell.style.transform = `translate(${cx}px, ${cy}px)`
        lShell.style.opacity = String(proj.visibility)

        // Connector: anchor → point on the label box edge facing the anchor.
        const dx = x - cx
        const dy = y - cy
        const tHit = Math.min(lw / 2 / (Math.abs(dx) || 1e-3), lh / 2 / (Math.abs(dy) || 1e-3))
        const connx = cx + dx * tHit
        const conny = cy + dy * tHit
        lineEl.setAttribute('x1', String(x))
        lineEl.setAttribute('y1', String(y))
        lineEl.setAttribute('x2', String(connx))
        lineEl.setAttribute('y2', String(conny))
        lineEl.style.opacity = String(proj.visibility * 0.85)
      }
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', measureAll)
    }
  }, [refs])

  return (
    <>
      {/* Shared connector layer (one thin line per marker). */}
      <svg className="exp-connectors" aria-hidden>
        <defs>
          <linearGradient id="exp-line-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(199,219,255,0.9)" />
            <stop offset="100%" stopColor="rgba(120,150,230,0.25)" />
          </linearGradient>
        </defs>
        {FEATURES.map((f, i) => (
          <line
            key={f.id}
            ref={refs[i].line}
            className="exp-connector"
            stroke="url(#exp-line-grad)"
            strokeWidth={1}
            strokeLinecap="round"
            style={{ opacity: 0 }}
          />
        ))}
      </svg>

      {FEATURES.map((f, i) => (
        <ConstellationMarker
          key={f.id}
          feature={f}
          order={i}
          visible={visible}
          isActive={activeId === f.id}
          isHovered={hoveredId === f.id}
          tooltipPlacement={f.labelOffset.y <= 0 ? 'below' : 'above'}
          onHover={onHover}
          onSelect={onSelect}
          anchorShellRef={refs[i].anchor}
          labelShellRef={refs[i].label}
        />
      ))}
    </>
  )
}
