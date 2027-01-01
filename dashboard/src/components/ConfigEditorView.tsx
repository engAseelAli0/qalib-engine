import { useEffect, useMemo, useState } from 'react'
import {
  Save,
  Loader2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
} from 'lucide-react'
import { FONT_OPTIONS, ICON_OPTIONS, normalizeTheme } from '../lib/sduiTemplates'
import type {
  FeatureFlags,
  NavigationJson,
  NavigationTab,
  ScreenRecord,
  Tenant,
  TenantConfig,
  ThemeJson,
} from '../types/sdui'
import { ImageUploader } from './ImageUploader'

interface ConfigEditorViewProps {
  tenant: Tenant
  config: TenantConfig | null
  screens: ScreenRecord[]
  loading: boolean
  onSave: (payload: {
    appTitle: string
    logoUrl: string | null
    themeJson: ThemeJson
    navigationJson: NavigationJson
    featureFlags: FeatureFlags
    currentVersion: number
  }) => Promise<void>
  onDirtyChange?: (dirty: boolean) => void
}

interface ConfigDraftState {
  appTitle: string
  logoUrl: string
  primary: string
  secondary: string
  accent: string
  background: string
  surface: string
  fontFamily: string
  radius: number
  contactPhone: string
  contactWhatsapp: string
  contactAddress: string
  enableForms: boolean
  enableSearch: boolean
  maintenanceMode: boolean
  maintenanceMessage: string
  initialRoute: string
  tabs: NavigationTab[]
}

function buildDraftFromConfig(
  tenant: Tenant,
  config: TenantConfig | null,
): ConfigDraftState {
  const theme = normalizeTheme(config?.theme_json)
  const rawTheme = config?.theme_json ?? {}
  const flags = config?.feature_flags ?? {}
  const nav = config?.navigation_json ?? {}
  const tabs: NavigationTab[] = Array.isArray(nav.tabs)
    ? nav.tabs.map((t) => ({
        route_key: String(t.route_key ?? 'home'),
        label: String(t.label ?? ''),
        icon: String(t.icon ?? 'home_rounded'),
      }))
    : []

  return {
    appTitle: config?.app_title ?? tenant.name,
    logoUrl: config?.logo_url ?? '',
    primary: theme.primary,
    secondary: theme.secondary,
    accent: theme.accent,
    background: theme.background,
    surface: theme.surface,
    fontFamily: theme.fontFamily,
    radius: theme.radius,
    contactPhone: String(rawTheme.contact_phone ?? ''),
    contactWhatsapp: String(rawTheme.contact_whatsapp ?? ''),
    contactAddress: String(rawTheme.contact_address ?? ''),
    enableForms: flags.enable_forms !== false,
    enableSearch: flags.enable_search === true,
    maintenanceMode: flags.maintenance_mode === true,
    maintenanceMessage:
      typeof flags.maintenance_message === 'string'
        ? flags.maintenance_message
        : '',
    initialRoute: nav.initial_route ?? tabs[0]?.route_key ?? 'home',
    tabs,
  }
}

