import { useState } from 'react'
import {
  X,
  Loader2,
  Check,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  GraduationCap,
  ShoppingBag,
  UtensilsCrossed,
  File,
} from 'lucide-react'
import { APP_TEMPLATES, getAppTemplate } from '../lib/appTemplates'
import { FONT_OPTIONS, slugifyArabicOrLatin } from '../lib/sduiTemplates'
import type { AppTemplateId } from '../types/sdui'

interface NewAppWizardModalProps {
  open: boolean
  onClose: () => void
  onCreate: (params: {
    slug: string
    name: string
    description?: string
    logoUrl?: string | null
    primaryColor: string
    secondaryColor: string
    accentColor: string
    backgroundColor: string
    surfaceColor: string
    fontFamily: string
    templateId: AppTemplateId
  }) => Promise<void>
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const TEMPLATE_ICONS: Record<AppTemplateId, typeof File> = {
  clinic: Stethoscope,
  institute: GraduationCap,
  store: ShoppingBag,
  restaurant: UtensilsCrossed,
  blank: File,
}

export function NewAppWizardModal({
  open,
  onClose,
  onCreate,
}: NewAppWizardModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [description, setDescription] = useState('')
  const [logoUrl, setLogoUrl] = useState('')

  const [primaryColor, setPrimaryColor] = useState('#0F766E')
  const [secondaryColor, setSecondaryColor] = useState('#14B8A6')
  const [accentColor, setAccentColor] = useState('#D97706')
  const [backgroundColor, setBackgroundColor] = useState('#FAFAFA')
  const [surfaceColor, setSurfaceColor] = useState('#FFFFFF')
  const [fontFamily, setFontFamily] = useState('IBM Plex Sans Arabic')

  const [templateId, setTemplateId] = useState<AppTemplateId>('clinic')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  function resetAndClose() {
    setStep(1)
    setName('')
    setSlug('')
    setSlugTouched(false)
    setDescription('')
    setLogoUrl('')
    setError(null)
    onClose()
  }

  function handleNameChange(value: string) {
    setName(value)
    if (!slugTouched) {
      const auto = slugifyArabicOrLatin(value)
      if (auto) setSlug(auto)
    }
  }

  function handleTemplatePick(id: AppTemplateId) {
    setTemplateId(id)
    const tpl = getAppTemplate(id)
    setPrimaryColor(tpl.defaultPrimary)
    setSecondaryColor(tpl.defaultSecondary)
    setAccentColor(tpl.defaultAccent)
  }

  function goNext() {
    setError(null)
    if (step === 1) {
      if (name.trim().length < 2) {
        setError('يرجى إدخال اسم التطبيق (حرفين على الأقل).')
        return
      }
      const cleanSlug = slug.trim().toLowerCase()
      if (!SLUG_REGEX.test(cleanSlug)) {
        setError('المعرّف (slug) يجب أن يحتوي فقط على أحرف إنجليزية صغيرة وأرقام وشرطة (-).')
        return
      }
      setStep(2)
      return
    }
    if (step === 2) {
      setStep(3)
    }
  }

  async function handleFinish() {
    setError(null)
    setSubmitting(true)
    try {
      await onCreate({
        slug: slug.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim() || undefined,
        logoUrl: logoUrl.trim() || null,
        primaryColor,
        secondaryColor,
        accentColor,
        backgroundColor,
        surfaceColor,
        fontFamily,
        templateId,
      })
      resetAndClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء التطبيق الجديد.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
    >
      <div className="w-full max-w-xl rounded-lg border border-zinc-200 bg-white overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
          <div>
            <h2 id="wizard-title" className="text-sm font-semibold text-zinc-950">
              معالج إنشاء تطبيق جديد
            </h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              الخطوة {step} من 3 —{' '}
              {step === 1
                ? 'البيانات الأساسية'
                : step === 2
                  ? 'الألوان والخط'
                  : 'اختيار القالب الجاهز'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="إغلاق"
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Stepper progress bar */}
        <div className="grid grid-cols-3 border-b border-zinc-100 bg-zinc-50/70 text-[11px]">
          {[
            { num: 1, label: '1. البيانات الأساسية' },
            { num: 2, label: '2. الهوية والخط' },
            { num: 3, label: '3. القالب الجاهز' },
          ].map((s) => (
            <div
              key={s.num}
              className={`px-3 py-2 text-center font-medium border-b-2 transition-colors ${
                step === s.num
                  ? 'border-[#0F766E] text-zinc-950 bg-white'
                  : step > s.num
                    ? 'border-teal-700/30 text-teal-800'
                    : 'border-transparent text-zinc-400'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 max-h-[68vh] overflow-y-auto space-y-4">
          {step === 1 && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  اسم التطبيق / المؤسسة *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="مثال: عيادة الشفاء التخصصية"
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  المعرّف الفريد (Slug) *
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                  }}
                  placeholder="shifa-clinic"
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-mono text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
                />
                <p className="mt-1 text-[11px] text-zinc-500">
                  أحرف إنجليزية صغيرة وأرقام وشرطة (-) فقط — يُستخدم لفتح التطبيق من الجوال.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  وصف مختصر (اختياري)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="نبذة قصيرة عن النشاط"
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  رابط الشعار HTTPS (اختياري — يمكنك رفعه لاحقاً من الإعدادات)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-mono text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <MiniColorInput label="اللون الأساسي" value={primaryColor} onChange={setPrimaryColor} />
                <MiniColorInput label="اللون الثانوي" value={secondaryColor} onChange={setSecondaryColor} />
                <MiniColorInput label="لون التمييز" value={accentColor} onChange={setAccentColor} />
                <MiniColorInput label="لون الخلفية" value={backgroundColor} onChange={setBackgroundColor} />
                <MiniColorInput label="لون الأسطح" value={surfaceColor} onChange={setSurfaceColor} />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  الخط العربي
                </label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-none focus-visible:border-teal-700"
                >
                  {FONT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {step === 3 && (
            <div className="space-y-2.5">
              <p className="text-xs text-zinc-500">
                اختر قالباً جاهزاً ليتم إنشاء الشاشات والمكونات وشريط التنقل السفلي تلقائياً (يمكنك تعديل كل شيء لاحقاً).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {APP_TEMPLATES.map((tpl) => {
                  const Icon = TEMPLATE_ICONS[tpl.id]
                  const selected = templateId === tpl.id
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleTemplatePick(tpl.id)}
                      className={`text-start rounded-lg border p-3.5 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0F766E] bg-teal-50/50'
                          : 'border-zinc-200 bg-white hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <div
                            className="h-7 w-7 rounded-md flex items-center justify-center"
                            style={{
                              backgroundColor: `${tpl.defaultPrimary}18`,
                              color: tpl.defaultPrimary,
                            }}
                          >
                            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </div>
                          <span className="text-xs font-semibold text-zinc-950">
                            {tpl.name}
                          </span>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 text-[#0F766E]" strokeWidth={2} />
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-relaxed">
                        {tpl.subtitle}
                      </p>
                      <p className="text-[10px] font-mono text-zinc-400 mt-1.5">
                        {tpl.screens.length} شاشات · {tpl.tabs.length} تبويبات
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50/50 px-5 py-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError(null)
                setStep((s) => (s === 3 ? 2 : 1))
              }}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
              <span>السابق</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              إلغاء
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1 rounded-md bg-[#0F766E] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#115E59] cursor-pointer"
            >
              <span>التالي</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#115E59] disabled:opacity-50 cursor-pointer"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>إنشاء التطبيق وتجهيز الشاشات</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function MiniColorInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  const safeHex = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#0F766E'
  return (
    <div>
      <label className="block text-[11px] font-medium text-zinc-600 mb-1">
        {label}
      </label>
      <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-2 py-1.5">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-5 w-5 shrink-0 cursor-pointer rounded border border-zinc-200 bg-transparent p-0"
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
