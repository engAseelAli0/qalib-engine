import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Loader2 } from 'lucide-react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import {
  createScreen,
  createTenant,
  deleteScreen,
  fetchMemberTenants,
  fetchTenantConfig,
  fetchTenantScreens,
  fetchTenantSubmissions,
  publishScreen,
  saveScreenDraft,
  saveTenantConfig,
} from './lib/api'
import type {
  DashboardSection,
  ScreenRecord,
  ScreenSubmission,
  Tenant,
  TenantConfig,
} from './types/sdui'
import { AuthScreen } from './components/AuthScreen'
import { AppShell } from './components/AppShell'
import { CreateTenantModal } from './components/CreateTenantModal'
import { TenantManagerView } from './components/TenantManagerView'
import { ConfigEditorView } from './components/ConfigEditorView'
import { ScreenBuilderView } from './components/ScreenBuilderView'
import { SubmissionsView } from './components/SubmissionsView'
import { ToastStack, type ToastItem, type ToastVariant } from './components/Toast'

const LAST_TENANT_STORAGE_KEY = 'qalib_dashboard_last_tenant_id'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)

  const [tenants, setTenants] = useState<Tenant[]>([])
  const [tenantsLoading, setTenantsLoading] = useState(false)
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null)
  const [activeSection, setActiveSection] = useState<DashboardSection>('screens')
  const [createTenantOpen, setCreateTenantOpen] = useState(false)

  const [config, setConfig] = useState<TenantConfig | null>(null)
  const [screens, setScreens] = useState<ScreenRecord[]>([])
  const [submissions, setSubmissions] = useState<ScreenSubmission[]>([])
  const [tenantDataLoading, setTenantDataLoading] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  const [toasts, setToasts] = useState<ToastItem[]>([])

  const pushToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev, { id, message, variant }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Subscribe to Supabase Auth session
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      return
    }

    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session ?? null)
      setAuthLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // Load tenants for logged-in member
  const loadTenants = useCallback(
    async (userId: string) => {
      setTenantsLoading(true)
      try {
        const list = await fetchMemberTenants(userId)
        setTenants(list)

        const stored = localStorage.getItem(LAST_TENANT_STORAGE_KEY)
        const preferred =
          list.find((t) => t.id === stored)?.id ?? list[0]?.id ?? null
        setActiveTenantId(preferred)
        if (!preferred) {
          setActiveSection('tenants')
        }
      } catch (err) {
        pushToast(
          err instanceof Error ? err.message : 'تعذر تحميل قائمة التطبيقات.',
          'error',
        )
      } finally {
        setTenantsLoading(false)
      }
    },
    [pushToast],
  )

  useEffect(() => {
    if (session?.user?.id) {
      loadTenants(session.user.id)
    } else {
      setTenants([])
      setActiveTenantId(null)
      setConfig(null)
      setScreens([])
      setSubmissions([])
    }
  }, [session?.user?.id, loadTenants])

  // Load active tenant data (config, screens, submissions)
  const loadTenantData = useCallback(
    async (tenantId: string) => {
      setTenantDataLoading(true)
      try {
        const [cfg, scrs, subs] = await Promise.all([
          fetchTenantConfig(tenantId),
          fetchTenantScreens(tenantId),
          fetchTenantSubmissions(tenantId),
        ])
        setConfig(cfg)
        setScreens(scrs)
        setSubmissions(subs)
      } catch (err) {
        pushToast(
          err instanceof Error ? err.message : 'تعذر تحميل بيانات التطبيق.',
          'error',
        )
      } finally {
        setTenantDataLoading(false)
      }
    },
    [pushToast],
  )

  useEffect(() => {
    if (activeTenantId) {
      localStorage.setItem(LAST_TENANT_STORAGE_KEY, activeTenantId)
      loadTenantData(activeTenantId)
    }
  }, [activeTenantId, loadTenantData])

  const activeTenant = tenants.find((t) => t.id === activeTenantId) ?? null

  async function handleLogout() {
    if (!supabase) return
    await supabase.auth.signOut()
  }

  async function handleCreateTenant(params: { slug: string; name: string }) {
    const created = await createTenant(params)
    setTenants((prev) => [...prev, created])
    setActiveTenantId(created.id)
    setActiveSection('screens')
    pushToast(`تم إنشاء التطبيق "${created.name}" بنجاح.`, 'success')
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-500" strokeWidth={1.75} />
      </div>
    )
  }

  if (!isSupabaseConfigured || !session) {
    return <AuthScreen />
  }

  return (
    <>
      <AppShell
        userEmail={session.user.email ?? ''}
        tenants={tenants}
        activeTenant={activeTenant}
        activeSection={activeSection}
        headerStatus={
          activeTenant ? (
            <div className="flex items-center gap-2 text-xs">
              {hasUnsavedChanges ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  تعديلات غير محفوظة
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-mono tabular-nums text-zinc-600">
                  config v{config?.version ?? 1}
                </span>
              )}
            </div>
          ) : null
        }
        onSelectSection={(sec) => {
          setHasUnsavedChanges(false)
          setActiveSection(sec)
        }}
        onSelectTenant={(id) => {
          setHasUnsavedChanges(false)
          setActiveTenantId(id)
        }}
        onOpenCreateTenant={() => setCreateTenantOpen(true)}
        onLogout={handleLogout}
      >
        {activeSection === 'tenants' || !activeTenant ? (
          <TenantManagerView
            tenants={tenants}
            activeTenantId={activeTenantId}
            loading={tenantsLoading}
            onSelectTenant={(id) => {
              setActiveTenantId(id)
              setActiveSection('screens')
            }}
            onOpenCreateModal={() => setCreateTenantOpen(true)}
          />
        ) : activeSection === 'config' ? (
          <ConfigEditorView
            tenant={activeTenant}
            config={config}
            screens={screens}
            loading={tenantDataLoading}
            onDirtyChange={setHasUnsavedChanges}
            onSave={async (payload) => {
              try {
                const updated = await saveTenantConfig({
                  tenantId: activeTenant.id,
                  ...payload,
                })
                setConfig(updated)
                pushToast(
                  `تم حفظ الإعدادات (الإصدار v${updated.version}) وتحديث التطبيق مباشرة.`,
                  'success',
                )
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.',
                  'error',
                )
                throw err
              }
            }}
          />
        ) : activeSection === 'submissions' ? (
          <SubmissionsView
            submissions={submissions}
            loading={tenantDataLoading}
            onRefresh={async () => {
              try {
                const fresh = await fetchTenantSubmissions(activeTenant.id)
                setSubmissions(fresh)
                pushToast('تم تحديث قائمة الإرسالات.', 'info')
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : 'تعذر تحديث الإرسالات.',
                  'error',
                )
              }
            }}
          />
        ) : (
          <ScreenBuilderView
            config={config}
            screens={screens}
            loading={tenantDataLoading}
            onDirtyChange={setHasUnsavedChanges}
            onCreateScreen={async ({ routeKey, title }) => {
              const created = await createScreen({
                tenantId: activeTenant.id,
                routeKey,
                title,
              })
              setScreens((prev) => [...prev, created])
              pushToast(`تم إنشاء الشاشة /${created.route_key}`, 'success')
              return created
            }}
            onSaveDraft={async (params) => {
              try {
                const updated = await saveScreenDraft(params)
                setScreens((prev) =>
                  prev.map((s) => (s.id === updated.id ? updated : s)),
                )
                pushToast('تم حفظ المسودة بنجاح.', 'success')
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : 'تعذر حفظ المسودة.',
                  'error',
                )
              }
            }}
            onPublish={async (params) => {
              try {
                const updated = await publishScreen(params)
                setScreens((prev) =>
                  prev.map((s) => (s.id === updated.id ? updated : s)),
                )
                pushToast(
                  `تم نشر الشاشة /${updated.route_key} (الإصدار v${updated.version}).`,
                  'success',
                )
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : 'تعذر نشر الشاشة.',
                  'error',
                )
              }
            }}
            onDeleteScreen={async (screenId) => {
              try {
                await deleteScreen(screenId)
                setScreens((prev) => prev.filter((s) => s.id !== screenId))
                pushToast('تم حذف الشاشة.', 'info')
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : 'تعذر حذف الشاشة.',
                  'error',
                )
              }
            }}
          />
        )}
      </AppShell>

      <CreateTenantModal
        open={createTenantOpen}
        onClose={() => setCreateTenantOpen(false)}
        onCreate={handleCreateTenant}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  )
}
