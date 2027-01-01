import { useRef, useState } from 'react'
import { Upload, Trash2, Loader2, Image as ImageIcon } from 'lucide-react'
import { uploadTenantAsset } from '../lib/api'

interface ImageUploaderProps {
  tenantId?: string | null
  value: string
  onChange: (nextUrl: string) => void
  label?: string
  placeholder?: string
  compact?: boolean
}

export function ImageUploader({
  tenantId,
  value,
  onChange,
  label,
  placeholder = 'https://...',
  compact = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !tenantId) return

    if (file.size > 5 * 1024 * 1024) {
      setError('حجم الصورة يجب ألا يتجاوز 5 ميجابايت.')
      return
    }

    setError(null)
    setUploading(true)
    try {
      const publicUrl = await uploadTenantAsset(tenantId, file)
      onChange(publicUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الصورة.')
    } finally {
      setUploading(false)
    }
  }

  const trimmed = value.trim()

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-[11px] font-medium text-zinc-600">
          {label}
        </label>
      )}

      <div className="flex items-center gap-2">
        <div
          className={`${
            compact ? 'h-8 w-8' : 'h-10 w-10'
          } shrink-0 rounded-md border border-zinc-200 bg-zinc-50 flex items-center justify-center overflow-hidden`}
        >
          {trimmed ? (
            <img
              src={trimmed}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-4 w-4 text-zinc-400" strokeWidth={1.5} />
          )}
        </div>

        <input
          type="url"
          dir="ltr"
          value={value}
          onChange={(e) => {
            setError(null)
            onChange(e.target.value)
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-mono text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/20 focus-visible:border-teal-700"
        />

        {tenantId && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
              className="hidden"
              onChange={handleFileSelect}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              title="رفع صورة إلى مكتبة الوسائط"
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 shrink-0 cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span className="hidden sm:inline">رفع</span>
            </button>
          </>
        )}

        {trimmed && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="حذف الصورة"
            aria-label="حذف الصورة"
            className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  )
}
