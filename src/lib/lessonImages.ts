/**
 * 把课件里的图片地址解析为可访问 URL：
 * - http(s)/data/blob 外链原样返回
 * - 以 / 开头的站点资源补上 BASE_URL（兼容子路径部署）
 * - 相对路径（如 images/SMP.svg）查 lessonImages 映射表（由 Vite 打包 lessons/images/）
 */
export function resolveLessonImageSrc(src: string | undefined, images: Record<string, string>): string | undefined {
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
