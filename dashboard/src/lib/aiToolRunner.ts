import {
  createScreen,
  deleteScreen,
  fetchMemberTenants,
  fetchTenantConfig,
  fetchTenantScreens,
  publishScreen,
  saveScreenDraft,
  saveTenantConfig,
} from './api'
import { supabase } from './supabase'
import {
  generateBlockId,
  normalizeScreenPayload,
  pxToRadiusPreset,
  radiusPresetToPx,
} from './sduiTemplates'
import { SUPPORTED_BLOCK_TYPES } from './aiToolDeclarations'
import type { AiUndoSnapshot } from './aiExecutor'
import type { AiExecutionMode } from './aiSettings'
import type {
  BorderRadiusPreset,
  CardStyle,
  ColorMode,
  FeatureFlags,
  FloatingActionConfig,
  FloatingActionType,
  HeaderStyle,
  NavigationJson,
  NavigationTab,
  NavStyle,
  ScreenRecord,
  SduiBlock,
  SduiScreenPayload,
  SurfaceLanguage,
  Tenant,
  TenantConfig,
  ThemeJson,
} from '../types/sdui'

const TENANT_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SCREEN_SLUG_RE = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/
const HEX_RE = /^#[0-9A-Fa-f]{6}$/
const SUPPORTED_SET = new Set<string>(SUPPORTED_BLOCK_TYPES)
const VALID_FIELD_TYPES = new Set([
  'text',
  'phone',
  'email',
  'number',
  'textarea',
  'select',
  'date',
  'checkbox',
])

function parseRadiusPreset(
  val: unknown,
  fallback: BorderRadiusPreset,
): BorderRadiusPreset {
  if (val === 'sharp' || val === 'rounded' || val === 'pill') return val
  if (typeof val === 'number') return pxToRadiusPreset(val)
  return fallback
}

function parseCardStyle(val: unknown, fallback: CardStyle): CardStyle {
  return val === 'flat' || val === 'outlined' || val === 'elevated'
    ? val
    : fallback
}

function parseSurfaceLanguage(
  val: unknown,
  fallback: SurfaceLanguage,
): SurfaceLanguage {
  return val === 'classic' ||
    val === 'editorial' ||
    val === 'glass' ||
    val === 'bold'
    ? val
    : fallback
}

function parseHeaderStyle(val: unknown, fallback: HeaderStyle): HeaderStyle {
  return val === 'standard' || val === 'transparent' || val === 'centered'
    ? val
    : fallback
}

function parseNavStyle(val: unknown, fallback: NavStyle): NavStyle {
  return val === 'docked' ||
    val === 'floating' ||
    val === 'drawer' ||
    val === 'top_tabs'
    ? val
    : fallback
}

function parseFloatingAction(val: unknown): FloatingActionConfig {
  if (!val || typeof val !== 'object' || Array.isArray(val)) {
    return { type: 'none' }
  }
  const obj = val as Record<string, unknown>
  const rawType = String(obj.type ?? 'none')
  const type: FloatingActionType =
    rawType === 'whatsapp' || rawType === 'call' || rawType === 'navigate'
      ? rawType
      : 'none'
  return {
    type,
    target: typeof obj.target === 'string' ? obj.target.trim() : undefined,
    label: typeof obj.label === 'string' ? obj.label.trim() : undefined,
  }
}

export interface ToolRunContext {
  userId: string
  mode: AiExecutionMode
  activeTenantId: string | null
  targetTenantId: string | null
  createdTenant?: Tenant
  undoSnapshot: AiUndoSnapshot | null
  modifiedScreenIds: Set<string>
  addedItems: string[]
  updatedItems: string[]
  failedItems: string[]
  publishedAny: boolean
}

export interface ToolExecutionOutput {
  ok: boolean
  labelAr: string
  data?: unknown
  error?: string
}

export const PRIMARY_ALLOWED_COMPONENTS = [
  'floating_hero',
  'bento_grid',
  'story_strip',
  'editorial_list',
  'category_tabs',
  'hero_banner',
  'banner_slider',
  'text_block',
  'card_list',
  'searchable_list',
  'action_buttons',
  'form',
  'info_card',
  'spacer',
  'divider',
] as const

const COMPONENT_REQUIRED_FIELDS: Record<string, string> = {
  floating_hero: 'props: { title (string), eyebrow?, subtitle?, image_url?, background_color?, cta_label?, cta_action? }',
  bento_grid: 'props: { title?, cells: Array<{ id, span: "full"|"half"|"tall", title, subtitle?, meta?, icon?, image_url?, action? }> (غير فارغة) }',
  story_strip: 'props: { style?: "circle"|"card", items: Array<{ id, label, badge?, icon?, image_url?, action? }> (غير فارغة) }',
  editorial_list: 'props: { title?, items: Array<{ id, title, subtitle?, price?, tag?, action? }> (غير فارغة) }',
  category_tabs: 'props: { title?, tabs: Array<{ id, label, items: Array<{ id, title, subtitle?, price?, action? }> }> (غير فارغة) }',
  hero_banner: 'props: { title (string), variant?: "overlay"|"split"|"minimal", badge?, subtitle?, image_url?, background_color?, text_color?, cta_label?, cta_action? }',
  banner_slider: 'props: { variant?: "full_width"|"card_carousel", height?, slides: Array<{ id, title, subtitle?, image_url?, background_color?, action? }> (غير فارغة) }',
  text_block: 'props: { title?, body?, size?: "sm"|"md"|"lg", align?: "start"|"center"|"end" }',
  card_list: 'props: { variant?: "list_tile"|"grid_2"|"horizontal", title?, items: Array<{ id, title, price?, badge?, description?, image_url?, action? }> (غير فارغة) }',
  searchable_list: 'props: { title?, placeholder?, categories?: string[], items: Array<{ id, title, subtitle?, category?, trailing?, action? }> }',
  action_buttons: 'props: { variant?: "grid"|"pills"|"stacked", title?, buttons: Array<{ id, label, action_type: "navigate"|"whatsapp"|"tel"|"url", target, variant?: "primary"|"secondary" }> (غير فارغة) }',
  form: 'props: { variant?: "outlined"|"filled"|"compact", form_id, title?, submit_label?, success_message?, fields: Array<{ name, label, type: "text"|"phone"|"email"|"number"|"textarea"|"select"|"date", required?, placeholder?, options? (مطلوبة لـ select) }> (غير فارغة) }',
  dynamic_form: 'نفس حقول مكون form',
  info_card: 'props: { title, description?, icon?, badge?, variant?: "tinted"|"outlined" }',
  spacer: 'props: { height?: number }',
  divider: 'props: { label?, thickness?: number }',
}

