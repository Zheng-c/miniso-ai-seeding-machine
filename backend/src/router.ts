import { Router, type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'
import { badRequest } from './errors'
import { rateLimit } from './middleware/rateLimit'
import { generate, imageStatus } from './controllers/generate'
import { collectEvent, eventStats } from './controllers/event'

const router = Router()

/** 请求体校验 Schema（对齐接口文档） */
const GenerateSchema = z.object({
  productName: z.string().min(1, '商品名称不能为空'),
  sellingPoints: z.array(z.string().min(1)).min(1, '至少填写一个卖点'),
  targetAudience: z.string().min(1, '目标人群不能为空'),
  price: z.string().optional(),
  promotion: z.string().optional(),
  withImage: z.boolean().optional().default(false),
  imageStyle: z.enum(['style_cartoon', 'style_flat', 'style_photo']).optional().default('style_cartoon'),
})

const EventSchema = z.object({
  eventType: z.enum(['copy', 'download', 'regenerate']),
  copywritingId: z.string().optional(),
  productName: z.string().min(1, '商品名称不能为空'),
  timestamp: z.string().optional(),
})

/** 异步处理器包装：把 Promise 异常交给错误中间件 */
const asyncHandler =
  (fn: (req: Request, res: Response) => Promise<void> | void) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next)
  }

router.post('/api/generate', rateLimit, (req, res, next) => {
  const parsed = GenerateSchema.safeParse(req.body)
  if (!parsed.success) {
    return next(badRequest(parsed.error.issues[0]?.message || '参数校验失败'))
  }
  req.body = parsed.data
  next()
}, asyncHandler(generate))

router.get('/api/image/:imageId', (req, res, next) => {
  if (!req.params.imageId) return next(badRequest('imageId 不能为空'))
  next()
}, asyncHandler(imageStatus))

router.post('/api/event', (req, res, next) => {
  const parsed = EventSchema.safeParse(req.body)
  if (!parsed.success) {
    return next(badRequest(parsed.error.issues[0]?.message || '参数校验失败'))
  }
  req.body = parsed.data
  next()
}, collectEvent)

router.get('/api/event/stats', eventStats)

/** 健康检查 */
router.get('/health', (_req, res) => {
  res.status(200).json({ code: 0, message: 'ok', data: { status: 'up' } })
})

export default router
