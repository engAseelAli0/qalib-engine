import { useState, type ReactNode } from 'react'
import {
  Layers,
  LayoutTemplate,
  SlidersHorizontal,
  Inbox,
  Users,
  Building2,
  LogOut,
  Plus,
  Menu,
  X,
  ChevronDown,
  Sparkles,
} from 'lucide-react'
import type { DashboardSection, Tenant } from '../types/sdui'

interface AppShellProps {
  userEmail: string
  tenants: Tenant[]
  activeTenant: Tenant | null
  activeSection: DashboardSection
  headerStatus?: ReactNode
  onSelectSection: (section: DashboardSection) => void
  onSelectTenant: (tenantId: string) => void
  onOpenCreateTenant: () => void
  onOpenAiSettings: () => void
  onLogout: () => void
  children: ReactNode
}

const NAV_ITEMS: {
  id: DashboardSection
  label: string
  icon: typeof LayoutTemplate
}[] = [
  { id: 'screens', label: 'باني الشاشات', icon: LayoutTemplate },
  { id: 'config', label: 'الهوية والتنقل', icon: SlidersHorizontal },
  { id: 'submissions', label: 'صندوق الطلبات', icon: Inbox },
  { id: 'members', label: 'الأعضاء والصلاحيات', icon: Users },
  { id: 'tenants', label: 'التطبيقات', icon: Building2 },
]

export function AppShell({
  userEmail,
  tenants,
  activeTenant,
  activeSection,
  headerStatus,
  onSelectSection,
  onSelectTenant,
  onOpenCreateTenant,
  onOpenAiSettings,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-e border-zinc-200">
      <div className="flex h-13 items-center justify-between border-b border-zinc-200 px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-900">
            <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-950 font-mono">
            qalib-engine
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="إغلاق القائمة"
          className="lg:hidden rounded p-1 text-zinc-500 hover:bg-zinc-100"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      <div className="p-3 border-b border-zinc-100">
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="text-[11px] font-medium text-zinc-500">التطبيق النشط</span>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false)
              onOpenCreateTenant()
            }}
            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
          >
            <Plus className="h-3 w-3" strokeWidth={2} />
            <span>جديد</span>
          </button>
        </div>
        <div className="relative">
          <select
            aria-label="اختيار التطبيق النشط"
            value={activeTenant?.id ?? ''}
            onChange={(e) => {
              if (e.target.value) onSelectTenant(e.target.value)
            }}
            disabled={tenants.length === 0}
            className="w-full appearance-none rounded-md border border-zinc-200 bg-zinc-50/70 ps-2.5 pe-7 py-1.5 text-xs font-medium text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700 disabled:opacity-60 cursor-pointer"
          >
            {tenants.length === 0 ? (
              <option value="">لا توجد تطبيقات</option>
            ) : (
              tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.slug})
                </option>
              ))
            )}
          </select>
          <ChevronDown
            className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400"
            strokeWidth={1.75}
          />
        </div>
      </div>

      <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto" aria-label="التنقل الرئيسي">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isCurrent = activeSection === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id)
                setMobileNavOpen(false)
              }}
              className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isCurrent ? 'text-teal-700' : 'text-zinc-400'}`}
                strokeWidth={1.75}
              />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="border-t border-zinc-200 p-2.5 space-y-2">
        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false)
            onOpenAiSettings()
          }}
          className="w-full flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50/70 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5 text-teal-700 shrink-0" strokeWidth={1.75} />
          <span>إعدادات الذكاء الاصطناعي</span>
        </button>

        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-zinc-800 font-mono" dir="ltr">
              {userEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop slim fixed sidebar */}
      <aside className="hidden lg:block w-56 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-64 max-w-[80vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="إغلاق الخلفية"
            className="flex-1 bg-zinc-950/30"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-13 border-b border-zinc-200 bg-white/95 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {activeTenant ? (
              <div className="flex items-center gap-2 min-w-0">
                <span className="truncate text-sm font-semibold text-zinc-950">
                  {activeTenant.name}
                </span>
                <span
                  dir="ltr"
                  className="hidden sm:inline-block rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[11px] font-mono text-zinc-600"
                >
                  {activeTenant.slug}
                </span>
              </div>
            ) : (
              <span className="text-sm font-medium text-zinc-500">
                اختر تطبيقاً للبدء
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">{headerStatus}</div>
        </header>

        <main className="flex-1 p-4 md:p-6 min-w-0">{children}</main>
      </div>
    </div>
  )
}
