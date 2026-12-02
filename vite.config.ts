import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages 项目站部署在 /<仓库名>/ 子路径下，由工作流通过 BASE_PATH 注入；本地与自定义域名保持 /
function normalizeBase(base: string | undefined): string {
  if (!base || base === '/') return '/'
  return `/${base.replace(/^\/+|\/+$/g, '')}/`
}

// https://vite.dev/config/
export default defineConfig({
  base: normalizeBase(process.env.BASE_PATH),
  plugins: [react()],
})
