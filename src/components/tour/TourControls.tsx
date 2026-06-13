import { useI18n } from '../../i18n/LanguageProvider'

type TourControlsProps = {
  isFirst: boolean
  isLast: boolean
  onBack: () => void
  onNext: () => void
  onSkip: () => void
}

/**
 * Tour navigation row: a secondary Skip on the left, Back + Next/Finish on the
 * right. On the last step Next becomes "Finish Tour".
 */
export function TourControls({ isFirst, isLast, onBack, onNext, onSkip }: TourControlsProps) {
  const { t } = useI18n()
  return (
    <div className="tour-controls">
      <button className="tour-btn tour-btn-ghost" onClick={onSkip}>
        {t.tour.skip}
      </button>
      <div className="tour-controls-right">
        <button className="tour-btn tour-btn-ghost" onClick={onBack} disabled={isFirst}>
          {t.tour.back}
        </button>
        <button className="tour-btn tour-btn-primary" onClick={onNext}>
          {isLast ? t.tour.finish : t.tour.next}
        </button>
      </div>
    </div>
  )
}
