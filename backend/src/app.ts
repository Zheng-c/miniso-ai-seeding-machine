import express from 'express'
import cors from 'cors'
import path from 'path'
import fs from 'fs'
import { config } from './config'
import router from './router'
import { errorHandler, notFoundHandler } from './middleware/errorHandler'

const app = express()

app.use(cors())
app.use(express.json({ limit: '1mb' }))

/** 生成的示例图静态访问 */
app.use('/uploads', express.static(config.uploadDir))

app.use(router)

/** 托管前端构建产物（单端口部署）：存在则挂载，否则仅提供 API */
const frontendIndex = path.join(config.frontendDist, 'index.html')
if (fs.existsSync(frontendIndex)) {
  app.use(express.static(config.frontendDist))
  // SPA 兜底：非 API 路径返回 index.html
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next()
    res.sendFile(frontendIndex)
  })
  console.log('[app] 前端静态资源已挂载:', config.frontendDist)
} else {
  console.warn('[app] 未找到前端构建产物，仅提供 API。请检查 FRONTEND_DIST 或 backend/public')
}

app.use(notFoundHandler)
app.use(errorHandler)

export default app
