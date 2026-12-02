import { usePreferences, type ThemePreference } from '../lib/PreferencesContext'
import type { Locale } from '../i18n/translations'

export function PreferenceControls() {
  const { themePreference, setThemePreference, locale, setLocale, t } = usePreferences()

  const themeOptions: Array<{ value: ThemePreference; label: string }> = [
    { value: 'light', label: t.themeLight },
    { value: 'dark', label: t.themeDark },
    { value: 'system', label: t.themeSystem },
  ]

  const localeOptions: Array<{ value: Locale; label: string }> = [
    { value: 'zh', label: t.languageZh },
    { value: 'en', label: t.languageEn },
  ]

  return (
    <div className="preference-controls">
      <div className="pref-group" role="group" aria-label={t.themeLabel}>
        {themeOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`pref-btn ${themePreference === option.value ? 'is-active' : ''}`}
            aria-pressed={themePreference === option.value}
            onClick={() => setThemePreference(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="pref-group" role="group" aria-label={t.languageLabel}>
        {localeOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`pref-btn ${locale === option.value ? 'is-active' : ''}`}
            aria-pressed={locale === option.value}
            onClick={() => setLocale(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
