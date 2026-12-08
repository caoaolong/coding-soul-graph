import type { Course, CourseGraph, CourseMeta, Lesson, LessonFormat } from '../types/course'

const metaModules = import.meta.glob('../../content/courses/*/meta.json', {
  eager: true,
}) as Record<string, { default: CourseMeta }>

const graphModules = import.meta.glob('../../content/courses/*/graph.json', {
  eager: true,
}) as Record<string, { default: CourseGraph }>

const lessonModules = import.meta.glob('../../content/courses/*/lessons/*.{md,html}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

// 课件插图：以 URL 形式交给 Vite 打包进产物；Markdown 里的相对路径（如 images/foo.svg）渲染时再映射到这里
const lessonImageModules = import.meta.glob('../../content/courses/*/lessons/images/**/*', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>

function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

function courseIdFromPath(path: string): string | null {
  const match = normalizePath(path).match(/content\/courses\/([^/]+)\//)
  return match?.[1] ?? null
}

function resolvePublicPath(path: string): string {
  if (!path.startsWith('/')) return path
  // public 资源在子路径部署时也要带上 base 前缀，如 /covers/x.svg → /<仓库名>/covers/x.svg
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${base}${path}`
}

function lessonFormatOf(file: string): LessonFormat | null {
  if (file.endsWith('.html')) return 'html'
  if (file.endsWith('.md')) return 'markdown'
  return null
}

function buildLessons(courseId: string): Record<string, Lesson> {
  const lessons: Record<string, Lesson> = {}

  for (const [path, body] of Object.entries(lessonModules)) {
    const normalized = normalizePath(path)
    if (!normalized.includes(`/courses/${courseId}/lessons/`)) continue
    const file = normalized.split('/').pop() ?? ''
    const format = lessonFormatOf(file)
    if (!format) continue
    const slug = file.replace(/\.(md|html)$/, '')
    if (!slug) continue
    // 同名 .md/.html 并存时以 .html 为准
    if (lessons[slug]?.format === 'html' && format === 'markdown') continue
    if (import.meta.env.DEV && lessons[slug] && lessons[slug].format !== format) {
      console.warn(`[Soul Graph] 课程「${courseId}」的课件「${slug}」同时存在 .md 与 .html，已采用 .html`)
    }
    lessons[slug] = { format, body }
  }

  return lessons
}

/** 收集某门课 lessons/images/ 下的插图，键为相对 lessons/ 的路径（与 Markdown 里写的一致） */
function buildLessonImages(courseId: string): Record<string, string> {
  const images: Record<string, string> = {}
  const marker = `/courses/${courseId}/lessons/`

  for (const [path, url] of Object.entries(lessonImageModules)) {
    const normalized = normalizePath(path)
    const index = normalized.indexOf(marker)
    if (index < 0) continue
    const relative = normalized.slice(index + marker.length)
    if (relative) images[relative] = url
  }

  return images
}

function loadAllCourses(): Course[] {
  const courses: Course[] = []

  for (const [path, mod] of Object.entries(metaModules)) {
    const id = courseIdFromPath(path) ?? mod.default.id
    const graphEntry = Object.entries(graphModules).find(([graphPath]) =>
      normalizePath(graphPath).includes(`/courses/${id}/graph.json`),
    )

    if (!graphEntry) {
      console.warn(`[Soul Graph] 课程「${id}」缺少 graph.json，已跳过`)
      continue
    }

    courses.push({
      ...mod.default,
      id,
      cover: resolvePublicPath(mod.default.cover),
      graph: graphEntry[1].default,
      lessons: buildLessons(id),
      lessonImages: buildLessonImages(id),
    })
  }

  return courses.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
}

export const courses = loadAllCourses()

export function getCourse(id: string): Course | undefined {
  return courses.find((course) => course.id === id)
}

export function listCourses(): CourseMeta[] {
  return courses.map(({ id, title, summary, cover }) => ({
    id,
    title,
    summary,
    cover,
  }))
}
