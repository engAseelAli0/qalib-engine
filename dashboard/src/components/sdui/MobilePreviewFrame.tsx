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
  Search,
  ShoppingBag,
  UtensilsCrossed,
  MapPin,
  MessageCircle,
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
  onSelectRoute?: (routeKey: string) => void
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
  if (key.includes('shopping')) return <ShoppingBag {...props} />
  if (key.includes('restaurant')) return <UtensilsCrossed {...props} />
  if (key.includes('location')) return <MapPin {...props} />
  if (key.includes('call') || key.includes('phone')) return <Phone {...props} />
  if (key.includes('arrow')) return <ArrowLeft {...props} />
  return <Info {...props} />
}

export function MobilePreviewFrame({
  config,
  screenTitle,
  routeKey,
  payload,
  onSelectRoute,
}: MobilePreviewFrameProps) {
  const theme = normalizeTheme(config?.theme_json)
  const tabs = config?.navigation_json?.tabs ?? []
  const appTitle = config?.app_title || 'معاينة التطبيق'
  const padding = payload.screen_padding ?? 16

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center justify-between w-full max-w-[336px] mb-2 px-1">
        <span className="text-[11px] font-medium text-zinc-500">
          معاينة الهاتف الحية
        </span>
        <span dir="ltr" className="text-[11px] font-mono text-zinc-400">
          /{routeKey || 'home'}
        </span>
      </div>

      <div
        dir={theme.direction}
        className="w-full max-w-[336px] rounded-[26px] border border-zinc-300 bg-zinc-900 p-2 shadow-sm"
      >
        <div
          className="flex flex-col h-[590px] rounded-[20px] overflow-hidden border border-zinc-800/40"
          style={{ backgroundColor: theme.background, color: theme.textPrimary }}
        >
          {/* AppBar */}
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
            />
          </div>

          {/* Body */}
          <div
            className="flex-1 overflow-y-auto space-y-2.5"
            style={{ padding: `${Math.min(24, Math.max(8, padding))}px` }}
          >
            {payload.blocks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <p className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                  الشاشة فارغة حالياً
                </p>
                <p className="text-[11px] mt-1 opacity-75" style={{ color: theme.textSecondary }}>
                  أضف مكونات من المحرر لمشاهدتها هنا مباشرة.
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

          {/* Interactive Bottom Navigation */}
          {tabs.length >= 2 && (
            <div
              className="grid shrink-0 border-t px-1.5 py-1.5"
              style={{
                gridTemplateColumns: `repeat(${Math.min(tabs.length, 5)}, minmax(0, 1fr))`,
                backgroundColor: theme.surface,
                borderColor: 'rgba(15, 23, 42, 0.08)',
              }}
            >
              {tabs.slice(0, 5).map((tab, i) => {
                const active = tab.route_key === routeKey
                return (
                  <button
                    key={`${tab.route_key}_${i}`}
                    type="button"
                    onClick={() => onSelectRoute?.(tab.route_key)}
                    className="flex flex-col items-center justify-center py-1 gap-0.5 cursor-pointer"
                    style={{ color: active ? theme.primary : theme.textSecondary }}
                  >
                    <PreviewIcon name={tab.icon} className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-medium truncate max-w-full">
                      {tab.label || tab.route_key}
                    </span>
                  </button>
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
  const r = `${Math.min(14, theme.radius)}px`

  switch (block.type) {
    case 'spacer': {
      const h = Number(props.height ?? 16)
      return <div style={{ height: `${Math.max(4, Math.min(64, h))}px` }} />
    }

    case 'divider': {
      const label = String(props.label ?? '').trim()
      return label ? (
        <div className="flex items-center gap-2 py-1">
          <div className="h-px flex-1 bg-zinc-200" />
          <span className="text-[10px] text-zinc-400">{label}</span>
          <div className="h-px flex-1 bg-zinc-200" />
        </div>
      ) : (
        <div className="h-px w-full bg-zinc-200 my-1" />
      )
    }

    case 'text_block': {
      const align = String(props.align ?? 'start')
      const size = String(props.size ?? 'md')
      const alignCls =
        align === 'center' ? 'text-center' : align === 'end' ? 'text-end' : 'text-start'
      const titleCls =
        size === 'lg' ? 'text-base' : size === 'sm' ? 'text-xs' : 'text-sm'
      return (
        <div className={alignCls}>
          {Boolean(props.title) && (
            <h4 className={`${titleCls} font-bold`}>{String(props.title)}</h4>
          )}
          {Boolean(props.body) && (
            <p
              className="text-[11px] mt-1 leading-relaxed whitespace-pre-line"
              style={{ color: theme.textSecondary }}
            >
              {String(props.body)}
            </p>
          )}
        </div>
      )
    }

    case 'hero_banner': {
      const bg = String(props.background_color || theme.primary)
      const fg = String(props.text_color || '#FFFFFF')
      const img = String(props.image_url || '').trim()
      return (
        <div
          className="p-4 overflow-hidden relative"
          style={{ backgroundColor: bg, color: fg, borderRadius: r }}
        >
          {img && (
            <>
              <img
                src={img}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-zinc-950/55" />
            </>
          )}
          <div className="relative">
            {Boolean(props.badge) && (
              <span
                className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded mb-2"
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
                  className="inline-block px-3 py-1 text-[11px] font-semibold rounded-md"
                  style={{ backgroundColor: fg, color: bg }}
                >
                  {String(props.cta_label)}
                </span>
              </div>
            )}
          </div>
        </div>
      )
    }

    case 'banner_slider': {
      const slides = Array.isArray(props.slides)
        ? (props.slides as Record<string, unknown>[])
        : []
      const first = slides[0]
      if (!first) return null
      const bg = String(first.background_color || theme.primary)
      const img = String(first.image_url || '').trim()
      return (
        <div className="space-y-1.5">
          <div
            className="h-36 p-4 relative overflow-hidden flex flex-col justify-end text-white"
            style={{ backgroundColor: bg, borderRadius: r }}
          >
            {img && (
              <>
                <img
                  src={img}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-zinc-950/50" />
              </>
            )}
            <div className="relative">
              <p className="text-xs font-bold">{String(first.title || 'شريحة')}</p>
              {Boolean(first.subtitle) && (
                <p className="text-[10px] opacity-90 mt-0.5">
                  {String(first.subtitle)}
                </p>
              )}
            </div>
          </div>
          {slides.length > 1 && (
            <div className="flex items-center justify-center gap-1">
              {slides.map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 rounded-full"
                  style={{
                    width: i === 0 ? 14 : 6,
                    backgroundColor: i === 0 ? theme.primary : '#D4D4D8',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )
    }

    case 'card_list': {
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      return (
        <div>
          {Boolean(props.title) && (
            <p className="text-xs font-bold mb-2">{String(props.title)}</p>
          )}
          <div className="space-y-2">
            {items.map((item, idx) => {
              const img = String(item.image_url || '').trim()
              return (
                <div
                  key={idx}
                  className="border overflow-hidden"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: 'rgba(15, 23, 42, 0.08)',
                    borderRadius: r,
                  }}
                >
                  {img && (
                    <img
                      src={img}
                      alt=""
                      className="h-24 w-full object-cover"
                    />
                  )}
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold truncate">
                        {String(item.title || 'بطاقة')}
                      </p>
                      {Boolean(item.price) && (
                        <span
                          className="text-[11px] font-bold shrink-0"
                          style={{ color: theme.primary }}
                        >
                          {String(item.price)}
                        </span>
                      )}
                    </div>
                    {Boolean(item.badge) && (
                      <span
                        className="inline-block mt-1 text-[9px] font-medium px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: `${theme.primary}14`,
                          color: theme.primary,
                        }}
                      >
                        {String(item.badge)}
                      </span>
                    )}
                    {Boolean(item.description) && (
                      <p
                        className="text-[10px] mt-1 leading-relaxed"
                        style={{ color: theme.textSecondary }}
                      >
                        {String(item.description)}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    case 'searchable_list': {
      const categories = Array.isArray(props.categories)
        ? (props.categories as string[])
        : []
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      return (
        <div className="space-y-2">
          {Boolean(props.title) && (
            <p className="text-xs font-bold">{String(props.title)}</p>
          )}
          <div
            className="flex items-center gap-2 border px-2.5 py-1.5 text-[10px]"
            style={{
              backgroundColor: theme.surface,
              borderColor: 'rgba(15, 23, 42, 0.12)',
              color: theme.textSecondary,
              borderRadius: r,
            }}
          >
            <Search className="h-3 w-3 shrink-0" />
            <span>{String(props.placeholder || 'بحث...')}</span>
          </div>
          {categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {categories.map((cat, i) => (
                <span
                  key={i}
                  className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-md border"
                  style={{
                    backgroundColor: i === 0 ? theme.primary : theme.surface,
                    color: i === 0 ? '#FFFFFF' : theme.textSecondary,
                    borderColor: i === 0 ? theme.primary : 'rgba(15,23,42,0.1)',
                  }}
                >
                  {cat}
                </span>
              ))}
            </div>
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
                className="flex items-center justify-between gap-2 px-3 py-2"
                style={{ borderColor: 'rgba(15, 23, 42, 0.06)' }}
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold truncate">
                    {String(item.title || '')}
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
                {Boolean(item.trailing) && (
                  <span
                    className="text-[10px] font-semibold shrink-0"
                    style={{ color: theme.primary }}
                  >
                    {String(item.trailing)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'action_buttons': {
      const buttons = Array.isArray(props.buttons)
        ? (props.buttons as Record<string, unknown>[])
        : []
      const isRow = String(props.layout ?? 'row') === 'row'
      return (
        <div>
          {Boolean(props.title) && (
            <p className="text-xs font-bold mb-2">{String(props.title)}</p>
          )}
          <div className={isRow ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
            {buttons.map((btn, idx) => {
              const isSecondary = String(btn.variant ?? 'primary') !== 'primary'
              const actType = String(btn.action_type ?? 'navigate')
              return (
                <div
                  key={idx}
                  className="py-2 px-2.5 text-center text-[11px] font-semibold border flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: isSecondary ? theme.surface : theme.primary,
                    color: isSecondary ? theme.textPrimary : '#FFFFFF',
                    borderColor: isSecondary ? 'rgba(15,23,42,0.12)' : theme.primary,
                    borderRadius: r,
                  }}
                >
                  {actType === 'whatsapp' && <MessageCircle className="h-3 w-3" />}
                  {actType === 'tel' && <Phone className="h-3 w-3" />}
                  {actType === 'url' && <MapPin className="h-3 w-3" />}
                  <span className="truncate">{String(btn.label || 'زر')}</span>
                </div>
              )
            })}
          </div>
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
                    className="h-7 w-7 flex items-center justify-center mb-2 rounded-md"
                    style={{ backgroundColor: `${color}1A`, color }}
                  >
                    <PreviewIcon name={String(item.icon ?? '')} className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-[11px] font-semibold truncate">
                    {String(item.title || 'عنصر')}
                  </p>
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
            backgroundColor: tinted ? `${theme.primary}10` : theme.surface,
            borderColor: tinted ? `${theme.primary}30` : 'rgba(15, 23, 42, 0.1)',
            borderRadius: r,
          }}
        >
          <div
            className="h-7 w-7 shrink-0 flex items-center justify-center rounded-md"
            style={{ backgroundColor: `${theme.primary}1A`, color: theme.primary }}
          >
            <PreviewIcon name={String(props.icon ?? 'info')} className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold truncate">
                {String(props.title || 'معلومة')}
              </p>
              {Boolean(props.badge) && (
                <span
                  className="text-[9px] font-semibold px-1.5 py-0.5 rounded text-white shrink-0"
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
                className="flex items-center gap-2.5 px-3 py-2"
                style={{ borderColor: 'rgba(15, 23, 42, 0.06)' }}
              >
                <div
                  className="h-7 w-7 rounded-md shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: `${theme.primary}14`, color: theme.primary }}
                >
                  <PreviewIcon name={String(item.icon ?? 'person')} className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold truncate">
                    {String(item.title || '')}
                  </p>
                  {Boolean(item.subtitle) && (
                    <p className="text-[10px] truncate" style={{ color: theme.textSecondary }}>
                      {String(item.subtitle)}
                    </p>
                  )}
                </div>
                {item.trailing ? (
                  <span
                    className="text-[10px] font-semibold shrink-0"
                    style={{ color: theme.primary }}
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

    case 'form':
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
                className="border px-2.5 py-1.5 text-[10px] rounded-md"
                style={{
                  borderColor: 'rgba(15, 23, 42, 0.14)',
                  color: theme.textSecondary,
                }}
              >
                {String(field.placeholder || field.type || 'text')}
              </div>
            </div>
          ))}
          <div
            className="w-full py-2 text-center text-[11px] font-semibold text-white rounded-md"
            style={{ backgroundColor: theme.primary }}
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
          className="py-2 px-3.5 text-center text-xs font-semibold border rounded-md"
          style={{
            backgroundColor: isSecondary ? 'transparent' : theme.primary,
            color: isSecondary ? theme.primary : '#FFFFFF',
            borderColor: isSecondary ? `${theme.primary}80` : theme.primary,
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
          <span>مكون غير معروف ({block.type})</span>
        </div>
      )
  }
}
