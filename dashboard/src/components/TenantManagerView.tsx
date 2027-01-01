import { Building2, Plus, Check, ArrowUpLeft } from 'lucide-react'
import type { Tenant } from '../types/sdui'

interface TenantManagerViewProps {
  tenants: Tenant[]
  activeTenantId: string | null
  loading: boolean
  onSelectTenant: (tenantId: string) => void
  onOpenCreateModal: () => void
}

const ROLE_LABELS: Record<string, string> = {
  owner: 'مالك',
  admin: 'مدير',
  editor: 'محرر',
  viewer: 'مشاهد',
}

export function TenantManagerView({
  tenants,
  activeTenantId,
  loading,
  onSelectTenant,
  onOpenCreateModal,
}: TenantManagerViewProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
            إدارة التطبيقات (Tenants)
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            التطبيقات التي تملك صلاحية الوصول إليها عبر عضويتك الحالية.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#115E59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>تطبيق جديد</span>
        </button>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
        {loading ? (
          <div className="divide-y divide-zinc-100">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3.5 animate-pulse">
                <div className="space-y-2">
                  <div className="h-3.5 w-36 rounded bg-zinc-200" />
                  <div className="h-3 w-24 rounded bg-zinc-100" />
                </div>
                <div className="h-7 w-20 rounded bg-zinc-100" />
              </div>
            ))}
          </div>
        ) : tenants.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Building2 className="h-8 w-8 text-zinc-300 mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm font-medium text-zinc-900">
              لا توجد تطبيقات مرتبطة بحسابك حالياً
            </p>
            <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
              يمكنك إنشاء تطبيق جديد مباشرة، أو ربط حسابك بأحد التطبيقات التجريبية عبر جدول{' '}
              <code className="font-mono text-zinc-700">tenant_members</code> في Supabase.
            </p>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>إنشاء أول تطبيق</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium text-zinc-500">
                  <th className="py-2.5 px-4 text-start">الاسم</th>
                  <th className="py-2.5 px-4 text-start">المعرّف (Slug)</th>
                  <th className="py-2.5 px-4 text-start">الحالة</th>
                  <th className="py-2.5 px-4 text-start">الدور</th>
                  <th className="py-2.5 px-4 text-end">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {tenants.map((tenant) => {
                  const isActive = tenant.id === activeTenantId
                  return (
                    <tr
                      key={tenant.id}
                      className={isActive ? 'bg-teal-50/40' : 'hover:bg-zinc-50/70'}
                    >
                      <td className="py-3 px-4 font-medium text-zinc-950">
                        {tenant.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-zinc-600" dir="ltr">
                        <span className="inline-block text-start">{tenant.slug}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium border ${
                            tenant.status === 'active'
                              ? 'border-teal-200 bg-teal-50 text-teal-800'
                              : 'border-zinc-200 bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {tenant.status === 'active' ? 'نشط' : tenant.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-600">
                        {ROLE_LABELS[tenant.role ?? 'editor'] ?? tenant.role}
                      </td>
                      <td className="py-3 px-4 text-end">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                            <Check className="h-3.5 w-3.5" strokeWidth={2} />
                            <span>نشط حالياً</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectTenant(tenant.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 cursor-pointer"
                          >
                            <span>فتح</span>
                            <ArrowUpLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        )}
                      </td>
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
