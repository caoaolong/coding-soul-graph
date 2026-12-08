import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { KnowledgeGraph } from '../components/KnowledgeGraph'
import { LessonPanel } from '../components/LessonPanel'
import { NodeSearch } from '../components/NodeSearch'
import { SiteHeader } from '../components/SiteHeader'
import { autoLayoutGraph, findNodePlacement, withFallbackPositions } from '../lib/graphLayout'
import { getCourse } from '../lib/loadCourses'
import { usePreferences } from '../lib/PreferencesContext'
import type { CourseGraph, GraphLink, GraphNode, Lesson, LessonFormat } from '../types/course'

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
  const [selectedLink, setSelectedLink] = useState<{ source: string; target: string } | null>(null)

  const [editMode, setEditMode] = useState(false)
  // 编辑模式下节点课件预览浮层是否打开
  const [previewOpen, setPreviewOpen] = useState(false)
  const [draftGraph, setDraftGraph] = useState<CourseGraph | null>(null)
  const [dirtyGraph, setDirtyGraph] = useState(false)
  const [focusRequest, setFocusRequest] = useState<{ nodeId: string; key: number } | null>(null)
  const [fitRequest, setFitRequest] = useState(0)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  // 切换课程时退出编辑并清空选择
  useEffect(() => {
    setSelectedId(null)
    setSelectedLink(null)
    setEditMode(false)
    setPreviewOpen(false)
    setDraftGraph(null)
    setDirtyGraph(false)
    setStatus(null)
  }, [courseId])

  // 有草稿就用草稿（含退出编辑后）：自动保存不再触发 HMR 更新 course.graph，会话内以草稿为真相
  const displayGraph: CourseGraph | null = course ? (draftGraph ?? course.graph) : null

  const selectedNode = useMemo(
    () => displayGraph?.nodes.find((node) => node.id === selectedId) ?? null,
    [displayGraph, selectedId],
  )

  // 当前选中的连线对象与其两端节点（浏览模式下课件面板展示它关联的课件）
  const selectedLinkObj = useMemo(
    () =>
      selectedLink
        ? (displayGraph?.links.find((link) => link.source === selectedLink.source && link.target === selectedLink.target) ?? null)
        : null,
    [displayGraph, selectedLink],
  )
  const labelOfNode = (id: string) => displayGraph?.nodes.find((node) => node.id === id)?.label ?? id

  const lesson = useMemo((): Lesson | null => {
    if (!course || !selectedNode?.lesson) return null
    return course.lessons[selectedNode.lesson] ?? null
  }, [course, selectedNode])

  // 课件下拉选项：磁盘已有的 lessons/*.(md|html)（course.lessons 的 key）与图谱中各节点已关联的值取并集，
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

  // 各课件的格式（markdown/html），供编辑器下拉选项标注 HTML 条目
  const lessonFormats = useMemo(() => {
    const formats: Record<string, LessonFormat> = {}
    if (course) {
      for (const [slug, item] of Object.entries(course.lessons)) formats[slug] = item.format
    }
    return formats
  }, [course])

  // 图谱自动保存：草稿变脏后防抖写盘（不依赖 editMode，避免退出编辑时冲掉未落盘的改动）
  useEffect(() => {
    if (!dirtyGraph || !draftGraph || !course) return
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
  }, [dirtyGraph, draftGraph, course?.id])

  if (!course || !displayGraph) {
    return <Navigate to="/" replace />
  }

  const toggleEditMode = () => {
    if (!editMode) {
      // 进入编辑：已有草稿则沿用（本会话已保存的改动），否则从课程数据建草稿；补缺坐标并锁定首节点样式
      setDraftGraph((current) => withFirstNodeLocked(withFallbackPositions(current ?? course.graph)))
      setDirtyGraph(false)
      setStatus(null)
    } else {
      // 离开编辑时关掉课件预览浮层；草稿保留，浏览态继续显示刚编辑的结果
      setPreviewOpen(false)
    }
    setEditMode(!editMode)
  }

  // 画布点选与连线选中互斥（编辑模式下点选连线只是为了在面板里给它关联课件，不清节点选择）
  const handleSelectNode = (nodeId: string | null) => {
    setSelectedId(nodeId)
    if (nodeId || !editMode) setSelectedLink(null)
  }

  const handleSelectLink = (link: { source: string; target: string } | null) => {
    setSelectedLink(link)
    if (link && !editMode) setSelectedId(null)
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
    if (selectedLink && (selectedLink.source === nodeId || selectedLink.target === nodeId)) setSelectedLink(null)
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

  const updateLink = (index: number, patch: Partial<GraphLink>) => {
    setDraftGraph((graph) =>
      graph ? { ...graph, links: graph.links.map((link, i) => (i === index ? { ...link, ...patch } : link)) } : graph,
    )
    setDirtyGraph(true)
  }

  const deleteLink = (index: number) => {
    const removed = draftGraph?.links[index] ?? displayGraph.links[index]
    setDraftGraph((graph) =>
      graph ? { ...graph, links: graph.links.filter((_, i) => i !== index) } : graph,
    )
    setDirtyGraph(true)
    if (removed && selectedLink && removed.source === selectedLink.source && removed.target === selectedLink.target) {
      setSelectedLink(null)
    }
  }

  // 一键自动布局：只在点击时算一次新坐标，之后走图谱自动保存写回文件，并让视野重新适配
  const handleAutoLayout = () => {
    const base = draftGraph ?? withFallbackPositions(course.graph)
    setDraftGraph(withFirstNodeLocked(autoLayoutGraph(base)))
    setDirtyGraph(true)
    setFitRequest((key) => key + 1)
  }

  return (
    <div className="page course-page">
      <div className="atmosphere atmosphere-course" aria-hidden="true" />
      <SiteHeader
        eyebrow={course.title}
        trailingControls={
          EDITOR_ENABLED ? (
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
          ) : undefined
        }
      />

      <div className="course-toolbar">
        <Link to="/" className="text-link">
          {t.backToGallery}
        </Link>
        <NodeSearch
          nodes={displayGraph.nodes}
          onPick={(nodeId) => {
            // 搜索命中：选中节点并请求视野平滑居中（key 保证重复搜索同一节点也会再次触发）
            handleSelectNode(nodeId)
            setFocusRequest({ nodeId, key: Date.now() })
          }}
        />
      </div>

      <div className="course-stage">
        <section className="graph-pane" aria-label={t.graphLabel}>
          <KnowledgeGraph
            graph={displayGraph}
            selectedId={selectedId}
            onSelect={handleSelectNode}
            selectedLink={selectedLink}
            onSelectLink={handleSelectLink}
            editable={editMode}
            onNodeMove={moveNode}
            focusRequest={focusRequest}
            fitRequest={fitRequest}
          />
        </section>

        {editMode && GraphEditorPanel ? (
          <>
            <Suspense fallback={null}>
              <GraphEditorPanel
                graph={displayGraph}
              selectedNode={selectedNode}
              lessonSlugs={lessonSlugs}
              lessonFormats={lessonFormats}
              dirtyGraph={dirtyGraph}
              saving={saving}
              status={status}
              onSelectNode={setSelectedId}
              onUpdateNode={updateNode}
              onAddNode={addNode}
              onDeleteNode={deleteNode}
              onAddLink={addLink}
              onDeleteLink={deleteLink}
              onUpdateLink={updateLink}
              selectedLink={selectedLink}
              onSelectLink={handleSelectLink}
              onAutoLayout={handleAutoLayout}
              previewOpen={previewOpen}
              onTogglePreview={() => setPreviewOpen((open) => !open)}
              />
            </Suspense>
            {/* 编辑时预览节点课件：内容随当前关联实时跟随（改选课件、切换节点都会刷新预览） */}
            <LessonPanel
              open={previewOpen && Boolean(selectedNode)}
              title={selectedNode?.label ?? t.knowledgePointFallback}
              lesson={lesson}
              images={course.lessonImages}
              dockSide="left"
              onClose={() => setPreviewOpen(false)}
            />
          </>
        ) : (
          <LessonPanel
            open={Boolean(selectedId || selectedLinkObj)}
            title={
              selectedLinkObj
                ? `${labelOfNode(selectedLinkObj.source)} → ${labelOfNode(selectedLinkObj.target)}`
                : (selectedNode?.label ?? t.knowledgePointFallback)
            }
            lesson={
              selectedLinkObj
                ? selectedLinkObj.lesson
                  ? (course.lessons[selectedLinkObj.lesson] ?? null)
                  : null
                : lesson
            }
            openHref={!selectedLinkObj && selectedNode ? `/courses/${course.id}/lessons/${selectedNode.id}` : undefined}
            emptyHint={selectedLinkObj ? t.linkLessonEmpty : undefined}
            images={course.lessonImages}
            onClose={() => {
              setSelectedId(null)
              setSelectedLink(null)
            }}
          />
        )}
      </div>
    </div>
  )
}
