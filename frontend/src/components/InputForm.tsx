import { Sparkles, Loader2 } from 'lucide-react'
import type { GenerateRequest, ImageStyle } from '../types'

interface Props {
  value: GenerateRequest
  onChange: (next: GenerateRequest) => void
  onSubmit: () => void
  loading: boolean
}

const IMAGE_STYLES: { value: ImageStyle; label: string }[] = [
  { value: 'style_cartoon', label: '卡通可爱' },
  { value: 'style_flat', label: '扁平插画' },
  { value: 'style_photo', label: '产品摄影' },
]

const AUDIENCE_PRESETS = ['女大学生', '都市白领', '宝妈', 'Z世代男生', '送礼人群']

export default function InputForm({ value, onChange, onSubmit, loading }: Props) {
  const set = <K extends keyof GenerateRequest>(key: K, val: GenerateRequest[K]) => {
    onChange({ ...value, [key]: val })
  }

  const handlePoints = (raw: string) => {
    set('sellingPoints', raw.split(/[,，]/).map((s) => s.trim()).filter(Boolean))
  }

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-7">
      <h2 className="flex items-center gap-2.5 text-base font-semibold text-gray-900 mb-5">
        <span className="w-6 h-6 rounded-full bg-miniso-red text-white text-xs flex items-center justify-center">1</span>
        填写商品信息
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">商品名称</label>
          <input
            className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-miniso-red focus:ring-2 focus:ring-miniso-red/10 transition"
            value={value.productName}
            onChange={(e) => set('productName', e.target.value)}
            placeholder="如：Chiikawa 联名挂件"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">卖点（逗号分隔）</label>
          <input
            className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-miniso-red focus:ring-2 focus:ring-miniso-red/10 transition"
            value={value.sellingPoints.join(', ')}
            onChange={(e) => handlePoints(e.target.value)}
            placeholder="如：丑萌, 治愈, 便宜"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {['丑萌', '治愈', '便宜', '高颜值', '实用', '限定'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  const exists = value.sellingPoints.includes(p)
                  set('sellingPoints', exists
                    ? value.sellingPoints.filter((x) => x !== p)
                    : [...value.sellingPoints, p])
                }}
                className={`text-xs px-2.5 py-1 rounded-full border transition ${
                  value.sellingPoints.includes(p)
                    ? 'bg-miniso-pink border-miniso-red/30 text-miniso-red'
                    : 'border-gray-200 text-gray-500 hover:border-miniso-red/40'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">目标人群</label>
          <input
            className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-miniso-red focus:ring-2 focus:ring-miniso-red/10 transition"
            value={value.targetAudience}
            onChange={(e) => set('targetAudience', e.target.value)}
            placeholder="如：女大学生"
            list="audience-presets"
          />
          <datalist id="audience-presets">
            {AUDIENCE_PRESETS.map((a) => <option key={a} value={a} />)}
          </datalist>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">价格（可选）</label>
          <input
            className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-miniso-red focus:ring-2 focus:ring-miniso-red/10 transition"
            value={value.price ?? ''}
            onChange={(e) => set('price', e.target.value)}
            placeholder="如：9.9元"
          />
        </div>

        <div className="md:col-span-2 flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 accent-miniso-red"
              checked={value.withImage}
              onChange={(e) => set('withImage', e.target.checked)}
            />
            同时生成配图
          </label>
          {value.withImage && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">风格：</span>
              <select
                className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm outline-none focus:border-miniso-red"
                value={value.imageStyle}
                onChange={(e) => set('imageStyle', e.target.value as ImageStyle)}
              >
                {IMAGE_STYLES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-6">
        <button
          onClick={onSubmit}
          disabled={loading || !value.productName.trim() || value.sellingPoints.length === 0}
          className="inline-flex items-center gap-2 bg-miniso-red hover:bg-miniso-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-xl text-sm transition shadow-sm shadow-miniso-red/20"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {loading ? '生成中…' : '一键生成种草文案'}
        </button>
        <span className="text-xs text-gray-400">3 条不同风格文案 · 带 Emoji 和话题标签</span>
      </div>
    </section>
  )
}
