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

const PLACEMENT_RADIUS = 210
// 只避开真正会重叠的距离：选中节点本身（距离 0）必被判占用从而走八方向找位，
// 而无选中时的图谱中心即使离既有节点较近（不重叠）也会精确落在原点
const PLACEMENT_MIN_DISTANCE = 56

/**
 * 新建节点的落点：以 anchor 为中心（选中节点或图谱中心 0,0），
 * 若中心被占用则按八个方向依次找第一个不与现有节点过近的位置。
 */
export function findNodePlacement(
  nodes: Array<{ x?: number; y?: number }>,
  anchor: { x: number; y: number },
): { x: number; y: number } {
  const isFree = (x: number, y: number) =>
    nodes.every((node) => {
      if (!hasPosition(node)) return true
      const dx = node.x! - x
      const dy = node.y! - y
      return dx * dx + dy * dy >= PLACEMENT_MIN_DISTANCE * PLACEMENT_MIN_DISTANCE
    })

  if (isFree(anchor.x, anchor.y)) return { x: anchor.x, y: anchor.y }

  for (let step = 0; step < 8; step += 1) {
    const angle = (step * Math.PI) / 4
    const x = Math.round(anchor.x + Math.cos(angle) * PLACEMENT_RADIUS)
    const y = Math.round(anchor.y + Math.sin(angle) * PLACEMENT_RADIUS)
    if (isFree(x, y)) return { x, y }
  }

  return { x: anchor.x + PLACEMENT_RADIUS, y: anchor.y }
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
