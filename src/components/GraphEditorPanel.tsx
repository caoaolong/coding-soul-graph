import { useEffect, useState, type CSSProperties } from 'react'
import { NODE_VARIANTS, type CourseGraph, type GraphLink, type GraphNode, type LessonFormat, type NodeVariant } from '../types/course'
import { usePreferences, type ResolvedTheme } from '../lib/PreferencesContext'
import { SearchableSelect, type SearchableOption } from './SearchableSelect'

// 与 KnowledgeGraph 中各节点样式在画布上的实际配色保持一致（分深浅主题）
const VARIANT_COLORS: Record<ResolvedTheme, Record<NodeVariant, string>> = {
  light: {
    primary: '#2563eb',
    success: '#16a34a',
    warning: '#d97706',
    error: '#dc2626',
    default: '#1d4e4a',
    secondary: '#64748b',
  },
  dark: {
    primary: '#3b82f6',
    success: '#22c55e',
    warning: '#f59e0b',
    error: '#ef4444',
    default: '#2a7f76',
    secondary: '#94a3b8',
  },
}

interface GraphEditorPanelProps {
  graph: CourseGraph
  selectedNode: GraphNode | null
  lessonSlugs: string[]
  /** 各课件的格式，用于在下拉选项中标注 HTML 条目 */
  lessonFormats: Record<string, LessonFormat>
  dirtyGraph: boolean
  saving: boolean
  status: string | null
  onSelectNode: (nodeId: string) => void
  onUpdateNode: (nodeId: string, patch: Partial<GraphNode>) => void
  onAddNode: (label: string) => void
  onDeleteNode: (nodeId: string) => void
  onAddLink: (source: string, target: string) => void
  onDeleteLink: (index: number) => void
  onUpdateLink: (index: number, patch: Partial<GraphLink>) => void
  selectedLink: { source: string; target: string } | null
  onSelectLink: (link: { source: string; target: string } | null) => void
  onAutoLayout: () => void
  /** 课件预览浮层是否打开（编辑时预览节点当前关联的课件正文） */
  previewOpen: boolean
  onTogglePreview: () => void
}

