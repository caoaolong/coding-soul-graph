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

const AUTO_LAYOUT_IDEAL_EDGE = 175
const AUTO_LAYOUT_ITERATIONS = 500
// 初始降温上限：初值来自已有人工布局，只需温和优化，步长过大会把整图炸散
const AUTO_LAYOUT_START_TEMPERATURE = 60

/**
 * 一次性自动布局：Fruchterman-Reingold 力导向（斥力 + 边弹簧 + 弱中心引力）。
 * 初值取现有坐标（缺坐标用网格位），迭代次数与降温固定，全程无随机数，
 * 同一份图谱重复执行结果一致；结束后把质心平移到原点并取整，写回坐标持久化。
 */
export function autoLayoutGraph(graph: CourseGraph): CourseGraph {
  const count = graph.nodes.length
  if (count === 0) return graph

  const positions = graph.nodes.map((node, index) => {
    const start = hasPosition(node) ? { x: node.x!, y: node.y! } : fallbackPosition(index, count)
    return { x: start.x, y: start.y, dx: 0, dy: 0 }
  })
  const indexOf = new Map(graph.nodes.map((node, index) => [node.id, index]))
  const edges = graph.links
    .map((link) => ({ source: indexOf.get(link.source), target: indexOf.get(link.target) }))
    .filter(
      (edge): edge is { source: number; target: number } =>
        edge.source !== undefined && edge.target !== undefined && edge.source !== edge.target,
    )

  const k = AUTO_LAYOUT_IDEAL_EDGE
  for (let iteration = 0; iteration < AUTO_LAYOUT_ITERATIONS; iteration += 1) {
    // 降温：步长上限从起始温度线性衰减到接近 0，后期只做精细调整
    const temperature = Math.max(AUTO_LAYOUT_START_TEMPERATURE * (1 - iteration / AUTO_LAYOUT_ITERATIONS), 0.5)
    for (const pos of positions) {
      pos.dx = 0
      pos.dy = 0
    }
    // 两两斥力
    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        const a = positions[i]
        const b = positions[j]
        let vx = a.x - b.x
        let vy = a.y - b.y
        let dist = Math.sqrt(vx * vx + vy * vy)
        if (dist < 0.01) {
          vx = (i - j) * 0.01 + 0.01
          vy = 0.01
          dist = 0.02
        }
        const force = (k * k) / dist
        const fx = (vx / dist) * force
        const fy = (vy / dist) * force
        a.dx += fx
        a.dy += fy
        b.dx -= fx
        b.dy -= fy
      }
    }
    // 边弹簧引力
    for (const edge of edges) {
      const a = positions[edge.source]
      const b = positions[edge.target]
      const vx = a.x - b.x
      const vy = a.y - b.y
      const dist = Math.max(Math.sqrt(vx * vx + vy * vy), 0.01)
      const force = (dist * dist) / k
      const fx = (vx / dist) * force
      const fy = (vy / dist) * force
      a.dx -= fx
      a.dy -= fy
      b.dx += fx
      b.dy += fy
    }
    // 弱中心引力防止整图漂移，位移按温度限幅后落位
    for (const pos of positions) {
      pos.dx -= pos.x * 0.012
      pos.dy -= pos.y * 0.012
      const length = Math.sqrt(pos.dx * pos.dx + pos.dy * pos.dy) || 1
      const step = Math.min(length, temperature)
      pos.x += (pos.dx / length) * step
      pos.y += (pos.dy / length) * step
    }
  }

  const centerX = positions.reduce((sum, pos) => sum + pos.x, 0) / count
  const centerY = positions.reduce((sum, pos) => sum + pos.y, 0) / count
  // 按平均边长归一化整体尺度到理想边长，避免节点多时布局整体膨胀或收缩
  let scale = 1
  if (edges.length > 0) {
    const avgEdge =
      edges.reduce((sum, edge) => {
        const a = positions[edge.source]
        const b = positions[edge.target]
        return sum + Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
      }, 0) / edges.length
    if (avgEdge > 0.01) scale = AUTO_LAYOUT_IDEAL_EDGE / avgEdge
  }
  return {
    nodes: graph.nodes.map((node, index) => ({
      ...node,
      x: Math.round((positions[index].x - centerX) * scale),
      y: Math.round((positions[index].y - centerY) * scale),
    })),
    links: graph.links.map((link) => ({ ...link })),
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
