import { useEffect, useState } from 'react'
import type { CourseGraph, GraphNode } from '../types/course'
import { usePreferences } from '../lib/PreferencesContext'

interface GraphEditorPanelProps {
  graph: CourseGraph
  selectedNode: GraphNode | null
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
  onSaveGraph: () => void
  onSaveLesson: () => void
}

export function GraphEditorPanel({
  graph,
  selectedNode,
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
  onSaveGraph,
  onSaveLesson,
}: GraphEditorPanelProps) {
  const { t } = usePreferences()
  const [newLabel, setNewLabel] = useState('')
  const [linkSource, setLinkSource] = useState('')
  const [linkTarget, setLinkTarget] = useState('')

  useEffect(() => {
    if (selectedNode) setLinkSource(selectedNode.id)
  }, [selectedNode])

  const labelOf = (id: string) => graph.nodes.find((node) => node.id === id)?.label ?? id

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

          <label className="edit-field">
            <span>{t.lessonSlugField}</span>
            <input
              className="edit-input"
              value={selectedNode.lesson ?? ''}
              onChange={(event) => onUpdateNode(selectedNode.id, { lesson: event.target.value })}
            />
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
            <button type="button" className="btn-primary" disabled={saving} onClick={onSaveLesson}>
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
          {graph.links.map((link, index) => (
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
        <button type="button" className="btn-primary" disabled={saving} onClick={onSaveGraph}>
          {saving ? t.saving : t.saveGraph}
        </button>
        {status && <span className="editor-status">{status}</span>}
      </div>
    </aside>
  )
}
