import { useState, type FormEvent } from 'react'
import { Users, UserPlus, Trash2, Loader2 } from 'lucide-react'
import type { TenantMember, TenantRole } from '../types/sdui'

interface TeamMembersViewProps {
  members: TenantMember[]
  currentUserId: string
  currentUserRole?: TenantRole
  loading: boolean
  onAddMember: (params: { identifier: string; role: TenantRole }) => Promise<void>
  onUpdateRole: (memberId: string, role: TenantRole) => Promise<void>
  onRemoveMember: (memberId: string) => Promise<void>
}

export function TeamMembersView({
  members,
  currentUserId,
  currentUserRole,
  loading,
  onAddMember,
  onUpdateRole,
  onRemoveMember,
}: TeamMembersViewProps) {
  const [identifier, setIdentifier] = useState('')
  const [role, setRole] = useState<TenantRole>('editor')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canManage = currentUserRole === 'owner' || currentUserRole === 'admin'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!identifier.trim() || submitting) return
    setError(null)
    setSubmitting(true)
    try {
      await onAddMember({ identifier: identifier.trim(), role })
      setIdentifier('')
      setRole('editor')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إضافة العضو.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
            أعضاء التطبيق والصلاحيات
          </h1>
          <span className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-zinc-600">
            {members.length}
          </span>
        </div>
        <p className="text-xs text-zinc-500 mt-0.5">
          إدارة فريق العمل الذي يمكنه تعديل الشاشات ونشر التحديثات أو عرض الطلبات لهذا التطبيق.
        </p>
      </div>

      {canManage && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-zinc-200 bg-white p-4 space-y-3"
        >
          <p className="text-xs font-semibold text-zinc-900">إضافة عضو جديد</p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                البريد الإلكتروني أو User ID (المسجّل في Supabase Auth)
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="member@example.com"
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-mono text-zinc-950 focus-visible:outline-none focus-visible:border-teal-700"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                الدور
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as TenantRole)}
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
              >
                <option value="owner">مالك (owner)</option>
                <option value="admin">مدير (admin)</option>
                <option value="editor">محرر (editor)</option>
                <option value="viewer">مشاهد (viewer)</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0F766E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#115E59] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>إضافة العضو</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
        </form>
      )}

      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            <div className="h-4 w-48 rounded bg-zinc-200" />
            <div className="h-4 w-64 rounded bg-zinc-100" />
          </div>
        ) : members.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Users className="h-8 w-8 text-zinc-300 mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm font-medium text-zinc-900">لا يوجد أعضاء مسجلون</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium text-zinc-500">
                  <th className="py-2.5 px-4 text-start">العضو (البريد / المعرّف)</th>
                  <th className="py-2.5 px-4 text-start">الدور</th>
                  {canManage && <th className="py-2.5 px-4 text-end">إزالة</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {members.map((m) => {
                  const isSelf = m.user_id === currentUserId
                  return (
                    <tr key={m.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-zinc-900" dir="ltr">
                            {m.email}
                          </span>
                          {isSelf && (
                            <span className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600">
                              أنت
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {canManage && !isSelf ? (
                          <select
                            aria-label="تغيير الدور"
                            value={m.role}
                            onChange={(e) =>
                              onUpdateRole(m.id, e.target.value as TenantRole)
                            }
                            className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                          >
                            <option value="owner">owner</option>
                            <option value="admin">admin</option>
                            <option value="editor">editor</option>
                            <option value="viewer">viewer</option>
                          </select>
                        ) : (
                          <span className="font-mono text-zinc-700">{m.role}</span>
                        )}
                      </td>
                      {canManage && (
                        <td className="py-3 px-4 text-end">
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => onRemoveMember(m.id)}
                              title="إزالة العضو"
                              className="rounded p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
