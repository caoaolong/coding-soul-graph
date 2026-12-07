import { useEffect, useRef, useState } from 'react'
import { usePreferences, type NodeLabelMode } from '../lib/PreferencesContext'

/** 右上角设置入口：齿轮按钮 + 下拉设置面板（点击外部或按 Esc 关闭） */
export function SettingsMenu() {
  const { t, nodeLabelMode, setNodeLabelMode } = usePreferences()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const labelModes: Array<{ value: NodeLabelMode; label: string }> = [
    { value: 'full', label: t.nodeLabelFull },
    { value: 'short', label: t.nodeLabelShort },
  ]

  return (
    <div className="settings-menu" ref={rootRef}>
      <button
        type="button"
        className={`settings-btn${open ? ' is-open' : ''}`}
        aria-label={t.settingsOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={t.settingsOpen}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="3.1" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.09A1.7 1.7 0 0 0 10.12 3.04V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.15 4.6h.09a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1.03z" />
        </svg>
      </button>

      {open && (
        <div className="settings-panel" role="dialog" aria-label={t.settingsTitle}>
          <p className="settings-panel-title">{t.settingsTitle}</p>

          <div className="settings-field">
            <span className="settings-field-label">{t.nodeLabelMode}</span>
            <div className="pref-group" role="group" aria-label={t.nodeLabelMode}>
              {labelModes.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`pref-btn ${nodeLabelMode === option.value ? 'is-active' : ''}`}
                  aria-pressed={nodeLabelMode === option.value}
                  onClick={() => setNodeLabelMode(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <p className="settings-note">{t.nodeLabelModeHint}</p>
        </div>
      )}
    </div>
  )
}
