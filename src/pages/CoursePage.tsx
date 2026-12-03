import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { KnowledgeGraph } from '../components/KnowledgeGraph'
import { LessonPanel } from '../components/LessonPanel'
import { SiteHeader } from '../components/SiteHeader'
import { findNodePlacement, withFallbackPositions } from '../lib/graphLayout'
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

/** 首个节点样式锁定为 error：任何图谱写入前都强制归一，避免首节点被改成其他样式 */
function withFirstNodeLocked(graph: CourseGraph): CourseGraph {
  if (graph.nodes.length === 0) return graph
  const first = graph.nodes[0]
  if (first.variant === 'error') return graph
  return { ...graph, nodes: graph.nodes.map((node, index) => (index === 0 ? { ...node, variant: 'error' as const } : node)) }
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
  const [focusRequest, setFocusRequest] = useState<{ nodeId: string; key: number } | null>(null)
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

  // 课件下拉选项：磁盘已有的 lessons/*.md（course.lessons 的 key）与图谱中各节点已关联的值取并集，
  // 保证新建节点默认的 lesson=id（文件尚未落盘）在选项中可见、可选中
  const lessonSlugs = useMemo(() => {
    const set = new Set<string>()
    if (course) {
      for (const slug of Object.keys(course.lessons)) set.add(slug)
    }
    if (displayGraph) {
      for (const node of displayGraph.nodes) {
        if (node.lesson) set.add(node.lesson)
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'zh-CN'))
  }, [course, displayGraph])

  // 选中节点或其关联课件变化时，把对应课件载入编辑草稿（下拉切换为离散选择，直接重载）
  useEffect(() => {
    if (!editMode || !selectedNode) return
    setDraftMarkdown(markdown ?? `# ${selectedNode.label}\n\n`)
    setDirtyLesson(false)
    // 只在切换选中节点/关联课件时重载，正文输入时不覆盖正在写的内容
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editMode, selectedNode?.id, selectedNode?.lesson])

  // 图谱自动保存：编辑态下草稿变脏后防抖写盘，不再需要手动保存按钮
  useEffect(() => {
    if (!editMode || !dirtyGraph || !draftGraph || !course) return
    setSaving(true)
    const timer = window.setTimeout(() => {
      const normalized = withFirstNodeLocked(draftGraph)
      void (async () => {
        try {
          // 仅开发环境会走到这里：动态加载写文件接口，生产构建会连同 editor 模块一起剔除
          if (import.meta.env.DEV) {
            const { saveGraphToDisk } = await import('../lib/editor')
            await saveGraphToDisk(course.id, normalized)
            setDirtyGraph(false)
            setStatus(t.savedLocal)
          }
        } catch (error) {
          setStatus(`${t.saveFailed}：${error instanceof Error ? error.message : ''}`)
        } finally {
          setSaving(false)
        }
      })()
    }, 800)
    return () => window.clearTimeout(timer)
    // draftGraph 每次变更都重置防抖计时；course.id/t 变化时用最新值保存
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editMode, dirtyGraph, draftGraph, course?.id])

  if (!course || !displayGraph) {
    return <Navigate to="/" replace />
  }

  const toggleEditMode = () => {
    if (!editMode) {
      // 进入编辑时给缺坐标的节点补网格草稿坐标，并把首节点样式锁定为 error
      setDraftGraph(withFirstNodeLocked(withFallbackPositions(course.graph)))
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
    setDraftGraph((graph) => {
      if (!graph) return graph
      const isFirst = graph.nodes[0]?.id === nodeId
      // 首节点样式锁定为 error，前端直接丢弃对它的样式修改
      const safePatch = isFirst && patch.variant !== undefined && patch.variant !== 'error' ? { ...patch, variant: 'error' as const } : patch
      return {
        ...graph,
        nodes: graph.nodes.map((node, index) =>
          node.id === nodeId ? { ...node, ...safePatch, ...(index === 0 ? { variant: 'error' as const } : {}) } : node,
        ),
      }
    })
    setDirtyGraph(true)
  }

  const addNode = (label: string) => {
    const graph = draftGraph ?? course.graph
    const id = uniqueNodeId(idFromLabel(label), graph)
    // 新节点建在当前选中节点周围；没有选中节点时建在图谱绝对中心（原点），被占用则就近找空位；空图谱的首个节点直接锁定为 error
    const anchorNode = selectedId ? graph.nodes.find((node) => node.id === selectedId) : undefined
    const anchor =
      anchorNode && typeof anchorNode.x === 'number' && typeof anchorNode.y === 'number'
        ? { x: anchorNode.x, y: anchorNode.y }
        : { x: 0, y: 0 }
    const node: GraphNode = {
      id,
      label,
      variant: graph.nodes.length === 0 ? 'error' : 'default',
      lesson: id,
      ...findNodePlacement(graph.nodes, anchor),
    }
    setDraftGraph({
      ...graph,
      nodes: [...graph.nodes, node],
      // 有选中节点时自动连一条「选中节点 → 新节点」的边，没有选中则不连
      links: anchorNode ? [...graph.links, { source: anchorNode.id, target: id }] : graph.links,
    })
    setSelectedId(id)
    // 创建完成后让视野平滑聚焦到新节点
    setFocusRequest({ nodeId: id, key: Date.now() })
    setDirtyGraph(true)
  }

  const deleteNode = (nodeId: string) => {
    setDraftGraph((graph) =>
      graph
        ? withFirstNodeLocked({
            nodes: graph.nodes.filter((node) => node.id !== nodeId),
            links: graph.links.filter((link) => link.source !== nodeId && link.target !== nodeId),
          })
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
            focusRequest={focusRequest}
          />
        </section>

        {editMode && GraphEditorPanel ? (
          <Suspense fallback={null}>
            <GraphEditorPanel
              graph={displayGraph}
            selectedNode={selectedNode}
            lessonSlugs={lessonSlugs}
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
