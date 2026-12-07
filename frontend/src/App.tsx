import { useState } from 'react'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import InputForm from './components/InputForm'
import CopyCard from './components/CopyCard'
import ImagePanel from './components/ImagePanel'
import { generate, getImageStatus, trackEvent } from './api'
import type {
  Copywriting,
  GenerateRequest,
  ImageStatus,
} from './types'

const INITIAL_FORM: GenerateRequest = {
  productName: 'Chiikawa 联名挂件',
  sellingPoints: ['丑萌', '治愈', '便宜'],
  targetAudience: '女大学生',
  price: '9.9元',
  promotion: '',
  withImage: true,
  imageStyle: 'style_cartoon',
}

type Notice = { type: 'success' | 'error' | 'info'; text: string } | null

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function App() {
  const [form, setForm] = useState<GenerateRequest>(INITIAL_FORM)
  const [loading, setLoading] = useState(false)
  const [copies, setCopies] = useState<Copywriting[]>([])
  const [prompt, setPrompt] = useState('')
  const [imageStatus, setImageStatus] = useState<ImageStatus>('idle')
  const [imageUrl, setImageUrl] = useState('')
  const [imageError, setImageError] = useState('')
  const [notice, setNotice] = useState<Notice>(null)

  const showNotice = (type: NonNullable<Notice>['type'], text: string) => {
    setNotice({ type, text })
    setTimeout(() => setNotice(null), 4000)
  }

  /** 轮询图片任务，最多 120 秒 */
  const pollImage = async (imageId: string) => {
    for (let i = 0; i < 120; i++) {
      await sleep(1000)
      try {
        const res = await getImageStatus(imageId)
        if (res.status === 'done' && res.imageUrl) {
          setImageStatus('done')
          setImageUrl(res.imageUrl)
          showNotice('success', '配图已生成，可以下载了')
          return
        }
        if (res.status === 'failed') {
          setImageStatus('failed')
          setImageError(res.error || '未知原因')
          return
        }
      } catch {
        // 单次查询失败继续重试
      }
    }
    setImageStatus('failed')
    setImageError('配图生成超时')
  }

  const handleSubmit = async () => {
    setLoading(true)
    setNotice(null)
    setCopies([])
    setPrompt('')
    setImageUrl('')
    setImageError('')
    setImageStatus(form.withImage ? 'pending' : 'idle')

    try {
      const data = await generate(form)
      setCopies(data.copywritings)
      setPrompt(data.imagePrompt)
      showNotice('success', `已生成 ${data.copywritings.length} 条文案`)
      await trackEvent('regenerate', data.productName)

      if (form.withImage && data.imageId) {
        await pollImage(data.imageId)
      }
    } catch (err) {
      showNotice('error', `生成失败：${(err as Error).message}`)
      setImageStatus('idle')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (!imageUrl) return
    const a = document.createElement('a')
    a.href = imageUrl
    a.download = 'miniso-xhs-image.png'
    document.body.appendChild(a)
    a.click()
    a.remove()
    trackEvent('download', form.productName)
  }

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <header className="bg-miniso-red text-white">
        <div className="max-w-6xl mx-auto px-5 py-6">
          <div className="inline-block text-[11px] font-medium tracking-wider bg-white/20 rounded-full px-3 py-1 mb-2">
            AI MARKETING DEMO
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-wide">MINISO · 小红书爆款种草机</h1>
          <p className="text-sm opacity-90 mt-1.5">
            IP 联名款上新，一键生成 3 种风格种草文案 + 配图
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-7 space-y-6">
        {notice && (
          <div
            className={`flex items-center gap-2 text-sm px-4 py-3 rounded-xl border ${
              notice.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-700'
                : notice.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-blue-50 border-blue-200 text-blue-700'
            }`}
          >
            {notice.type === 'success' ? <CheckCircle2 size={16} /> : notice.type === 'error' ? <AlertCircle size={16} /> : <Info size={16} />}
            {notice.text}
          </div>
        )}

        <InputForm
          value={form}
          onChange={setForm}
          onSubmit={handleSubmit}
          loading={loading}
        />

        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-7">
          <h2 className="flex items-center gap-2.5 text-base font-semibold text-gray-900 mb-5">
            <span className="w-6 h-6 rounded-full bg-miniso-red text-white text-xs flex items-center justify-center">2</span>
            生成的文案
            {copies.length > 0 && <span className="text-xs font-normal text-gray-400">（{copies.length} 条）</span>}
          </h2>
          {copies.length === 0 ? (
            <div className="text-center text-sm text-gray-400 py-10">点击上方按钮生成文案…</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {copies.map((item) => (
                <CopyCard
                  key={item.id}
                  item={item}
                  onCopy={(c) => trackEvent('copy', form.productName, c.id)}
                />
              ))}
            </div>
          )}
        </section>

        <ImagePanel
          status={imageStatus}
          imageUrl={imageUrl}
          prompt={prompt}
          error={imageError}
          onCopyPrompt={() => trackEvent('copy', form.productName, 'image_prompt')}
          onDownload={handleDownload}
        />

        <footer className="text-center text-xs text-gray-400 py-4">
          MINISO AI 营销实践 Demo · 文案与配图由 AI 生成，IP 联名形象请遵守品牌合规要求
        </footer>
      </main>
    </div>
  )
}