export function ConfigEditorView({
  tenant,
  config,
  screens,
  loading,
  onSave,
  onDirtyChange,
}: ConfigEditorViewProps) {
  const baseline = useMemo(
    () => buildDraftFromConfig(tenant, config),
    [tenant, config],
  )
  const [draft, setDraft] = useState<ConfigDraftState>(baseline)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setDraft(baseline)
  }, [baseline])

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(baseline),
    [draft, baseline],
  )

  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  async function handleSave() {
    if (saving) return
    setSaving(true)
    try {
      const existingTheme = config?.theme_json ?? {}
      const existingColors = existingTheme.colors ?? {
        primary: draft.primary,
        background: draft.background,
        surface: draft.surface,
      }

      const themeJson: ThemeJson = {
        ...existingTheme,
        direction: existingTheme.direction ?? 'rtl',
        locale: existingTheme.locale ?? 'ar',
        font_family: draft.fontFamily,
        border_radius: draft.radius,
        radius: draft.radius,
        primary: draft.primary,
        secondary: draft.secondary,
        accent: draft.accent,
        background: draft.background,
        surface: draft.surface,
        contact_phone: draft.contactPhone.trim() || undefined,
        contact_whatsapp: draft.contactWhatsapp.trim() || undefined,
        contact_address: draft.contactAddress.trim() || undefined,
        colors: {
          ...existingColors,
          primary: draft.primary,
          secondary: draft.secondary,
          accent: draft.accent,
          background: draft.background,
          surface: draft.surface,
        },
      }

      const navigationJson: NavigationJson = {
        ...(config?.navigation_json ?? {}),
        type: 'bottom_tabs',
        initial_route:
          draft.initialRoute.trim() || draft.tabs[0]?.route_key || 'home',
        tabs: draft.tabs.map((t) => ({
          route_key: t.route_key.trim().toLowerCase(),
          label: t.label.trim(),
          icon: t.icon.trim() || 'home_rounded',
        })),
      }

      const featureFlags: FeatureFlags = {
        ...(config?.feature_flags ?? {}),
        enable_forms: draft.enableForms,
        enable_search: draft.enableSearch,
        maintenance_mode: draft.maintenanceMode,
        ...(draft.maintenanceMessage.trim()
          ? { maintenance_message: draft.maintenanceMessage.trim() }
          : {}),
      }

      await onSave({
        appTitle: draft.appTitle.trim() || tenant.name,
        logoUrl: draft.logoUrl.trim() || null,
        themeJson,
        navigationJson,
        featureFlags,
        currentVersion: config?.version ?? 1,
      })
    } finally {
      setSaving(false)
    }
  }

  function updateTab(index: number, patch: Partial<NavigationTab>) {
    setDraft((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    }))
  }

  function moveTab(index: number, direction: -1 | 1) {
    setDraft((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.tabs.length) return prev
      const next = [...prev.tabs]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return { ...prev, tabs: next }
    })
  }

  function removeTab(index: number) {
    setDraft((prev) => ({
      ...prev,
      tabs: prev.tabs.filter((_, i) => i !== index),
    }))
  }

  function addTab() {
    const unusedScreen = screens.find(
      (s) => !draft.tabs.some((t) => t.route_key === s.route_key),
    )
    setDraft((prev) => ({
      ...prev,
      tabs: [
        ...prev.tabs,
        {
          route_key: unusedScreen?.route_key ?? screens[0]?.route_key ?? 'home',
          label: unusedScreen?.title ?? 'تبويب جديد',
          icon: 'dashboard_rounded',
        },
      ],
    }))
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 animate-pulse">
        <div className="h-8 w-56 rounded bg-zinc-200" />
        <div className="h-64 rounded-lg border border-zinc-200 bg-white" />
        <div className="h-48 rounded-lg border border-zinc-200 bg-white" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
              الهوية والتنقل والإعدادات
            </h1>
            <span className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-zinc-600">
              v{config?.version ?? 1}
            </span>
            {isDirty && (
              <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                تغييرات غير محفوظة
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            أي حفظ هنا يرفع رقم الإصدار ويرسل تحديثاً فورياً عبر Realtime لتطبيق Flutter.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={() => setDraft(baseline)}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>تراجع</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isDirty}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#115E59] disabled:opacity-45 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
            ) : (
              <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span>حفظ وتحديث التطبيق</span>
          </button>
        </div>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white divide-y divide-zinc-100">
        {/* Identity & Logo */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-5">
          <div className="md:col-span-4">
            <h2 className="text-sm font-semibold text-zinc-950">الهوية والشعار</h2>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              اسم التطبيق الظاهر في الشريط العلوي ورفع الشعار مباشرة إلى مكتبة الوسائط.
            </p>
          </div>
          <div className="md:col-span-8 space-y-4">
            <div>
              <label
                htmlFor="cfg-app-title"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                اسم التطبيق
              </label>
              <input
                id="cfg-app-title"
                type="text"
                value={draft.appTitle}
                onChange={(e) => setDraft({ ...draft, appTitle: e.target.value })}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
              />
            </div>

            <ImageUploader
              tenantId={tenant.id}
              label="شعار التطبيق (رفع أو رابط HTTPS)"
              value={draft.logoUrl}
              onChange={(url) => setDraft({ ...draft, logoUrl: url })}
            />
          </div>
        </div>

        {/* Colors, Font & Radius */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-5">
          <div className="md:col-span-4">
            <h2 className="text-sm font-semibold text-zinc-950">الألوان والخط والحواف</h2>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              الهوية البصرية الكاملة لتطبيق الجوال.
            </p>
          </div>
          <div className="md:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <ColorField label="الأساسي (primary)" value={draft.primary} onChange={(v) => setDraft({ ...draft, primary: v })} />
              <ColorField label="الثانوي (secondary)" value={draft.secondary} onChange={(v) => setDraft({ ...draft, secondary: v })} />
              <ColorField label="التمييز (accent)" value={draft.accent} onChange={(v) => setDraft({ ...draft, accent: v })} />
              <ColorField label="الخلفية (background)" value={draft.background} onChange={(v) => setDraft({ ...draft, background: v })} />
              <ColorField label="الأسطح (surface)" value={draft.surface} onChange={(v) => setDraft({ ...draft, surface: v })} />
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  الخط (font_family)
                </label>
                <select
                  value={draft.fontFamily}
                  onChange={(e) => setDraft({ ...draft, fontFamily: e.target.value })}
                  className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus-visible:outline-none focus-visible:border-teal-700"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="cfg-radius" className="text-xs font-medium text-zinc-700">
                  استدارة الحواف (border_radius)
                </label>
                <span className="font-mono text-xs tabular-nums text-zinc-600">
                  {draft.radius}px
                </span>
              </div>
              <input
                id="cfg-radius"
                type="range"
                min={0}
                max={20}
                step={1}
                value={draft.radius}
                onChange={(e) => setDraft({ ...draft, radius: Number(e.target.value) })}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Basic Contact Info */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-5">
          <div className="md:col-span-4">
            <h2 className="text-sm font-semibold text-zinc-950">معلومات التواصل الأساسية</h2>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              تُحفظ ضمن إعدادات الجهة للرجوع إليها واستخدامها في التطبيق.
            </p>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                رقم الهاتف
              </label>
              <input
                type="text"
                dir="ltr"
                value={draft.contactPhone}
                onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
                placeholder="+967770000000"
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-mono text-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                رقم واتساب
              </label>
              <input
                type="text"
                dir="ltr"
                value={draft.contactWhatsapp}
                onChange={(e) => setDraft({ ...draft, contactWhatsapp: e.target.value })}
                placeholder="+967770000000"
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-mono text-zinc-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                العنوان
              </label>
              <input
                type="text"
                value={draft.contactAddress}
                onChange={(e) => setDraft({ ...draft, contactAddress: e.target.value })}
                placeholder="المدينة، الشارع، المبنى"
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
              />
            </div>
          </div>
        </div>

        {/* Bottom Navigation Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-5">
          <div className="md:col-span-4">
            <h2 className="text-sm font-semibold text-zinc-950">شريط التنقل السفلي</h2>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              إضافة وترتيب التبويبات السفلية وربط كل تبويب بشاشة موجودة.
            </p>
          </div>
          <div className="md:col-span-8 space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div className="flex-1 max-w-xs">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  الشاشة الافتراضية (Home)
                </label>
                {screens.length > 0 ? (
                  <select
                    value={draft.initialRoute}
                    onChange={(e) => setDraft({ ...draft, initialRoute: e.target.value })}
                    className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                  >
                    {screens.map((s) => (
                      <option key={s.id} value={s.route_key}>
                        {s.title} (/{s.route_key})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.initialRoute}
                    onChange={(e) =>
                      setDraft({ ...draft, initialRoute: e.target.value.toLowerCase() })
                    }
                    className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-mono text-zinc-900"
                  />
                )}
              </div>
              <button
                type="button"
                onClick={addTab}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>إضافة تبويب</span>
              </button>
            </div>

            {draft.tabs.length === 0 ? (
              <div className="rounded-md border border-dashed border-zinc-200 p-4 text-center text-xs text-zinc-500">
                لا توجد تبويبات محددة بعد.
              </div>
            ) : (
              <div className="space-y-2">
                {draft.tabs.map((tab, idx) => (
                  <div
                    key={`${idx}_${tab.route_key}`}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-md border border-zinc-200 bg-zinc-50/50 p-2.5"
                  >
                    <div className="sm:col-span-4">
                      {screens.length > 0 ? (
                        <select
                          value={tab.route_key}
                          onChange={(e) => updateTab(idx, { route_key: e.target.value })}
                          className="w-full rounded border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900"
                        >
                          {!screens.some((s) => s.route_key === tab.route_key) && (
                            <option value={tab.route_key}>/{tab.route_key}</option>
                          )}
                          {screens.map((s) => (
                            <option key={s.id} value={s.route_key}>
                              {s.title} (/{s.route_key})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          dir="ltr"
                          value={tab.route_key}
                          onChange={(e) =>
                            updateTab(idx, { route_key: e.target.value.toLowerCase() })
                          }
                          className="w-full rounded border border-zinc-200 bg-white px-2 py-1.5 text-xs font-mono text-zinc-900"
                        />
                      )}
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={tab.label}
                        onChange={(e) => updateTab(idx, { label: e.target.value })}
                        placeholder="عنوان التبويب"
                        className="w-full rounded border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={tab.icon}
                        onChange={(e) => updateTab(idx, { icon: e.target.value })}
                        className="w-full rounded border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-800"
                      >
                        {ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => moveTab(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveTab(idx, 1)}
                        disabled={idx === draft.tabs.length - 1}
                        className="rounded p-1 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTab(idx)}
                        className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Feature Flags */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-5">
          <div className="md:col-span-4">
            <h2 className="text-sm font-semibold text-zinc-950">أعلام الميزات</h2>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              تفعيل أو إيقاف الميزات ووضع الصيانة عن بُعد.
            </p>
          </div>
          <div className="md:col-span-8 space-y-3">
            <ToggleRow
              label="تفعيل النماذج"
              code="enable_forms"
              description="السماح باستقبال بيانات النماذج في صندوق الطلبات."
              checked={draft.enableForms}
              onChange={(v) => setDraft({ ...draft, enableForms: v })}
            />
            <ToggleRow
              label="تفعيل البحث"
              code="enable_search"
              description="إظهار البحث في القوائم القابلة للبحث."
              checked={draft.enableSearch}
              onChange={(v) => setDraft({ ...draft, enableSearch: v })}
            />
            <ToggleRow
              label="وضع الصيانة"
              code="maintenance_mode"
              description="إظهار شاشة الصيانة فوراً لمستخدمي التطبيق."
              checked={draft.maintenanceMode}
              danger
              onChange={(v) => setDraft({ ...draft, maintenanceMode: v })}
            />
            {draft.maintenanceMode && (
              <input
                type="text"
                value={draft.maintenanceMessage}
                onChange={(e) =>
                  setDraft({ ...draft, maintenanceMessage: e.target.value })
                }
                placeholder="رسالة وضع الصيانة (اختياري)"
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950"
              />
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (next: string) => void
}) {
  const safeHex = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#0F766E'
  return (
    <div>
      <label className="block text-xs font-medium text-zinc-700 mb-1.5">
        {label}
      </label>
      <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-2 py-1.5">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-6 w-6 shrink-0 cursor-pointer rounded border border-zinc-200 bg-transparent p-0"
        />
        <input
          type="text"
          dir="ltr"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 text-xs font-mono text-zinc-900 focus:outline-none"
        />
      </div>
    </div>
  )
}

function ToggleRow({
  label,
  code,
  description,
  checked,
  danger,
  onChange,
}: {
  label: string
  code: string
  description: string
  checked: boolean
  danger?: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-zinc-200 bg-zinc-50/40 px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-zinc-900">{label}</span>
          <code className="text-[11px] font-mono text-zinc-500">{code}</code>
        </div>
        <p className="text-[11px] text-zinc-500 mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          checked ? (danger ? 'bg-red-600' : 'bg-[#0F766E]') : 'bg-zinc-300'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
            checked ? '-translate-x-4.5' : '-translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}
