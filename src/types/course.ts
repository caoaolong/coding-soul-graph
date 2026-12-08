export interface CourseMeta {
  id: string
  title: string
  summary: string
  cover: string
}

export type NodeVariant = 'primary' | 'success' | 'warning' | 'error' | 'default' | 'secondary'

export const NODE_VARIANTS: NodeVariant[] = ['primary', 'success', 'warning', 'error', 'default', 'secondary']

export interface GraphNode {
  id: string
  label: string
  /** 节点简称：设置中切换为「简称」时显示，留空则回退到 label */
  short?: string
  /** 节点样式：primary / success / warning / error / default / secondary */
  variant: NodeVariant
  /** 对应 content/.../lessons 下的课件文件名（不含扩展名） */
  lesson?: string
  /** 手动布局坐标（编辑模式拖动后随图谱保存）；缺失时按固定网格临时摆放 */
  x?: number
  y?: number
}

export interface GraphLink {
  source: string
  target: string
  /** 连线中点旁显示的文字标注；留空则不显示 */
  label?: string
  /** 连线关联的课件：对应 lessons 下的课件文件名（不含扩展名），点选连线时展示 */
  lesson?: string
}

export interface CourseGraph {
  nodes: GraphNode[]
  links: GraphLink[]
}

/** 课件格式：Markdown 或 HTML，由 lessons/ 下的文件扩展名决定 */
export type LessonFormat = 'markdown' | 'html'

export interface Lesson {
  format: LessonFormat
  body: string
}

export interface Course extends CourseMeta {
  graph: CourseGraph
  /** 课件：键为 lessons/ 下的文件名（不含扩展名），同名 .md/.html 并存时以 .html 为准 */
  lessons: Record<string, Lesson>
  /** 课件插图：相对 lessons/ 的路径（如 images/foo.svg）→ Vite 打包后的可访问 URL */
  lessonImages: Record<string, string>
}