export interface ComponentValidationFailure {
  ok: false
  error: string
  errors: string[]
  details: {
    errors: string[]
    allowed_components: string[]
    required_fields: Record<string, string>
    hint: string
  }
}

function validateAndSanitizeComponents(raw: unknown):
  | { ok: true; blocks: SduiBlock[] }
  | ComponentValidationFailure {
  const buildFailure = (
    errors: string[],
    failedTypes: Set<string>,
  ): ComponentValidationFailure => {
    const required_fields: Record<string, string> = {}
    for (const t of failedTypes) {
      if (COMPONENT_REQUIRED_FIELDS[t]) {
        required_fields[t] = COMPONENT_REQUIRED_FIELDS[t]
      }
    }
    return {
      ok: false,
      error: errors.join(' | '),
      errors,
      details: {
        errors,
        allowed_components: [...PRIMARY_ALLOWED_COMPONENTS],
        required_fields,
        hint: 'استخدم فقط المكونات المسموحة في allowed_components واستوفِ الحقول المطلوبة في required_fields. إذا طلب المستخدم ميزة غير موجودة (مثل Calendar أو Charts أو Timer)، مثّلها باستخدام bento_grid أو editorial_list أو category_tabs أو form.',
      },
    }
  }

  if (!Array.isArray(raw)) {
    return buildFailure(
      ['يجب أن تكون components مصفوفة (Array) من المكونات.'],
      new Set<string>(),
    )
  }

  const blocks: SduiBlock[] = []
  const seenIds = new Set<string>()
  const errors: string[] = []
  const failedTypes = new Set<string>()

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i]
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`المكون رقم ${i + 1}: ليس كائناً صالحاً (Object).`)
      continue
    }
    const obj = item as Record<string, unknown>
    const type = String(obj.type ?? '').trim().toLowerCase()
    if (!type) {
      errors.push(`المكون رقم ${i + 1}: حقل type مفقود أو فارغ.`)
      continue
    }
    if (!SUPPORTED_SET.has(type)) {
      errors.push(
        `المكون رقم ${i + 1} ("${type}"): نوع غير مدعوم. استبدله بأحد المكونات المدعومة فقط.`,
      )
      continue
    }

    const props =
      obj.props && typeof obj.props === 'object' && !Array.isArray(obj.props)
        ? ({ ...(obj.props as Record<string, unknown>) } as Record<string, unknown>)
        : {}

    const prevErrCount = errors.length

    // Strict per-block validation so broken blocks never reach Supabase
    if (type === 'form' || type === 'dynamic_form') {
      const fields = props.fields
      if (!Array.isArray(fields) || fields.length === 0) {
        errors.push(
          `المكون رقم ${i + 1} (${type}): الحقل المطلوب props.fields مفقود أو فارغ.`,
        )
        failedTypes.add('form')
      } else {
        for (let fIdx = 0; fIdx < fields.length; fIdx++) {
          const f = fields[fIdx] as Record<string, unknown> | null
          if (!f || typeof f !== 'object') {
            errors.push(
              `المكون رقم ${i + 1} (${type}): الحقل رقم ${fIdx + 1} في fields ليس كائناً صالحاً.`,
            )
            failedTypes.add('form')
            continue
          }
          const fName = String(f.name ?? '').trim()
          const fLabel = String(f.label ?? '').trim()
          const fType = String(f.type ?? 'text').trim().toLowerCase()
          if (!fName || !fLabel) {
            errors.push(
              `المكون رقم ${i + 1} (${type}): الحقل رقم ${fIdx + 1} يفتقد إلى name أو label.`,
            )
            failedTypes.add('form')
          }
          if (!VALID_FIELD_TYPES.has(fType)) {
            errors.push(
              `المكون رقم ${i + 1} (${type}): نوع الحقل "${fType}" غير مدعوم (المدعوم: text, phone, email, number, textarea, select, date).`,
            )
            failedTypes.add('form')
          }
          if (
            fType === 'select' &&
            (!Array.isArray(f.options) || f.options.length === 0)
          ) {
            errors.push(
              `المكون رقم ${i + 1} (${type}): حقل القائمة "${fLabel || fName}" (select) يفتقد إلى مصفوفة options غير فارغة.`,
            )
            failedTypes.add('form')
          }
        }
      }
    }

    if (type === 'action_buttons') {
      if (!Array.isArray(props.buttons) || props.buttons.length === 0) {
        errors.push(
          `المكون رقم ${i + 1} (action_buttons): الحقل المطلوب props.buttons مفقود أو فارغ.`,
        )
        failedTypes.add('action_buttons')
      }
    }

    if (type === 'banner_slider') {
      if (!Array.isArray(props.slides) || props.slides.length === 0) {
        errors.push(
          `المكون رقم ${i + 1} (banner_slider): الحقل المطلوب props.slides مفقود أو فارغ.`,
        )
        failedTypes.add('banner_slider')
      }
    }

    if (type === 'card_list') {
      if (!Array.isArray(props.items) || props.items.length === 0) {
        errors.push(
          `المكون رقم ${i + 1} (card_list): الحقل المطلوب props.items مفقود أو فارغ.`,
        )
        failedTypes.add('card_list')
      }
    }

    if (type === 'bento_grid') {
      if (!Array.isArray(props.cells) || props.cells.length === 0) {
        errors.push(
          `المكون رقم ${i + 1} (bento_grid): الحقل المطلوب props.cells مفقود أو فارغ.`,
        )
        failedTypes.add('bento_grid')
      }
    }

    if (type === 'story_strip' || type === 'editorial_list') {
      if (!Array.isArray(props.items) || props.items.length === 0) {
        errors.push(
          `المكون رقم ${i + 1} (${type}): الحقل المطلوب props.items مفقود أو فارغ.`,
        )
        failedTypes.add(type)
      }
    }

    if (type === 'category_tabs') {
      if (!Array.isArray(props.tabs) || props.tabs.length === 0) {
        errors.push(
          `المكون رقم ${i + 1} (category_tabs): الحقل المطلوب props.tabs مفقود أو فارغ.`,
        )
        failedTypes.add('category_tabs')
      }
    }

    if (errors.length === prevErrCount) {
      let id = String(obj.id ?? '').trim()
      if (!id || seenIds.has(id)) {
        id = generateBlockId(type)
      }
      seenIds.add(id)
      blocks.push({ id, type, props })
    }
  }

  if (errors.length > 0) {
    return buildFailure(errors, failedTypes)
  }

  return { ok: true, blocks }
}

