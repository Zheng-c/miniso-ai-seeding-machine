import type { Request, Response } from 'express'
import { getEventStats, recordEvent } from '../services/event'
import type { ApiResponse, EventRequest } from '../types'

/** POST /api/event */
export function collectEvent(req: Request, res: Response): void {
  const event = recordEvent(req.body as EventRequest)
  const payload: ApiResponse<typeof event> = { code: 0, message: 'success', data: event }
  res.status(200).json(payload)
}

/** GET /api/event/stats —— 扩展接口，用于数据复盘演示 */
export function eventStats(_req: Request, res: Response): void {
  const payload: ApiResponse<ReturnType<typeof getEventStats>> = {
    code: 0,
    message: 'success',
    data: getEventStats(),
  }
  res.status(200).json(payload)
}
