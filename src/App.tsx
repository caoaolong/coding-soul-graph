import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PreferencesProvider } from './lib/PreferencesContext'
import { CoursePage } from './pages/CoursePage'
import { HomePage } from './pages/HomePage'
import { LessonPage } from './pages/LessonPage'

export default function App() {
  // 子路径部署（如 GitHub Pages 的 /<仓库名>/）时，路由需带上 Vite 的 base 前缀
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

  return (
    <PreferencesProvider>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses/:courseId" element={<CoursePage />} />
          <Route path="/courses/:courseId/lessons/:nodeId" element={<LessonPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PreferencesProvider>
  )
}
