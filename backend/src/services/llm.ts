import { config } from '../config'
import { ErrorCode, AppError } from '../errors'
import { SYSTEM_PROMPT, buildUserPrompt, buildMockImagePrompt } from '../prompts/xiaohongshu'
import type { Copywriting, CopyStyle, GenerateRequest } from '../types'

export interface GenerationResult {
  copywritings: Copywriting[]
  imagePrompt: string
}

const STYLES: CopyStyle[] = ['种草向', '测评向', '氛围感向']

/** 从模型返回文本中提取 JSON（容错 Markdown 代码块 / 前后废话） */
function extractJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) {
    throw new AppError(ErrorCode.LLM_FAILED, '模型返回内容中未找到 JSON 结构')
  }
  try {
    return JSON.parse(cleaned.slice(start, end + 1))
  } catch {
    throw new AppError(ErrorCode.LLM_FAILED, '模型返回 JSON 解析失败')
  }
}

/** 校验并规范化模型输出 */
function normalizeResult(raw: unknown, input: GenerateRequest): GenerationResult {
  if (typeof raw !== 'object' || raw === null) {
    throw new AppError(ErrorCode.LLM_FAILED, '模型返回结构异常')
  }
  const obj = raw as Record<string, unknown>
  const list = obj.copywritings
  if (!Array.isArray(list) || list.length === 0) {
    throw new AppError(ErrorCode.LLM_FAILED, '模型未返回文案列表')
  }

  const copywritings: Copywriting[] = list.slice(0, 3).map((item, index) => {
    const c = item as Record<string, unknown>
    return {
      id: `cw_${String(index + 1).padStart(3, '0')}`,
      style: (STYLES.includes(c.style as CopyStyle) ? c.style : STYLES[index]) as CopyStyle,
      title: String(c.title ?? '').slice(0, 100),
      body: String(c.body ?? '').slice(0, 1000),
      tags: Array.isArray(c.tags) ? c.tags.map((t) => String(t)).slice(0, 8) : [],
    }
  })

  return {
    copywritings,
    imagePrompt: String(obj.imagePrompt ?? buildMockImagePrompt(input)),
  }
}

/** 调用 OpenAI 兼容格式接口（DeepSeek / 通义 / 豆包 / OpenAI 通用） */
async function callOpenAICompatible(input: GenerateRequest): Promise<GenerationResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), config.llm.timeoutMs)

  try {
    const response = await fetch(`${config.llm.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.llm.apiKey}`,
      },
      body: JSON.stringify({
        model: config.llm.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(input) },
        ],
        temperature: 0.9,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      throw new AppError(ErrorCode.LLM_FAILED, `模型接口返回 ${response.status}: ${detail.slice(0, 200)}`)
    }

    const payload = (await response.json()) as Record<string, any>
    const content = payload?.choices?.[0]?.message?.content
    if (typeof content !== 'string') {
      throw new AppError(ErrorCode.LLM_FAILED, '模型返回内容为空')
    }
    return normalizeResult(extractJson(content), input)
  } catch (err) {
    if (err instanceof AppError) throw err
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AppError(ErrorCode.TIMEOUT, '模型调用超时')
    }
    throw new AppError(ErrorCode.LLM_FAILED, `模型调用失败: ${(err as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

/** Mock：根据输入动态生成示例文案，无 Key 也能完整演示 */
function mockGenerate(input: GenerateRequest): GenerationResult {
  const name = input.productName
  const points = input.sellingPoints.join('、')
  const audience = input.targetAudience
  const priceLine = input.price ? `而且才 ${input.price}，` : ''
  const promoLine = input.promotion ? `还赶上 ${input.promotion}，` : ''

  const copywritings: Copywriting[] = [
    {
      id: 'cw_001',
      style: '种草向',
      title: `谁懂啊！${name}也太好逛了吧😭`,
      body: `今天路过 MINISO 一眼就被${name}击中！${points}真的全部写在脸上了🥹 ${priceLine}${promoLine}本${audience}表示完全没抵抗力，已经安利给室友了，谁买谁知道～ #真心推荐`,
      tags: [`#${name}`, '#MINISO好物', '#学生党平价', '#治愈系好物', '#今天买什么'],
    },
    {
      id: 'cw_002',
      style: '测评向',
      title: `实测｜${name}到底值不值得冲？`,
      body: `拿到手第一感受：比想象中精致很多✨ 细节做工在线，${points}这几个点确实没夸张。${priceLine}我拿它搭配日常通勤包和桌面都合适，用了几天来交作业——${audience}闭眼冲不踩雷✅`,
      tags: ['#开箱测评', '#平价好物', '#MINISO', '#联名款', '#真实体验'],
    },
    {
      id: 'cw_003',
      style: '氛围感向',
      title: `治愈系好物🌿 挂上它心情都变好了`,
      body: `最近爱上了这种软乎乎的治愈感☁️ ${name}放在桌上，${points}的气质一下子就出来了。每天看到它都觉得生活有点小确幸🌷 给同样喜欢${audience}风格的朋友一个温柔安利～`,
      tags: ['#治愈系', '#桌面好物', '#生活仪式感', '#丑萌', '#氛围感'],
    },
  ]

  return {
    copywritings,
    imagePrompt: buildMockImagePrompt(input),
  }
}

/** 统一入口：根据配置走真实模型或 Mock */
export async function generateContent(input: GenerateRequest): Promise<GenerationResult> {
  if (config.llm.provider === 'mock') {
    await new Promise((resolve) => setTimeout(resolve, 600))
    return mockGenerate(input)
  }
  return callOpenAICompatible(input)
}
