# Soul Graph

多课程知识图谱教学站：首页课程画廊 → 进入课程后浏览力导向知识图谱，点击节点高亮一跳邻居，并在右侧打开对应 Markdown 课件。

## 本地运行

```bash
npm install
npm run dev
```

## 部署到 GitHub Pages

已内置工作流 `.github/workflows/deploy.yml`：推送到 `main` 分支（或在 Actions 页手动运行）即自动构建并发布。

首次使用需在仓库 **Settings → Pages → Build and deployment** 中将 Source 选为 **GitHub Actions**。

工作流会自动处理基础路径：已绑定自定义域名（存在 `public/CNAME`，当前为 `csg.codingsoul.space`）或用户/组织站仓库（`*.github.io`）时用根路径，其余项目站按仓库名注入 `/<仓库名>/` 作为 Vite `base`；并生成 `404.html` 回退页，保证课程深链接可直接访问。更换或取消自定义域名时，同步修改或删除 `public/CNAME` 即可。

## 添加一门课

在 `content/courses/<course-id>/` 下准备：

```text
meta.json          # id / title / summary / cover
graph.json         # nodes + links
lessons/*.md       # 课件，文件名对应节点的 lesson 字段
```

封面图放到 `public/covers/`，并在 `meta.json` 的 `cover` 中引用，例如 `/covers/my-course.svg`。

### meta.json

```json
{
  "id": "my-course",
  "title": "课程名称",
  "summary": "一句话简介",
  "cover": "/covers/my-course.svg"
}
```

### graph.json

```json
{
  "nodes": [
    { "id": "a", "label": "知识点 A", "lesson": "a" }
  ],
  "links": [
    { "source": "a", "target": "b" }
  ]
}
```

节点的 `lesson` 对应 `lessons/<lesson>.md`。保存后重新构建或刷新开发服务器即可。

## 主题与语言

顶栏可切换：

- **主题**：浅色 / 深色 / 跟随系统，默认跟随系统
- **语言**：中文 / English，默认中文

选择会保存在浏览器 `localStorage`（`soul-graph:theme`、`soul-graph:locale`），刷新后保持。语言切换仅作用于界面文案；课程标题、节点名与 Markdown 课件保持内容原文。如需新增界面语言，在 `src/i18n/translations.ts` 补一份字典即可。

## 技术栈

- React + Vite + TypeScript
- React Router
- react-force-graph-2d
- react-markdown + remark-gfm