async function ensureUndoSnapshot(
  ctx: ToolRunContext,
  tenantId: string,
): Promise<void> {
  // Don't snapshot if this tenant was newly created in the current run, or already snapshotted
  if (ctx.undoSnapshot || ctx.createdTenant?.id === tenantId) return
  const [cfg, scrs] = await Promise.all([
    fetchTenantConfig(tenantId),
    fetchTenantScreens(tenantId),
  ])
  ctx.undoSnapshot = {
    tenantId,
    previousConfig: cfg
      ? (JSON.parse(JSON.stringify(cfg)) as TenantConfig)
      : null,
    previousScreens: scrs.map((s) => JSON.parse(JSON.stringify(s)) as ScreenRecord),
    createdScreenIds: [],
  }
}

async function findScreenById(screenId: string): Promise<ScreenRecord | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('screens')
    .select(
      'id, tenant_id, route_key, title, draft_json, published_json, is_published, version, updated_at',
    )
    .eq('id', screenId)
    .maybeSingle()
  if (error || !data) return null
  return {
    ...(data as ScreenRecord),
    draft_json: normalizeScreenPayload(data.draft_json),
    published_json: normalizeScreenPayload(data.published_json),
  }
}

export function describeToolStartAr(
  name: string,
  args: Record<string, unknown>,
): string {
  switch (name) {
    case 'list_tenants':
      return 'جاري قراءة قائمة التطبيقات...'
    case 'get_app_state':
      return 'جاري قراءة إعدادات التطبيق والشاشات...'
    case 'verify_app_state':
      return 'جاري التحقق من سلامة الشاشات والتنقل...'
    case 'create_tenant':
      return `جاري إنشاء التطبيق الجديد "${String(args.name ?? '')}"...`
    case 'update_tenant_config':
      return 'جاري تحديث الهوية والألوان والإعدادات...'
    case 'create_screen':
      return `جاري إنشاء شاشة "${String(args.title ?? args.slug ?? '')}"...`
    case 'update_screen':
      return 'جاري تحديث بيانات الشاشة...'
    case 'replace_screen_components':
      return 'جاري تحديث مكونات الشاشة...'
    case 'delete_screen':
      return 'جاري حذف الشاشة...'
    case 'duplicate_screen':
      return `جاري نسخ الشاشة إلى /${String(args.new_slug ?? '')}...`
    case 'add_component':
      return 'جاري إضافة مكون جديد للشاشة...'
    case 'update_component':
      return `جاري تعديل المكون ${String(args.component_id ?? '')}...`
    case 'delete_component':
      return `جاري حذف المكون ${String(args.component_id ?? '')}...`
    case 'reorder_components':
      return 'جاري إعادة ترتيب مكونات الشاشة...'
    case 'update_navigation':
      return 'جاري تحديث شريط التبويبات السفلية...'
    case 'publish_changes':
      return 'جاري نشر التعديلات للتطبيق الحي...'
    default:
      return `جاري تنفيذ ${name}...`
  }
}

