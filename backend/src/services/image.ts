import fs from 'fs'
import path from 'path'
import { config } from '../config'
import type { ImageStatus, ImageStatusData, ImageStyle } from '../types'

interface ImageTask {
  status: ImageStatus
  imageUrl?: string
  error?: string
  /** 通义万相返回的 task_id，用于轮询 */
  wanxTaskId?: string
  createdAt: number
  lastPolledAt?: number
}

/** 内存任务表：Demo 阶段够用，服务重启后清空 */
const tasks = new Map<string, ImageTask>()

const escapeXml = (s: string) =>
  s.replace(/[<>&"']/g, (c) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c] as string
  )

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 生成一张小红书风格的示例 SVG 图（Mock 模式下可下载） */
function buildDemoSvg(prompt: string, style: ImageStyle, imageId: string): string {
  const safePrompt = escapeXml(prompt.slice(0, 90))
  const styleLabel = {
    style_cartoon: 'cartoon',
    style_flat: 'flat lay',
    style_photo: 'product photo',
  }[style]

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
<rect width="900" height="1200" fill="#FFF3F5"/>
<circle cx="450" cy="470" r="270" fill="#FFE0E7"/>
<circle cx="450" cy="470" r="190" fill="#FFD1DC"/>
<rect x="330" y="360" width="240" height="240" rx="36" fill="#FF8FA3"/>
<circle cx="395" cy="435" r="18" fill="#333333"/>
<circle cx="505" cy="435" r="18" fill="#333333"/>
<path d="M395 510 Q450 560 505 510" stroke="#333333" stroke-width="9" fill="none" stroke-linecap="round"/>
<text x="450" y="810" text-anchor="middle" font-family="sans-serif" font-size="44" fill="#333333">MINISO 种草配图</text>
<text x="450" y="870" text-anchor="middle" font-family="sans-serif" font-size="26" fill="#666666">演示图 · ${styleLabel}</text>
<foreignObject x="80" y="930" width="740" height="180">
<div xmlns="http://www.w3.org/1999/xhtml" style="font-family:sans-serif;font-size:22px;color:#666;line-height:1.6;text-align:center">${safePrompt}</div>
</foreignObject>
<text x="450" y="1150" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#999999">${escapeXml(imageId)}</text>
</svg>`
}

/** 清洗提示词：去 MJ 参数 + 移除 IP 名（规避版权审核）+ 截断到模型上限 */
function sanitizePrompt(prompt: string, productName?: string): string {
  let text = prompt.replace(/--\w+(?:\s+[\d:.]+)?/gi, '')

  const terms = [...config.image.forbiddenTerms]
  if (productName) {
    terms.push(productName)
    const firstToken = productName.split(/\s+/)[0]
    if (firstToken && firstToken !== productName) terms.push(firstToken)
  }
  for (const term of terms) {
    if (!term) continue
    text = text.replace(new RegExp(escapeRegExp(term), 'gi'), 'cute character keychain')
  }

  return text.replace(/\s+/g, ' ').trim().slice(0, 500)
}

/** wan2.6 用新协议，其余走旧协议 */
const isNewProtocol = () => config.image.model.startsWith('wan2.6')

/** 步骤 1：提交通义万相异步任务，拿到 task_id */
async function submitWanxTask(imageId: string, prompt: string): Promise<void> {
  try {
    if (!config.image.apiKey) throw new Error('WANX_API_KEY 未配置')

    const newProtocol = isNewProtocol()
    const submitPath = newProtocol
      ? '/api/v1/services/aigc/image-generation/generation'
      : '/api/v1/services/aigc/text2image/image-synthesis'

    const parameters: Record<string, unknown> = {
      n: 1,
      size: config.image.size,
      prompt_extend: config.image.promptExtend,
      negative_prompt: config.image.negativePrompt,
      watermark: false,
    }

    const body = newProtocol
      ? {
          model: config.image.model,
          input: { messages: [{ role: 'user', content: [{ text: prompt }] }] },
          parameters,
        }
      : {
          model: config.image.model,
          input: { prompt },
          parameters,
        }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)

    let payload: any
    try {
      const response = await fetch(`${config.image.baseUrl}${submitPath}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.image.apiKey}`,
          'X-DashScope-Async': 'enable',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      })
      payload = await response.json()
      if (!response.ok) {
        throw new Error(`提交失败 ${response.status}: ${payload?.message || JSON.stringify(payload).slice(0, 150)}`)
      }
    } finally {
      clearTimeout(timer)
    }

    if (payload?.code) throw new Error(`${payload.code}: ${payload.message}`)
    const taskId = payload?.output?.task_id
    if (!taskId) throw new Error('万相未返回 task_id')

    tasks.set(imageId, {
      status: 'pending',
      wanxTaskId: taskId,
      createdAt: tasks.get(imageId)?.createdAt || Date.now(),
    })
    console.log('[image] wanx task submitted:', imageId, '->', taskId)
  } catch (err) {
    const message = (err as Error).message
    console.error('[image] wanx submit failed:', message)
    tasks.set(imageId, {
      status: 'failed',
      error: message,
      createdAt: tasks.get(imageId)?.createdAt || Date.now(),
    })
  }
}

/** 兼容新旧协议的图片 URL 提取 */
function extractImageUrl(output: any): string | undefined {
  return (
    output?.results?.[0]?.url ||
    output?.choices?.[0]?.message?.content?.find((c: any) => c?.image)?.image ||
    undefined
  )
}

/** 下载万相返回的临时图（链接 24h 有效）到本地 uploads/ */
async function downloadImage(url: string, dest: string): Promise<void> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`图片下载失败: HTTP ${response.status}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer.length === 0) throw new Error('图片下载内容为空')
  fs.writeFileSync(dest, buffer)
}

