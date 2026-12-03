import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import {
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { CourseGraph, NodeVariant } from '../types/course'
import { fallbackPosition, hasPosition } from '../lib/graphLayout'
import { usePreferences, type ResolvedTheme } from '../lib/PreferencesContext'

interface KnowledgeGraphProps {
  graph: CourseGraph
  selectedId: string | null
  onSelect: (nodeId: string | null) => void
  /** 仅编辑模式可拖动节点；普通浏览时节点固定 */
  editable?: boolean
  onNodeMove?: (nodeId: string, x: number, y: number) => void
}

interface CourseNodeData extends Record<string, unknown> {
  label: string
  /** 节点直径（世界坐标，随连线数增大） */
  diameter: number
  fill: string
  ring: boolean
  ringColor: string
  labelColor: string
  dimmed: boolean
}

type CourseNodeType = Node<CourseNodeData, 'course'>
type CourseEdgeType = Edge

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

/** 自定义节点：圆形（大小随连线数）+ 下方文字标签；锚点放在圆心，连线从圆心进出被圆盖住 */
const CourseNode = memo(function CourseNode({ data }: NodeProps<CourseNodeType>) {
  return (
    <div
      className="graph-node"
      role="button"
      aria-label={data.label}
      style={{ width: data.diameter, height: data.diameter, opacity: data.dimmed ? 0.55 : 1 }}
    >
      <Handle type="target" position={Position.Top} className="graph-node-handle" />
      <div
        className="graph-node-circle"
        style={{
          background: data.fill,
          boxShadow: data.ring ? `0 0 0 2px ${data.ringColor}` : undefined,
        }}
      />
      <div className="graph-node-label" style={{ color: data.labelColor }}>
        {data.label}
      </div>
      <Handle type="source" position={Position.Bottom} className="graph-node-handle" />
    </div>
  )
})

const nodeTypes = { course: CourseNode }

function KnowledgeGraphInner({ graph, selectedId, onSelect, editable = false, onNodeMove }: KnowledgeGraphProps) {
  const { resolvedTheme } = usePreferences()
  const palette = graphPalettes[resolvedTheme]
  const { fitView } = useReactFlow()

  const neighborIds = useMemo(() => {
    const set = new Set<string>()
    if (!selectedId) return set

    set.add(selectedId)
    for (const link of graph.links) {
      if (link.source === selectedId) set.add(link.target)
      if (link.target === selectedId) set.add(link.source)
    }
    return set
  }, [graph.links, selectedId])

  // 节点度数：与之相连的边数（无向计数），用于按连接数决定节点大小
  const degreeMap = useMemo(() => {
    const map = new Map<string, number>()
    for (const node of graph.nodes) map.set(node.id, 0)
    for (const link of graph.links) {
      if (link.source === link.target) continue
      map.set(link.source, (map.get(link.source) ?? 0) + 1)
      map.set(link.target, (map.get(link.target) ?? 0) + 1)
    }
    return map
  }, [graph.links, graph.nodes])

  // 连线越多节点越大；线性缩放保证差异一眼可见，对极端枢纽封顶，选中时再略放大
  const nodeRadius = useCallback(
    (id: string, isSelected: boolean) => {
      const degree = degreeMap.get(id) ?? 0
      const base = 8 + Math.min(degree, 10) * 2
      return isSelected ? base + 2 : base
    },
    [degreeMap],
  )

  const buildNodes = useCallback((): CourseNodeType[] => {
    return graph.nodes.map((node, index) => {
      const isSelected = selectedId === node.id
      const radius = nodeRadius(node.id, isSelected)
      const center = hasPosition(node)
        ? { x: node.x!, y: node.y! }
        : fallbackPosition(index, graph.nodes.length)
      const isActive = !selectedId || neighborIds.has(node.id)
      const variant: NodeVariant = node.variant
      const fill = !isActive
        ? palette.nodeInactive
        : isSelected
          ? palette.variants[variant].selected
          : palette.variants[variant].active
      return {
        id: node.id,
        type: 'course',
        // React Flow 的 position 是节点左上角，我们保存的是圆心坐标，这里做换算
        position: { x: center.x - radius, y: center.y - radius },
        // 显式给宽高，适配视野时不必等 DOM 测量完成
        width: radius * 2,
        height: radius * 2,
        draggable: editable,
        selectable: false,
        data: {
          label: node.label || node.id,
          diameter: radius * 2,
          fill,
          ring: isSelected,
          ringColor: palette.nodeRing,
          labelColor: isActive ? palette.labelActive : palette.labelInactive,
          dimmed: !isActive,
        },
      }
    })
  }, [editable, graph.nodes, neighborIds, nodeRadius, palette, selectedId])

  const buildEdges = useCallback((): CourseEdgeType[] => {
    return graph.links.map((link, index) => {
      const active =
        !selectedId ||
        (link.source === selectedId && neighborIds.has(link.target)) ||
        (link.target === selectedId && neighborIds.has(link.source))
      return {
        id: `${link.source}->${link.target}-${index}`,
        source: link.source,
        target: link.target,
        type: 'straight',
        style: {
          stroke: !selectedId ? palette.linkDefault : active ? palette.linkActive : palette.linkInactive,
          strokeWidth: !selectedId ? 1 : active ? 1.6 : 0.6,
        },
      }
    })
  }, [graph.links, neighborIds, palette, selectedId])

  const [nodes, setNodes, onNodesChange] = useNodesState<CourseNodeType>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<CourseEdgeType>([])

  // 图谱、选中态或主题变化时同步节点与边；拖动过程中父级数据不变，不会触发重建
  useEffect(() => {
    setNodes(buildNodes())
  }, [buildNodes, setNodes])

  useEffect(() => {
    setEdges(buildEdges())
  }, [buildEdges, setEdges])

  // 只在节点集合（课程）变化时适配一次视野，编辑拖动保存坐标后不重新适配，避免画面跳动
  const fittedSignatureRef = useRef('')
  useEffect(() => {
    const signature = graph.nodes.map((node) => node.id).join('|')
    if (!signature || signature === fittedSignatureRef.current) return
    fittedSignatureRef.current = signature
    const timer = window.setTimeout(() => {
      // 本版本数字留白按像素算，必须用百分比字符串；底部多留给节点下方的文字标签
      void fitView({ padding: { top: '5%', right: '5%', bottom: '12%', left: '5%' }, duration: 400 })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [fitView, graph.nodes])

  return (
    <div className="graph-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        nodesDraggable={editable}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag
        zoomOnScroll
        zoomOnPinch
        preventScrolling
        minZoom={0.1}
        maxZoom={3}
        fitView
        fitViewOptions={{ padding: { top: '5%', right: '5%', bottom: '12%', left: '5%' } }}
        deleteKeyCode={null}
        onNodeClick={(_, node) => onSelect(selectedId === node.id ? null : node.id)}
        onPaneClick={() => onSelect(null)}
        onNodeDragStop={(_, node) => {
          // 松手时把左上角坐标换算回圆心坐标再提交草稿
          const radius = (node.data?.diameter ?? 16) / 2
          onNodeMove?.(node.id, Math.round(node.position.x + radius), Math.round(node.position.y + radius))
        }}
      />
    </div>
  )
}

export function KnowledgeGraph(props: KnowledgeGraphProps) {
  return (
    <ReactFlowProvider>
      <KnowledgeGraphInner {...props} />
    </ReactFlowProvider>
  )
}
