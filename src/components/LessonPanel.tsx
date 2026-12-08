import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { LessonBody } from './LessonBody'
import type { Lesson } from '../types/course'
import { usePreferences } from '../lib/PreferencesContext'

interface LessonPanelProps {
  open: boolean
  title: string
  lesson: Lesson | null
  /** 课件独立页地址，设置后标题栏显示「新标签页打开」按钮 */
  openHref?: string
  /** 无课件内容时的替代提示（如连线课件未关联时用连线专属文案） */
  emptyHint?: string
  /** 默认停靠侧；编辑模式预览浮层停在左侧，避免与右侧编辑面板重叠（拖动后按拖动位置为准） */
  dockSide?: 'right' | 'left'
  /** 课件插图相对路径 → 打包 URL，供 Markdown 改写 images/... 引用 */
  images?: Record<string, string>
  onClose: () => void
}

interface WindowGeometry {
  x: number
  y: number
  width: number
  height: number
}

interface DragSession {
  mode: 'move' | 'resize'
  startClientX: number
  startClientY: number
  start: WindowGeometry
}

const MIN_WIDTH = 300
const MIN_HEIGHT = 220

function clampGeometry(geo: WindowGeometry, parentWidth: number, parentHeight: number): WindowGeometry {
  const width = Math.max(Math.min(MIN_WIDTH, parentWidth), Math.min(geo.width, parentWidth))
  const height = Math.max(Math.min(MIN_HEIGHT, parentHeight), Math.min(geo.height, parentHeight))
  return {
    width,
    height,
    x: Math.min(Math.max(0, geo.x), Math.max(0, parentWidth - width)),
    y: Math.min(Math.max(0, geo.y), Math.max(0, parentHeight - height)),
  }
}

export function LessonPanel({ open, title, lesson, openHref, emptyHint, dockSide = 'right', images, onClose }: LessonPanelProps) {
  const { t } = usePreferences()
  const panelRef = useRef<HTMLElement | null>(null)
  const sessionRef = useRef<DragSession | null>(null)
  // 窗口几何保存在组件状态里：切换知识点、关闭再打开都不丢失（组件常驻课程页）
  const [geometry, setGeometry] = useState<WindowGeometry | null>(null)
  const [interacting, setInteracting] = useState(false)

  const measureCurrent = useCallback((): WindowGeometry | null => {
    const panel = panelRef.current
    const parent = panel?.offsetParent as HTMLElement | null
    if (!panel || !parent) return null
    if (geometry) return geometry
    const rect = panel.getBoundingClientRect()
    const parentRect = parent.getBoundingClientRect()
    return {
      x: rect.left - parentRect.left,
      y: rect.top - parentRect.top,
      width: rect.width,
      height: rect.height,
    }
  }, [geometry])

  const parentSize = useCallback(() => {
    const parent = panelRef.current?.offsetParent as HTMLElement | null
    return parent ? { width: parent.clientWidth, height: parent.clientHeight } : null
  }, [])

  // 容器尺寸变化时把窗口收回可视范围内
  useEffect(() => {
    if (!open) return
    const onResize = () => {
      const size = parentSize()
      if (!size) return
      setGeometry((geo) => (geo ? clampGeometry(geo, size.width, size.height) : geo))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [open, parentSize])

  const beginSession = (mode: DragSession['mode'], event: ReactPointerEvent) => {
    if (event.button !== 0) return
    const current = measureCurrent()
    const size = parentSize()
    if (!current || !size) return
    sessionRef.current = {
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      start: clampGeometry(current, size.width, size.height),
    }
    setGeometry(sessionRef.current.start)
    setInteracting(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const continueSession = (event: ReactPointerEvent) => {
    const session = sessionRef.current
    const size = parentSize()
    if (!session || !size) return
    const dx = event.clientX - session.startClientX
    const dy = event.clientY - session.startClientY
    if (session.mode === 'move') {
      setGeometry(clampGeometry({ ...session.start, x: session.start.x + dx, y: session.start.y + dy }, size.width, size.height))
    } else {
      setGeometry(
        clampGeometry(
          { ...session.start, width: session.start.width + dx, height: session.start.height + dy },
          size.width,
          size.height,
        ),
      )
    }
  }

  const endSession = () => {
    sessionRef.current = null
    setInteracting(false)
  }

  if (!open) return null

  return (
    <aside
      ref={panelRef}
      className={`lesson-panel is-open ${interacting ? 'is-interacting' : ''}`}
      aria-label={t.lessonPanelLabel}
      style={
        geometry
          ? { left: geometry.x, top: geometry.y, width: geometry.width, height: geometry.height, right: 'auto', bottom: 'auto' }
          : dockSide === 'left'
            ? { left: '1rem', right: 'auto' }
            : undefined
      }
    >
      <div
        className="lesson-panel-toolbar"
        title={t.lessonDragHint}
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest('button, a')) return
          beginSession('move', event)
        }}
        onPointerMove={continueSession}
        onPointerUp={endSession}
        onPointerCancel={endSession}
        onDoubleClick={(event) => {
          if ((event.target as HTMLElement).closest('button, a')) return
          setGeometry(null)
        }}
      >
        <div>
          <p className="lesson-panel-kicker">{t.lessonKicker}</p>
          <h2>{title}</h2>
        </div>
        <div className="lesson-panel-actions">
          {openHref ? (
            <Link
              className="ghost-btn lesson-open-btn"
              to={openHref}
              target="_blank"
              rel="noreferrer"
              aria-label={t.openInNewTab}
              title={t.openInNewTab}
            >
              <span aria-hidden="true">↗</span>
            </Link>
          ) : null}
          <button type="button" className="ghost-btn" onClick={onClose} aria-label={t.closeLessonLabel}>
            {t.close}
          </button>
        </div>
      </div>

      <div className="lesson-panel-content">
        {lesson ? (
          <LessonBody lesson={lesson} images={images} />
        ) : (
          <p className="lesson-empty">{emptyHint ?? t.lessonEmpty}</p>
        )}
      </div>

      <div
        className="lesson-resize-handle"
        role="separator"
        aria-label={t.lessonResizeLabel}
        title={t.lessonResizeLabel}
        onPointerDown={(event) => {
          event.stopPropagation()
          beginSession('resize', event)
        }}
        onPointerMove={continueSession}
        onPointerUp={endSession}
        onPointerCancel={endSession}
      />
    </aside>
  )
}
