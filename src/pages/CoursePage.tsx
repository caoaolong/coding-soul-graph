import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { KnowledgeGraph } from '../components/KnowledgeGraph'
import { LessonPanel } from '../components/LessonPanel'
import { SiteHeader } from '../components/SiteHeader'
import { fallbackPosition, withFallbackPositions } from '../lib/graphLayout'
import { getCourse } from '../lib/loadCourses'
import { usePreferences } from '../lib/PreferencesContext'
import type { CourseGraph, GraphNode } from '../types/course'

// 编辑能力总开关：只有本地 `vite dev` 时为真；生产构建中下面的懒加载与写文件调用会被整体剔除，发布后不存在编辑入口
const EDITOR_ENABLED: boolean = import.meta.env.DEV
const GraphEditorPanel = import.meta.env.DEV
  ? lazy(() => import('../components/GraphEditorPanel').then((m) => ({ default: m.GraphEditorPanel })))
  : null

function uniqueNodeId(base: string, graph: CourseGraph): string {
  const existing = new Set(graph.nodes.map((node) => node.id))
  if (!existing.has(base)) return base
  let counter = 2
  while (existing.has(`${base}-${counter}`)) counter += 1
  return `${base}-${counter}`
}

function idFromLabel(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  // 纯中文等无拉丁字符的名称回退为 node，再由 uniqueNodeId 追加序号保证不重复
  return slug || 'node'
}

