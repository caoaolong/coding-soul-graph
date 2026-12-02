import type { CourseGraph } from '../types/course'

const GRID_SPACING_X = 190
const GRID_SPACING_Y = 150

export function hasPosition(node: { x?: number; y?: number }): boolean {
  return typeof node.x === 'number' && Number.isFinite(node.x) && typeof node.y === 'number' && Number.isFinite(node.y)
}

/** 无保存坐标时的确定性网格位置：只作待摆放起点，图面静止，不会自动写盘 */
export function fallbackPosition(index: number, total: number): { x: number; y: number } {
  const cols = Math.max(1, Math.ceil(Math.sqrt(total)))
  const rows = Math.max(1, Math.ceil(total / cols))
  const col = index % cols
  const row = Math.floor(index / cols)
  return {
    x: Math.round((col - (cols - 1) / 2) * GRID_SPACING_X),
    y: Math.round((row - (rows - 1) / 2) * GRID_SPACING_Y),
  }
}

/** 进入编辑时给缺坐标的节点补上网格草稿坐标，拖动/保存后成为正式坐标 */
export function withFallbackPositions(graph: CourseGraph): CourseGraph {
  return {
    nodes: graph.nodes.map((node, index) =>
      hasPosition(node) ? { ...node } : { ...node, ...fallbackPosition(index, graph.nodes.length) },
    ),
    links: graph.links.map((link) => ({ ...link })),
  }
}
