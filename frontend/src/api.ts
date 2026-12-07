import type {
  ApiResponse,
  EventType,
  GenerateData,
  GenerateRequest,
  ImageStatusData,
} from './types'

/** 统一请求封装 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  const json = (await response.json()) as ApiResponse<T>
  if (json.code !== 0) {
    throw new Error(json.message || '请求失败')
  }
  return json.data
}

/** 生成文案 + 配图任务 */
export function generate(payload: GenerateRequest): Promise<GenerateData> {
  return request<GenerateData>('/api/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

/** 轮询图片任务状态 */
export function getImageStatus(imageId: string): Promise<ImageStatusData> {
  return request<ImageStatusData>(`/api/image/${imageId}`)
}

/** 埋点上报（失败不影响主流程） */
export async function trackEvent(
  eventType: EventType,
  productName: string,
  copywritingId?: string
): Promise<void> {
  try {
    await request('/api/event', {
      method: 'POST',
      body: JSON.stringify({ eventType, copywritingId, productName }),
    })
  } catch {
    // 埋点静默失败
  }
}
