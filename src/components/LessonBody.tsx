import { useEffect, useRef, useState } from 'react'
import { resolveLessonImageSrc } from '../lib/lessonImages'
import { Markdown } from './Markdown'
import type { Lesson } from '../types/course'

/** HTML 课件里的相对插图（如 images/foo.svg）映射为打包后的可访问 URL（iframe 内按页面基址解析，绝对路径可用） */
function rewriteImageSrc(html: string, images: Record<string, string>): string {
  return html.replace(/(\ssrc\s*=\s*["'])([^"']+)(["'])/gi, (match, prefix: string, src: string, suffix: string) => {
    const resolved = resolveLessonImageSrc(src, images)
    return resolved ? `${prefix}${resolved}${suffix}` : match
  })
}

/**
 * 沙箱 iframe 承载 HTML 课件：`allow-scripts` 让课件内联脚本（如 marked 渲染、leafer 动画）可以跑，
 * 不给 `allow-same-origin`，脚本拿不到父页面 DOM，只能通过约定好的 postMessage 上报内容高度。
 */
function HtmlLessonFrame({ html }: { html: string }) {
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  const [height, setHeight] = useState(480)

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return
      const data = event.data as { source?: unknown; height?: unknown } | null
      if (typeof data !== 'object' || data === null || data.source !== 'soul-graph-lesson') return
      if (typeof data.height === 'number' && Number.isFinite(data.height)) {
        setHeight(Math.min(Math.max(Math.round(data.height), 240), 4000))
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  return (
    <iframe
      ref={frameRef}
      title="HTML 课件"
      sandbox="allow-scripts"
      srcDoc={html}
      className="lesson-html-frame"
      style={{ height }}
    />
  )
}

interface LessonBodyProps {
  lesson: Lesson
  /** 课件插图相对路径 → 打包后 URL；缺省时相对路径图片无法显示 */
  images?: Record<string, string>
}

/** 课件正文的统一渲染入口：markdown 走 Markdown 渲染，html 经沙箱 iframe 渲染（支持内联脚本与动画） */
export function LessonBody({ lesson, images = {} }: LessonBodyProps) {
  if (lesson.format === 'html') {
    return <HtmlLessonFrame html={rewriteImageSrc(lesson.body, images)} />
  }
  return <Markdown images={images}>{lesson.body}</Markdown>
}