export async function executeAgentToolCall(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolRunContext,
): Promise<ToolExecutionOutput> {
  if (!supabase) {
    return {
      ok: false,
      labelAr: 'عميل Supabase غير مهيأ',
      error: 'Supabase client is not configured.',
    }
  }

  try {
    switch (name) {
      case 'list_tenants': {
        const tenants = await fetchMemberTenants(ctx.userId)
        return {
          ok: true,
          labelAr: `تمت قراءة ${tenants.length} تطبيقات`,
          data: {
            tenants: tenants.map((t) => ({
              id: t.id,
              slug: t.slug,
              name: t.name,
              status: t.status,
              role: t.role,
            })),
          },
        }
      }

      case 'get_app_state': {
        const tenantId = String(args.tenant_id || ctx.targetTenantId || ctx.activeTenantId || '').trim()
        if (!tenantId) {
          return {
            ok: false,
            labelAr: 'معرّف التطبيق مفقود',
            error: 'tenant_id is required. Call list_tenants or create_tenant first.',
          }
        }
        const [config, screens] = await Promise.all([
          fetchTenantConfig(tenantId),
          fetchTenantScreens(tenantId),
        ])
        return {
          ok: true,
          labelAr: `تمت قراءة الحالة (${screens.length} شاشات)`,
          data: {
            tenant_id: tenantId,
            config,
            screens: screens.map((s) => ({
              screen_id: s.id,
              route_key: s.route_key,
              title: s.title,
              is_published: s.is_published,
              version: s.version,
              components: s.draft_json.blocks,
            })),
          },
        }
      }

      case 'verify_app_state': {
        const tenantId = String(args.tenant_id || ctx.targetTenantId || ctx.activeTenantId || '').trim()
        if (!tenantId) {
          return {
            ok: false,
            labelAr: 'تعذر التحقق: tenant_id مفقود',
            error: 'tenant_id is required.',
          }
        }
        const [config, screens] = await Promise.all([
          fetchTenantConfig(tenantId),
          fetchTenantScreens(tenantId),
        ])
        const issues: string[] = []
        const routeSet = new Set(screens.map((s) => s.route_key))

        if (!config) {
          issues.push('tenant_configs غير موجود لهذا التطبيق.')
        } else {
          const initRoute = config.navigation_json?.initial_route
          if (initRoute && !routeSet.has(initRoute)) {
            issues.push(`الشاشة الافتراضية initial_route "${initRoute}" غير موجودة ضمن الشاشات.`)
          }
          const tabs = config.navigation_json?.tabs ?? []
          for (const tab of tabs) {
            if (!routeSet.has(tab.route_key)) {
              issues.push(
                `التبويب "${tab.label}" يشير إلى الشاشة "${tab.route_key}" وهي غير موجودة.`,
              )
            }
          }
        }

        for (const s of screens) {
          if (s.draft_json.blocks.length === 0) {
            issues.push(`الشاشة /${s.route_key} ("${s.title}") لا تحتوي على أي مكونات.`)
          }
          const check = validateAndSanitizeComponents(s.draft_json.blocks)
          if (!check.ok) {
            issues.push(`خطأ في شاشة /${s.route_key}: ${check.error}`)
          }
        }

        return {
          ok: issues.length === 0,
          labelAr:
            issues.length === 0
              ? `تم التحقق بنجاح (${screens.length} شاشات سليمة)`
              : `تم رصد ${issues.length} ملاحظات تحتاج إصلاحاً`,
          data: {
            verified: issues.length === 0,
            issues,
            screens_count: screens.length,
            screen_routes: Array.from(routeSet),
            tabs: config?.navigation_json?.tabs ?? [],
            initial_route: config?.navigation_json?.initial_route ?? null,
          },
          error: issues.length > 0 ? issues.join(' | ') : undefined,
        }
      }

      case 'create_tenant': {
        const name = String(args.name ?? '').trim()
        const slug = String(args.slug ?? '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')

        if (name.length < 2) {
          return {
            ok: false,
            labelAr: 'اسم التطبيق قصير جداً',
            error: 'name must be at least 2 characters.',
          }
        }
        if (!TENANT_SLUG_RE.test(slug)) {
          return {
            ok: false,
            labelAr: 'صيغة slug غير صالحة',
            error: `Invalid slug "${slug}". Use lowercase letters, numbers, and hyphens only.`,
          }
        }

        const { data, error } = await supabase.rpc('create_tenant_with_owner', {
          p_slug: slug,
          p_name: name,
        })
        if (error) {
          return {
            ok: false,
            labelAr: `فشل إنشاء التطبيق "${name}"`,
            error: error.message,
          }
        }

        const created: Tenant = { ...(data as Tenant), role: 'owner' }
        ctx.createdTenant = created
        ctx.targetTenantId = created.id

        const existingCfg = await fetchTenantConfig(created.id)
        const colorMode: ColorMode = args.color_mode === 'dark' ? 'dark' : 'light'
        const primary = HEX_RE.test(String(args.primary_color ?? ''))
          ? String(args.primary_color)
          : '#0F766E'
        const secondary = HEX_RE.test(String(args.secondary_color ?? ''))
          ? String(args.secondary_color)
          : '#14B8A6'
        const accent = HEX_RE.test(String(args.accent_color ?? ''))
          ? String(args.accent_color)
          : '#D97706'
        const background = HEX_RE.test(String(args.background_color ?? ''))
          ? String(args.background_color)
          : colorMode === 'dark'
            ? '#09090B'
            : '#FAFAFA'
        const surface = HEX_RE.test(String(args.surface_color ?? ''))
          ? String(args.surface_color)
          : colorMode === 'dark'
            ? '#18181B'
            : '#FFFFFF'
        const radiusPreset = parseRadiusPreset(args.border_radius, 'rounded')
        const radiusPx =
          typeof args.border_radius === 'number'
            ? Math.max(0, Math.min(24, args.border_radius))
            : radiusPresetToPx(radiusPreset)
        const cardStyle = parseCardStyle(args.card_style, 'outlined')
        const surfaceLanguage = parseSurfaceLanguage(args.surface_language, 'classic')
        const headerStyle = parseHeaderStyle(args.header_style, 'standard')
        const navStyle = parseNavStyle(args.nav_style, 'docked')
        const floatingAction = parseFloatingAction(args.floating_action)

        const themeJson: ThemeJson = {
          direction: 'rtl',
          locale: 'ar',
          font_family: String(args.font_family ?? 'IBM Plex Sans Arabic'),
          color_mode: colorMode,
          border_radius: radiusPreset,
          radius: radiusPx,
          card_style: cardStyle,
          surface_language: surfaceLanguage,
          header_style: headerStyle,
          nav_style: navStyle,
          floating_action: floatingAction,
          primary,
          secondary,
          accent,
          background,
          surface,
          description: args.description ? String(args.description) : undefined,
          colors: {
            primary,
            secondary,
            accent,
            background,
            surface,
            text_primary: colorMode === 'dark' ? '#FAFAFA' : '#09090B',
            text_secondary: colorMode === 'dark' ? '#A1A1AA' : '#71717A',
          },
        }

        await saveTenantConfig({
          tenantId: created.id,
          appTitle: name,
          logoUrl: typeof args.logo_url === 'string' ? args.logo_url : null,
          themeJson,
          navigationJson: existingCfg?.navigation_json ?? {
            type: 'bottom_tabs',
            initial_route: 'home',
            tabs: [{ route_key: 'home', label: 'الرئيسية', icon: 'home_rounded' }],
          },
          featureFlags: {
            enable_forms: true,
            enable_search: true,
            maintenance_mode: false,
          },
          currentVersion: existingCfg?.version ?? 1,
        })

        ctx.addedItems.push(`إنشاء تطبيق "${created.name}" (${created.slug})`)
        return {
          ok: true,
          labelAr: `تم إنشاء التطبيق "${created.name}"`,
          data: {
            tenant_id: created.id,
            slug: created.slug,
            name: created.name,
          },
        }
      }

      case 'update_tenant_config': {
        const tenantId = String(args.tenant_id || ctx.targetTenantId || ctx.activeTenantId || '').trim()
        if (!tenantId) {
          return { ok: false, labelAr: 'معرّف التطبيق مفقود', error: 'tenant_id is required.' }
        }
        await ensureUndoSnapshot(ctx, tenantId)
        ctx.targetTenantId = tenantId

        const current = await fetchTenantConfig(tenantId)
        const baseTheme = current?.theme_json ?? {}
        const baseColors = baseTheme.colors ?? {
          primary: baseTheme.primary ?? '#0F766E',
          background: baseTheme.background ?? '#FAFAFA',
          surface: baseTheme.surface ?? '#FFFFFF',
        }

        const colorMode: ColorMode =
          args.color_mode === 'dark' || args.color_mode === 'light'
            ? args.color_mode
            : (baseTheme.color_mode ?? 'light')
        const switchedToDark =
          args.color_mode === 'dark' && baseTheme.color_mode !== 'dark'
        const switchedToLight =
          args.color_mode === 'light' && baseTheme.color_mode === 'dark'

        const pickColor = (argVal: unknown, fallback: string) =>
          typeof argVal === 'string' && HEX_RE.test(argVal.trim())
            ? argVal.trim()
            : fallback

        const primary = pickColor(args.primary_color, baseColors.primary || '#0F766E')
        const secondary = pickColor(args.secondary_color, baseColors.secondary || '#14B8A6')
        const accent = pickColor(args.accent_color, baseColors.accent || '#D97706')
        const background = pickColor(
          args.background_color,
          switchedToDark
            ? '#09090B'
            : switchedToLight
              ? '#FAFAFA'
              : baseColors.background || (colorMode === 'dark' ? '#09090B' : '#FAFAFA'),
        )
        const surface = pickColor(
          args.surface_color,
          switchedToDark
            ? '#18181B'
            : switchedToLight
              ? '#FFFFFF'
              : baseColors.surface || (colorMode === 'dark' ? '#18181B' : '#FFFFFF'),
        )

        const fallbackPreset: BorderRadiusPreset =
          baseTheme.border_radius === 'sharp' ||
          baseTheme.border_radius === 'rounded' ||
          baseTheme.border_radius === 'pill'
            ? baseTheme.border_radius
            : pxToRadiusPreset(
                typeof baseTheme.radius === 'number'
                  ? baseTheme.radius
                  : typeof baseTheme.border_radius === 'number'
                    ? baseTheme.border_radius
                    : 12,
              )
        const radiusPreset =
          args.border_radius !== undefined
            ? parseRadiusPreset(args.border_radius, fallbackPreset)
            : fallbackPreset
        const radiusPx =
          typeof args.border_radius === 'number'
            ? Math.max(0, Math.min(24, args.border_radius))
            : radiusPresetToPx(radiusPreset)

        const cardStyle = parseCardStyle(
          args.card_style,
          baseTheme.card_style ?? 'outlined',
        )
        const surfaceLanguage = parseSurfaceLanguage(
          args.surface_language,
          baseTheme.surface_language ?? 'classic',
        )
        const headerStyle = parseHeaderStyle(
          args.header_style,
          baseTheme.header_style ?? 'standard',
        )
        const navStyle = parseNavStyle(args.nav_style, baseTheme.nav_style ?? 'docked')
        const floatingAction =
          args.floating_action !== undefined
            ? parseFloatingAction(args.floating_action)
            : baseTheme.floating_action

        const nextTheme: ThemeJson = {
          ...baseTheme,
          direction:
            args.direction === 'ltr' || args.direction === 'rtl'
              ? args.direction
              : (baseTheme.direction ?? 'rtl'),
          font_family:
            typeof args.font_family === 'string' && args.font_family.trim()
              ? args.font_family.trim()
              : (baseTheme.font_family ?? 'IBM Plex Sans Arabic'),
          color_mode: colorMode,
          border_radius: radiusPreset,
          radius: radiusPx,
          card_style: cardStyle,
          surface_language: surfaceLanguage,
          header_style: headerStyle,
          nav_style: navStyle,
          floating_action: floatingAction,
          primary,
          secondary,
          accent,
          background,
          surface,
          contact_phone:
            typeof args.contact_phone === 'string'
              ? args.contact_phone.trim()
              : baseTheme.contact_phone,
          contact_whatsapp:
            typeof args.contact_whatsapp === 'string'
              ? args.contact_whatsapp.trim()
              : baseTheme.contact_whatsapp,
          contact_address:
            typeof args.contact_address === 'string'
              ? args.contact_address.trim()
              : baseTheme.contact_address,
          colors: {
            ...baseColors,
            primary,
            secondary,
            accent,
            background,
            surface,
            text_primary: colorMode === 'dark' ? '#FAFAFA' : '#09090B',
            text_secondary: colorMode === 'dark' ? '#A1A1AA' : '#71717A',
          },
        }

        const nextFlags: FeatureFlags = {
          ...(current?.feature_flags ?? {}),
          ...(args.feature_flags && typeof args.feature_flags === 'object'
            ? (args.feature_flags as FeatureFlags)
            : {}),
        }

        const saved = await saveTenantConfig({
          tenantId,
          appTitle:
            typeof args.app_title === 'string' && args.app_title.trim()
              ? args.app_title.trim()
              : (current?.app_title ?? 'تطبيق'),
          logoUrl:
            typeof args.logo_url === 'string'
              ? args.logo_url.trim() || null
              : (current?.logo_url ?? null),
          themeJson: nextTheme,
          navigationJson: current?.navigation_json ?? {
            type: 'bottom_tabs',
            initial_route: 'home',
            tabs: [],
          },
          featureFlags: nextFlags,
          currentVersion: current?.version ?? 1,
        })

        ctx.updatedItems.push(`تحديث إعدادات الهوية والألوان (v${saved.version})`)
        return {
          ok: true,
          labelAr: `تم تحديث الهوية والإعدادات (v${saved.version})`,
          data: { version: saved.version, app_title: saved.app_title },
        }
      }

      case 'create_screen': {
        const tenantId = String(args.tenant_id || ctx.targetTenantId || ctx.activeTenantId || '').trim()
        const slug = String(args.slug ?? '').trim().toLowerCase().replace(/^\/+/, '')
        const title = String(args.title ?? '').trim()

        if (!tenantId) {
          return { ok: false, labelAr: 'معرّف التطبيق مفقود', error: 'tenant_id is required.' }
        }
        if (!SCREEN_SLUG_RE.test(slug)) {
          return {
            ok: false,
            labelAr: `مسار الشاشة غير صالح: ${slug}`,
            error: `Invalid screen slug "${slug}". Use lowercase alphanumeric with - or _ only.`,
          }
        }
        if (!title) {
          return { ok: false, labelAr: 'عنوان الشاشة مفقود', error: 'title is required.' }
        }

        const validated = validateAndSanitizeComponents(args.components ?? [])
        if (!validated.ok) {
          return {
            ok: false,
            labelAr: `فشل التحقق من مكونات /${slug}: ${validated.errors[0]}`,
            error: validated.error,
            data: validated.details,
          }
        }

        await ensureUndoSnapshot(ctx, tenantId)
        ctx.targetTenantId = tenantId

        const payload: SduiScreenPayload = {
          screen_padding: 16,
          blocks: validated.blocks,
        }

        const existingScreens = await fetchTenantScreens(tenantId)
        const existing = existingScreens.find((s) => s.route_key === slug)

        let saved: ScreenRecord
        if (existing) {
          saved =
            ctx.mode === 'auto_publish'
              ? await publishScreen({
                  screenId: existing.id,
                  title,
                  routeKey: slug,
                  draftJson: payload,
                  currentVersion: existing.version,
                })
              : await saveScreenDraft({
                  screenId: existing.id,
                  title,
                  routeKey: slug,
                  draftJson: payload,
                })
          ctx.updatedItems.push(`تحديث شاشة "${title}" (/${slug})`)
        } else {
          const created = await createScreen({
            tenantId,
            routeKey: slug,
            title,
            initialPayload: payload,
          })
          ctx.undoSnapshot?.createdScreenIds.push(created.id)
          if (ctx.mode === 'auto_publish') {
            saved = await publishScreen({
              screenId: created.id,
              title: created.title,
              routeKey: created.route_key,
              draftJson: payload,
              currentVersion: created.version,
            })
            ctx.publishedAny = true
          } else {
            saved = created
          }
          ctx.addedItems.push(`إنشاء شاشة "${title}" (/${slug})`)
        }

        ctx.modifiedScreenIds.add(saved.id)

        if (args.is_home === true) {
          const cfg = await fetchTenantConfig(tenantId)
          if (cfg) {
            await saveTenantConfig({
              tenantId,
              appTitle: cfg.app_title,
              logoUrl: cfg.logo_url,
              themeJson: cfg.theme_json,
              navigationJson: { ...cfg.navigation_json, initial_route: slug },
              featureFlags: cfg.feature_flags,
              currentVersion: cfg.version,
            })
          }
        }

        return {
          ok: true,
          labelAr: `تم تجهيز شاشة "${title}" (/${slug}) بـ ${validated.blocks.length} مكونات`,
          data: {
            screen_id: saved.id,
            route_key: saved.route_key,
            title: saved.title,
            components_count: validated.blocks.length,
          },
        }
      }

      case 'update_screen': {
        const screenId = String(args.screen_id ?? '').trim()
        const existing = await findScreenById(screenId)
        if (!existing) {
          return {
            ok: false,
            labelAr: 'الشاشة غير موجودة',
            error: `Screen "${screenId}" not found. Call get_app_state first to get valid screen_id values.`,
          }
        }
        await ensureUndoSnapshot(ctx, existing.tenant_id)
        ctx.targetTenantId = existing.tenant_id

        const nextSlug =
          typeof args.slug === 'string' && args.slug.trim()
            ? args.slug.trim().toLowerCase().replace(/^\/+/, '')
            : existing.route_key
        if (!SCREEN_SLUG_RE.test(nextSlug)) {
          return { ok: false, labelAr: 'صيغة slug غير صالحة', error: `Invalid slug "${nextSlug}".` }
        }
        const nextTitle =
          typeof args.title === 'string' && args.title.trim()
            ? args.title.trim()
            : existing.title

        const saved = await saveScreenDraft({
          screenId: existing.id,
          title: nextTitle,
          routeKey: nextSlug,
          draftJson: existing.draft_json,
        })
        ctx.modifiedScreenIds.add(saved.id)
        ctx.updatedItems.push(`تحديث بيانات شاشة "${saved.title}" (/${saved.route_key})`)

        if (args.is_home === true) {
          const cfg = await fetchTenantConfig(existing.tenant_id)
          if (cfg) {
            await saveTenantConfig({
              tenantId: existing.tenant_id,
              appTitle: cfg.app_title,
              logoUrl: cfg.logo_url,
              themeJson: cfg.theme_json,
              navigationJson: { ...cfg.navigation_json, initial_route: nextSlug },
              featureFlags: cfg.feature_flags,
              currentVersion: cfg.version,
            })
          }
        }

        return {
          ok: true,
          labelAr: `تم تحديث شاشة "${saved.title}"`,
          data: { screen_id: saved.id, route_key: saved.route_key, title: saved.title },
        }
      }

      case 'replace_screen_components': {
        const screenId = String(args.screen_id ?? '').trim()
        const existing = await findScreenById(screenId)
        if (!existing) {
          return {
            ok: false,
            labelAr: 'الشاشة غير موجودة',
            error: `Screen "${screenId}" not found.`,
          }
        }
        const validated = validateAndSanitizeComponents(args.components)
        if (!validated.ok) {
          return {
            ok: false,
            labelAr: `فشل التحقق من مكونات /${existing.route_key}: ${validated.errors[0]}`,
            error: validated.error,
            data: validated.details,
          }
        }

        await ensureUndoSnapshot(ctx, existing.tenant_id)
        ctx.targetTenantId = existing.tenant_id

        const nextPayload: SduiScreenPayload = {
          screen_padding: existing.draft_json.screen_padding ?? 16,
          blocks: validated.blocks,
        }
        const saved =
          ctx.mode === 'auto_publish'
            ? await publishScreen({
                screenId: existing.id,
                title: existing.title,
                routeKey: existing.route_key,
                draftJson: nextPayload,
                currentVersion: existing.version,
              })
            : await saveScreenDraft({
                screenId: existing.id,
                title: existing.title,
                routeKey: existing.route_key,
                draftJson: nextPayload,
              })

        ctx.modifiedScreenIds.add(saved.id)
        ctx.updatedItems.push(
          `تحديث مكونات شاشة /${saved.route_key} (${validated.blocks.length} مكونات)`,
        )
        return {
          ok: true,
          labelAr: `تم تحديث مكونات /${saved.route_key} (${validated.blocks.length})`,
          data: { screen_id: saved.id, components_count: validated.blocks.length },
        }
      }

      case 'delete_screen': {
        const screenId = String(args.screen_id ?? '').trim()
        const existing = await findScreenById(screenId)
        if (!existing) {
          return { ok: false, labelAr: 'الشاشة غير موجودة', error: `Screen "${screenId}" not found.` }
        }
        await ensureUndoSnapshot(ctx, existing.tenant_id)
        ctx.targetTenantId = existing.tenant_id
        await deleteScreen(existing.id)
        ctx.updatedItems.push(`حذف شاشة /${existing.route_key}`)
        return {
          ok: true,
          labelAr: `تم حذف شاشة /${existing.route_key}`,
          data: { deleted_route_key: existing.route_key },
        }
      }

      case 'duplicate_screen': {
        const screenId = String(args.screen_id ?? '').trim()
        const existing = await findScreenById(screenId)
        if (!existing) {
          return { ok: false, labelAr: 'الشاشة المصدر غير موجودة', error: `Screen "${screenId}" not found.` }
        }
        const newSlug = String(args.new_slug ?? '').trim().toLowerCase().replace(/^\/+/, '')
        const newTitle = String(args.new_title ?? '').trim() || `${existing.title} (نسخة)`
        if (!SCREEN_SLUG_RE.test(newSlug)) {
          return { ok: false, labelAr: 'مسار النسخة غير صالح', error: `Invalid new_slug "${newSlug}".` }
        }
        await ensureUndoSnapshot(ctx, existing.tenant_id)
        ctx.targetTenantId = existing.tenant_id
        const created = await createScreen({
          tenantId: existing.tenant_id,
          routeKey: newSlug,
          title: newTitle,
          initialPayload: existing.draft_json,
        })
        ctx.undoSnapshot?.createdScreenIds.push(created.id)
        ctx.modifiedScreenIds.add(created.id)
        ctx.addedItems.push(`نسخ شاشة /${existing.route_key} إلى /${newSlug}`)
        return {
          ok: true,
          labelAr: `تم نسخ الشاشة إلى /${newSlug}`,
          data: { screen_id: created.id, route_key: created.route_key },
        }
      }

      case 'add_component': {
        const screenId = String(args.screen_id ?? '').trim()
        const existing = await findScreenById(screenId)
        if (!existing) {
          return { ok: false, labelAr: 'الشاشة غير موجودة', error: `Screen "${screenId}" not found.` }
        }
        const validated = validateAndSanitizeComponents([args.component])
        if (!validated.ok) {
          return {
            ok: false,
            labelAr: `مكون غير صالح في /${existing.route_key}: ${validated.errors[0]}`,
            error: validated.error,
            data: validated.details,
          }
        }

        await ensureUndoSnapshot(ctx, existing.tenant_id)
        ctx.targetTenantId = existing.tenant_id
        const blocks = [...existing.draft_json.blocks]
        const newBlock = validated.blocks[0]
        const pos =
          typeof args.position === 'number' &&
          args.position >= 0 &&
          args.position <= blocks.length
            ? Math.floor(args.position)
            : blocks.length
        blocks.splice(pos, 0, newBlock)

        const saved = await saveScreenDraft({
          screenId: existing.id,
          title: existing.title,
          routeKey: existing.route_key,
          draftJson: { ...existing.draft_json, blocks },
        })
        ctx.modifiedScreenIds.add(saved.id)
        ctx.addedItems.push(`إضافة مكون ${newBlock.type} إلى شاشة /${existing.route_key}`)
        return {
          ok: true,
          labelAr: `تمت إضافة مكون ${newBlock.type} في /${existing.route_key}`,
          data: { component_id: newBlock.id, components_count: blocks.length },
        }
      }

      case 'update_component': {
        const screenId = String(args.screen_id ?? '').trim()
        const componentId = String(args.component_id ?? '').trim()
        const existing = await findScreenById(screenId)
        if (!existing) {
          return { ok: false, labelAr: 'الشاشة غير موجودة', error: `Screen "${screenId}" not found.` }
        }
        const idx = existing.draft_json.blocks.findIndex((b) => b.id === componentId)
        if (idx < 0) {
          return {
            ok: false,
            labelAr: `المكون ${componentId} غير موجود`,
            error: `Component "${componentId}" not found in /${existing.route_key}. Available IDs: ${existing.draft_json.blocks.map((b) => b.id).join(', ')}`,
          }
        }
        const patch =
          args.patch && typeof args.patch === 'object'
            ? (args.patch as Record<string, unknown>)
            : {}
        const updatedBlock: SduiBlock = {
          ...existing.draft_json.blocks[idx],
          props: { ...existing.draft_json.blocks[idx].props, ...patch },
        }
        const validated = validateAndSanitizeComponents([updatedBlock])
        if (!validated.ok) {
          return {
            ok: false,
            labelAr: `خطأ في تعديل المكون ${componentId}: ${validated.errors[0]}`,
            error: validated.error,
            data: validated.details,
          }
        }

        await ensureUndoSnapshot(ctx, existing.tenant_id)
        ctx.targetTenantId = existing.tenant_id
        const blocks = existing.draft_json.blocks.map((b, i) =>
          i === idx ? validated.blocks[0] : b,
        )
        const saved = await saveScreenDraft({
          screenId: existing.id,
          title: existing.title,
          routeKey: existing.route_key,
          draftJson: { ...existing.draft_json, blocks },
        })
        ctx.modifiedScreenIds.add(saved.id)
        ctx.updatedItems.push(`تعديل المكون ${componentId} في /${existing.route_key}`)
        return {
          ok: true,
          labelAr: `تم تعديل المكون ${componentId}`,
          data: { component_id: componentId },
        }
      }

      case 'delete_component': {
        const screenId = String(args.screen_id ?? '').trim()
        const componentId = String(args.component_id ?? '').trim()
        const existing = await findScreenById(screenId)
        if (!existing) {
          return { ok: false, labelAr: 'الشاشة غير موجودة', error: `Screen "${screenId}" not found.` }
        }
        const nextBlocks = existing.draft_json.blocks.filter(
          (b) => b.id !== componentId,
        )
        if (nextBlocks.length === existing.draft_json.blocks.length) {
          return {
            ok: false,
            labelAr: `المكون ${componentId} غير موجود`,
            error: `Component "${componentId}" not found in /${existing.route_key}.`,
          }
        }
        await ensureUndoSnapshot(ctx, existing.tenant_id)
        ctx.targetTenantId = existing.tenant_id
        const saved = await saveScreenDraft({
          screenId: existing.id,
          title: existing.title,
          routeKey: existing.route_key,
          draftJson: { ...existing.draft_json, blocks: nextBlocks },
        })
        ctx.modifiedScreenIds.add(saved.id)
        ctx.updatedItems.push(`حذف المكون ${componentId} من /${existing.route_key}`)
        return {
          ok: true,
          labelAr: `تم حذف المكون ${componentId}`,
          data: { remaining_count: nextBlocks.length },
        }
      }

      case 'reorder_components': {
        const screenId = String(args.screen_id ?? '').trim()
        const existing = await findScreenById(screenId)
        if (!existing) {
          return { ok: false, labelAr: 'الشاشة غير موجودة', error: `Screen "${screenId}" not found.` }
        }
        const orderedIds = Array.isArray(args.ordered_ids)
          ? (args.ordered_ids as unknown[]).map((v) => String(v))
          : []
        const byId = new Map(existing.draft_json.blocks.map((b) => [b.id, b]))
        const reordered: SduiBlock[] = []
        for (const id of orderedIds) {
          const found = byId.get(id)
          if (found) {
            reordered.push(found)
            byId.delete(id)
          }
        }
        for (const leftover of byId.values()) {
          reordered.push(leftover)
        }
        await ensureUndoSnapshot(ctx, existing.tenant_id)
        ctx.targetTenantId = existing.tenant_id
        const saved = await saveScreenDraft({
          screenId: existing.id,
          title: existing.title,
          routeKey: existing.route_key,
          draftJson: { ...existing.draft_json, blocks: reordered },
        })
        ctx.modifiedScreenIds.add(saved.id)
        ctx.updatedItems.push(`إعادة ترتيب مكونات /${existing.route_key}`)
        return {
          ok: true,
          labelAr: `تم إعادة ترتيب مكونات /${existing.route_key}`,
          data: { ordered_ids: reordered.map((b) => b.id) },
        }
      }

      case 'update_navigation': {
        const tenantId = String(args.tenant_id || ctx.targetTenantId || ctx.activeTenantId || '').trim()
        if (!tenantId) {
          return { ok: false, labelAr: 'معرّف التطبيق مفقود', error: 'tenant_id is required.' }
        }
        const rawTabs = Array.isArray(args.tabs)
          ? (args.tabs as Record<string, unknown>[])
          : []
        if (rawTabs.length === 0) {
          return {
            ok: false,
            labelAr: 'قائمة التبويبات فارغة',
            error: 'tabs must contain at least 1 tab.',
          }
        }

        const existingScreens = await fetchTenantScreens(tenantId)
        const existingRoutes = new Set(existingScreens.map((s) => s.route_key))

        const tabs: NavigationTab[] = []
        for (const t of rawTabs.slice(0, 5)) {
          const slug = String(t.screen_slug ?? t.route_key ?? '')
            .trim()
            .toLowerCase()
            .replace(/^\/+/, '')
          const label = String(t.label ?? '').trim()
          const icon = String(t.icon ?? 'home_rounded').trim()
          if (!existingRoutes.has(slug)) {
            return {
              ok: false,
              labelAr: `التبويب "${label}" يشير لشاشة غير موجودة (/${slug})`,
              error: `Tab "${label}" references screen_slug "${slug}" which does not exist. Existing screens: ${Array.from(existingRoutes).join(', ')}. Create the screen first or use an existing route_key.`,
            }
          }
          tabs.push({ route_key: slug, label: label || slug, icon })
        }

        const initialRoute =
          typeof args.initial_route === 'string' &&
          existingRoutes.has(args.initial_route.trim().toLowerCase())
            ? args.initial_route.trim().toLowerCase()
            : tabs[0].route_key

        await ensureUndoSnapshot(ctx, tenantId)
        ctx.targetTenantId = tenantId
        const current = await fetchTenantConfig(tenantId)

        const nextNav: NavigationJson = {
          type: 'bottom_tabs',
          initial_route: initialRoute,
          tabs,
        }

        const saved = await saveTenantConfig({
          tenantId,
          appTitle: current?.app_title ?? 'تطبيق',
          logoUrl: current?.logo_url ?? null,
          themeJson: current?.theme_json ?? {},
          navigationJson: nextNav,
          featureFlags: current?.feature_flags ?? {},
          currentVersion: current?.version ?? 1,
        })

        ctx.updatedItems.push(`تحديث شريط التنقل (${tabs.length} تبويبات)`)
        return {
          ok: true,
          labelAr: `تم ربط ${tabs.length} تبويبات في شريط التنقل`,
          data: { version: saved.version, tabs },
        }
      }

      case 'publish_changes': {
        const tenantId = String(args.tenant_id || ctx.targetTenantId || ctx.activeTenantId || '').trim()
        if (!tenantId) {
          return { ok: false, labelAr: 'معرّف التطبيق مفقود', error: 'tenant_id is required.' }
        }
        const screens = await fetchTenantScreens(tenantId)
        const requestedIds = Array.isArray(args.screen_ids)
          ? new Set((args.screen_ids as unknown[]).map((v) => String(v)))
          : null

        const toPublish = requestedIds
          ? screens.filter((s) => requestedIds.has(s.id))
          : screens

        for (const scr of toPublish) {
          await publishScreen({
            screenId: scr.id,
            title: scr.title,
            routeKey: scr.route_key,
            draftJson: scr.draft_json,
            currentVersion: scr.version,
          })
          ctx.modifiedScreenIds.add(scr.id)
        }
        ctx.publishedAny = true
        ctx.updatedItems.push(`نشر ${toPublish.length} شاشات للتطبيق الحي`)
        return {
          ok: true,
          labelAr: `تم نشر ${toPublish.length} شاشات بنجاح`,
          data: { published_count: toPublish.length },
        }
      }

      default:
        return {
          ok: false,
          labelAr: `أداة غير معروفة: ${name}`,
          error: `Unknown tool "${name}".`,
        }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    ctx.failedItems.push(`${name}: ${msg}`)
    return {
      ok: false,
      labelAr: `فشل تنفيذ ${name}`,
      error: msg,
    }
  }
}
