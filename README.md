# MINISO 小红书爆款种草机

基于 VibeCoding 模式开发的 AI 营销 Demo：输入商品信息，一键生成 3 种风格的小红书种草文案与配图，解决 IP 联名款上新时运营「憋文案效率低」的痛点。

> **在线演示**：[https://miniso-seeding-machine.app.workbuddy.host/?sharecode=MFT2ACJ4RB](https://miniso-seeding-machine.app.workbuddy.host/?sharecode=MFT2ACJ4RB)
>
> 当前为 Mock 模式（文案与配图为本地示例，不消耗 API 费用）。

## 功能特性

- **一键生成 3 种风格文案**：种草向 / 测评向 / 氛围感向，自带 Emoji 与话题标签
- **配图双轨**：同时产出 Midjourney / Stable Diffusion 提示词 + 可下载配图
- **IP 合规处理**：提交文生图前自动清洗 IP 名与 MJ 参数，规避版权审核风险
- **一键复制 / 下载**：文案、提示词一键复制，配图一键下载
- **数据埋点**：复制、下载、重新生成自动上报，支持简单的统计复盘
- **Mock 兜底**：无 API Key 也能完整演示；配 Key 后无缝切换真实模型

## 技术栈

| 层 | 技术 | 版本 |
|----|------|------|
| 前端 | React + Vite + TypeScript + TailwindCSS | 18.3 / 5.4 / 5.7 / 3.4 |
| 后端 | Express + TypeScript + zod 校验 | 4.21 / 5.7 / 3.24 |
| LLM | OpenAI 兼容格式（DeepSeek / 通义 / 豆包均可） | — |
| 文生图 | 通义万相（wan2.6 新协议 / wanx2.1 旧协议自动适配） | — |
| 存储 | 本地 `uploads/` + 内存任务表（Demo 阶段，重启清空） | — |

## 快速开始

### 1. 后端

```bash
cd backend
npm install
npm run dev          # http://localhost:3001
```

健康检查：`curl http://localhost:3001/health`

### 2. 前端（开发模式）

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

前端通过 Vite proxy 把 `/api` 和 `/uploads` 转发到后端 3001 端口，无需硬编码地址。

### 3. 单端口部署

前端构建产物已随仓库放在 `backend/public/`，后端会托管它，只需启动一个服务：

```bash
cd backend
npm install
npm run build
npm start            # 页面与 API 都在 http://localhost:3001
```

## 配置说明

复制 `backend/.env.example` 为 `backend/.env`，按需修改：

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `PORT` | 服务端口 | `3001` |
| `LLM_PROVIDER` | `mock`（演示）/ `openai`（真实模型） | `mock` |
| `LLM_BASE_URL` | OpenAI 兼容接口地址 | DeepSeek |
| `LLM_API_KEY` | 模型 API Key | 空 |
| `LLM_MODEL` | 模型名 | `deepseek-chat` |
| `IMAGE_PROVIDER` | `mock` / `wanx`（通义万相） | `mock` |
| `WANX_API_KEY` | 百炼 API Key | 空 |
| `WANX_MODEL` | 文生图模型（自动适配新旧协议） | `wanx2.1-t2i-turbo` |
| `WANX_PROMPT_EXTEND` | 智能改写，默认关闭以规避 IP 版权审核 | `false` |
| `WANX_FORBIDDEN_TERMS` | 提交前需移除的词（逗号分隔） | 空 |
| `FRONTEND_DIST` | 前端产物目录，留空自动探测 | `backend/public` |
| `RATE_LIMIT_MAX` | 每 IP 每分钟 `/api/generate` 调用上限 | `20` |

完整配置项见 [`backend/.env.example`](backend/.env.example)。

## API 约定

统一响应格式：`{ "code": 0, "message": "success", "data": {...} }`

| 方法 | 路径 | 说明 |
|------|------|------|
| `POST` | `/api/generate` | 生成 3 条文案 + 配图提示词 + `imageId` |
| `GET` | `/api/image/:imageId` | 轮询图片状态（`pending` / `done` / `failed`） |
| `POST` | `/api/event` | 上报复制 / 下载 / 重新生成埋点 |
| `GET` | `/api/event/stats` | 埋点统计（数据复盘用） |
| `GET` | `/health` | 健康检查 |

请求示例：

```bash
curl -X POST http://localhost:3001/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "productName": "Chiikawa 联名挂件",
    "sellingPoints": ["丑萌", "治愈", "便宜"],
    "targetAudience": "女大学生",
    "price": "9.9元",
    "withImage": true,
    "imageStyle": "style_cartoon"
  }'
```

详细设计见 [`docs/方案设计.md`](docs/方案设计.md)。

## 目录结构

```
miniso/
├── backend/          # Express 后端
│   ├── public/       # 前端构建产物（单端口部署用）
│   ├── scripts/      # 无 Key 验证脚本（模拟 DashScope）
│   └── src/
│       ├── controllers/  # 路由处理器
│       ├── middleware/   # 错误处理 + 限流
│       ├── prompts/      # Prompt 模板（可复用资产）
│       └── services/     # LLM / 文生图 / 埋点
├── frontend/         # React 前端
│   └── src/components/
├── demo/             # 纯 HTML 快速演示页
└── docs/             # 方案设计文档
```

## 合规说明

- 配图采用「风格化商品图」策略，不直接复刻 Chiikawa 等 IP 形象
- 文生图默认关闭智能改写，并提交前清洗 IP 名，降低 `IPInfringementSuspect` 审核风险
- 正式商用前请与品牌 / 法务确认 IP 联名形象的合规边界

## License

MIT © Zheng-c
