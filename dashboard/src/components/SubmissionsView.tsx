import { useMemo, useState } from 'react'
import {
  Inbox,
  RefreshCw,
  Search,
  X,
  Copy,
  Check,
  Eye,
  Download,
} from 'lucide-react'
import type { ScreenSubmission, SubmissionStatus } from '../types/sdui'

interface SubmissionsViewProps {
  submissions: ScreenSubmission[]
  loading: boolean
  onRefresh: () => void
  onUpdateStatus: (submissionId: string, status: SubmissionStatus) => Promise<void>
}

const STATUS_META: Record<
  SubmissionStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: 'جديد',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  in_progress: {
    label: 'قيد المتابعة',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  completed: {
    label: 'مكتمل',
    badgeClass: 'border-teal-200 bg-teal-50 text-teal-800',
  },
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

function csvEscape(value: unknown): string {
  const str =
    typeof value === 'object' && value !== null
      ? JSON.stringify(value)
      : String(value ?? '')
  return `"${str.replace(/"/g, '""')}"`
}

export function SubmissionsView({
  submissions,
  loading,
  onRefresh,
  onUpdateStatus,
}: SubmissionsViewProps) {
  const [query, setQuery] = useState('')
  const [screenFilter, setScreenFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selected, setSelected] = useState<ScreenSubmission | null>(null)
  const [copied, setCopied] = useState(false)

  const screenRoutes = useMemo(() => {
    const set = new Set<string>()
    for (const s of submissions) {
      if (s.screen?.route_key) set.add(s.screen.route_key)
    }
    return Array.from(set).sort()
  }, [submissions])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return submissions.filter((s) => {
      if (screenFilter !== 'all' && (s.screen?.route_key ?? '') !== screenFilter) {
        return false
      }
      if (statusFilter !== 'all' && s.status !== statusFilter) {
        return false
      }
      if (!q) return true
      const route = s.screen?.route_key?.toLowerCase() ?? ''
      const title = s.screen?.title?.toLowerCase() ?? ''
      const payloadStr = JSON.stringify(s.payload).toLowerCase()
      return route.includes(q) || title.includes(q) || payloadStr.includes(q)
    })
  }, [submissions, query, screenFilter, statusFilter])

  function handleExportCsv() {
    if (filtered.length === 0) return
    const payloadKeys = new Set<string>()
    for (const row of filtered) {
      for (const k of Object.keys(row.payload)) payloadKeys.add(k)
    }
    const dynamicCols = Array.from(payloadKeys)
    const headers = ['id', 'created_at', 'screen_route', 'status', ...dynamicCols]

    const lines = [
      headers.map(csvEscape).join(','),
      ...filtered.map((row) =>
        [
          row.id,
          row.created_at,
          row.screen?.route_key ?? '',
          STATUS_META[row.status]?.label ?? row.status,
          ...dynamicCols.map((k) => row.payload[k] ?? ''),
        ]
          .map(csvEscape)
          .join(','),
      ),
    ]

    // Prefix UTF-8 BOM so Excel displays Arabic properly
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `submissions_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleCopyJson(item: ScreenSubmission) {
    try {
      await navigator.clipboard.writeText(JSON.stringify(item.payload, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleStatusChange(id: string, nextStatus: SubmissionStatus) {
    await onUpdateStatus(id, nextStatus)
    if (selected?.id === id) {
      setSelected({ ...selected, status: nextStatus })
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
              صندوق الطلبات والنماذج
            </h1>
            <span className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-zinc-600">
              {filtered.length}
            </span>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            متابعة الطلبات الواردة، تحديث حالتها، وتصديرها إلى ملف CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في الطلبات..."
              className="w-44 rounded-md border border-zinc-200 bg-white ps-8 pe-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:border-teal-700"
            />
          </div>

          <select
            aria-label="تصفية حسب الشاشة"
            value={screenFilter}
            onChange={(e) => setScreenFilter(e.target.value)}
            className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700"
          >
            <option value="all">كل الشاشات</option>
            {screenRoutes.map((r) => (
              <option key={r} value={r}>
                /{r}
              </option>
            ))}
          </select>

          <select
            aria-label="تصفية حسب الحالة"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700"
          >
            <option value="all">كل الحالات</option>
            <option value="new">جديد</option>
            <option value="in_progress">قيد المتابعة</option>
            <option value="completed">مكتمل</option>
          </select>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-45 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>تصدير CSV</span>
          </button>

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
                ? 'لا توجد طلبات مسجلة لهذا التطبيق بعد'
                : 'لا توجد نتائج مطابقة للتصفية الحالية'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium text-zinc-500">
                  <th className="py-2.5 px-4 text-start">الشاشة</th>
                  <th className="py-2.5 px-4 text-start">ملخص الطلب</th>
                  <th className="py-2.5 px-4 text-start">الحالة</th>
                  <th className="py-2.5 px-4 text-start">التاريخ</th>
                  <th className="py-2.5 px-4 text-end">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {filtered.map((item) => {
                  const meta = STATUS_META[item.status] ?? STATUS_META.new
                  return (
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
                      <td
                        className="py-2.5 px-4 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label="حالة الطلب"
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(
                              item.id,
                              e.target.value as SubmissionStatus,
                            )
                          }
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${meta.badgeClass}`}
                        >
                          <option value="new">جديد</option>
                          <option value="in_progress">قيد المتابعة</option>
                          <option value="completed">مكتمل</option>
                        </select>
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
                          <span>عرض</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over details drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-zinc-950/25"
          role="dialog"
          aria-modal="true"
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
                <h2 className="text-sm font-semibold text-zinc-950">تفاصيل الطلب</h2>
                <p className="text-[11px] font-mono text-zinc-500 mt-0.5" dir="ltr">
                  {selected.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-3 gap-3 rounded-md border border-zinc-200 bg-zinc-50/60 p-3 text-xs">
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
                <div>
                  <span className="block text-[11px] text-zinc-500 mb-0.5">الحالة</span>
                  <select
                    value={selected.status}
                    onChange={(e) =>
                      handleStatusChange(
                        selected.id,
                        e.target.value as SubmissionStatus,
                      )
                    }
                    className="rounded border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-900"
                  >
                    <option value="new">جديد</option>
                    <option value="in_progress">قيد المتابعة</option>
                    <option value="completed">مكتمل</option>
                  </select>
                </div>
              </div>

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

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-zinc-800">JSON الخام</h3>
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
