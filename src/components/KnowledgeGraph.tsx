import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ForceGraph2D, {
  type ForceGraphMethods,
  type LinkObject,
  type NodeObject,
} from 'react-force-graph-2d'
import type { CourseGraph, GraphLink, GraphNode } from '../types/course'
import { usePreferences, type ResolvedTheme } from '../lib/PreferencesContext'

type GraphNodeObj = NodeObject & GraphNode
type GraphLinkObj = LinkObject & Omit<GraphLink, 'source' | 'target'>

interface KnowledgeGraphProps {
  graph: CourseGraph
  selectedId: string | null
  onSelect: (nodeId: string | null) => void
}

function linkEndpointId(
  endpoint: string | number | NodeObject | undefined | null,
): string {
  if (endpoint == null) return ''
  if (typeof endpoint === 'object') {
    return String(endpoint.id ?? '')
  }
  return String(endpoint)
}

const graphPalettes: Record<
  ResolvedTheme,
  {
    nodeSelected: string
    nodeActive: string
    nodeInactive: string
    nodeRing: string
    labelActive: string
    labelInactive: string
    linkDefault: string
    linkActive: string
    linkInactive: string
  }
> = {
  light: {
    nodeSelected: '#0f766e',
    nodeActive: '#1d4e4a',
    nodeInactive: 'rgba(20, 33, 43, 0.18)',
    nodeRing: '#5eead4',
    labelActive: '#14212b',
    labelInactive: 'rgba(20, 33, 43, 0.28)',
    linkDefault: 'rgba(15, 118, 110, 0.35)',
    linkActive: '#0f766e',
    linkInactive: 'rgba(20, 33, 43, 0.08)',
  },
  dark: {
    nodeSelected: '#14b8a6',
    nodeActive: '#2a7f76',
    nodeInactive: 'rgba(232, 240, 238, 0.18)',
    nodeRing: '#5eead4',
    labelActive: '#e8f0ee',
    labelInactive: 'rgba(232, 240, 238, 0.3)',
    linkDefault: 'rgba(94, 234, 212, 0.35)',
    linkActive: '#2dd4bf',
    linkInactive: 'rgba(232, 240, 238, 0.08)',
  },
}

export function KnowledgeGraph({ graph, selectedId, onSelect }: KnowledgeGraphProps) {
  const { resolvedTheme } = usePreferences()
  const palette = graphPalettes[resolvedTheme]
  const containerRef = useRef<HTMLDivElement>(null)
  const graphRef = useRef<ForceGraphMethods<GraphNodeObj, GraphLinkObj> | undefined>(undefined)
  const [size, setSize] = useState({ width: 800, height: 560 })

  const data = useMemo(
    () => ({
      nodes: graph.nodes.map((node) => ({ ...node })),
      links: graph.links.map((link) => ({ ...link })),
    }),
    [graph],
  )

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

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const update = () => {
      const rect = el.getBoundingClientRect()
      setSize({
        width: Math.max(320, Math.floor(rect.width)),
        height: Math.max(360, Math.floor(rect.height)),
      })
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const fg = graphRef.current
    if (!fg) return
    fg.d3Force('charge')?.strength(-280)
    fg.d3Force('link')?.distance(90)
  }, [data])

  const paintNode = useCallback(
    (node: GraphNodeObj, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const id = String(node.id)
      const label = node.label || id
      const isActive = !selectedId || neighborIds.has(id)
      const isSelected = selectedId === id
      const fontSize = Math.max(12 / globalScale, 3.2)
      const radius = isSelected ? 14 : 12

      ctx.beginPath()
      ctx.arc(node.x ?? 0, node.y ?? 0, radius, 0, 2 * Math.PI)
      ctx.fillStyle = isSelected
        ? palette.nodeSelected
        : isActive
          ? palette.nodeActive
          : palette.nodeInactive
      ctx.fill()

      if (isSelected) {
        ctx.strokeStyle = palette.nodeRing
        ctx.lineWidth = 2.5 / globalScale
        ctx.stroke()
      }

      ctx.font = `${isSelected ? 600 : 500} ${fontSize}px Outfit, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillStyle = isActive ? palette.labelActive : palette.labelInactive
      ctx.fillText(label, node.x ?? 0, (node.y ?? 0) + radius + 4)
    },
    [neighborIds, palette, selectedId],
  )

  return (
    <div ref={containerRef} className="graph-canvas">
      <ForceGraph2D
        ref={graphRef}
        width={size.width}
        height={size.height}
        graphData={data}
        backgroundColor="rgba(0,0,0,0)"
        nodeId="id"
        linkSource="source"
        linkTarget="target"
        nodeCanvasObject={paintNode}
        nodePointerAreaPaint={(node, color, ctx) => {
          ctx.beginPath()
          ctx.arc(node.x ?? 0, node.y ?? 0, 22, 0, 2 * Math.PI)
          ctx.fillStyle = color
          ctx.fill()
        }}
        linkHoverPrecision={8}
        enableNodeDrag
        enableZoomInteraction
        enablePanInteraction
        linkColor={(link) => {
          if (!selectedId) return palette.linkDefault
          const source = linkEndpointId(link.source)
          const target = linkEndpointId(link.target)
          const active =
            (source === selectedId && neighborIds.has(target)) ||
            (target === selectedId && neighborIds.has(source))
          return active ? palette.linkActive : palette.linkInactive
        }}
        linkWidth={(link) => {
          if (!selectedId) return 1.2
          const source = linkEndpointId(link.source)
          const target = linkEndpointId(link.target)
          const active =
            (source === selectedId && neighborIds.has(target)) ||
            (target === selectedId && neighborIds.has(source))
          return active ? 2.4 : 0.6
        }}
        onNodeClick={(node) => {
          const id = String(node.id)
          onSelect(selectedId === id ? null : id)
        }}
        onBackgroundClick={() => onSelect(null)}
        cooldownTicks={80}
      />
    </div>
  )
}
