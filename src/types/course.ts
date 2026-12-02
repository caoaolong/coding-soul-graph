export interface CourseMeta {
  id: string
  title: string
  summary: string
  cover: string
}

export interface GraphNode {
  id: string
  label: string
  /** 对应 content/.../lessons 下的 markdown 文件名（不含 .md） */
  lesson?: string
  group?: string
  /** 手动布局坐标（编辑模式拖动后随图谱保存）；缺失时按固定网格临时摆放 */
  x?: number
  y?: number
}

export interface GraphLink {
  source: string
  target: string
  label?: string
}

export interface CourseGraph {
  nodes: GraphNode[]
  links: GraphLink[]
}

export interface Course extends CourseMeta {
  graph: CourseGraph
  lessons: Record<string, string>
}
