import { useCallback, useEffect, useRef, useState } from 'react'
import { Application, Color, Container, Graphics, Text, TextStyle } from 'pixi.js'
import type { CourseGraph, NodeVariant } from '../types/course'
import { fallbackPosition, hasPosition } from '../lib/graphLayout'
import { usePreferences, type ResolvedTheme } from '../lib/PreferencesContext'

interface KnowledgeGraphProps {
  graph: CourseGraph
  selectedId: string | null
  onSelect: (nodeId: string | null) => void
  /** 当前选中的连线（端点 id 对，与 graph.links 中同向匹配）；null 表示未选中连线 */
  selectedLink: { source: string; target: string } | null
  onSelectLink: (link: { source: string; target: string } | null) => void
  /** 仅编辑模式可拖动节点；普通浏览时节点固定 */
  editable?: boolean
  onNodeMove?: (nodeId: string, x: number, y: number) => void
  /** 新建节点后的聚焦请求（key 每次递增触发一次平滑居中，普通点选不传不触发） */
  focusRequest?: { nodeId: string; key: number } | null
  /** 重新适配视野请求（计数递增触发一次，如自动布局后让整图回到视野内） */
  fitRequest?: number
}

const graphPalettes: Record<
  ResolvedTheme,
  {
    nodeInactive: string
    nodeRing: string
    labelActive: string
    labelInactive: string
    linkDefault: string
    linkActive: string
    linkInactive: string
    variants: Record<NodeVariant, { active: string; selected: string }>
  }
> = {
  light: {
    nodeInactive: 'rgba(20, 33, 43, 0.18)',
    nodeRing: '#5eead4',
    labelActive: '#14212b',
    labelInactive: 'rgba(20, 33, 43, 0.28)',
    linkDefault: 'rgba(15, 118, 110, 0.35)',
    linkActive: '#0f766e',
    linkInactive: 'rgba(20, 33, 43, 0.08)',
    variants: {
      primary: { active: '#2563eb', selected: '#1d4ed8' },
      success: { active: '#16a34a', selected: '#15803d' },
      warning: { active: '#d97706', selected: '#b45309' },
      error: { active: '#dc2626', selected: '#b91c1c' },
      default: { active: '#1d4e4a', selected: '#0f766e' },
      secondary: { active: '#64748b', selected: '#475569' },
    },
  },
  dark: {
    nodeInactive: 'rgba(232, 240, 238, 0.18)',
    nodeRing: '#5eead4',
    labelActive: '#e8f0ee',
    labelInactive: 'rgba(232, 240, 238, 0.3)',
    linkDefault: 'rgba(94, 234, 212, 0.35)',
    linkActive: '#2dd4bf',
    linkInactive: 'rgba(232, 240, 238, 0.08)',
    variants: {
      primary: { active: '#3b82f6', selected: '#60a5fa' },
      success: { active: '#22c55e', selected: '#4ade80' },
      warning: { active: '#f59e0b', selected: '#fbbf24' },
      error: { active: '#ef4444', selected: '#f87171' },
      default: { active: '#2a7f76', selected: '#14b8a6' },
      secondary: { active: '#94a3b8', selected: '#cbd5e1' },
    },
  },
}

// 编辑框选与连线辉光用的主题色（与全站 --accent 保持一致）
const ACCENTS: Record<ResolvedTheme, string> = { light: '#0f766e', dark: '#2dd4bf' }

interface NodeModel {
  id: string
  x: number
  y: number
  radius: number
}

/** CSS 颜色（含 rgba）拆成 Pixi 的数值色 + 不透明度 */
function cssColor(css: string): { color: number; alpha: number } {
  const c = new Color(css)
  return { color: c.toNumber(), alpha: c.alpha }
}

/** 两个 CSS 颜色按比例混合，返回 Pixi 数值色 */
function mixColor(a: string, b: string, t: number): number {
  const ca = new Color(a).toArray()
  const cb = new Color(b).toArray()
  return new Color([
    ca[0] + (cb[0] - ca[0]) * t,
    ca[1] + (cb[1] - ca[1]) * t,
    ca[2] + (cb[2] - ca[2]) * t,
    1,
  ]).toNumber()
}

/** 在 Graphics 上画尖顶六边形路径（SCI-FI 芯片轮廓），圆心在原点 */
function hexPath(g: Graphics, radius: number) {
  for (let i = 0; i < 6; i += 1) {
    const angle = ((60 * i - 90) * Math.PI) / 180
    const px = Math.cos(angle) * radius
    const py = Math.sin(angle) * radius
    if (i === 0) g.moveTo(px, py)
    else g.lineTo(px, py)
  }
  g.closePath()
}

