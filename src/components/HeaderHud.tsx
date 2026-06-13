import { useI18n } from '../i18n/LanguageProvider'

/**
 * Top-left identity block: kicker, title and subtitle. Always present (it's the
 * page's identity) and sits behind interactive UI with pointer-events disabled.
 */
export function HeaderHud() {
  const { t } = useI18n()
  return (
    <div className="exp-header">
      <p className="exp-header-kicker">{t.ui.kicker}</p>
      <h1 className="exp-title">{t.ui.title}</h1>
      <p className="exp-subtitle">{t.ui.subtitle}</p>
    </div>
  )
}
