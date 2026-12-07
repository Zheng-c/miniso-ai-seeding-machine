import type { Request, Response } from 'express'
import { generateContent } from '../services/llm'
import { createImageTask, getImageTask } from '../services/image'
import type { ApiResponse, GenerateData, GenerateRequest } from '../types'

/** POST /api/generate */
export async function generate(req: Request, res: Response): Promise<void> {
  const input = req.body as GenerateRequest
  const result = await generateContent(input)

  let imageId: string | undefined
  let imageUrl: string | undefined
  let imageStatus: GenerateData['imageStatus'] = 'pending'

  if (input.withImage) {
    imageId = await createImageTask(
      result.imagePrompt,
      input.imageStyle || 'style_cartoon',
      input.productName
    )
    imageStatus = 'pending'
  }

  const data: GenerateData = {
    generatedAt: new Date().toISOString(),
    productName: input.productName,
    copywritings: result.copywritings,
    imagePrompt: result.imagePrompt,
    ...(imageId ? { imageId } : {}),
    ...(imageUrl ? { imageUrl } : {}),
    imageStatus,
  }

  const payload: ApiResponse<GenerateData> = { code: 0, message: 'success', data }
  res.status(200).json(payload)
}

/** GET /api/image/:imageId */
export async function imageStatus(req: Request, res: Response): Promise<void> {
  const imageId = req.params.imageId
  const data = await getImageTask(imageId)
  res.status(200).json({ code: 0, message: 'success', data })
}
