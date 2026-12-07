import type { Request, Response, NextFunction } from 'express'
import { AppError, ErrorCode, notFound } from '../errors'
import type { ApiResponse } from '../types'

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(notFound(`接口不存在: ${req.method} ${req.path}`))
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const payload: ApiResponse<null> = { code: err.code, message: err.message, data: null }
    res.status(err.httpStatus).json(payload)
    return
  }

  console.error('[unhandled error]', err)
  const payload: ApiResponse<null> = {
    code: ErrorCode.LLM_FAILED,
    message: '服务内部错误',
    data: null,
  }
  res.status(500).json(payload)
}
