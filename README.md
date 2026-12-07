# Coding Soul Graph

多课程知识图谱教学站：首页课程画廊 → 进入课程后浏览知识图谱（节点位置手动布局，不自动排版），点击节点高亮一跳邻居，并在右侧打开对应 Markdown 课件。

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
lessons/*.md           # 课件，文件名对应节点的 lesson 字段
lessons/images/*       # 课件插图；Markdown 里写相对路径，如 ![](images/foo.svg)
```

封面图放到 `public/covers/`，并在 `meta.json` 的 `cover` 中引用，例如 `/covers/my-course.svg`。

### 课件约定

课件以**结构图**为主、文字为辅：一句话定位 + 若干张数据结构 / 位域 / 流程图 + 每节 2~4 条短要点，代码只留能说明关键机制的片段。

**不要收录运行效果**：调试器截图、串口日志、`info registers` 输出、实测 tick 打印等「跑起来之后长什么样」的内容一律省略，原始文档里有也直接跳过。课件只讲清楚「它是什么、怎么组织、怎么用」，不负责复现实验现象。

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

顶栏最右侧的齿轮按钮会打开设置面板，可切换**节点显示**：

- **全称**：显示节点的 `label`（默认）
- **简称**：显示节点的 `short`；未填写简称的节点自动回退为全称

选择会保存在浏览器 `localStorage`（`soul-graph:theme`、`soul-graph:locale`、`soul-graph:node-label-mode`），刷新后保持。语言切换仅作用于界面文案；课程标题、节点名与 Markdown 课件保持内容原文。如需新增界面语言，在 `src/i18n/translations.ts` 补一份字典即可。

## 编辑模式（仅本地）

本地 `npm run dev` 打开课程页时，右上角会出现「编辑模式」开关。打开后可改节点名称、节点简称、课件文件名与 Markdown 正文，并新增/删除节点与连线；点「保存课件」/「保存图谱」会直接写回 `content/courses/<课程>/` 下的文件，之后照常提交推送即可发布。

图谱不使用自动布局：节点坐标保存在 `graph.json` 各节点的 `x`/`y` 里，在编辑模式下直接拖动节点摆放（左键拖动空白处可框选多个节点整组移动，中键拖动平移画布），修改自动写回文件。还没有坐标的节点会先按固定网格摆出（图面静止），拖好后即固定；普通浏览时节点不可拖动。新建节点会建在当前选中节点周围并自动与它连线，没有选中节点时建在图谱正中心且不连线；创建完成后视野会自动平滑聚焦到新节点。

编辑写文件接口只存在于开发服务器（`vite.config.ts` 的 `configureServer`，仅限本机回环地址访问），生产构建会把编辑代码整体剔除，因此发布到线上的站点没有编辑入口、也没有写入能力。

## 技术栈

- React + Vite + TypeScript
- React Router
- PixiJS（WebGL/GPU 渲染图谱，自研交互层）
- react-markdown + remark-gfm