export function GraphEditorPanel({
  graph,
  selectedNode,
  lessonSlugs,
  lessonFormats,
  dirtyGraph,
  saving,
  status,
  onSelectNode,
  onUpdateNode,
  onAddNode,
  onDeleteNode,
  onAddLink,
  onDeleteLink,
  onUpdateLink,
  selectedLink,
  onSelectLink,
  onAutoLayout,
  previewOpen,
  onTogglePreview,
}: GraphEditorPanelProps) {
  const { t, resolvedTheme } = usePreferences()
  const [newLabel, setNewLabel] = useState('')
  const [linkSource, setLinkSource] = useState('')
  const [linkTarget, setLinkTarget] = useState('')

  useEffect(() => {
    if (selectedNode) setLinkSource(selectedNode.id)
  }, [selectedNode])

  const labelOf = (id: string) => graph.nodes.find((node) => node.id === id)?.label ?? id
  const isFirstNode = selectedNode !== null && graph.nodes[0]?.id === selectedNode.id

  // 课件选项：lessons/ 下已有条目（HTML 条目标注后缀）；当前关联值不在列表里时并入，保证可正常回显（节点与连线共用）
  const makeLessonOptions = (current?: string): SearchableOption[] => [
    { value: '', label: t.lessonNoneOption },
    ...(current && !lessonSlugs.includes(current) ? [current, ...lessonSlugs] : lessonSlugs).map((slug) => ({
      value: slug,
      label: lessonFormats[slug] === 'html' ? `${slug} · HTML` : slug,
    })),
  ]
  const lessonOptions = makeLessonOptions(selectedNode?.lesson)
  const nodeOptions: SearchableOption[] = graph.nodes.map((node) => ({ value: node.id, label: node.label }))

  return (
    <aside className="editor-panel" aria-label={t.editorTitle}>
      <div className="editor-panel-head">
        <p className="lesson-panel-kicker">{t.editMode}</p>
        {dirtyGraph && <span className="editor-dirty">{t.unsavedChanges}</span>}
      </div>

      <section className="editor-section">
        <div className="editor-row">
          <input
            className="edit-input"
            value={newLabel}
            placeholder={t.newNodeLabelPlaceholder}
            onChange={(event) => setNewLabel(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && newLabel.trim()) {
                onAddNode(newLabel.trim())
                setNewLabel('')
              }
            }}
          />
          <button
            type="button"
            className="btn-primary"
            disabled={!newLabel.trim()}
            onClick={() => {
              onAddNode(newLabel.trim())
              setNewLabel('')
            }}
          >
            {t.addNode}
          </button>
        </div>
        <div className="editor-row">
          <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onAutoLayout}>
            {t.autoLayout}
          </button>
        </div>
      </section>

      {selectedNode ? (
        <section className="editor-section">
          <label className="edit-field">
            <span>{t.nodeLabelField}</span>
            <input
              className="edit-input"
              value={selectedNode.label}
              onChange={(event) => onUpdateNode(selectedNode.id, { label: event.target.value })}
            />
          </label>

          <label className="edit-field">
            <span>{t.nodeShortField}</span>
            <input
              className="edit-input"
              value={selectedNode.short ?? ''}
              placeholder={t.nodeShortPlaceholder}
              onChange={(event) => onUpdateNode(selectedNode.id, { short: event.target.value || undefined })}
            />
          </label>

          <div className="edit-field">
            <span>{t.nodeVariantField}</span>
            <div className="variant-picker" role="radiogroup" aria-label={t.nodeVariantField}>
              {NODE_VARIANTS.map((variant) => {
                const isActive = selectedNode.variant === variant
                return (
                  <button
                    key={variant}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    aria-label={variant}
                    title={isFirstNode ? t.firstNodeVariantLocked : variant}
                    className={`variant-dot${isActive ? ' is-active' : ''}`}
                    style={{ '--variant-color': VARIANT_COLORS[resolvedTheme][variant] } as CSSProperties}
                    disabled={isFirstNode}
                    onClick={() => onUpdateNode(selectedNode.id, { variant })}
                  />
                )
              })}
            </div>
          </div>
          {isFirstNode && <p className="editor-note">{t.firstNodeVariantLocked}</p>}

          <div className="edit-field">
            <span>{t.lessonSlugField}</span>
            <div className="editor-row">
              <SearchableSelect
                value={selectedNode.lesson ?? ''}
                options={lessonOptions}
                placeholder={t.lessonNoneOption}
                ariaLabel={t.lessonSlugField}
                onChange={(value) => onUpdateNode(selectedNode.id, { lesson: value || undefined })}
              />
              <button
                type="button"
                className={`ghost-btn${previewOpen ? ' is-active' : ''}`}
                aria-pressed={previewOpen}
                disabled={!selectedNode.lesson}
                onClick={onTogglePreview}
              >
                {t.previewLesson}
              </button>
            </div>
          </div>

          <div className="editor-row">
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                if (window.confirm(t.confirmDeleteNode)) onDeleteNode(selectedNode.id)
              }}
            >
              {t.deleteNode}
            </button>
          </div>
        </section>
      ) : (
        <p className="editor-note">{t.selectNodeFirst}</p>
      )}

      <section className="editor-section">
        <h3 className="editor-subtitle">{t.linksTitle}</h3>
        <div className="editor-row">
          <SearchableSelect value={linkSource} options={nodeOptions} placeholder={t.fromNode} ariaLabel={t.fromNode} onChange={setLinkSource} />
          <SearchableSelect value={linkTarget} options={nodeOptions} placeholder={t.toNode} ariaLabel={t.toNode} onChange={setLinkTarget} />
          <button
            type="button"
            className="btn-primary"
            disabled={!linkSource || !linkTarget || linkSource === linkTarget}
            onClick={() => onAddLink(linkSource, linkTarget)}
          >
            {t.addLink}
          </button>
        </div>

        <ul className="editor-links">
          {/* 显示当前选中节点的连线与当前选中的连线；保留在全图中的原始下标用于删除/改课件 */}
          {graph.links
            .map((link, index) => ({ link, index }))
            .filter(
              ({ link }) =>
                (selectedNode && (link.source === selectedNode.id || link.target === selectedNode.id)) ||
                (selectedLink && link.source === selectedLink.source && link.target === selectedLink.target),
            )
            .map(({ link, index }) => {
              const isLinkPicked =
                selectedLink !== null && link.source === selectedLink.source && link.target === selectedLink.target
              return (
                <li key={`${link.source}-${link.target}-${index}`}>
                  <div className="editor-link-row">
                    <button
                      type="button"
                      className={`editor-link-main${isLinkPicked ? ' is-active' : ''}`}
                      onClick={() => {
                        onSelectNode(link.source)
                        onSelectLink({ source: link.source, target: link.target })
                      }}
                    >
                      {labelOf(link.source)} → {labelOf(link.target)}
                    </button>
                    <button type="button" className="editor-link-del" aria-label={`${t.deleteLink} ${index + 1}`} onClick={() => onDeleteLink(index)}>
                      ×
                    </button>
                  </div>
                  {isLinkPicked ? (
                    <>
                      <label className="edit-field">
                        <span>{t.linkLabelField}</span>
                        <input
                          className="edit-input"
                          value={link.label ?? ''}
                          placeholder={t.linkLabelPlaceholder}
                          aria-label={t.linkLabelField}
                          onChange={(event) => {
                            const next = event.target.value
                            onUpdateLink(index, { label: next.length > 0 ? next : undefined })
                          }}
                        />
                      </label>
                      <SearchableSelect
                        value={link.lesson ?? ''}
                        options={makeLessonOptions(link.lesson)}
                        placeholder={t.lessonNoneOption}
                        ariaLabel={t.lessonSlugField}
                        onChange={(value) => onUpdateLink(index, { lesson: value || undefined })}
                      />
                    </>
                  ) : link.label || link.lesson ? (
                    <span className="editor-link-lesson">
                      {[link.label, link.lesson].filter(Boolean).join(' · ')}
                    </span>
                  ) : null}
                </li>
              )
            })}
        </ul>
      </section>

      <div className="editor-footer">
        {saving ? <span className="editor-status">{t.saving}</span> : dirtyGraph ? <span className="editor-status">{t.unsavedChanges}</span> : status ? <span className="editor-status">{status}</span> : null}
      </div>
    </aside>
  )
}
