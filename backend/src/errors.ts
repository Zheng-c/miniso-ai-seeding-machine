/** 统一错误码（对齐接口文档） */
export const ErrorCode = {
  OK: 0,
  INVALID_PARAMS: 40001,
  LLM_FAILED: 50000,
  IMAGE_FAILED: 50001,
  TIMEOUT: 50002,
  NOT_FOUND: 40400,
} as const

export class AppError extends Error {
  public readonly code: number
  public readonly httpStatus: number

  constructor(code: number, message: string, httpStatus = 500) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.httpStatus = httpStatus
  }
}

export const badRequest = (message: string) =>
  new AppError(ErrorCode.INVALID_PARAMS, message, 400)

export const notFound = (message: string) =>
  new AppError(ErrorCode.NOT_FOUND, message, 404)
