import ReactMarkdown from 'react-markdown'
import { Link, Navigate, useParams } from 'react-router-dom'
import remarkGfm from 'remark-gfm'
import { SiteHeader } from '../components/SiteHeader'
import { getCourse } from '../lib/loadCourses'
import { usePreferences } from '../lib/PreferencesContext'

export function LessonPage() {
  const { courseId = '', nodeId = '' } = useParams()
  const course = getCourse(courseId)
  const { t } = usePreferences()

  if (!course) {
    return <Navigate to="/" replace />
  }

  const node = course.graph.nodes.find((item) => item.id === nodeId)
  if (!node) {
    return <Navigate to={`/courses/${course.id}`} replace />
  }

  const markdown = node.lesson ? (course.lessons[node.lesson] ?? null) : null

  return (
    <div className="page lesson-page">
      <div className="atmosphere atmosphere-course" aria-hidden="true" />
      <SiteHeader eyebrow={course.title} />

      <main className="lesson-page-main">
        <Link to={`/courses/${course.id}`} className="text-link">
          {t.backToGraph}
        </Link>

        <article className="lesson-article">
          <p className="lesson-panel-kicker lesson-article-kicker">
            {course.title} · {node.label}
          </p>
          <div className="lesson-panel-content lesson-article-body">
            {markdown ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
            ) : (
              <p className="lesson-empty">{t.lessonEmpty}</p>
            )}
          </div>
        </article>
      </main>
    </div>
  )
}
