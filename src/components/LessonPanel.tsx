import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { usePreferences } from '../lib/PreferencesContext'

interface LessonPanelProps {
  open: boolean
  title: string
  markdown: string | null
  onClose: () => void
}

export function LessonPanel({ open, title, markdown, onClose }: LessonPanelProps) {
  const { t } = usePreferences()

  if (!open) return null

  return (
    <aside className="lesson-panel is-open" aria-label={t.lessonPanelLabel}>
      <div className="lesson-panel-toolbar">
        <div>
          <p className="lesson-panel-kicker">{t.lessonKicker}</p>
          <h2>{title}</h2>
        </div>
        <button type="button" className="ghost-btn" onClick={onClose} aria-label={t.closeLessonLabel}>
          {t.close}
        </button>
      </div>

      <div className="lesson-panel-content">
        {markdown ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
        ) : (
          <p className="lesson-empty">{t.lessonEmpty}</p>
        )}
      </div>
    </aside>
  )
}