/** 步骤 2：轮询万相任务，成功后转存本地 */
async function pollWanxTask(imageId: string, task: ImageTask): Promise<ImageStatusData> {
  const base: ImageStatusData = { imageId, status: 'pending' }

  if (!task.wanxTaskId) {
    return { ...base, status: 'failed', error: task.error || '缺少万相 task_id' }
  }

  if (Date.now() - task.createdAt > config.image.taskTimeoutMs) {
    tasks.set(imageId, { ...task, status: 'failed', error: '图片生成超时' })
    return { imageId, status: 'failed', error: '图片生成超时' }
  }

  const last = task.lastPolledAt || 0
  if (Date.now() - last < config.image.pollIntervalMs) return base

  tasks.set(imageId, { ...task, lastPolledAt: Date.now() })

  try {
    const response = await fetch(`${config.image.baseUrl}/api/v1/tasks/${task.wanxTaskId}`, {
      headers: { Authorization: `Bearer ${config.image.apiKey}` },
    })
    const payload = await response.json()
    if (!response.ok) throw new Error(`查询失败 ${response.status}: ${payload?.message || ''}`)
    if (payload?.code) throw new Error(`${payload.code}: ${payload.message}`)

    const output = payload?.output || {}
    const status = String(output.task_status || '')

    if (status === 'SUCCEEDED') {
      const url = extractImageUrl(output)
      if (!url) throw new Error('任务成功但未返回图片地址')

      const filename = `${imageId}.png`
      await downloadImage(url, path.join(config.uploadDir, filename))
      tasks.set(imageId, {
        ...task,
        status: 'done',
        imageUrl: `/uploads/${filename}`,
      })
      console.log('[image] wanx task done:', imageId)
      return { imageId, status: 'done', imageUrl: `/uploads/${filename}` }
    }

    if (['FAILED', 'CANCELED', 'UNKNOWN'].includes(status)) {
      const error = output.message || `任务状态 ${status}`
      tasks.set(imageId, { ...task, status: 'failed', error })
      return { imageId, status: 'failed', error }
    }

    return base
  } catch (err) {
    const error = (err as Error).message
    tasks.set(imageId, { ...task, status: 'failed', error })
    return { imageId, status: 'failed', error }
  }
}

/** 创建图片生成任务，立即返回 imageId 供前端轮询 */
export async function createImageTask(
  prompt: string,
  style: ImageStyle,
  productName?: string
): Promise<string> {
  const imageId = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  tasks.set(imageId, { status: 'pending', createdAt: Date.now() })

  if (config.image.provider === 'mock') {
    const timer = setTimeout(() => {
      const filename = `${imageId}.svg`
      fs.writeFileSync(path.join(config.uploadDir, filename), buildDemoSvg(prompt, style, imageId), 'utf8')
      tasks.set(imageId, {
        status: 'done',
        imageUrl: `/uploads/${filename}`,
        createdAt: Date.now(),
      })
    }, config.image.mockDelayMs)
    timer.unref()
  } else {
    const cleanPrompt = sanitizePrompt(prompt, productName)
    await submitWanxTask(imageId, cleanPrompt)
  }

  return imageId
}

/** 查询图片任务状态 */
export async function getImageTask(imageId: string): Promise<ImageStatusData> {
  const task = tasks.get(imageId)
  if (!task) {
    return { imageId, status: 'failed', error: '图片任务不存在' }
  }
  if (task.status === 'done' || task.status === 'failed') {
    return {
      imageId,
      status: task.status,
      ...(task.imageUrl ? { imageUrl: task.imageUrl } : {}),
      ...(task.error ? { error: task.error } : {}),
    }
  }
  if (config.image.provider === 'wanx') {
    return pollWanxTask(imageId, task)
  }
  return { imageId, status: 'pending' }
}
