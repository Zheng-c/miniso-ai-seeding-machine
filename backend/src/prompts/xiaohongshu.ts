import type { GenerateRequest } from '../types'

/**
 * 系统 Prompt：约束模型角色与输出格式
 * 这是可复用 Prompt 资产的核心，迭代时只需改这里
 */
export const SYSTEM_PROMPT = `你是一名资深小红书爆款文案专家，服务 MINISO 品牌，擅长 IP 联名款的种草内容创作。
你必须严格输出合法 JSON，不要包含任何非 JSON 文本、注释或 Markdown 代码块标记。`

/**
 * 用户 Prompt 模板：把结构化输入拼成生成指令
 */
export function buildUserPrompt(input: GenerateRequest): string {
  const points = input.sellingPoints.join('、')
  const priceLine = input.price ? `- 价格：${input.price}\n` : ''
  const promoLine = input.promotion ? `- 活动：${input.promotion}\n` : ''

  return `请为以下商品生成 3 条小红书爆款文案：
- 商品：${input.productName}
- 卖点：${points}
- 目标人群：${input.targetAudience}
${priceLine}${promoLine}
要求：
1. 3 条文案分别对应风格：种草向 / 测评向 / 氛围感向
2. 每条含 style、title、body、tags 四个字段
3. body 为 100-150 字正文，带 Emoji，口语化、有情绪、有钩子，禁止硬广腔
4. tags 为 4-6 个小红书话题标签（以 # 开头）
5. 另生成 1 条英文 Midjourney 配图提示词 imagePrompt，突出商品质感与柔和光线

严格按以下 JSON 结构返回（不要包含 Markdown 代码块）：
{"copywritings":[{"style":"种草向","title":"...","body":"...","tags":["#标签1","#标签2"]}],"imagePrompt":"..."}`
}

/**
 * Mock 模式下的英文配图提示词模板（不依赖大模型）
 */
export function buildMockImagePrompt(input: GenerateRequest): string {
  const styleMap = {
    style_cartoon: 'cute cartoon illustration style',
    style_flat: 'minimalist flat lay style',
    style_photo: 'soft studio product photography',
  } as const

  const points = input.sellingPoints.join(', ')
  const style = styleMap[input.imageStyle || 'style_cartoon']

  return `Cute keychain product, ${points}, ${style}, soft warm pastel light, clean pink background, centered composition, xiaohongshu aesthetic, high detail, sharp focus --ar 3:4 --v 6`
}
