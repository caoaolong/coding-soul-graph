import { mkdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// GitHub Pages 项目站部署在 /<仓库名>/ 子路径下，由工作流通过 BASE_PATH 注入；本地与自定义域名保持 /
function normalizeBase(base: string | undefined): string {
  if (!base || base === '/') return '/'
  return `/${base.replace(/^\/+|\/+$/g, '')}/`
}

const SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-_]*$/

interface IncomingGraphNode {
  id?: unknown
  label?: unknown
  short?: unknown
  variant?: unknown
  lesson?: unknown
  x?: unknown
  y?: unknown
}

interface IncomingGraphLink {
  source?: unknown
  target?: unknown
  label?: unknown
  lesson?: unknown
}

function isLoopback(req: { socket?: { remoteAddress?: string } }): boolean {
  const remote = req.socket?.remoteAddress ?? ''
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1'
}

async function readJsonBody(req: AsyncIterable<Buffer>): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 2 * 1024 * 1024) throw new Error('请求体过大')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf-8'))
}

function sendJson(res: { statusCode?: number; setHeader?: (k: string, v: string) => void; end: (s: string) => void }, status: number, data: unknown) {
  res.statusCode = status
  res.setHeader?.('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

const NODE_VARIANTS = new Set(['primary', 'success', 'warning', 'error', 'default', 'secondary'])

function validateGraph(data: unknown): { nodes: Array<{ id: string; label: string; short?: string; variant: string; lesson?: string; x?: number; y?: number }>; links: Array<{ source: string; target: string; label?: string; lesson?: string }> } {
  const graph = data as { nodes?: IncomingGraphNode[]; links?: IncomingGraphLink[] }
  if (!Array.isArray(graph.nodes) || !Array.isArray(graph.links)) throw new Error('图谱数据格式不正确')

  const ids = new Set<string>()
  const nodes = graph.nodes.map((node) => {
    if (typeof node.id !== 'string' || !SLUG_PATTERN.test(node.id)) throw new Error(`节点 id 不合法：${String(node.id)}`)
    if (ids.has(node.id)) throw new Error(`节点 id 重复：${node.id}`)
    ids.add(node.id)
    if (typeof node.label !== 'string' || !node.label.trim()) throw new Error(`节点「${node.id}」缺少名称`)
    if (typeof node.variant !== 'string' || !NODE_VARIANTS.has(node.variant)) {
      throw new Error(`节点「${node.id}」缺少合法样式 variant`)
    }
    if (node.lesson !== undefined && (typeof node.lesson !== 'string' || !SLUG_PATTERN.test(node.lesson))) {
      throw new Error(`节点「${node.id}」的课件名不合法`)
    }
    if (node.short !== undefined && typeof node.short !== 'string') {
      throw new Error(`节点「${node.id}」的简称不合法`)
    }
    const short = typeof node.short === 'string' ? node.short.trim() : ''
    return {
      id: node.id,
      label: node.label.trim(),
      // 简称留空即视为未填写，直接丢弃，读取时回退到 label
      ...(short ? { short } : {}),
      variant: node.variant,
      ...(typeof node.lesson === 'string' ? { lesson: node.lesson } : {}),
      // 手动布局坐标：有限数字才保留并取整，非法值直接丢弃
      ...(typeof node.x === 'number' && Number.isFinite(node.x) ? { x: Math.round(node.x) } : {}),
      ...(typeof node.y === 'number' && Number.isFinite(node.y) ? { y: Math.round(node.y) } : {}),
    }
  })

  const links = graph.links.map((link) => {
    if (typeof link.source !== 'string' || typeof link.target !== 'string' || !ids.has(link.source) || !ids.has(link.target)) {
      throw new Error('连线端点必须是已存在的节点')
    }
    if (link.lesson !== undefined && (typeof link.lesson !== 'string' || !SLUG_PATTERN.test(link.lesson))) {
      throw new Error('连线的课件名不合法')
    }
    const linkLabel = typeof link.label === 'string' ? link.label.trim() : ''
    return {
      source: link.source,
      target: link.target,
      ...(linkLabel ? { label: linkLabel } : {}),
      ...(typeof link.lesson === 'string' ? { lesson: link.lesson } : {}),
    }
  })

  return { nodes, links }
}

/**
 * 本地编辑接口：仅在 `vite dev` 时由 configureServer 挂载，生产构建/预览不存在这些接口。
 * 只允许回环地址访问，且只能写 content/courses/<courseId>/ 下的 graph.json 与 lessons/*.(md|html)。
 */
function courseEditorPlugin(): Plugin {
  return {
    name: 'soul-graph-course-editor',
    configureServer(server) {
      server.middlewares.use('/__sg', async (req, res) => {
        try {
          if (req.method !== 'PUT') return sendJson(res, 405, { error: '仅支持 PUT' })
          if (!isLoopback(req)) return sendJson(res, 403, { error: '仅允许本机访问编辑接口' })

          const segments = new URL(req.url ?? '/', 'http://localhost').pathname.split('/').filter(Boolean)
          const [kind, courseId, lessonSlug] = segments
          if (!courseId || !SLUG_PATTERN.test(courseId)) return sendJson(res, 400, { error: '课程 id 不合法' })

          const courseDir = path.join(process.cwd(), 'content', 'courses', courseId)
          if (!(await stat(courseDir).catch(() => null))?.isDirectory()) {
            return sendJson(res, 404, { error: '课程不存在' })
          }

          if (kind === 'graph' && segments.length === 2) {
            const graph = validateGraph(await readJsonBody(req))
            await writeFile(path.join(courseDir, 'graph.json'), `${JSON.stringify(graph, null, 2)}\n`, 'utf-8')
            return sendJson(res, 200, { ok: true })
          }

          if (kind === 'lesson' && segments.length === 3) {
            if (!lessonSlug || !SLUG_PATTERN.test(lessonSlug)) return sendJson(res, 400, { error: '课件名不合法' })
            const body = (await readJsonBody(req)) as { markdown?: unknown; format?: unknown }
            if (typeof body.markdown !== 'string') return sendJson(res, 400, { error: '课件内容必须是文本' })
            if (body.format !== undefined && body.format !== 'markdown' && body.format !== 'html') {
              return sendJson(res, 400, { error: '课件格式不正确' })
            }
            const lessonsDir = path.join(courseDir, 'lessons')
            await mkdir(lessonsDir, { recursive: true })
            const ext = body.format === 'html' ? 'html' : 'md'
            await writeFile(path.join(lessonsDir, `${lessonSlug}.${ext}`), body.markdown, 'utf-8')
            return sendJson(res, 200, { ok: true })
          }

          return sendJson(res, 404, { error: '接口不存在' })
        } catch (error) {
          return sendJson(res, 400, { error: error instanceof Error ? error.message : '保存失败' })
        }
      })
    },
  }
}

// 课程/课件的 glob 收集入口：内容文件变动时它必须重新 transform，否则列表停在旧快照
const LOAD_COURSES_FILE = path.join(process.cwd(), 'src', 'lib', 'loadCourses.ts')

/**
 * 内容热更新：content/courses/ 下的课件/插图变更（新增 md、改图）需要整页重载，
 * 让 import.meta.glob 的 eager 模块重新收集；而 graph.json 是编辑器自动写回的，
 * 磁盘已是最新、页面以内存草稿为准，刷新只会让编辑面板带着入场动画“又打开一次”，所以跳过。
 */
function contentReloadPlugin(): Plugin {
  return {
    name: 'soul-graph-content-reload',
    apply: 'serve',
    handleHotUpdate({ file, server }) {
      const normalized = file.replace(/\\/g, '/')
      if (!normalized.includes('/content/courses/')) return
      if (normalized.endsWith('/graph.json')) return []

      // glob 收集模块本身不会因为「新文件出现」被失效，手动作废后再整页重载，新课件才会进列表
      for (const mod of server.moduleGraph.getModulesByFile(LOAD_COURSES_FILE) ?? []) {
        server.moduleGraph.invalidateModule(mod)
      }
      server.ws.send({ type: 'full-reload' })
      return []
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  base: normalizeBase(process.env.BASE_PATH),
  plugins: command === 'serve' ? [react(), courseEditorPlugin(), contentReloadPlugin()] : [react()],
}))
