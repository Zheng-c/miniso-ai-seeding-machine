import { AlertCircle, Check, Copy, Download, ImageIcon, Loader2 } from 'lucide-react'
import { useState } from 'react'
import type { ImageStatus } from '../types'

interface Props {
  status: ImageStatus
  imageUrl: string
  prompt: string
  error?: string
  onCopyPrompt: () => void
  onDownload: () => void
}

export default function ImagePanel({
  status,
  imageUrl,
  prompt,
  error,
  onCopyPrompt,
  onDownload,
}: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(prompt)
    setCopied(true)
    onCopyPrompt()
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-7">
      <h2 className="flex items-center gap-2.5 text-base font-semibold text-gray-900 mb-5">
        <span className="w-6 h-6 rounded-full bg-miniso-red text-white text-xs flex items-center justify-center">3</span>
        配图与提示词
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-6">
        <div className="w-full aspect-[3/4] rounded-xl border border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center overflow-hidden text-gray-400">
          {status === 'done' && imageUrl ? (
            <img src={imageUrl} alt="生成的配图" className="w-full h-full object-cover" />
          ) : status === 'pending' ? (
            <>
              <Loader2 size={26} className="animate-spin text-miniso-red mb-3" />
              <span className="text-sm text-gray-500">配图生成中…</span>
              <span className="text-xs text-gray-400 mt-1">真实出图约需 1-2 分钟</span>
            </>
          ) : status === 'failed' ? (
            <>
              <AlertCircle size={26} className="text-red-400 mb-3" />
              <span className="text-sm text-gray-500">配图失败</span>
              {error && <span className="text-xs text-red-400 mt-1 px-3 text-center">{error}</span>}
            </>
          ) : (
            <>
              <ImageIcon size={28} className="mb-3" />
              <span className="text-sm">生成配图后会显示在这里</span>
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 min-w-0">
          <div className="text-xs text-gray-500 font-medium">Midjourney / Stable Diffusion 提示词</div>
          <pre className="flex-1 min-h-[160px] bg-gray-50 rounded-xl p-4 text-xs text-gray-600 whitespace-pre-wrap break-words leading-relaxed">
            {prompt || '暂无提示词，生成文案后自动出现'}
          </pre>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleCopy}
              disabled={!prompt}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-miniso-pink text-miniso-red hover:bg-miniso-rose disabled:opacity-40 transition"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? '已复制' : '复制提示词'}
            </button>
            <button
              onClick={onDownload}
              disabled={status !== 'done' || !imageUrl}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-40 transition"
            >
              <Download size={13} />
              下载配图
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
