import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  Copy,
  ExternalLink,
  Smartphone,
  Terminal,
  AlertCircle,
} from 'lucide-react'

interface WhiteLabelExportSectionProps {
  tenantSlug: string
  defaultAppName: string
  defaultIconUrl: string
  defaultSplashColor: string
}

const ANDROID_APP_ID_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/
const WORKFLOW_URL =
  'https://github.com/engAseelAli0/qalib-engine/actions/workflows/build-apk.yml'

function suggestApplicationId(slug: string): string {
  const clean = slug
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^[0-9]+/, '')
  return `com.qalib.${clean || 'clientapp'}`
}

function shellEscape(val: string): string {
  return `'${val.replace(/'/g, `'\\''`)}'`
}

export function WhiteLabelExportSection({
  tenantSlug,
  defaultAppName,
  defaultIconUrl,
  defaultSplashColor,
}: WhiteLabelExportSectionProps) {
  const [appName, setAppName] = useState(defaultAppName)
  const [applicationId, setApplicationId] = useState(() =>
    suggestApplicationId(tenantSlug),
  )
  const [iconUrl, setIconUrl] = useState(defaultIconUrl)
  const [splashColor, setSplashColor] = useState(defaultSplashColor)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    setAppName(defaultAppName)
    setApplicationId(suggestApplicationId(tenantSlug))
    setIconUrl(defaultIconUrl)
    setSplashColor(defaultSplashColor)
  }, [tenantSlug, defaultAppName, defaultIconUrl, defaultSplashColor])

  const appIdValid =
    applicationId.trim() === '' || ANDROID_APP_ID_RE.test(applicationId.trim())
  const splashValid =
    splashColor.trim() === '' || HEX_COLOR_RE.test(splashColor.trim())
  const iconValid =
    iconUrl.trim() === '' || /^https:\/\//i.test(iconUrl.trim())

  const isValid = appIdValid && splashValid && iconValid

  const ghCommand = useMemo(() => {
    const parts = [
      'gh workflow run build-apk.yml -R engAseelAli0/qalib-engine',
      `-f tenant_slug=${shellEscape(tenantSlug)}`,
    ]
    if (appName.trim()) {
      parts.push(`-f app_name=${shellEscape(appName.trim())}`)
    }
    if (applicationId.trim()) {
      parts.push(`-f application_id=${shellEscape(applicationId.trim())}`)
    }
    if (iconUrl.trim()) {
      parts.push(`-f icon_url=${shellEscape(iconUrl.trim())}`)
    }
    if (splashColor.trim()) {
      parts.push(`-f splash_color=${shellEscape(splashColor.trim())}`)
    }
    return parts.join(' \\\n  ')
  }, [tenantSlug, appName, applicationId, iconUrl, splashColor])

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev))
      }, 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  const safeColor = HEX_COLOR_RE.test(splashColor) ? splashColor : '#0F766E'

  return (
    <section className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-5">
        <div className="md:col-span-4 space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700">
              <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} />
            </div>
            <h2 className="text-sm font-semibold text-zinc-950">
              تصدير APK مستقل (White-Label)
            </h2>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed">
            ابنِ نسخة Android مستقلة بالكامل لهذا التطبيق (اسم خاص، معرّف حزمة فريد،
            أيقونة وشاشة بداية مخصصة، ودخول مباشر بدون شاشة اختيار التطبيقات).
          </p>
          <div className="rounded-md border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-[11px] text-zinc-600 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">معرّف العميل:</span>
              <code dir="ltr" className="font-mono font-medium text-zinc-900">
                {tenantSlug}
              </code>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">اسم ملف الـ Artifact:</span>
              <code dir="ltr" className="font-mono text-[10px] text-teal-800">
                qalib-{tenantSlug}-arm64-apk
              </code>
            </div>
          </div>
        </div>

        <div className="md:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                اسم التطبيق على الهاتف (<code className="font-mono text-[11px]">app_name</code>)
              </label>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="مثال: عيادة النور"
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/20 focus-visible:border-teal-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                معرّف الحزمة (<code className="font-mono text-[11px]">application_id</code>)
              </label>
              <input
                type="text"
                dir="ltr"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value.toLowerCase())}
                placeholder="com.qalib.clinicnoor"
                className={`w-full rounded-md border px-3 py-2 text-xs font-mono text-zinc-950 focus-visible:outline-none focus-visible:ring-2 ${
                  appIdValid
                    ? 'border-zinc-200 bg-white focus-visible:ring-teal-700/20 focus-visible:border-teal-700'
                    : 'border-red-300 bg-red-50/40 focus-visible:ring-red-500/20'
                }`}
              />
              {!appIdValid && (
                <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>صيغة غير صالحة. مثال صحيح: com.qalib.clinicnoor</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                رابط الأيقونة (<code className="font-mono text-[11px]">icon_url</code>)
              </label>
              <input
                type="url"
                dir="ltr"
                value={iconUrl}
                onChange={(e) => setIconUrl(e.target.value)}
                placeholder="https://.../logo.png"
                className={`w-full rounded-md border px-3 py-2 text-xs font-mono text-zinc-950 focus-visible:outline-none focus-visible:ring-2 ${
                  iconValid
                    ? 'border-zinc-200 bg-white focus-visible:ring-teal-700/20 focus-visible:border-teal-700'
                    : 'border-red-300 bg-red-50/40 focus-visible:ring-red-500/20'
                }`}
              />
              {!iconValid && (
                <p className="mt-1 text-[11px] text-red-600">
                  يجب أن يبدأ رابط الأيقونة بـ https://
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                لون شاشة البداية (<code className="font-mono text-[11px]">splash_color</code>)
              </label>
              <div
                className={`flex items-center gap-2 rounded-md border px-2 py-1.5 ${
                  splashValid ? 'border-zinc-200 bg-white' : 'border-red-300 bg-red-50/40'
                }`}
              >
                <input
                  type="color"
                  value={safeColor}
                  onChange={(e) => setSplashColor(e.target.value.toUpperCase())}
                  className="h-6 w-6 shrink-0 cursor-pointer rounded border border-zinc-200 bg-transparent p-0"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={splashColor}
                  onChange={(e) => setSplashColor(e.target.value)}
                  placeholder="#0F766E"
                  className="w-full min-w-0 text-xs font-mono text-zinc-950 focus:outline-none bg-transparent"
                />
              </div>
            </div>
          </div>

          {/* Ready-to-run GitHub CLI command */}
          <div className="rounded-md border border-zinc-200 bg-zinc-950 text-zinc-100 overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <Terminal className="h-3.5 w-3.5" />
                <span>أمر تشغيل البناء عبر GitHub CLI</span>
              </div>
              <button
                type="button"
                disabled={!isValid}
                onClick={() => copyText('cmd', ghCommand)}
                className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                {copiedKey === 'cmd' ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>نسخ الأمر</span>
                  </>
                )}
              </button>
            </div>
            <pre
              dir="ltr"
              className="overflow-x-auto p-3 text-[11px] font-mono leading-relaxed text-zinc-200"
            >
              {ghCommand}
            </pre>
          </div>

          {/* Direct GitHub Actions Run Workflow link */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-zinc-500">
              أو افتح صفحة <span className="font-medium text-zinc-700">Run workflow</span> في
              GitHub Actions وأدخل نفس القيم أعلاه.
            </p>
            <a
              href={WORKFLOW_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors"
            >
              <span>فتح GitHub Actions</span>
              <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
