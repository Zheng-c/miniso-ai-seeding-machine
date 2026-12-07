/** 图片风格 */
export type ImageStyle = 'style_cartoon' | 'style_flat' | 'style_photo'

/** 三种固定文案风格位 */
export type CopyStyle = '种草向' | '测评向' | '氛围感向'

/** 生成请求 */
export interface GenerateRequest {
  productName: string
  sellingPoints: string[]
  targetAudience: string
  price?: string
  promotion?: string
  withImage: boolean
  imageStyle: ImageStyle
}

/** 单条文案 */
export interface Copywriting {
  id: string
  style: CopyStyle
  title: string
  body: string
  tags: string[]
}

/** 图片状态（idle = 尚未生成） */
export type ImageStatus = 'idle' | 'pending' | 'done' | 'failed'

/** 生成响应 data */
export interface GenerateData {
  generatedAt: string
  productName: string
  copywritings: Copywriting[]
  imagePrompt: string
  imageId?: string
  imageUrl?: string
  imageStatus: ImageStatus
}

/** 图片状态响应 data */
export interface ImageStatusData {
  imageId: string
  status: ImageStatus
  imageUrl?: string
  error?: string
}

/** 埋点类型 */
export type EventType = 'copy' | 'download' | 'regenerate'

/** 统一响应 */
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}
