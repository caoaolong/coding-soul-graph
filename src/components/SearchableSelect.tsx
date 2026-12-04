import { useMemo, useRef, useState } from 'react'
import { usePreferences } from '../lib/PreferencesContext'

export interface SearchableOption {
  value: string
  label: string
}

interface SearchableSelectProps {
  value: string
  options: SearchableOption[]
  placeholder?: string
  ariaLabel?: string
  onChange: (value: string) => void
}

/**
 * 可模糊匹配的下拉选择：聚焦展开列表，输入关键字按包含（不区分大小写）过滤，
 * 支持方向键移动高亮、Enter 确认、Esc/失焦关闭。供课件选择与连线端点共用。
 */
export function SearchableSelect({ value, options, placeholder, ariaLabel, onChange }: SearchableSelectProps) {
  const { t } = usePreferences()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const selectedLabel = options.find((option) => option.value === value)?.label ?? ''
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return options
    return options.filter((option) => option.label.toLowerCase().includes(keyword))
  }, [options, query])

  const openList = () => {
    // 打开时清空输入只作检索（当前值转到 placeholder 提示），避免键入拼到旧值后面
    setQuery('')
    setHighlight(Math.max(0, options.findIndex((option) => option.value === value)))
    setOpen(true)
  }

  const closeList = () => {
    setOpen(false)
    setQuery('')
  }

  const commit = (option: SearchableOption) => {
    onChange(option.value)
    closeList()
    inputRef.current?.blur()
  }

  return (
    <div className="search-select">
      <input
        ref={inputRef}
        className="edit-input"
        value={open ? query : selectedLabel}
        placeholder={selectedLabel || placeholder}
        aria-label={ariaLabel}
        role="combobox"
        aria-expanded={open}
        onFocus={openList}
        onChange={(event) => {
          setQuery(event.target.value)
          setHighlight(0)
          setOpen(true)
        }}
        onBlur={closeList}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (!open) {
              openList()
              return
            }
            const delta = event.key === 'ArrowDown' ? 1 : -1
            setHighlight((index) => Math.min(Math.max(index + delta, 0), Math.max(filtered.length - 1, 0)))
          } else if (event.key === 'Enter') {
            if (open && filtered[highlight]) {
              event.preventDefault()
              commit(filtered[highlight])
            }
          } else if (event.key === 'Escape') {
            closeList()
            inputRef.current?.blur()
          }
        }}
      />
      {open && (
        <ul className="search-select-list" role="listbox" aria-label={ariaLabel}>
          {filtered.length === 0 ? (
            <li className="search-select-empty">{t.noMatch}</li>
          ) : (
            filtered.map((option, index) => (
              <li
                key={option.value || '__empty'}
                role="option"
                aria-selected={option.value === value}
                className={`search-select-item${index === highlight ? ' is-highlight' : ''}${option.value === value ? ' is-selected' : ''}`}
                // 用 mousedown 抢在 input 失焦关闭列表之前完成选择
                onMouseDown={(event) => {
                  event.preventDefault()
                  commit(option)
                }}
                onMouseEnter={() => setHighlight(index)}
              >
                {option.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
