import {
  Home,
  LayoutGrid,
  Calendar,
  GraduationCap,
  Stethoscope,
  Info,
  User,
  Clock,
  ShieldCheck,
  Smartphone,
  Code2,
  Brain,
  Award,
  Rocket,
  Globe,
  Phone,
  ArrowLeft,
  ChevronLeft,
  AlertTriangle,
} from 'lucide-react'
import { normalizeTheme } from '../../lib/sduiTemplates'
import type {
  SduiBlock,
  SduiScreenPayload,
  TenantConfig,
} from '../../types/sdui'

interface MobilePreviewFrameProps {
  config: TenantConfig | null
  screenTitle: string
  routeKey: string
  payload: SduiScreenPayload
}

function PreviewIcon({
  name,
  className = 'h-4 w-4',
}: {
  name?: string
  className?: string
}) {
  const key = (name ?? '').toLowerCase()
  const props = { className, strokeWidth: 1.75 }
  if (key.includes('home')) return <Home {...props} />
  if (key.includes('dashboard')) return <LayoutGrid {...props} />
  if (key.includes('calendar') || key.includes('event')) return <Calendar {...props} />
  if (key.includes('school')) return <GraduationCap {...props} />
  if (key.includes('medical') || key.includes('child') || key.includes('biotech'))
    return <Stethoscope {...props} />
  if (key.includes('schedule')) return <Clock {...props} />
  if (key.includes('person') || key.includes('reg')) return <User {...props} />
  if (key.includes('verified') || key.includes('security')) return <ShieldCheck {...props} />
  if (key.includes('phone_android')) return <Smartphone {...props} />
  if (key.includes('code')) return <Code2 {...props} />
  if (key.includes('psychology')) return <Brain {...props} />
  if (key.includes('premium')) return <Award {...props} />
  if (key.includes('rocket')) return <Rocket {...props} />
  if (key.includes('web')) return <Globe {...props} />
  if (key.includes('call') || key.includes('phone')) return <Phone {...props} />
  if (key.includes('arrow')) return <ArrowLeft {...props} />
  return <Info {...props} />
}

