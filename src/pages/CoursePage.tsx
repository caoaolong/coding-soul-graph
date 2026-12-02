import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { KnowledgeGraph } from '../components/KnowledgeGraph'
import { LessonPanel } from '../components/LessonPanel'
import { SiteHeader } from '../components/SiteHeader'
import { getCourse } from '../lib/loadCourses'
import { usePreferences } from '../lib/PreferencesContext'

export function CoursePage() {
  const { courseId = '' } = useParams()
  const course = getCourse(courseId)
  const { t } = usePreferences()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selectedNode = useMemo(
    () => course?.graph.nodes.find((node) => node.id === selectedId) ?? null,
    [course, selectedId],
  )

  const markdown = useMemo(() => {
    if (!course || !selectedNode?.lesson) return null
    return course.lessons[selectedNode.lesson] ?? null
  }, [course, selectedNode])

  if (!course) {
    return <Navigate to="/" replace />
  }

  return (
    <div className={`page course-page ${selectedId ? 'panel-open' : ''}`}>
      <div className="atmosphere atmosphere-course" aria-hidden="true" />
      <SiteHeader eyebrow={course.title} />

      <div className="course-toolbar">
        <Link to="/" className="text-link">
          {t.backToGallery}
        </Link>
        <p className="course-hint">{t.courseHint}</p>
      </div>

      <div className="node-chips" aria-label={t.nodeQuickSelectLabel}>
        {course.graph.nodes.map((node) => (
          <button
            key={node.id}
            type="button"
            className={`node-chip ${selectedId === node.id ? 'is-active' : ''}`}
            aria-pressed={selectedId === node.id}
            onClick={() => setSelectedId(selectedId === node.id ? null : node.id)}
          >
            {node.label}
          </button>
        ))}
      </div>

      <div className="course-stage">
        <section className="graph-pane" aria-label={t.graphLabel}>
          <KnowledgeGraph
            graph={course.graph}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </section>

        <LessonPanel
          open={Boolean(selectedId)}
          title={selectedNode?.label ?? t.knowledgePointFallback}
          markdown={markdown}
          onClose={() => setSelectedId(null)}
        />
      </div>
    </div>
  )
}
