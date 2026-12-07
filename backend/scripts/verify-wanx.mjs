/**
 * 端到端验证真实文生图链路（需先启动 mock-dashscope.mjs 和 wanx 模式的后端）
 * 运行：node scripts/verify-wanx.mjs
 */
const BASE = 'http://localhost:3002'

async function main() {
  console.log('=== 1. 生成文案 + 真图任务 ===')
  const genRes = await fetch(`${BASE}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productName: 'Chiikawa 联名挂件',
      sellingPoints: ['丑萌', '治愈', '便宜'],
      targetAudience: '女大学生',
      withImage: true,
    }),
  })
  const gen = await genRes.json()
  console.log('generate code:', gen.code, '| copywritings:', gen.data?.copywritings?.length)
  console.log('imagePrompt:', gen.data?.imagePrompt)
  const imageId = gen.data?.imageId
  if (!imageId) throw new Error('未拿到 imageId')
  console.log('imageId:', imageId)

  for (let i = 1; i <= 4; i++) {
    await new Promise((r) => setTimeout(r, 700))
    const pollRes = await fetch(`${BASE}/api/image/${imageId}`)
    const poll = await pollRes.json()
    console.log(`=== 轮询 #${i} ===`, JSON.stringify(poll.data))
    if (poll.data?.status === 'done') {
      const imgRes = await fetch(`${BASE}${poll.data.imageUrl}`)
      console.log('图片下载: HTTP', imgRes.status, '| content-type:', imgRes.headers.get('content-type'), '| bytes:', (await imgRes.arrayBuffer()).byteLength)
      break
    }
    if (poll.data?.status === 'failed') throw new Error('图片任务失败: ' + poll.data.error)
  }
}

main().catch((e) => {
  console.error('验证失败:', e)
  process.exit(1)
})
