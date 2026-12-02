import { Link } from 'react-router-dom'
import { usePreferences } from '../lib/PreferencesContext'
import { PreferenceControls } from './PreferenceControls'

interface SiteHeaderProps {
  eyebrow?: string
}

export function SiteHeader({ eyebrow }: SiteHeaderProps) {
  const { t } = usePreferences()

  return (
    <header className="site-header">
      <Link to="/" className="brand">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-text">
          <span className="brand-name">Soul Graph</span>
          <span className="brand-eyebrow">{eyebrow ?? t.brandEyebrow}</span>
        </span>
      </Link>

      <PreferenceControls />
    </header>
  )
}