interface ViewState {
  x: number
  y: number
  zoom: number
}

interface DragItem {
  startX: number
  startY: number
}

type InteractionMode = 'idle' | 'pan' | 'pinch' | 'dragNodes' | 'boxSelect'

const MIN_ZOOM = 0.1
const MAX_ZOOM = 3
const CLICK_THRESHOLD = 5

export function KnowledgeGraph({ graph, selectedId, onSelect, selectedLink, onSelectLink, editable = false, onNodeMove, focusRequest, fitRequest }: KnowledgeGraphProps) {
  const { resolvedTheme, nodeLabelMode } = usePreferences()
  const palette = graphPalettes[resolvedTheme]

  const containerRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<Application | null>(null)
  const worldRef = useRef<Container | null>(null)
  const edgeGraphicsRef = useRef<Graphics | null>(null)
  /** 连线文字标注层：叠在线段之上、节点之下，随 drawEdges 重定位 */
  const edgeLabelLayerRef = useRef<Container | null>(null)
  const nodeLayerRef = useRef<Container | null>(null)
  const overlayRef = useRef<Graphics | null>(null)
  const nodeViewsRef = useRef(new Map<string, Container>())
  const modelsRef = useRef(new Map<string, NodeModel>())
  const modelOrderRef = useRef<string[]>([])
  const ringsRef = useRef<Container[]>([])
  const pulseRef = useRef<Graphics[]>([])
  const viewRef = useRef<ViewState>({ x: 0, y: 0, zoom: 1 })
  const tweenRef = useRef<{ from: ViewState; to: ViewState; start: number; duration: number } | null>(null)
  const multiSelectedRef = useRef<ReadonlySet<string>>(new Set())
  const fittedFirstIdRef = useRef('')
  const [ready, setReady] = useState(false)

  // 事件回调在 Pixi 初始化时只绑定一次，最新 props 统一从 ref 读，避免反复解绑
  const propsRef = useRef({ graph, selectedId, selectedLink, editable, onSelect, onSelectLink, onNodeMove, palette, resolvedTheme, nodeLabelMode })
  propsRef.current = { graph, selectedId, selectedLink, editable, onSelect, onSelectLink, onNodeMove, palette, resolvedTheme, nodeLabelMode }
  const buildSceneRef = useRef<() => void>(() => {})

  const applyView = useCallback(() => {
    const world = worldRef.current
    if (!world) return
    const { x, y, zoom } = viewRef.current
    world.position.set(x, y)
    world.scale.set(zoom)
    // 连线标注抵消 world 缩放：Text 纹理按屏幕像素生成，若随 zoom 被放大就会发糊
    const labelLayer = edgeLabelLayerRef.current
    if (labelLayer) {
      const inv = 1 / (zoom || 1)
      for (const child of labelLayer.children) child.scale.set(inv)
    }
  }, [])

  const startTween = useCallback(
    (to: ViewState, duration: number) => {
      tweenRef.current = { from: { ...viewRef.current }, to, start: performance.now(), duration }
    },
    [],
  )

  const fitView = useCallback(
    (animate: boolean) => {
      const app = appRef.current
      if (!app || modelsRef.current.size === 0) return
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const model of modelsRef.current.values()) {
        minX = Math.min(minX, model.x - model.radius - 10)
        maxX = Math.max(maxX, model.x + model.radius + 10)
        minY = Math.min(minY, model.y - model.radius - 10)
        // 底部多留给节点下方的文字标签
        maxY = Math.max(maxY, model.y + model.radius + 26)
      }
      const width = app.screen.width
      const height = app.screen.height
      const padLeft = width * 0.05
      const padRight = width * 0.05
      const padTop = height * 0.05
      const padBottom = height * 0.12
      const zoom = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, Math.min((width - padLeft - padRight) / (maxX - minX), (height - padTop - padBottom) / (maxY - minY))),
      )
      const centerX = (minX + maxX) / 2
      const centerY = (minY + maxY) / 2
      const to: ViewState = {
        zoom,
        x: padLeft + (width - padLeft - padRight) / 2 - centerX * zoom,
        y: padTop + (height - padTop - padBottom) / 2 - centerY * zoom,
      }
      if (animate) startTween(to, 400)
      else {
        viewRef.current = to
        applyView()
      }
    },
    [applyView, startTween],
  )
  const fitViewRef = useRef(fitView)
  fitViewRef.current = fitView

  /** 按当前模型位置重画全部连线与标注（拖动节点时逐帧调用，线条数少开销可忽略） */
  const drawEdges = useCallback(() => {
    const g = edgeGraphicsRef.current
    const labelLayer = edgeLabelLayerRef.current
    if (!g || !labelLayer) return
    const {
      graph: currentGraph,
      selectedId: currentSelected,
      selectedLink: currentLink,
      palette: currentPalette,
      resolvedTheme: theme,
    } = propsRef.current
    const models = modelsRef.current
    const neighborIds = new Set<string>()
    if (currentSelected) {
      neighborIds.add(currentSelected)
      for (const link of currentGraph.links) {
        if (link.source === currentSelected) neighborIds.add(link.target)
        if (link.target === currentSelected) neighborIds.add(link.source)
      }
    }
    g.clear()
    for (const child of labelLayer.removeChildren()) child.destroy({ children: true })

    const labelInk = theme === 'dark' ? '#e8f0ee' : '#14212b'

    for (const link of currentGraph.links) {
      const source = models.get(link.source)
      const target = models.get(link.target)
      if (!source || !target) continue
      const active =
        !currentSelected ||
        (link.source === currentSelected && neighborIds.has(link.target)) ||
        (link.target === currentSelected && neighborIds.has(link.source))
      const isPickedLink = currentLink !== null && link.source === currentLink.source && link.target === currentLink.target
      const css = isPickedLink
        ? currentPalette.linkActive
        : !currentSelected
          ? currentPalette.linkDefault
          : active
            ? currentPalette.linkActive
            : currentPalette.linkInactive
      const { color, alpha } = cssColor(css)
      const width = isPickedLink ? 2.6 : !currentSelected ? 1 : active ? 1.6 : 0.6
      // 先垫一层宽而淡的辉光，再画主线，模拟霓虹光晕（不用滤镜，保证 GPU 渲染流畅）
      if (active || isPickedLink) {
        g.moveTo(source.x, source.y)
        g.lineTo(target.x, target.y)
        g.stroke({ color, width: width + 3.5, alpha: isPickedLink ? 0.4 : alpha * 0.18 })
      }
      g.moveTo(source.x, source.y)
      g.lineTo(target.x, target.y)
      g.stroke({ color, width, alpha })

      const caption = link.label?.trim()
      if (!caption) continue
      // 标注锚在线段中点；整体 1/zoom 反向缩放保持屏幕清晰，法线偏移放在本地坐标里（约 10px）
      const zoom = viewRef.current.zoom || 1
      const midX = (source.x + target.x) / 2
      const midY = (source.y + target.y) / 2
      const dx = target.x - source.x
      const dy = target.y - source.y
      const len = Math.hypot(dx, dy) || 1
      const nx = -dy / len
      const ny = dx / len

      const root = new Container()
      root.position.set(midX, midY)
      root.scale.set(1 / zoom)
      root.alpha = active || isPickedLink || !currentSelected ? 1 : 0.35

      const text = new Text({
        text: caption,
        resolution: Math.max(1, window.devicePixelRatio || 1),
        style: new TextStyle({
          fontFamily: 'Outfit, "Segoe UI", sans-serif',
          fontSize: 12,
          fontWeight: '600',
          fill: cssColor(isPickedLink ? currentPalette.linkActive : labelInk).color,
        }),
      })
      text.anchor.set(0.5)
      text.position.set(nx * 10, ny * 10)
      root.addChild(text)
      labelLayer.addChild(root)
    }
  }, [])

  /** 按 props 全量重建节点与连线（数据/选中/主题变化时；拖动中不触发） */
  const buildScene = useCallback(() => {
    const nodeLayer = nodeLayerRef.current
    if (!nodeLayer) return
    const { graph: currentGraph, selectedId: currentSelected, palette: currentPalette, resolvedTheme: theme, nodeLabelMode: labelMode } = propsRef.current
    const accent = ACCENTS[theme]

    const neighborIds = new Set<string>()
    if (currentSelected) {
      neighborIds.add(currentSelected)
      for (const link of currentGraph.links) {
        if (link.source === currentSelected) neighborIds.add(link.target)
        if (link.target === currentSelected) neighborIds.add(link.source)
      }
    }
    const degreeMap = new Map<string, number>()
    for (const node of currentGraph.nodes) degreeMap.set(node.id, 0)
    for (const link of currentGraph.links) {
      if (link.source === link.target) continue
      degreeMap.set(link.source, (degreeMap.get(link.source) ?? 0) + 1)
      degreeMap.set(link.target, (degreeMap.get(link.target) ?? 0) + 1)
    }

    // 清掉旧节点视图
    for (const child of nodeLayer.removeChildren()) child.destroy({ children: true })
    nodeViewsRef.current.clear()
    modelsRef.current.clear()
    modelOrderRef.current = []
    ringsRef.current = []
    pulseRef.current = []

    currentGraph.nodes.forEach((node, index) => {
      const isSelected = currentSelected === node.id
      const degree = degreeMap.get(node.id) ?? 0
      // 连线越多节点越大；线性缩放保证差异一眼可见，对极端枢纽封顶，选中时再略放大
      const radius = 8 + Math.min(degree, 10) * 2 + (isSelected ? 2 : 0)
      const center = hasPosition(node) ? { x: node.x!, y: node.y! } : fallbackPosition(index, currentGraph.nodes.length)
      const isActive = !currentSelected || neighborIds.has(node.id)
      const variant: NodeVariant = node.variant
      const fillCss = !isActive
        ? currentPalette.nodeInactive
        : isSelected
          ? currentPalette.variants[variant].selected
          : currentPalette.variants[variant].active
      const { color: fillColor, alpha: fillAlpha } = cssColor(fillCss)

      const model: NodeModel = { id: node.id, x: center.x, y: center.y, radius }
      modelsRef.current.set(node.id, model)
      modelOrderRef.current.push(node.id)

      const root = new Container()
      root.position.set(center.x, center.y)
      root.alpha = isActive ? 1 : 0.55

      // 辉光层：放大的半透明六边形垫底模拟光晕，避免使用 GPU 滤镜
      const glow = new Graphics()
      hexPath(glow, radius * 1.3)
      glow.fill({ color: fillColor, alpha: 0.14 })
      root.addChild(glow)
      if (isSelected) pulseRef.current.push(glow)

      // 霓虹描边外壳
      const shell = new Graphics()
      hexPath(shell, radius)
      shell.fill({ color: fillColor, alpha: fillAlpha })
      root.addChild(shell)

      // 深色玻璃内芯，内缩一圈露出霓虹边
      const inner = new Graphics()
      hexPath(inner, Math.max(radius - 2, 1))
      inner.fill({ color: mixColor(fillCss, '#04090d', 0.74), alpha: 1 })
      root.addChild(inner)

      // 内芯辉光与中心能量核
      const coreGlow = new Graphics()
      hexPath(coreGlow, radius * 0.55)
      coreGlow.fill({ color: fillColor, alpha: 0.3 })
      root.addChild(coreGlow)
      const core = new Graphics()
      hexPath(core, radius * 0.26)
      core.fill({ color: mixColor(fillCss, '#ffffff', 0.72), alpha: 1 })
      root.addChild(core)
      const coreDot = new Graphics()
      hexPath(coreDot, radius * 0.11)
      coreDot.fill({ color: 0xffffff, alpha: 0.95 })
      root.addChild(coreDot)

      const isMultiSelected = multiSelectedRef.current.has(node.id)
      if (isSelected) {
        // 选中节点外层 HUD 刻度环：短刻度线围成一圈，ticker 里缓慢旋转
        const ring = new Container()
        const ringGraphics = new Graphics()
        ringGraphics.circle(0, 0, radius + 6)
        ringGraphics.stroke({ color: cssColor(currentPalette.nodeRing).color, width: 1, alpha: 0.55 })
        for (let i = 0; i < 28; i += 1) {
          const angle = ((360 / 28) * i * Math.PI) / 180
          const innerR = radius + 8
          const outerR = radius + (i % 7 === 0 ? 13 : 10.5)
          ringGraphics.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR)
          ringGraphics.lineTo(Math.cos(angle) * outerR, Math.sin(angle) * outerR)
        }
        ringGraphics.stroke({ color: cssColor(currentPalette.nodeRing).color, width: 1.2, alpha: 0.85 })
        ring.addChild(ringGraphics)
        root.addChild(ring)
        ringsRef.current.push(ring)
      } else if (isMultiSelected) {
        // 编辑模式框选命中：主题色圆环提示（与浏览选中的青色刻度环区分）
        const ringGraphics = new Graphics()
        ringGraphics.circle(0, 0, radius + 4)
        ringGraphics.stroke({ color: cssColor(accent).color, width: 1.6, alpha: 0.9 })
        root.addChild(ringGraphics)
      }

      // 文字标签：节点下方居中，随画布一起缩放，与旧版保持一致
      // 设置里选了「简称」时优先用 short，未填写的节点回退到全称
      const shortLabel = node.short?.trim()
      const label = new Text({
        text: (labelMode === 'short' && shortLabel ? shortLabel : node.label) || node.id,
        style: new TextStyle({
          fontFamily: 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
          fontSize: 11,
          fill: cssColor(isActive ? currentPalette.labelActive : currentPalette.labelInactive).color,
          fontWeight: isSelected ? '700' : '500',
          letterSpacing: 0.6,
        }),
        resolution: Math.max(window.devicePixelRatio || 1, 2),
      })
      label.anchor.set(0.5, 0)
      label.position.set(0, radius + 5)
      root.addChild(label)

      nodeLayer.addChild(root)
      nodeViewsRef.current.set(node.id, root)
    })

    drawEdges()
  }, [drawEdges])
  buildSceneRef.current = buildScene

  // Pixi 应用初始化（WebGL）：StrictMode 下 effect 会跑两遍，异步 init 需防竞态
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let cancelled = false
    const app = new Application()

    const interaction = {
      mode: 'idle' as InteractionMode,
      pointers: new Map<number, { x: number; y: number }>(),
      startScreen: { x: 0, y: 0 },
      startView: { x: 0, y: 0 },
      downButton: 0,
      downAltKey: false,
      downNodeId: null as string | null,
      dragItems: new Map<string, DragItem>(),
      boxEndScreen: { x: 0, y: 0 },
      pinchStartDist: 0,
      pinchStartZoom: 1,
      pinchStartView: { x: 0, y: 0 },
      pinchMidWorld: { x: 0, y: 0 },
    }

    const setCursorClass = (name: 'is-panning' | 'is-dragging' | 'is-selecting' | null) => {
      container.classList.remove('is-panning', 'is-dragging', 'is-selecting')
      if (name) container.classList.add(name)
    }

    const screenPos = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }
    const toWorld = (screen: { x: number; y: number }) => {
      const { x, y, zoom } = viewRef.current
      return { x: (screen.x - x) / zoom, y: (screen.y - y) / zoom }
    }
    const hitNode = (world: { x: number; y: number }): string | null => {
      const order = modelOrderRef.current
      for (let i = order.length - 1; i >= 0; i -= 1) {
        const model = modelsRef.current.get(order[i])
        if (!model) continue
        const dx = world.x - model.x
        const dy = world.y - model.y
        if (dx * dx + dy * dy <= model.radius * model.radius) return model.id
      }
      return null
    }
    // 连线命中：点到线段的距离小于阈值（随缩放补偿，保证任意缩放下点击手感一致）
    const hitLink = (world: { x: number; y: number }): { source: string; target: string } | null => {
      const { graph: currentGraph } = propsRef.current
      const threshold = 4 + 6 / viewRef.current.zoom
      for (const link of currentGraph.links) {
        const a = modelsRef.current.get(link.source)
        const b = modelsRef.current.get(link.target)
        if (!a || !b) continue
        const abx = b.x - a.x
        const aby = b.y - a.y
        const lengthSq = abx * abx + aby * aby
        const t = lengthSq === 0 ? 0 : Math.min(1, Math.max(0, ((world.x - a.x) * abx + (world.y - a.y) * aby) / lengthSq))
        const closestX = a.x + abx * t
        const closestY = a.y + aby * t
        const dist = Math.hypot(world.x - closestX, world.y - closestY)
        if (dist <= threshold) return { source: link.source, target: link.target }
      }
      return null
    }

    const drawBox = (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const overlay = overlayRef.current
      if (!overlay) return
      const { resolvedTheme: theme } = propsRef.current
      const { color } = cssColor(ACCENTS[theme])
      overlay.clear()
      overlay
        .rect(Math.min(from.x, to.x), Math.min(from.y, to.y), Math.abs(to.x - from.x), Math.abs(to.y - from.y))
        .fill({ color, alpha: 0.08 })
        .stroke({ color, width: 1, alpha: 0.85 })
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!appRef.current) return
      tweenRef.current = null
      const screen = screenPos(event)
      interaction.pointers.set(event.pointerId, screen)
      try {
        container.setPointerCapture(event.pointerId)
      } catch {
        // 指针已释放等极少数情况下捕获会失败，不影响后续拖动逻辑
      }

      if (interaction.pointers.size === 2) {
        // 双指捏合缩放：记录起始距离与中点对应的世界坐标
        const [a, b] = [...interaction.pointers.values()]
        interaction.mode = 'pinch'
        interaction.pinchStartDist = Math.hypot(a.x - b.x, a.y - b.y) || 1
        interaction.pinchStartZoom = viewRef.current.zoom
        interaction.pinchStartView = { x: viewRef.current.x, y: viewRef.current.y }
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        interaction.pinchMidWorld = {
          x: (mid.x - interaction.pinchStartView.x) / interaction.pinchStartZoom,
          y: (mid.y - interaction.pinchStartView.y) / interaction.pinchStartZoom,
        }
        setCursorClass(null)
        return
      }

      interaction.startScreen = screen
      interaction.startView = { x: viewRef.current.x, y: viewRef.current.y }
      interaction.downButton = event.button
      interaction.downAltKey = event.altKey
      const { editable: isEditable } = propsRef.current
      const world = toWorld(screen)
      interaction.downNodeId = hitNode(world)

      if (event.button !== 0) return

      if (isEditable) {
        if (event.altKey) {
          // 编辑模式按住 Alt 左键拖动平移画布，优先级高于框选与拖节点
          event.preventDefault()
          interaction.mode = 'pan'
          setCursorClass('is-panning')
        } else if (interaction.downNodeId) {
          // 在已框选集合内按下则整组拖动，否则只拖当前节点
          const ids = multiSelectedRef.current.has(interaction.downNodeId)
            ? [...multiSelectedRef.current]
            : [interaction.downNodeId]
          interaction.dragItems = new Map(
            ids
              .map((id) => {
                const model = modelsRef.current.get(id)
                return model ? ([id, { startX: model.x, startY: model.y }] as [string, DragItem]) : null
              })
              .filter((item): item is [string, DragItem] => item !== null),
          )
          interaction.mode = 'dragNodes'
          setCursorClass('is-dragging')
        } else {
          interaction.mode = 'boxSelect'
          interaction.boxEndScreen = screen
          setCursorClass('is-selecting')
        }
      } else {
        interaction.mode = 'pan'
        setCursorClass('is-panning')
      }
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!appRef.current || interaction.mode === 'idle') return
      const screen = screenPos(event)
      interaction.pointers.set(event.pointerId, screen)
      const dx = screen.x - interaction.startScreen.x
      const dy = screen.y - interaction.startScreen.y

      if (interaction.mode === 'pinch' && interaction.pointers.size === 2) {
        const [a, b] = [...interaction.pointers.values()]
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1
        const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (interaction.pinchStartZoom * dist) / interaction.pinchStartDist))
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        viewRef.current = {
          zoom,
          x: mid.x - interaction.pinchMidWorld.x * zoom,
          y: mid.y - interaction.pinchMidWorld.y * zoom,
        }
        applyView()
        return
      }

      if (interaction.mode === 'pan') {
        viewRef.current = { ...viewRef.current, x: interaction.startView.x + dx, y: interaction.startView.y + dy }
        applyView()
      } else if (interaction.mode === 'dragNodes') {
        const { zoom } = viewRef.current
        const worldDx = dx / zoom
        const worldDy = dy / zoom
        for (const [id, item] of interaction.dragItems) {
          const model = modelsRef.current.get(id)
          const view = nodeViewsRef.current.get(id)
          if (!model || !view) continue
          model.x = item.startX + worldDx
          model.y = item.startY + worldDy
          view.position.set(model.x, model.y)
        }
        if (interaction.dragItems.size > 0) drawEdges()
      } else if (interaction.mode === 'boxSelect') {
        interaction.boxEndScreen = screen
        drawBox(interaction.startScreen, screen)
      }
    }

    const finishPointer = (event: PointerEvent, cancelledEvent: boolean) => {
      if (!appRef.current) return
      const wasMode = interaction.mode
      interaction.pointers.delete(event.pointerId)
      if (interaction.pointers.size > 0) return
      interaction.mode = 'idle'
      setCursorClass(null)
      overlayRef.current?.clear()

      const { onSelect: select, onSelectLink: selectLink, onNodeMove: moveNode, selectedId: currentSelected, selectedLink: currentLink } = propsRef.current
      const screen = screenPos(event)
      const moved = Math.hypot(screen.x - interaction.startScreen.x, screen.y - interaction.startScreen.y)

      if (cancelledEvent) {
        // 指针取消时把拖动中的节点回滚到起点，避免半途状态被提交
        if (wasMode === 'dragNodes') {
          for (const [id, item] of interaction.dragItems) {
            const model = modelsRef.current.get(id)
            const view = nodeViewsRef.current.get(id)
            if (!model || !view) continue
            model.x = item.startX
            model.y = item.startY
            view.position.set(model.x, model.y)
          }
          drawEdges()
        }
        interaction.dragItems.clear()
        return
      }

      if (wasMode === 'pan') {
        // 位移很小且是普通左键按下才算点击：优先命中节点，其次连线，都没有则取消选中（Alt 起手的平移拖动不算点击）
        if (moved <= CLICK_THRESHOLD && interaction.downButton === 0 && !interaction.downAltKey) {
          const world = toWorld(screen)
          const upNodeId = hitNode(world)
          if (upNodeId) {
            select(currentSelected === upNodeId ? null : upNodeId)
            selectLink(null)
          } else {
            const upLink = hitLink(world)
            if (upLink) {
              selectLink(currentLink && currentLink.source === upLink.source && currentLink.target === upLink.target ? null : upLink)
            } else {
              select(null)
              selectLink(null)
            }
          }
        }
      } else if (wasMode === 'dragNodes') {
        if (moved <= CLICK_THRESHOLD) {
          // 编辑模式点选节点：更新单选，并把框选集合收为该节点
          const id = interaction.downNodeId
          if (id) {
            select(currentSelected === id ? null : id)
            multiSelectedRef.current = new Set([id])
            buildSceneRef.current()
          }
        } else {
          // 松手时把整组节点的圆心坐标逐个提交草稿
          for (const [id] of interaction.dragItems) {
            const model = modelsRef.current.get(id)
            if (model) moveNode?.(id, Math.round(model.x), Math.round(model.y))
          }
        }
        interaction.dragItems.clear()
      } else if (wasMode === 'boxSelect') {
        if (moved <= CLICK_THRESHOLD) {
          // 编辑模式点击：先看是否点中连线（用于在面板里给它关联课件），否则按空白处理
          const upLink = hitLink(toWorld(screen))
          if (upLink) {
            selectLink(upLink)
          } else {
            // 点击空白处：取消选中并清空框选
            select(null)
            selectLink(null)
            if (multiSelectedRef.current.size > 0) {
              multiSelectedRef.current = new Set()
              buildSceneRef.current()
            }
          }
        } else {
          // 框选（相交即选中）：节点圆与矩形相交就算命中；终点以松手位置为准，不依赖最后一帧 move
          interaction.boxEndScreen = screen
          const from = toWorld(interaction.startScreen)
          const to = toWorld(interaction.boxEndScreen)
          const left = Math.min(from.x, to.x)
          const right = Math.max(from.x, to.x)
          const top = Math.min(from.y, to.y)
          const bottom = Math.max(from.y, to.y)
          const picked = new Set<string>()
          for (const model of modelsRef.current.values()) {
            const closestX = Math.max(left, Math.min(model.x, right))
            const closestY = Math.max(top, Math.min(model.y, bottom))
            const distX = model.x - closestX
            const distY = model.y - closestY
            if (distX * distX + distY * distY <= model.radius * model.radius) picked.add(model.id)
          }
          multiSelectedRef.current = picked
          buildSceneRef.current()
        }
      }
      interaction.downNodeId = null
    }

    const onPointerUp = (event: PointerEvent) => finishPointer(event, false)
    const onPointerCancel = (event: PointerEvent) => finishPointer(event, true)

    const onWheel = (event: WheelEvent) => {
      if (!appRef.current) return
      event.preventDefault()
      tweenRef.current = null
      const rect = container.getBoundingClientRect()
      const screen = { x: event.clientX - rect.left, y: event.clientY - rect.top }
      const { x, y, zoom } = viewRef.current
      const world = { x: (screen.x - x) / zoom, y: (screen.y - y) / zoom }
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * Math.exp(-event.deltaY * 0.0015)))
      viewRef.current = { zoom: nextZoom, x: screen.x - world.x * nextZoom, y: screen.y - world.y * nextZoom }
      applyView()
    }

    container.addEventListener('pointerdown', onPointerDown)
    container.addEventListener('pointermove', onPointerMove)
    container.addEventListener('pointerup', onPointerUp)
    container.addEventListener('pointercancel', onPointerCancel)
    container.addEventListener('wheel', onWheel, { passive: false })

    void (async () => {
      await app.init({
        resizeTo: container,
        antialias: true,
        backgroundAlpha: 0,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      })
      if (cancelled) {
        app.destroy(true)
        return
      }
      container.appendChild(app.canvas)
      const world = new Container()
      const edgeGraphics = new Graphics()
      const edgeLabelLayer = new Container()
      const nodeLayer = new Container()
      const overlay = new Graphics()
      // 线段 → 标注 → 节点：标注压在线上、被节点盖住
      world.addChild(edgeGraphics, edgeLabelLayer, nodeLayer)
      app.stage.addChild(world, overlay)
      appRef.current = app
      worldRef.current = world
      edgeGraphicsRef.current = edgeGraphics
      edgeLabelLayerRef.current = edgeLabelLayer
      nodeLayerRef.current = nodeLayer
      overlayRef.current = overlay
      applyView()

      app.ticker.add((time) => {
        // 选中刻度环旋转、选中辉光呼吸
        for (const ring of ringsRef.current) ring.rotation += time.deltaTime * 0.0035
        if (pulseRef.current.length > 0) {
          const alpha = 0.13 + 0.05 * Math.sin(performance.now() / 480)
          for (const glow of pulseRef.current) glow.alpha = alpha
        }
        // 视野补间（适配视野 / 聚焦新节点）
        const tween = tweenRef.current
        if (tween) {
          const raw = Math.min((performance.now() - tween.start) / tween.duration, 1)
          const eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2
          viewRef.current = {
            x: tween.from.x + (tween.to.x - tween.from.x) * eased,
            y: tween.from.y + (tween.to.y - tween.from.y) * eased,
            zoom: tween.from.zoom + (tween.to.zoom - tween.from.zoom) * eased,
          }
          applyView()
          if (raw >= 1) tweenRef.current = null
        }
      })
      setReady(true)
    })()

    return () => {
      cancelled = true
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerup', onPointerUp)
      container.removeEventListener('pointercancel', onPointerCancel)
      container.removeEventListener('wheel', onWheel)
      if (appRef.current) {
        app.destroy(true)
        appRef.current = null
        worldRef.current = null
        edgeGraphicsRef.current = null
        edgeLabelLayerRef.current = null
        nodeLayerRef.current = null
        overlayRef.current = null
      }
      setReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 数据、选中态、主题变化时重建场景；退出编辑模式时清掉框选集合
  // buildScene 本身身份稳定（内部读 propsRef 取最新值），这里必须显式依赖图谱与选中态才会重跑
  useEffect(() => {
    if (!ready) return
    if (!editable) multiSelectedRef.current = new Set()
    buildScene()
  }, [ready, buildScene, editable, graph, selectedId, selectedLink, palette, nodeLabelMode])

  // 只在切换课程（首个节点变化）时适配一次视野；编辑新增/删除节点不重适配，避免抢掉新建聚焦且画面跳动
  useEffect(() => {
    if (!ready) return
    const firstId = graph.nodes[0]?.id ?? ''
    if (!firstId || firstId === fittedFirstIdRef.current) return
    fittedFirstIdRef.current = firstId
    const timer = window.setTimeout(() => fitViewRef.current(true), 60)
    return () => window.clearTimeout(timer)
  }, [ready, graph.nodes])

  // 自动布局等场景要求整图重新回到视野：计数变化时适配一次
  useEffect(() => {
    if (!ready || !fitRequest) return
    const timer = window.setTimeout(() => fitViewRef.current(true), 60)
    return () => window.clearTimeout(timer)
  }, [ready, fitRequest])

  // 新建节点后把视野平滑聚焦到新节点：只响应创建请求，普通点选节点不移动视野
  useEffect(() => {
    if (!ready || !focusRequest) return
    const timer = window.setTimeout(() => {
      const app = appRef.current
      const model = modelsRef.current.get(focusRequest.nodeId)
      if (!app || !model) return
      const { zoom } = viewRef.current
      startTween(
        { zoom, x: app.screen.width / 2 - model.x * zoom, y: app.screen.height / 2 - model.y * zoom },
        500,
      )
    }, 60)
    return () => window.clearTimeout(timer)
  }, [ready, focusRequest, startTween])

  return <div ref={containerRef} className={`graph-canvas${editable ? ' is-editable' : ''}`} />
}
