export type Locale = 'zh' | 'en'

const zh = {
  brandEyebrow: '知识图谱学堂',
  homeLead: '点亮知识点，沿着关联关系走进一门课。',
  courseGalleryLabel: '课程列表',
  backToGallery: '← 返回课程画廊',
  courseHint: '点击节点查看课件，并高亮直接关联的知识点',
  nodeQuickSelectLabel: '知识点快捷选择',
  graphLabel: '知识图谱',
  lessonPanelLabel: '教学课件面板',
  lessonKicker: '教学课件',
  close: '关闭',
  closeLessonLabel: '关闭课件',
  lessonEmpty: '该知识点尚未关联课件，可在课程的 `lessons/` 目录补充 Markdown。',
  knowledgePointFallback: '知识点',
  themeLabel: '主题',
  themeLight: '浅色',
  themeDark: '深色',
  themeSystem: '跟随系统',
  languageLabel: '语言',
  languageZh: '中文',
  languageEn: 'English',
  documentTitle: 'Soul Graph · 知识图谱学堂',
}

export type Translation = typeof zh

const en: Translation = {
  brandEyebrow: 'Knowledge Graph Academy',
  homeLead: 'Light up a concept, then follow its connections into a course.',
  courseGalleryLabel: 'Course list',
  backToGallery: '← Back to course gallery',
  courseHint: 'Click a node to open its lesson and highlight direct neighbours',
  nodeQuickSelectLabel: 'Knowledge point shortcuts',
  graphLabel: 'Knowledge graph',
  lessonPanelLabel: 'Lesson panel',
  lessonKicker: 'Lesson',
  close: 'Close',
  closeLessonLabel: 'Close lesson',
  lessonEmpty: 'No lesson is linked to this point yet. Add Markdown under the course `lessons/` folder.',
  knowledgePointFallback: 'Knowledge point',
  themeLabel: 'Theme',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSystem: 'System',
  languageLabel: 'Language',
  languageZh: '中文',
  languageEn: 'English',
  documentTitle: 'Soul Graph · Knowledge Graph Academy',
}

export const translations: Record<Locale, Translation> = { zh, en }

export const localeHtmlLang: Record<Locale, string> = {
  zh: 'zh-CN',
  en: 'en',
}
