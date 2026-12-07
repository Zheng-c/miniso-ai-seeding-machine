/**
 * 本地模拟通义万相 DashScope API，用于无 Key 时验证真实文生图链路。
 * 运行：node scripts/mock-dashscope.mjs
 * 然后设置 .env: IMAGE_PROVIDER=wanx, WANX_BASE_URL=http://localhost:4010, WANX_API_KEY=test
 */
import http from 'http'
import zlib from 'zlib'

const PORT = 4010
const pollCount = new Map()

/* ---------- 极简 PNG 编码器（纯代码生成示例图，不依赖图片库） ---------- */
const crcTable = (() => {
  const t = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

/** 逐像素绘制一张 768x1024 的示例图（粉色渐变 + 挂件笑脸 + 标签色块） */
function makeDemoPng() {
  const W = 768
  const H = 1024
  const raw = Buffer.alloc(H * (1 + W * 4))

  const inCircle = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r
  const inRect = (x, y, x1, y1, x2, y2) => x >= x1 && x <= x2 && y >= y1 && y <= y2

  for (let y = 0; y < H; y++) {
    const row = y * (1 + W * 4)
    raw[row] = 0 // filter: none
    for (let x = 0; x < W; x++) {
      const i = row + 1 + x * 4
      let r = 255 - Math.floor((y / H) * 12)
      let g = 240 - Math.floor((y / H) * 30)
      let b = 245 - Math.floor((y / H) * 20)

      if (inCircle(x, y, 384, 420, 270)) { r = 255; g = 255; b = 255 }
      if (inCircle(x, y, 384, 410, 200)) { r = 255; g = 201; b = 214 }
      if (inRect(x, y, 274, 305, 494, 525)) { r = 255; g = 143; b = 163 }

      // 眼睛
      if (inCircle(x, y, 340, 385, 20) || inCircle(x, y, 430, 385, 20)) { r = 58; g = 46; b = 46 }
      // 嘴巴（弧线：下半圆）
      const mouth = inCircle(x, y, 385, 430, 45) && y > 430 && y < 452
      if (mouth) { r = 58; g = 46; b = 46 }

      // 三个标签色块
      for (const tx of [150, 315, 480]) {
        if (inRect(x, y, tx, 850, tx + 150, 902)) { r = 255; g = 255; b = 255 }
      }

      raw[i] = r
      raw[i + 1] = g
      raw[i + 2] = b
      raw[i + 3] = 255
    }
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(W, 0)
  ihdr.writeUInt32BE(H, 4)
  ihdr[8] = 8  // bit depth
  ihdr[9] = 6  // color type RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const PNG = makeDemoPng()

/* ---------- 模拟 DashScope 接口 ---------- */
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`)

  if (req.method === 'POST' && url.pathname === '/api/v1/services/aigc/text2image/image-synthesis') {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      console.log('[mock] submit task, body:', body.slice(0, 200))
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ output: { task_status: 'PENDING', task_id: 'mock-task-001' } }))
    })
    return
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/v1/tasks/')) {
    const count = (pollCount.get('mock-task-001') || 0) + 1
    pollCount.set('mock-task-001', count)
    console.log('[mock] poll #' + count)

    if (count === 1) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ output: { task_status: 'RUNNING', task_id: 'mock-task-001' } }))
      return
    }

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      output: {
        task_status: 'SUCCEEDED',
        task_id: 'mock-task-001',
        results: [{ url: `http://localhost:${PORT}/fake-image.png` }],
      },
    }))
    return
  }

  if (req.method === 'GET' && url.pathname === '/fake-image.png') {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': PNG.length })
    res.end(PNG)
    return
  }

  res.writeHead(404)
  res.end('not found')
})

server.listen(PORT, () => console.log(`[mock] DashScope mock server on http://localhost:${PORT}`))
