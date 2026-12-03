import { useEffect, useState, type CSSProperties } from 'react'
import { NODE_VARIANTS, type CourseGraph, type GraphNode, type NodeVariant } from '../types/course'
import { usePreferences, type ResolvedTheme } from '../lib/PreferencesContext'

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
  markdown: string
  dirtyGraph: boolean
  dirtyLesson: boolean
  saving: boolean
  status: string | null
  onSelectNode: (nodeId: string) => void
  onUpdateNode: (nodeId: string, patch: Partial<GraphNode>) => void
  onMarkdownChange: (markdown: string) => void
  onAddNode: (label: string) => void
  onDeleteNode: (nodeId: string) => void
  onAddLink: (source: string, target: string) => void
  onDeleteLink: (index: number) => void
  onSaveLesson: () => void
}

export function GraphEditorPanel({
  graph,
  selectedNode,
  lessonSlugs,
  markdown,
  dirtyGraph,
  dirtyLesson,
  saving,
  status,
  onSelectNode,
  onUpdateNode,
  onMarkdownChange,
  onAddNode,
  onDeleteNode,
  onAddLink,
  onDeleteLink,
  onSaveLesson,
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

  return (
    <aside className="editor-panel" aria-label={t.editorTitle}>
      <div className="editor-panel-head">
        <div>
          <p className="lesson-panel-kicker">{t.editMode}</p>
          <h2>{t.editorTitle}</h2>
        </div>
        {(dirtyGraph || dirtyLesson) && <span className="editor-dirty">{t.unsavedChanges}</span>}
      </div>
      <p className="editor-note">{t.editorLocalOnly}</p>
      <p className="editor-note">{t.editorDragHint}</p>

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

          <label className="edit-field">
            <span>{t.lessonSlugField}</span>
            <select
              className="edit-input"
              value={selectedNode.lesson ?? ''}
              onChange={(event) => onUpdateNode(selectedNode.id, { lesson: event.target.value || undefined })}
            >
              <option value="">{t.lessonNoneOption}</option>
              {(selectedNode.lesson && !lessonSlugs.includes(selectedNode.lesson)
                ? [selectedNode.lesson, ...lessonSlugs]
                : lessonSlugs
              ).map((slug) => (
                <option key={slug} value={slug}>
                  {slug}
                </option>
              ))}
            </select>
          </label>

          <label className="edit-field">
            <span>{t.lessonContentField}</span>
            <textarea
              className="edit-textarea"
              rows={12}
              value={markdown}
              onChange={(event) => onMarkdownChange(event.target.value)}
            />
          </label>

          <div className="editor-row">
            <button type="button" className="btn-primary" disabled={saving || !selectedNode.lesson} onClick={onSaveLesson}>
              {saving ? t.saving : t.saveLesson}
            </button>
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
          <select className="edit-input" value={linkSource} onChange={(event) => setLinkSource(event.target.value)} aria-label={t.fromNode}>
            <option value="">{t.fromNode}</option>
            {graph.nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.label}
              </option>
            ))}
          </select>
          <select className="edit-input" value={linkTarget} onChange={(event) => setLinkTarget(event.target.value)} aria-label={t.toNode}>
            <option value="">{t.toNode}</option>
            {graph.nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.label}
              </option>
            ))}
          </select>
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
          {/* 只显示当前选中节点的连线；保留在全图中的原始下标用于删除 */}
          {graph.links
            .map((link, index) => ({ link, index }))
            .filter(
              ({ link }) =>
                selectedNode && (link.source === selectedNode.id || link.target === selectedNode.id),
            )
            .map(({ link, index }) => (
              <li key={`${link.source}-${link.target}-${index}`}>
                <button type="button" className="editor-link-main" onClick={() => onSelectNode(link.source)}>
                  {labelOf(link.source)} → {labelOf(link.target)}
                </button>
                <button type="button" className="editor-link-del" aria-label={`${t.deleteLink} ${index + 1}`} onClick={() => onDeleteLink(index)}>
                  ×
                </button>
              </li>
            ))}
        </ul>
      </section>

      <div className="editor-footer">
        {saving ? <span className="editor-status">{t.saving}</span> : dirtyGraph ? <span className="editor-status">{t.unsavedChanges}</span> : status ? <span className="editor-status">{status}</span> : null}
      </div>
    </aside>
  )
}
