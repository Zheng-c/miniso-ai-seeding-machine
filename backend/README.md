# MINISO 小红书爆款种草机 · 后端

基于接口文档 `docs/方案设计.md` 实现的后端服务。Express + TypeScript，**无需 API Key 即可运行**（Mock 模式），拿到 Key 后可无缝切换到真实模型。

## 快速开始

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

服务启动在 `http://localhost:3001`，健康检查：`GET /health`。

## 运行模式

| 模式 | 配置 | 行为 |
|------|------|------|
| **默认（Mock）** | `LLM_PROVIDER=mock`、`IMAGE_PROVIDER=mock` | 用示例文案 + 示例 SVG 图，零 Key 完整演示 |
| **真实 LLM** | `LLM_PROVIDER=openai` + `LLM_API_KEY` | 调用 OpenAI 兼容接口（DeepSeek / 通义 / 豆包 / OpenAI） |
| **真实文生图** | `IMAGE_PROVIDER=wanx` + `WANX_API_KEY` | 通义万相真实出图，异步任务 + 自动下载到本地 |

切换模型只需改 `.env`：

```env
LLM_PROVIDER=openai
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_API_KEY=sk-你的Key
LLM_MODEL=deepseek-chat

IMAGE_PROVIDER=wanx
WANX_API_KEY=sk-你的百炼Key
WANX_MODEL=wanx2.1-t2i-turbo
```

### 接真实文生图（通义万相）

1. 到[阿里云百炼控制台](https://bailian.console.aliyun.com)开通服务并创建 API Key。
2. 复制 `.env.example` 为 `.env`，设置 `IMAGE_PROVIDER=wanx` 和 `WANX_API_KEY`。
3. 重启服务，调 `/api/generate` 时传 `withImage: true`，前端轮询 `/api/image/:imageId`。

**实现链路**（对齐官方文档）：
- `wan2.6` 走新协议 `POST /api/v1/services/aigc/image-generation/generation`
- `wan2.5` 及以下（含默认 `wanx2.1-t2i-turbo`）走旧协议 `POST /api/v1/services/aigc/text2image/image-synthesis`
- 两者都带 `X-DashScope-Async: enable`，提交后拿 `task_id`
- 轮询 `GET /api/v1/tasks/{task_id}`，`SUCCEEDED` 后下载图片（临时链接 24h 有效）转存到 `uploads/`
- 状态映射：`PENDING/RUNNING → pending`，`SUCCEEDED → done`，`FAILED/CANCELED/UNKNOWN → failed`

**IP 合规处理**（重要）：
- 默认 `WANX_PROMPT_EXTEND=false` —— 智能改写可能引入版权内容，触发 `IPInfringementSuspect` 审核失败。
- 提交前自动移除 MJ 参数（`--ar`、`--v`）和 `WANX_FORBIDDEN_TERMS` 里配置的词。
- 提交前自动把商品名从提示词里替换掉（如 `Chiikawa 联名挂件` → `cute character keychain`），避免直接复刻 IP 形象。
- 如提示词本身含受版权保护的角色名，仍需手动修改提示词或配置 `WANX_FORBIDDEN_TERMS`。

## 接口清单

### 1. POST /api/generate —— 生成文案

请求：
```json
{
  "productName": "Chiikawa 联名挂件",
  "sellingPoints": ["丑萌", "治愈", "便宜"],
  "targetAudience": "女大学生",
  "price": "9.9元",
  "promotion": "限时满减",
  "withImage": true,
  "imageStyle": "style_cartoon"
}
```

响应（简略）：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "generatedAt": "2026-12-07T17:40:00.000Z",
    "productName": "Chiikawa 联名挂件",
    "copywritings": [
      { "id": "cw_001", "style": "种草向", "title": "...", "body": "...", "tags": ["#..."] }
    ],
    "imagePrompt": "Cute keychain product, ... --ar 3:4 --v 6",
    "imageId": "img_1733586000000_abc123",
    "imageStatus": "pending"
  }
}
```

> 补充字段说明：`imageId` 用于轮询图片状态（接口文档里 data 示例未列出，但轮询接口必需）。

### 2. GET /api/image/:imageId —— 轮询图片状态

```json
{ "code": 0, "message": "success", "data": { "imageId": "img_xxx", "status": "done", "imageUrl": "/uploads/img_xxx.svg" } }
```

`status`：`pending` / `done` / `failed`；失败时带 `error` 字段说明原因。Mock 模式约 2 秒后变为 `done`；万相模式按真实任务状态流转（官方通常 1~2 分钟，建议前端 3~5 秒轮询一次，后端已做 3 秒节流）。

### 3. POST /api/event —— 埋点上报

```json
{ "eventType": "copy", "copywritingId": "cw_001", "productName": "Chiikawa 联名挂件" }
```

`eventType`：`copy` / `download` / `regenerate`。

### 扩展接口

- `GET /api/event/stats` —— 埋点统计（用于数据复盘演示）
- `GET /health` —— 健康检查

## 错误码

| code | 含义 |
|------|------|
| 0 | 成功 |
| 40001 | 参数校验失败 |
| 40400 | 接口不存在 |
| 50000 | 模型调用失败 |
| 50001 | 文生图失败 |
| 50002 | 服务超时 |

## 目录结构

```
backend/
├── src/
│   ├── index.ts              # 服务入口
│   ├── app.ts                # Express 应用
│   ├── router.ts             # 路由 + zod 参数校验
│   ├── config.ts             # 环境配置
│   ├── types.ts              # 类型定义（对齐接口文档）
│   ├── errors.ts             # 错误码
│   ├── controllers/          # 控制器
│   ├── services/             # LLM / 文生图 / 埋点服务
│   ├── prompts/              # Prompt 模板（可复用资产）
│   └── middleware/           # 错误中间件
├── uploads/                  # 生成的示例图
├── .env.example
└── README.md
```

## 本地验证脚本（无 Key 也能测真实链路）

```bash
# 终端 1：启动模拟 DashScope 服务（端口 4010）
node scripts/mock-dashscope.mjs

# 终端 2：以 wanx 模式启动后端（模拟 Key，指向本地）
IMAGE_PROVIDER=wanx WANX_API_KEY=test WANX_BASE_URL=http://localhost:4010 WANX_POLL_INTERVAL_MS=500 PORT=3002 npx tsx src/index.ts

# 终端 3：端到端验证（提交任务 → 轮询 RUNNING/SUCCEEDED → 下载图片）
node scripts/verify-wanx.mjs
```

已验证：`pending → done`，图片成功下载到 `uploads/`，Mock 模式回归正常。

## 已知边界

- 图片任务状态和埋点存在内存，服务重启后清空（Demo 阶段可接受，Phase 3 换云数据库）。
- 真实文生图已接入通义万相；因为没有 Key，本地未能对真实 API 端到端联调，仅用本地模拟服务验证了完整链路。
- IP 联名形象版权：Mock 图是风格化示意图，不直接复刻 IP 形象；真实出图也做了提示词清洗。上线前仍需 mentor / 法务确认合规边界。
