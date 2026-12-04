import type { Components } from 'react-markdown'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'

/**
 * 把课件 Markdown 中的图片地址解析为可访问 URL：
 * - http(s)/data/blob 外链原样返回
 * - 以 / 开头的站点资源补上 BASE_URL（兼容子路径部署）
 * - 相对路径（如 images/SMP.svg）查 lessonImages 映射表（由 Vite 打包 lessons/images/）
 */
function resolveLessonImageSrc(src: string | undefined, images: Record<string, string>): string | undefined {
  if (!src) return src
  if (/^(?:https?:|data:|blob:)/i.test(src)) return src

  if (src.startsWith('/')) {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '')
    return `${base}${src}`
  }

  // 去掉 ./ 前缀，并解码 URL 编码（文件名含空格时 Markdown 可能写成 %20）
  const relative = decodeURIComponent(src.replace(/^\.\//, ''))
  return images[relative] ?? src
}

interface MarkdownProps {
  children: string
  /** 课件插图相对路径 → 打包后 URL；缺省时相对路径图片无法显示 */
  images?: Record<string, string>
}

/**
 * 全站课件正文的统一渲染入口：GFM（表格/删除线等）+ 代码语法高亮 + 课件插图。
 * 高亮只注册 C 与 C++ 两种语法以控制产物体积（cpp 语法自带 c++/cc/cxx 等别名）；
 * 其它语言标注的代码块由 rehype-highlight 保持原样输出，不影响整篇渲染。
 * 高亮配色见 index.css 的 --hl-* 变量与 .hljs-* 规则。
 */
export function Markdown({ children, images = {} }: MarkdownProps) {
  const components: Components = {
    img: ({ src, alt, ...props }) => (
      <img {...props} src={resolveLessonImageSrc(src, images)} alt={alt ?? ''} loading="lazy" />
    ),
  }

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[[rehypeHighlight, { languages: { c, cpp } }]]}
      components={components}
    >
      {children}
    </ReactMarkdown>
  )
}
