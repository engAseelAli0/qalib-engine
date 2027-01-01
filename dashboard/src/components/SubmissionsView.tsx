import { useMemo, useState } from 'react'
import {
  Inbox,
  RefreshCw,
  Search,
  X,
  Copy,
  Check,
  Eye,
} from 'lucide-react'
import type { ScreenSubmission } from '../types/sdui'

interface SubmissionsViewProps {
  submissions: ScreenSubmission[]
  loading: boolean
  onRefresh: () => void
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function summarizePayload(payload: Record<string, unknown>): string {
  const entries = Object.entries(payload).filter(([k]) => k !== 'form_id')
  if (entries.length === 0) return '—'
  return entries
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${String(v ?? '')}`)
    .join(' · ')
}

export function SubmissionsView({
  submissions,
  loading,
  onRefresh,
}: SubmissionsViewProps) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<ScreenSubmission | null>(null)
  const [copied, setCopied] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return submissions
    return submissions.filter((s) => {
      const route = s.screen?.route_key?.toLowerCase() ?? ''
      const title = s.screen?.title?.toLowerCase() ?? ''
      const payloadStr = JSON.stringify(s.payload).toLowerCase()
      return route.includes(q) || title.includes(q) || payloadStr.includes(q)
    })
  }, [submissions, query])

  async function handleCopyJson(item: ScreenSubmission) {
    try {
      await navigator.clipboard.writeText(JSON.stringify(item.payload, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
              إرسالات النماذج
            </h1>
            <span className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-zinc-600">
              {submissions.length}
            </span>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            البيانات الواردة من المستخدمين عبر <code className="font-mono">dynamic_form</code>{' '}
            في جدول <code className="font-mono">screen_submissions</code>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في الإرسالات..."
              className="w-52 rounded-md border border-zinc-200 bg-white ps-8 pe-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/20 focus-visible:border-teal-700"
            />
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
        {loading ? (
          <div className="divide-y divide-zinc-100">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3 animate-pulse">
                <div className="h-3.5 w-28 rounded bg-zinc-200" />
                <div className="h-3.5 w-64 rounded bg-zinc-100" />
                <div className="h-3.5 w-24 rounded bg-zinc-100" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Inbox className="h-8 w-8 text-zinc-300 mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm font-medium text-zinc-900">
              {submissions.length === 0
                ? 'لا توجد إرسالات مسجلة لهذا التطبيق بعد'
                : 'لا توجد نتائج مطابقة للبحث'}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              عندما يقوم المستخدمون بتعبئة أي نموذج في تطبيق الجوال، ستظهر السجلات هنا فوراً.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium text-zinc-500">
                  <th className="py-2.5 px-4 text-start">الشاشة</th>
                  <th className="py-2.5 px-4 text-start">ملخص البيانات</th>
                  <th className="py-2.5 px-4 text-start">تاريخ الإرسال</th>
                  <th className="py-2.5 px-4 text-end">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelected(item)}
                    className="hover:bg-zinc-50/80 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        dir="ltr"
                        className="inline-block rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700"
                      >
                        /{item.screen?.route_key || 'unknown'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 max-w-md truncate text-zinc-700">
                      {summarizePayload(item.payload)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap tabular-nums text-zinc-500">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="py-2.5 px-4 text-end whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelected(item)
                        }}
                        className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                      >
                        <Eye className="h-3 w-3" strokeWidth={1.75} />
                        <span>عرض JSON</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over JSON details drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-zinc-950/25"
          role="dialog"
          aria-modal="true"
          aria-label="تفاصيل الإرسال"
        >
          <button
            type="button"
            aria-label="إغلاق"
            className="flex-1"
            onClick={() => setSelected(null)}
          />
          <div className="w-full max-w-lg bg-white border-s border-zinc-200 h-full flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  تفاصيل الإرسال
                </h2>
                <p className="text-[11px] font-mono text-zinc-500 mt-0.5" dir="ltr">
                  {selected.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="إغلاق الدرج"
                className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-2 gap-3 rounded-md border border-zinc-200 bg-zinc-50/60 p-3 text-xs">
                <div>
                  <span className="block text-[11px] text-zinc-500">الشاشة</span>
                  <span className="font-mono font-medium text-zinc-900" dir="ltr">
                    /{selected.screen?.route_key || 'unknown'}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-zinc-500">التوقيت</span>
                  <span className="tabular-nums text-zinc-900">
                    {formatDate(selected.created_at)}
                  </span>
                </div>
              </div>

              {/* Structured key-value summary */}
              <div>
                <h3 className="text-xs font-semibold text-zinc-800 mb-2">
                  الحقول المُرسلة
                </h3>
                <div className="rounded-md border border-zinc-200 divide-y divide-zinc-100">
                  {Object.entries(selected.payload).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-start justify-between gap-4 px-3 py-2 text-xs"
                    >
                      <span className="font-mono text-zinc-500 shrink-0" dir="ltr">
                        {k}
                      </span>
                      <span className="text-zinc-950 text-end break-all">
                        {typeof v === 'object' && v !== null
                          ? JSON.stringify(v)
                          : String(v ?? '—')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Raw formatted JSON */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-zinc-800">
                    JSON الخام
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopyJson(selected)}
                    className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-teal-700" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="rounded-md border border-zinc-200 bg-zinc-50 p-3.5 text-[11px] font-mono leading-relaxed text-zinc-800 overflow-x-auto"
                >
                  {JSON.stringify(selected.payload, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
