import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import type { Copywriting } from '../types'

interface Props {
  item: Copywriting
  onCopy: (item: Copywriting) => void
}

const STYLE_STYLES: Record<string, string> = {
  种草向: 'bg-miniso-pink text-miniso-red',
  测评向: 'bg-blue-50 text-blue-600',
  氛围感向: 'bg-purple-50 text-purple-600',
}

export default function CopyCard({ item, onCopy }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const text = `${item.title}\n\n${item.body}\n\n${item.tags.join(' ')}`
    await navigator.clipboard.writeText(text)
    setCopied(true)
    onCopy(item)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <article className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col min-h-[280px] hover:shadow-md transition">
      <div className="flex items-center justify-between mb-3">
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STYLE_STYLES[item.style] ?? 'bg-gray-100 text-gray-600'}`}>
          {item.style}
        </span>
        <span className="text-xs text-gray-300 font-mono">{item.id}</span>
      </div>

      <h3 className="text-[15px] font-semibold text-gray-900 leading-relaxed mb-2.5">{item.title}</h3>

      <p className="text-[13px] text-gray-600 leading-relaxed flex-1 whitespace-pre-wrap">{item.body}</p>

      <div className="flex flex-wrap gap-x-2 gap-y-1 my-3">
        {item.tags.map((tag, i) => (
          <span key={i} className="text-xs text-blue-500">{tag}</span>
        ))}
      </div>

      <button
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 self-start text-xs font-medium px-3 py-1.5 rounded-lg bg-miniso-pink text-miniso-red hover:bg-miniso-rose transition"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        {copied ? '已复制' : '复制文案'}
      </button>
    </article>
  )
}
