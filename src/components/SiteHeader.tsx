import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { usePreferences } from '../lib/PreferencesContext'
import { PreferenceControls } from './PreferenceControls'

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
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-text">
          <span className="brand-name">Soul Graph</span>
          <span className="brand-eyebrow">{eyebrow ?? t.brandEyebrow}</span>
        </span>
      </Link>

      <div className="site-header-controls">
        <PreferenceControls />
        {trailingControls}
      </div>
    </header>
  )
}
