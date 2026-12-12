import type { Components } from 'react-markdown'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import { resolveLessonImageSrc } from '../lib/lessonImages'

interface MarkdownProps {
  children: string
  /** 课件插图相对路径 → 打包后 URL；缺省时相对路径图片无法显示 */
  images?: Record<string, string>
}

/**
 * 全站课件正文的统一渲染入口：GFM（表格/删除线等）+ LaTeX 公式 + 代码语法高亮 + 课件插图。
 * 公式支持行内 `$...$` 与独立成行 `$$...$$`，由 remark-math 解析、rehype-katex 渲染为 HTML，
 * 样式与字体见 katex.min.css（在 main.tsx 引入），个别排版细节由 index.css 的 .katex-* 规则微调。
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
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[
        [rehypeKatex, { throwOnError: false, strict: false }],
        [rehypeHighlight, { languages: { c, cpp } }],
      ]}
      components={components}
    >
      {children}
    </ReactMarkdown>
  )
}
