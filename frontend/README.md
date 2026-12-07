# MINISO 小红书爆款种草机 · 前端

React + Vite + TypeScript + TailwindCSS 实现的正式前端，对接 `backend/` 的 API。

## 启动

```bash
# 1. 先启动后端（Mock 模式即可，无需 Key）
cd ../backend
npm run dev

# 2. 再启动前端
cd ../frontend
npm install
npm run dev
```

前端运行在 `http://localhost:5173`，通过 Vite proxy 把 `/api` 和 `/uploads` 请求转发到后端 `http://localhost:3001`。

## 技术栈与版本

| 依赖 | 版本 | 用途 |
|------|------|------|
| React | ^18.3.1 | UI 框架 |
| Vite | ^5.4.11 | 构建工具 |
| TypeScript | ^5.7.2 | 类型安全 |
| TailwindCSS | ^3.4.17 | 样式 |
| lucide-react | ^0.468.0 | 图标 |

## 功能

- **输入**：商品名称、卖点（标签快捷选择）、目标人群、价格、配图开关与风格
- **文案**：3 种风格卡片（种草/测评/氛围感）、一键复制（含 Emoji 与话题标签）
- **配图**：轮询任务状态、进度展示、MJ/SD 提示词复制、图片下载
- **埋点**：复制 / 下载 / 重新生成自动上报

## 目录结构

```
frontend/
├── src/
│   ├── App.tsx               # 主页面与状态编排
│   ├── api.ts                # API 客户端
│   ├── types.ts              # 类型定义（对齐后端）
│   ├── index.css             # Tailwind 入口
│   └── components/
│       ├── InputForm.tsx     # 输入表单
│       ├── CopyCard.tsx      # 文案卡片
│       └── ImagePanel.tsx    # 配图与提示词
├── vite.config.ts            # 含 API 代理配置
└── tailwind.config.js
```

## 说明

- 后端未在 3001 端口启动时，接口会请求失败，页面会显示错误提示。
- 若后端改用其他端口，修改 `vite.config.ts` 里的 proxy target。
- 真图生成耗时较长（官方通常 1-2 分钟），前端每秒轮询一次，最多 120 秒。