export function CoursePage() {
  const { courseId = '' } = useParams()
  const course = getCourse(courseId)
  const { t } = usePreferences()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [editMode, setEditMode] = useState(false)
  const [draftGraph, setDraftGraph] = useState<CourseGraph | null>(null)
  const [draftMarkdown, setDraftMarkdown] = useState('')
  const [dirtyGraph, setDirtyGraph] = useState(false)
  const [dirtyLesson, setDirtyLesson] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  // 切换课程时退出编辑并清空选择
  useEffect(() => {
    setSelectedId(null)
    setEditMode(false)
    setDraftGraph(null)
    setDirtyGraph(false)
    setDirtyLesson(false)
    setStatus(null)
  }, [courseId])

  const displayGraph: CourseGraph | null = course ? (editMode && draftGraph ? draftGraph : course.graph) : null

  const selectedNode = useMemo(
    () => displayGraph?.nodes.find((node) => node.id === selectedId) ?? null,
    [displayGraph, selectedId],
  )

  const markdown = useMemo(() => {
    if (!course || !selectedNode?.lesson) return null
    return course.lessons[selectedNode.lesson] ?? null
  }, [course, selectedNode])

  // 选中节点变化时，把其课件载入编辑草稿
  useEffect(() => {
    if (!editMode || !selectedNode) return
    setDraftMarkdown(markdown ?? `# ${selectedNode.label}\n\n`)
    setDirtyLesson(false)
    // 只在切换选中节点时重载，编辑课件名时不覆盖正在写的内容
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editMode, selectedNode?.id])

  if (!course || !displayGraph) {
    return <Navigate to="/" replace />
  }

  const toggleEditMode = () => {
    if (!editMode) {
      // 进入编辑时给缺坐标的节点补网格草稿坐标，拖动后保存即成正式手动布局
      setDraftGraph(withFallbackPositions(course.graph))
      setDirtyGraph(false)
      setStatus(null)
    }
    setEditMode(!editMode)
  }

  const moveNode = (nodeId: string, x: number, y: number) => {
    setDraftGraph((graph) =>
      graph
        ? { ...graph, nodes: graph.nodes.map((node) => (node.id === nodeId ? { ...node, x, y } : node)) }
        : graph,
    )
    setDirtyGraph(true)
  }

  const updateNode = (nodeId: string, patch: Partial<GraphNode>) => {
    setDraftGraph((graph) =>
      graph
        ? { ...graph, nodes: graph.nodes.map((node) => (node.id === nodeId ? { ...node, ...patch } : node)) }
        : graph,
    )
    setDirtyGraph(true)
  }

  const addNode = (label: string) => {
    setDraftGraph((graph) => {
      if (!graph) return graph
      const id = uniqueNodeId(idFromLabel(label), graph)
      // 新节点先放到网格末尾空位，之后可直接拖到目标位置
      const node: GraphNode = { id, label, lesson: id, ...fallbackPosition(graph.nodes.length, graph.nodes.length + 1) }
      setSelectedId(id)
      return { ...graph, nodes: [...graph.nodes, node] }
    })
    setDirtyGraph(true)
  }

  const deleteNode = (nodeId: string) => {
    setDraftGraph((graph) =>
      graph
        ? {
            nodes: graph.nodes.filter((node) => node.id !== nodeId),
            links: graph.links.filter((link) => link.source !== nodeId && link.target !== nodeId),
          }
        : graph,
    )
    setDirtyGraph(true)
    if (selectedId === nodeId) setSelectedId(null)
  }

  const addLink = (source: string, target: string) => {
    setDraftGraph((graph) => {
      if (!graph) return graph
      const exists = graph.links.some(
        (link) =>
          (link.source === source && link.target === target) || (link.source === target && link.target === source),
      )
      if (exists || source === target) return graph
      return { ...graph, links: [...graph.links, { source, target }] }
    })
    setDirtyGraph(true)
  }

  const deleteLink = (index: number) => {
    setDraftGraph((graph) =>
      graph ? { ...graph, links: graph.links.filter((_, i) => i !== index) } : graph,
    )
    setDirtyGraph(true)
  }

  const handleSaveGraph = async () => {
    if (!draftGraph) return
    setSaving(true)
    try {
      // 仅开发环境会走到这里：动态加载写文件接口，生产构建会连同 editor 模块一起剔除
      if (import.meta.env.DEV) {
        const { saveGraphToDisk } = await import('../lib/editor')
        await saveGraphToDisk(course.id, draftGraph)
        setDirtyGraph(false)
        setStatus(t.savedLocal)
      }
    } catch (error) {
      setStatus(`${t.saveFailed}：${error instanceof Error ? error.message : ''}`)
    } finally {
      setSaving(false)
    }
  }

  const handleSaveLesson = async () => {
    if (!selectedNode?.lesson) return
    setSaving(true)
    try {
      if (import.meta.env.DEV) {
        const { saveLessonToDisk } = await import('../lib/editor')
        await saveLessonToDisk(course.id, selectedNode.lesson, draftMarkdown)
        setDirtyLesson(false)
        setStatus(t.savedLocal)
      }
    } catch (error) {
      setStatus(`${t.saveFailed}：${error instanceof Error ? error.message : ''}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page course-page">
      <div className="atmosphere atmosphere-course" aria-hidden="true" />
      <SiteHeader eyebrow={course.title} />

      <div className="course-toolbar">
        <Link to="/" className="text-link">
          {t.backToGallery}
        </Link>
        <div className="course-toolbar-right">
          {EDITOR_ENABLED && (
            <button
              type="button"
              className={`edit-toggle ${editMode ? 'is-on' : ''}`}
              role="switch"
              aria-checked={editMode}
              onClick={toggleEditMode}
            >
              <span className="edit-toggle-track" aria-hidden="true">
                <span className="edit-toggle-thumb" />
              </span>
              {t.editMode}
            </button>
          )}
          <p className="course-hint">{t.courseHint}</p>
        </div>
      </div>

      <div className="course-stage">
        <section className="graph-pane" aria-label={t.graphLabel}>
          <KnowledgeGraph
            graph={displayGraph}
            selectedId={selectedId}
            onSelect={setSelectedId}
            editable={editMode}
            onNodeMove={moveNode}
          />
        </section>

        {editMode && GraphEditorPanel ? (
          <Suspense fallback={null}>
            <GraphEditorPanel
              graph={displayGraph}
            selectedNode={selectedNode}
            markdown={draftMarkdown}
            dirtyGraph={dirtyGraph}
            dirtyLesson={dirtyLesson}
            saving={saving}
            status={status}
            onSelectNode={setSelectedId}
            onUpdateNode={updateNode}
            onMarkdownChange={(value) => {
              setDraftMarkdown(value)
              setDirtyLesson(true)
            }}
            onAddNode={addNode}
            onDeleteNode={deleteNode}
            onAddLink={addLink}
            onDeleteLink={deleteLink}
              onSaveGraph={handleSaveGraph}
              onSaveLesson={handleSaveLesson}
            />
          </Suspense>
        ) : (
          <LessonPanel
            open={Boolean(selectedId)}
            title={selectedNode?.label ?? t.knowledgePointFallback}
            markdown={markdown}
            openHref={selectedNode ? `/courses/${course.id}/lessons/${selectedNode.id}` : undefined}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>
    </div>
  )
}
