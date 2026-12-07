import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { usePreferences } from '../lib/PreferencesContext'
import { PreferenceControls } from './PreferenceControls'
import { SettingsMenu } from './SettingsMenu'

interface SiteHeaderProps {
  eyebrow?: string
  /** 追加到偏好切换右侧的控件（如课程页的编辑模式开关），与主题/语言切换同一行 */
  trailingControls?: ReactNode
}

export function SiteHeader({ eyebrow, trailingControls }: SiteHeaderProps) {
  const { t } = usePreferences()

  return (
    <header className="site-header">
      <Link to="/" className="brand">
        <img
          className="brand-mark"
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt=""
          width={34}
          height={34}
          decoding="async"
        />
        <span className="brand-text">
          <span className="brand-name">Coding Soul Graph</span>
          <span className="brand-eyebrow">{eyebrow ?? t.brandEyebrow}</span>
        </span>
      </Link>

      <div className="site-header-controls">
        <PreferenceControls />
        {trailingControls}
        <SettingsMenu />
      </div>
    </header>
  )
}
