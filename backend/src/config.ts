import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'

dotenv.config()

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads')
fs.mkdirSync(uploadDir, { recursive: true })

/**
 * 前端构建产物目录（单端口部署自包含）：
 * 1) FRONTEND_DIST 显式指定 → 2) backend/public（随服务一起上传） →
 * 3) 进程 cwd/public → 4) 本地开发时的 frontend/dist
 * 取第一个存在 index.html 的候选，避免写死 ../frontend/dist 在发布环境失效。
 */
const frontendCandidates = [
  process.env.FRONTEND_DIST ? path.resolve(process.env.FRONTEND_DIST) : '',
  path.resolve(__dirname, '../public'),
  path.resolve(process.cwd(), 'public'),
  path.resolve(process.cwd(), '../frontend/dist'),
].filter(Boolean)
const frontendDist =
  frontendCandidates.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) ||
  frontendCandidates[0]

export const config = {
  port: Number(process.env.PORT || 3001),
  frontendDist,

  llm: {
    provider: (process.env.LLM_PROVIDER || 'mock') as 'mock' | 'openai',
    baseUrl: process.env.LLM_BASE_URL || 'https://api.deepseek.com/v1',
    apiKey: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || 'deepseek-chat',
    timeoutMs: Number(process.env.LLM_TIMEOUT_MS || 30000),
  },

  image: {
    provider: (process.env.IMAGE_PROVIDER || 'mock') as 'mock' | 'wanx',
    apiKey: process.env.WANX_API_KEY || '',
    /** 旧域名 dashscope.aliyuncs.com 仍可用；有 WorkspaceId 可填新域名 */
    baseUrl: (process.env.WANX_BASE_URL || 'https://dashscope.aliyuncs.com').replace(/\/$/, ''),
    /** wan2.6 走新协议，其余（wanx2.1 / wan2.2 / wan2.5）走旧协议 */
    model: process.env.WANX_MODEL || 'wanx2.1-t2i-turbo',
    size: process.env.WANX_SIZE || '768*1024',
    /** 默认关闭智能改写：避免 IP 联名名被改写后触发版权审核 */
    promptExtend: process.env.WANX_PROMPT_EXTEND === 'true',
    negativePrompt: process.env.WANX_NEGATIVE_PROMPT || '低分辨率, 低画质, 水印, 文字, 畸形',
    /** 提交前从提示词中移除的词（逗号分隔），用于规避 IP 版权风险 */
    forbiddenTerms: (process.env.WANX_FORBIDDEN_TERMS || '').split(',').map((s) => s.trim()).filter(Boolean),
    pollIntervalMs: Number(process.env.WANX_POLL_INTERVAL_MS || 3000),
    taskTimeoutMs: Number(process.env.WANX_TASK_TIMEOUT_MS || 5 * 60 * 1000),
    mockDelayMs: Number(process.env.IMAGE_MOCK_DELAY_MS || 2000),
  },

  uploadDir,
} as const

/** 启动时打印当前模式，方便确认是否走 Mock */
export function printConfig(): void {
  console.log('[config] server port:', config.port)
  console.log('[config] LLM provider:', config.llm.provider,
    config.llm.provider === 'openai' ? `(${config.llm.model})` : '(mock data)')
  console.log('[config] image provider:', config.image.provider,
    config.image.provider === 'mock' ? '(demo image)' : `(${config.image.model} @ ${config.image.baseUrl})`)
  if (config.image.provider === 'wanx' && !config.image.apiKey) {
    console.warn('[config] 警告：WANX_API_KEY 为空，真实文生图将失败。请配置 .env')
  }
  console.log('[config] upload dir:', config.uploadDir)
  console.log('[config] frontend dist:', config.frontendDist)
}
