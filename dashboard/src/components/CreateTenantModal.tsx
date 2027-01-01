import { useState, type FormEvent } from 'react'
import { Loader2, X } from 'lucide-react'

interface CreateTenantModalProps {
  open: boolean
  onClose: () => void
  onCreate: (params: { slug: string; name: string }) => Promise<void>
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function CreateTenantModal({
  open,
  onClose,
  onCreate,
}: CreateTenantModalProps) {
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const normalizedSlug = slug.trim().toLowerCase()
    const trimmedName = name.trim()

    if (trimmedName.length < 2) {
      setError('يجب أن يتكون اسم التطبيق من حرفين على الأقل.')
      return
    }
    if (!SLUG_REGEX.test(normalizedSlug)) {
      setError('المعرّف (slug) يجب أن يحتوي فقط على أحرف إنجليزية صغيرة وأرقام وشرطة (-).')
      return
    }

    setError(null)
    setSubmitting(true)
    try {
      await onCreate({ slug: normalizedSlug, name: trimmedName })
      setName('')
      setSlug('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء التطبيق الجديد.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-tenant-title"
    >
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
          <h2 id="create-tenant-title" className="text-sm font-semibold text-zinc-950">
            إنشاء تطبيق (مستأجر) جديد
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="tenant-name"
              className="block text-xs font-medium text-zinc-700 mb-1.5"
            >
              اسم التطبيق / المؤسسة
            </label>
            <input
              id="tenant-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: مركز الأمل الطبي"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
            />
          </div>

          <div>
            <label
              htmlFor="tenant-slug"
              className="block text-xs font-medium text-zinc-700 mb-1.5"
            >
              المعرّف الفريد (Slug)
            </label>
            <input
              id="tenant-slug"
              type="text"
              required
              dir="ltr"
              value={slug}
              onChange={(e) =>
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
              }
              placeholder="amal-clinic"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-mono text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              يُستخدم لتحديد التطبيق في تطبيق Flutter (أحرف صغيرة، أرقام، وشرطة).
            </p>
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#115E59] disabled:opacity-50 cursor-pointer"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>إنشاء التطبيق</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
