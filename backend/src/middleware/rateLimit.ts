import type { Request, Response, NextFunction } from 'express'
import type { ApiResponse } from '../types'

/**
 * 轻量内存限流：仅保护 /api/generate（会调用付费 LLM / 文生图）。
 * 按 IP 滑动窗口计数，超过阈值返回 429。
 * Demo 阶段够用；多实例部署时需换成 Redis 等共享存储。
 */
const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000)
const MAX_REQUESTS = Number(process.env.RATE_LIMIT_MAX || 20)

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

/** 顺手清理过期桶，避免长期运行内存无限增长 */
function sweep(now: number): void {
  if (buckets.size < 200) return
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key)
  }
}

export function rateLimit(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now()
  const ip = req.ip || req.socket.remoteAddress || 'unknown'
  let bucket = buckets.get(ip)

  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + WINDOW_MS }
    buckets.set(ip, bucket)
  }
  bucket.count += 1
  sweep(now)

  if (bucket.count > MAX_REQUESTS) {
    const payload: ApiResponse<null> = {
      code: 42900,
      message: '请求过于频繁，请稍后再试',
      data: null,
    }
    res.status(429).json(payload)
    return
  }
  next()
}
