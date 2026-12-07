import { useMemo, useRef, useState } from 'react'
import { usePreferences } from '../lib/PreferencesContext'
import type { GraphNode } from '../types/course'

interface NodeSearchProps {
  nodes: GraphNode[]
  onPick: (nodeId: string) => void
}

/**
 * 课程页顶部的节点模糊搜索：按名称 / 简称 / id 包含匹配（不区分大小写），
 * 回车或点选结果后交给页面选中该节点并平滑聚焦视野。
 */
export function NodeSearch({ nodes, onPick }: NodeSearchProps) {
  const { t } = usePreferences()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return nodes
    return nodes.filter((node) => {
      // 简称也参与匹配：图面只显示 GDT 时，输入简称也能搜到
      const short = node.short?.toLowerCase() ?? ''
      return node.label.toLowerCase().includes(keyword) || node.id.toLowerCase().includes(keyword) || short.includes(keyword)
    })
  }, [nodes, query])

  const close = () => {
    setOpen(false)
    setQuery('')
    setHighlight(0)
  }

  const commit = (nodeId: string) => {
    onPick(nodeId)
    close()
    inputRef.current?.blur()
  }

  return (
    <div className="node-search search-select">
      <input
        ref={inputRef}
        className="edit-input node-search-input"
        value={query}
        placeholder={t.searchNodePlaceholder}
        aria-label={t.searchNodeLabel}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        onFocus={() => {
          setOpen(true)
          setHighlight(0)
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          setHighlight(0)
          setOpen(true)
        }}
        onBlur={close}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (!open) {
              setOpen(true)
              return
            }
            const delta = event.key === 'ArrowDown' ? 1 : -1
            setHighlight((index) => Math.min(Math.max(index + delta, 0), Math.max(filtered.length - 1, 0)))
          } else if (event.key === 'Enter') {
            if (open && filtered[highlight]) {
              event.preventDefault()
              commit(filtered[highlight].id)
            }
          } else if (event.key === 'Escape') {
            close()
            inputRef.current?.blur()
          }
        }}
      />
      {open && (
        <ul className="search-select-list" role="listbox" aria-label={t.searchNodeLabel}>
          {filtered.length === 0 ? (
            <li className="search-select-empty">{t.noMatch}</li>
          ) : (
            filtered.map((node, index) => (
              <li
                key={node.id}
                role="option"
                aria-selected={index === highlight}
                className={`search-select-item${index === highlight ? ' is-highlight' : ''}`}
                // mousedown 抢在 input blur 关闭列表之前完成选择
                onMouseDown={(event) => {
                  event.preventDefault()
                  commit(node.id)
                }}
                onMouseEnter={() => setHighlight(index)}
              >
                {node.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
