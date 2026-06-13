import { motion } from 'framer-motion'
import { scaleComparison, formatFactor, type ScaleObject } from '../../data/scaleData'
import { useI18n } from '../../i18n/LanguageProvider'

type ScalePanelProps = {
  object: ScaleObject
  index: number
  total: number
}

/**
 * Mission-control info card for the Scale Explorer. Same glass/typography
 * language as the educational InfoPanel; all copy comes from the active
 * language's dictionary, keyed by object id.
 */
export function ScalePanel({ object, index, total }: ScalePanelProps) {
  const { t, lang } = useI18n()
  const ot = t.scale.objects[object.id]
  const sizeLabel = object.kind === 'blackhole' ? t.scale.eventHorizon : t.scale.diameter
  const cmp = scaleComparison(index)

  return (
    <div className="exp-panel scale-panel">
      <header className="exp-panel-head">
        <div>
          <p className="exp-panel-eyebrow">
            <span className="exp-panel-dot" />
            {t.scale.object} {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </p>
          <motion.h2
            key={object.id}
            className="exp-panel-title"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
          >
            {ot.name}
          </motion.h2>
        </div>
      </header>

      <motion.div
        key={object.id}
        className="exp-panel-body"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.04 }}
      >
        {/* Subtle scale-progression indicator vs. the previous object. */}
        {cmp && (
          <div className={`scale-compare ${cmp.larger ? 'larger' : 'smaller'}`}>
            <span className="scale-compare-arrow">{cmp.larger ? '▲' : '▼'}</span>
            <span>
              <b>{formatFactor(cmp.factor, lang === 'ua' ? 'uk-UA' : 'en-US')}×</b>{' '}
              {cmp.larger ? t.scale.largerThan : t.scale.smallerThan}{' '}
              {t.scale.objects[cmp.prevId].name}
            </span>
          </div>
        )}

        <div className="scale-stat">
          <span className="scale-stat-label">{sizeLabel}</span>
          <span className="scale-stat-value">{ot.diameter}</span>
        </div>
        {ot.mass && (
          <div className="scale-stat">
            <span className="scale-stat-label">{t.scale.mass}</span>
            <span className="scale-stat-value">{ot.mass}</span>
          </div>
        )}

        <div className="exp-fact-card">
          <p className="exp-section-label">{t.scale.didYouKnow}</p>
          <p className="exp-section-text">{ot.fact}</p>
        </div>
      </motion.div>

      <footer className="exp-panel-foot">
        <span>{t.scale.footer}</span>
        <span>{ot.name}</span>
      </footer>
    </div>
  )
}
