import type { Course, CourseGraph, CourseMeta } from '../types/course'

const metaModules = import.meta.glob('../../content/courses/*/meta.json', {
  eager: true,
}) as Record<string, { default: CourseMeta }>

const graphModules = import.meta.glob('../../content/courses/*/graph.json', {
  eager: true,
}) as Record<string, { default: CourseGraph }>

const lessonModules = import.meta.glob('../../content/courses/*/lessons/*.md', {
  query: '?raw',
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

function buildLessons(courseId: string): Record<string, string> {
  const lessons: Record<string, string> = {}

  for (const [path, markdown] of Object.entries(lessonModules)) {
    const normalized = normalizePath(path)
    if (!normalized.includes(`/courses/${courseId}/lessons/`)) continue
    const file = normalized.split('/').pop() ?? ''
    const slug = file.replace(/\.md$/, '')
    if (slug) lessons[slug] = markdown
  }

  return lessons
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
      graph: graphEntry[1].default,
      lessons: buildLessons(id),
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
