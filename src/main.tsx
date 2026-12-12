import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// KaTeX 样式（含公式字体）：先于 index.css 引入，便于 index.css 做主题微调
import 'katex/dist/katex.min.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
