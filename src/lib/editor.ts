import type { CourseGraph, LessonFormat } from '../types/course'

/**
 * 本模块只会被开发环境的编辑流程动态加载（见 CoursePage 的 import.meta.env.DEV 分支），
 * 生产构建会把它整体剔除；写文件接口本身也只存在于 dev server（见 vite.config.ts）。
 */
async function putJson(url: string, data: unknown): Promise<void> {
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    let message = `HTTP ${res.status}`
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      // 响应不是 JSON 时保留状态码信息
    }
    throw new Error(message)
  }
}

export function saveGraphToDisk(courseId: string, graph: CourseGraph): Promise<void> {
  return putJson(`/__sg/graph/${encodeURIComponent(courseId)}`, graph)
}

export function saveLessonToDisk(courseId: string, lessonSlug: string, markdown: string, format: LessonFormat = 'markdown'): Promise<void> {
  return putJson(`/__sg/lesson/${encodeURIComponent(courseId)}/${encodeURIComponent(lessonSlug)}`, { markdown, format })
}