export function MobilePreviewFrame({
  config,
  screenTitle,
  routeKey,
  payload,
}: MobilePreviewFrameProps) {
  const theme = normalizeTheme(config?.theme_json)
  const tabs = config?.navigation_json?.tabs ?? []
  const appTitle = config?.app_title || 'معاينة التطبيق'
  const padding = payload.screen_padding ?? 16

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center justify-between w-full max-w-[336px] mb-2 px-1">
        <span className="text-[11px] font-medium text-zinc-500">
          معاينة مباشرة (Draft)
        </span>
        <span dir="ltr" className="text-[11px] font-mono text-zinc-400">
          /{routeKey || 'home'}
        </span>
      </div>

      {/* Minimal utilitarian device bezel */}
      <div
        dir={theme.direction}
        className="w-full max-w-[336px] rounded-[26px] border border-zinc-300 bg-zinc-900 p-2 shadow-sm"
      >
        <div
          className="flex flex-col h-[590px] rounded-[20px] overflow-hidden border border-zinc-800/40"
          style={{ backgroundColor: theme.background, color: theme.textPrimary }}
        >
          {/* Compact AppBar */}
          <div
            className="flex items-center justify-between px-3.5 py-2.5 border-b shrink-0"
            style={{
              backgroundColor: theme.surface,
              borderColor: 'rgba(15, 23, 42, 0.08)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-7 w-7 rounded-md shrink-0 flex items-center justify-center text-xs font-bold overflow-hidden"
                style={{
                  backgroundColor: `${theme.primary}18`,
                  color: theme.primary,
                }}
              >
                {config?.logo_url ? (
                  <img
                    src={config.logo_url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  appTitle.charAt(0)
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold leading-tight">
                  {appTitle}
                </p>
                {screenTitle && (
                  <p
                    className="truncate text-[10px] leading-tight mt-0.5"
                    style={{ color: theme.textSecondary }}
                  >
                    {screenTitle}
                  </p>
                )}
              </div>
            </div>
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: theme.primary }}
              title="Realtime"
            />
          </div>

          {/* Scrollable SDUI body */}
          <div
            className="flex-1 overflow-y-auto"
            style={{ padding: `${Math.min(24, Math.max(8, padding))}px` }}
          >
            {payload.blocks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <p className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                  الشاشة فارغة حالياً
                </p>
                <p className="text-[11px] mt-1 opacity-75" style={{ color: theme.textSecondary }}>
                  أضف بلوكات من المحرر لمشاهدتها هنا مباشرة.
                </p>
              </div>
            ) : (
              payload.blocks.map((block, idx) => (
                <PreviewBlock
                  key={`${block.id}_${idx}`}
                  block={block}
                  theme={theme}
                />
              ))
            )}
          </div>

          {/* Bottom Navigation Bar */}
          {tabs.length >= 2 && (
            <div
              className="grid shrink-0 border-t px-2 py-1.5"
              style={{
                gridTemplateColumns: `repeat(${Math.min(tabs.length, 5)}, minmax(0, 1fr))`,
                backgroundColor: theme.surface,
                borderColor: 'rgba(15, 23, 42, 0.08)',
              }}
            >
              {tabs.slice(0, 5).map((tab, i) => {
                const active = tab.route_key === routeKey
                return (
                  <div
                    key={`${tab.route_key}_${i}`}
                    className="flex flex-col items-center justify-center py-1 gap-0.5"
                    style={{ color: active ? theme.primary : theme.textSecondary }}
                  >
                    <PreviewIcon name={tab.icon} className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-medium truncate max-w-full">
                      {tab.label || tab.route_key}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function PreviewBlock({
  block,
  theme,
}: {
  block: SduiBlock
  theme: ReturnType<typeof normalizeTheme>
}) {
  const props = block.props ?? {}
  const r = `${Math.min(20, theme.radius)}px`

  switch (block.type) {
    case 'spacer': {
      const h = Number(props.height ?? 16)
      return <div style={{ height: `${Math.max(4, Math.min(80, h))}px` }} />
    }

    case 'hero_banner': {
      const bg = String(props.background_color || theme.primary)
      const fg = String(props.text_color || '#FFFFFF')
      return (
        <div
          className="p-4 overflow-hidden relative"
          style={{ backgroundColor: bg, color: fg, borderRadius: r }}
        >
          {Boolean(props.badge) && (
            <span
              className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mb-2"
              style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
            >
              {String(props.badge)}
            </span>
          )}
          <h3 className="text-sm font-bold leading-snug">
            {String(props.title || 'عنوان البانر')}
          </h3>
          {Boolean(props.subtitle) && (
            <p className="text-[11px] mt-1 opacity-90 leading-relaxed">
              {String(props.subtitle)}
            </p>
          )}
          {Boolean(props.cta_label) && (
            <div className="mt-3">
              <span
                className="inline-block px-3 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: fg,
                  color: bg,
                  borderRadius: `${Math.max(4, theme.radius * 0.6)}px`,
                }}
              >
                {String(props.cta_label)}
              </span>
            </div>
          )}
        </div>
      )
    }

    case 'grid_actions': {
      const columns = Math.max(1, Math.min(3, Number(props.columns ?? 2)))
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      return (
        <div>
          {Boolean(props.title) && (
            <p className="text-xs font-bold mb-2">{String(props.title)}</p>
          )}
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {items.map((item, idx) => {
              const color = String(item.color || theme.primary)
              return (
                <div
                  key={idx}
                  className="p-2.5 border"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: 'rgba(15, 23, 42, 0.08)',
                    borderRadius: r,
                  }}
                >
                  <div
                    className="h-7 w-7 flex items-center justify-center mb-2"
                    style={{
                      backgroundColor: `${color}1A`,
                      color,
                      borderRadius: `${Math.max(4, theme.radius * 0.55)}px`,
                    }}
                  >
                    <PreviewIcon name={String(item.icon ?? '')} className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-[11px] font-semibold truncate">
                    {String(item.title || 'عنصر')}
                  </p>
                  {Boolean(item.subtitle) && (
                    <p
                      className="text-[10px] truncate mt-0.5"
                      style={{ color: theme.textSecondary }}
                    >
                      {String(item.subtitle)}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    case 'info_card': {
      const tinted = String(props.variant ?? 'tinted') === 'tinted'
      return (
        <div
          className="p-3 border flex items-start gap-2.5"
          style={{
            backgroundColor: tinted ? `${theme.primary}12` : theme.surface,
            borderColor: tinted ? `${theme.primary}35` : 'rgba(15, 23, 42, 0.1)',
            borderRadius: r,
          }}
        >
          <div
            className="h-8 w-8 shrink-0 flex items-center justify-center"
            style={{
              backgroundColor: `${theme.primary}1D`,
              color: theme.primary,
              borderRadius: `${Math.max(4, theme.radius * 0.55)}px`,
            }}
          >
            <PreviewIcon name={String(props.icon ?? 'info')} className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold truncate">
                {String(props.title || 'بطاقة معلومات')}
              </p>
              {Boolean(props.badge) && (
                <span
                  className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full text-white shrink-0"
                  style={{ backgroundColor: theme.primary }}
                >
                  {String(props.badge)}
                </span>
              )}
            </div>
            {Boolean(props.description) && (
              <p
                className="text-[11px] mt-1 whitespace-pre-line leading-relaxed"
                style={{ color: theme.textSecondary }}
              >
                {String(props.description)}
              </p>
            )}
          </div>
        </div>
      )
    }

    case 'list_items': {
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      return (
        <div>
          {Boolean(props.title) && (
            <p className="text-xs font-bold mb-2">{String(props.title)}</p>
          )}
          <div
            className="border divide-y overflow-hidden"
            style={{
              backgroundColor: theme.surface,
              borderColor: 'rgba(15, 23, 42, 0.08)',
              borderRadius: r,
            }}
          >
            {items.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2.5 px-3 py-2.5"
                style={{ borderColor: 'rgba(15, 23, 42, 0.06)' }}
              >
                <div
                  className="h-7 w-7 rounded-full shrink-0 flex items-center justify-center"
                  style={{
                    backgroundColor: `${theme.primary}16`,
                    color: theme.primary,
                  }}
                >
                  <PreviewIcon name={String(item.icon ?? 'person')} className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold truncate">
                    {String(item.title || 'عنصر')}
                  </p>
                  {Boolean(item.subtitle) && (
                    <p
                      className="text-[10px] truncate"
                      style={{ color: theme.textSecondary }}
                    >
                      {String(item.subtitle)}
                    </p>
                  )}
                </div>
                {item.trailing ? (
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: `${theme.primary}14`,
                      color: theme.primary,
                    }}
                  >
                    {String(item.trailing)}
                  </span>
                ) : (
                  <ChevronLeft className="h-3.5 w-3.5 opacity-40 shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'dynamic_form': {
      const fields = Array.isArray(props.fields)
        ? (props.fields as Record<string, unknown>[])
        : []
      return (
        <div
          className="p-3 border space-y-2.5"
          style={{
            backgroundColor: theme.surface,
            borderColor: 'rgba(15, 23, 42, 0.08)',
            borderRadius: r,
          }}
        >
          {Boolean(props.title) && (
            <p className="text-xs font-bold">{String(props.title)}</p>
          )}
          {fields.map((field, idx) => (
            <div key={idx}>
              <p className="text-[10px] font-medium mb-1">
                {String(field.label || field.name || 'حقل')}
                {field.required ? ' *' : ''}
              </p>
              <div
                className="border px-2.5 py-1.5 text-[10px]"
                style={{
                  borderColor: 'rgba(15, 23, 42, 0.14)',
                  color: theme.textSecondary,
                  borderRadius: `${Math.max(4, theme.radius * 0.6)}px`,
                }}
              >
                {String(field.placeholder || field.type || 'text')}
              </div>
            </div>
          ))}
          <div
            className="w-full py-2 text-center text-[11px] font-semibold text-white"
            style={{
              backgroundColor: theme.primary,
              borderRadius: `${Math.max(4, theme.radius * 0.7)}px`,
            }}
          >
            {String(props.submit_label || 'إرسال')}
          </div>
        </div>
      )
    }

    case 'button': {
      const variant = String(props.variant ?? 'primary')
      const isSecondary = variant === 'secondary' || variant === 'outlined'
      return (
        <div
          className="py-2 px-3.5 text-center text-xs font-semibold border"
          style={{
            backgroundColor: isSecondary ? 'transparent' : theme.primary,
            color: isSecondary ? theme.primary : '#FFFFFF',
            borderColor: isSecondary ? `${theme.primary}80` : theme.primary,
            borderRadius: `${Math.max(4, theme.radius * 0.75)}px`,
          }}
        >
          {String(props.label || 'زر إجراء')}
        </div>
      )
    }

    default:
      return (
        <div className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-[11px] text-zinc-500 flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>بلوك غير معروف ({block.type})</span>
        </div>
      )
  }
}
