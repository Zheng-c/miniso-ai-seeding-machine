/** 图片风格枚举（对齐接口文档） */
export type ImageStyle = 'style_cartoon' | 'style_flat' | 'style_photo'

/** 三种固定文案风格位 */
export type CopyStyle = '种草向' | '测评向' | '氛围感向'

/** POST /api/generate 请求体 */
export interface GenerateRequest {
  productName: string
  sellingPoints: string[]
  targetAudience: string
  price?: string
  promotion?: string
  withImage?: boolean
  imageStyle?: ImageStyle
}

/** 单条文案 */
export interface Copywriting {
  id: string
  style: CopyStyle
  title: string
  body: string
  tags: string[]
}

/** 图片任务状态 */
export type ImageStatus = 'pending' | 'done' | 'failed'

/** POST /api/generate 响应 data */
export interface GenerateData {
  generatedAt: string
  productName: string
  copywritings: Copywriting[]
  imagePrompt: string
  imageId?: string
  imageUrl?: string
  imageStatus: ImageStatus
}

/** GET /api/image/:imageId 响应 data */
export interface ImageStatusData {
  imageId: string
  status: ImageStatus
  imageUrl?: string
  /** 失败原因（如 API Key 无效、内容审核未通过），便于前端提示 */
  error?: string
}

/** 埋点事件类型 */
export type EventType = 'copy' | 'download' | 'regenerate'

/** POST /api/event 请求体 */
export interface EventRequest {
  eventType: EventType
  copywritingId?: string
  productName: string
  timestamp?: string
}

/** 统一响应包裹 */
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}
