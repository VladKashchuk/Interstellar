import { motion, AnimatePresence } from 'framer-motion'
import type { Feature } from '../../data/educationalData'
import { useI18n } from '../../i18n/LanguageProvider'
import { Tooltip } from '../Tooltip'

type ConstellationMarkerProps = {
  feature: Feature
  order: number
  visible: boolean
  isActive: boolean
  isHovered: boolean
  tooltipPlacement: 'above' | 'below'
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
  /** Positioning shells moved imperatively each frame by ConstellationLayer. */
  anchorShellRef: React.RefObject<HTMLDivElement | null>
  labelShellRef: React.RefObject<HTMLDivElement | null>
}

/**
 * A single "constellation" annotation: a glowing anchor dot pinned to the
 * feature in 3D, and a floating glass label nearby (the connector line
 * between them is drawn by ConstellationLayer's shared SVG).
 *
 * Positioning is handled by the parent's animation loop, which writes the
 * `transform` of the two outer shells. The inner motion elements only own the
 * look and the fade/scale transitions, so the imperative transforms and the
 * Framer animations never collide.
 */
export function ConstellationMarker({
  feature,
  order,
  visible,
  isActive,
  isHovered,
  tooltipPlacement,
  onHover,
  onSelect,
  anchorShellRef,
  labelShellRef,
}: ConstellationMarkerProps) {
  const { t } = useI18n()
  const title = t.features[feature.id].title
  // Tooltip is a hover-preview affordance. Once a marker is selected the
  // InfoPanel carries the full briefing, so we don't also pin a tooltip (which
  // would collide with the panel for right-side markers). On desktop a click
  // implies hover, so clicking still flashes the tooltip before the panel.
  const open = isHovered
  const stagger = order * 0.06

  const enter = (id: string) => onHover(id)
  const leave = () => onHover(null)
  const select = () => onSelect(feature.id)

  // Three nested layers per element keep concerns from fighting:
  //   shell  → imperative translate(x,y) set by the projection loop
  //   center → static translate(-50%,-50%) so it's centered on that point
  //   motion → Framer opacity/scale only (never a translate, which would
  //            otherwise clobber the centering above)
  const pe = { pointerEvents: visible ? ('auto' as const) : ('none' as const) }

  return (
    <>
      {/* Anchor dot shell — positioned at the projected 3D point. */}
      <div ref={anchorShellRef} className="exp-anchor-shell">
        <div className="exp-marker-center">
          <motion.div
            className={`exp-anchor ${isActive ? 'is-active' : ''}`}
            style={pe}
            initial={false}
            animate={{ opacity: visible ? 1 : 0, scale: visible ? 1 : 0.5 }}
            transition={{ duration: 0.5, delay: visible ? stagger : 0, ease: [0.22, 1, 0.36, 1] }}
            onPointerEnter={() => enter(feature.id)}
            onPointerLeave={leave}
            onClick={select}
            role="button"
            aria-label={title}
          />
        </div>
      </div>

      {/* Label shell — positioned at the (edge-aware) label point. */}
      <div ref={labelShellRef} className="exp-label-shell">
        <div className="exp-marker-center">
          <motion.div
            className={`exp-label ${isActive ? 'is-active' : ''}`}
            style={pe}
            initial={false}
            animate={{ opacity: visible ? 1 : 0, scale: visible ? 1 : 0.9 }}
            transition={{ duration: 0.5, delay: visible ? stagger + 0.04 : 0, ease: [0.22, 1, 0.36, 1] }}
            onPointerEnter={() => enter(feature.id)}
            onPointerLeave={leave}
            onClick={select}
          >
            <span className="exp-label-index">{feature.index}</span>
            <span className="exp-label-title">{title}</span>
          </motion.div>

          {/* Tooltip floats off the label; only present while open + visible. */}
          <AnimatePresence>
            {open && visible && <Tooltip feature={feature} placement={tooltipPlacement} />}
          </AnimatePresence>
        </div>
      </div>
    </>
  )
}
