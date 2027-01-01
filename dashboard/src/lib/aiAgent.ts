import {
  FALLBACK_MODELS,
  getActiveModelName,
  saveCachedGeminiModels,
  type AiSettings,
  type GeminiModelInfo,
} from './aiSettings'
import { generateBlockId, normalizeScreenPayload } from './sduiTemplates'
import type {
  FeatureFlags,
  NavigationJson,
  ScreenRecord,
  SduiBlock,
  SduiScreenPayload,
  Tenant,
  TenantConfig,
  ThemeJson,
} from '../types/sdui'

export type BlockPatchOp =
  | { op: 'add'; block: SduiBlock; index?: number }
  | { op: 'update'; block_id: string; props_patch: Record<string, unknown> }
  | { op: 'delete'; block_id: string }
  | { op: 'duplicate'; block_id: string }
  | { op: 'move'; block_id: string; to_index: number }

export type AiAgentAction =
  | {
      type: 'create_tenant'
      slug: string
      name: string
      app_title?: string
      logo_url?: string | null
      theme_json?: ThemeJson
      navigation_json?: NavigationJson
      feature_flags?: FeatureFlags
      screens?: {
        route_key: string
        title: string
        payload: SduiScreenPayload
      }[]
    }
  | {
      type: 'update_tenant'
      name?: string
      status?: 'active' | 'inactive' | 'suspended'
    }
  | {
      type: 'update_config'
      app_title?: string
      logo_url?: string | null
      theme_json?: ThemeJson
      navigation_json?: NavigationJson
      feature_flags?: FeatureFlags
    }
  | {
      type: 'upsert_screen'
      route_key: string
      title: string
      payload: SduiScreenPayload
      is_home?: boolean
    }
  | {
      type: 'patch_screen_blocks'
      route_key: string
      operations: BlockPatchOp[]
    }
  | {
      type: 'duplicate_screen'
      source_route_key: string
      new_route_key: string
      new_title: string
    }
  | {
      type: 'delete_screen'
      route_key: string
    }
  | {
      type: 'set_home_screen'
      route_key: string
    }

export interface AiAgentResponse {
  summary: string
  thinking?: string
  actions: AiAgentAction[]
  usedModel: string
  usedFallback: boolean
}

export interface AiWorkspaceContext {
  tenants: Tenant[]
  activeTenant: Tenant | null
  config: TenantConfig | null
  screens: ScreenRecord[]
}

export interface AiChatTurn {
  role: 'user' | 'model'
  text: string
}

const SYSTEM_INSTRUCTION = `You are the Senior AI App Builder Agent inside "qalib-engine" (a Multi-Tenant Server-Driven UI mobile app builder).
You receive the user's Arabic or English instruction plus the full live JSON context of the workspace (tenants, active tenant config, all screens with their blocks, and bottom navigation).

You MUST reply ONLY with a valid JSON object matching this exact structure (no markdown code fences, no prose outside JSON):
{
  "summary": "ملخص عربي واضح ومختصر لكل ما تم تنفيذه",
  "thinking": "خطة التنفيذ المختصرة",
  "actions": [ ... ]
}

AVAILABLE ACTIONS (execute as many sequential actions in "actions" as needed to complete complex requests in one turn):
1. Create a brand new app from scratch with full theme, tabs, and screens:
   {
     "type": "create_tenant",
     "slug": "lowercase-slug-with-hyphens",
     "name": "اسم التطبيق",
     "app_title": "عنوان التطبيق",
     "logo_url": null,
     "theme_json": {
       "direction": "rtl", "locale": "ar", "font_family": "IBM Plex Sans Arabic", "border_radius": 10,
       "colors": { "primary": "#0F766E", "secondary": "#14B8A6", "accent": "#D97706", "background": "#FAFAFA", "surface": "#FFFFFF", "text_primary": "#09090B", "text_secondary": "#71717A" }
     },
     "navigation_json": { "type": "bottom_tabs", "initial_route": "home", "tabs": [{ "route_key": "home", "label": "الرئيسية", "icon": "home_rounded" }] },
     "feature_flags": { "enable_forms": true, "enable_search": true, "maintenance_mode": false },
     "screens": [{ "route_key": "home", "title": "الرئيسية", "payload": { "screen_padding": 16, "blocks": [ ... ] } }]
   }
2. Update active tenant metadata:
   { "type": "update_tenant", "name": "الاسم الجديد", "status": "active" }
3. Update active tenant config (partial deep merge is supported for theme_json, navigation_json, feature_flags):
   { "type": "update_config", "app_title": "...", "logo_url": "...", "theme_json": {...}, "navigation_json": {...}, "feature_flags": {...} }
4. Create or fully replace a screen (use for new screens or full screen redesigns):
   { "type": "upsert_screen", "route_key": "menu", "title": "قائمة الطعام", "is_home": false, "payload": { "screen_padding": 16, "blocks": [ ... ] } }
5. Surgically patch blocks inside an existing screen:
   {
     "type": "patch_screen_blocks",
     "route_key": "home",
     "operations": [
       { "op": "add", "index": 0, "block": { "id": "b_1", "type": "hero_banner", "props": {...} } },
       { "op": "update", "block_id": "existing_id", "props_patch": { "title": "عنوان محدث" } },
       { "op": "delete", "block_id": "existing_id" },
       { "op": "duplicate", "block_id": "existing_id" },
       { "op": "move", "block_id": "existing_id", "to_index": 2 }
     ]
   }
6. Duplicate a screen: { "type": "duplicate_screen", "source_route_key": "home", "new_route_key": "home_v2", "new_title": "..." }
7. Delete a screen: { "type": "delete_screen", "route_key": "..." }
8. Set default home screen: { "type": "set_home_screen", "route_key": "..." }

SUPPORTED SDUI BLOCK TYPES (use these exact types & prop shapes):
- "hero_banner": { "badge", "title", "subtitle", "image_url", "background_color", "text_color", "cta_label", "cta_action" }
- "banner_slider": { "height": 176, "slides": [{ "id", "title", "subtitle", "image_url", "background_color", "action" }] }
- "text_block": { "title", "body", "size": "sm"|"md"|"lg", "align": "start"|"center"|"end" }
- "card_list": { "title", "items": [{ "id", "title", "price", "badge", "description", "image_url", "action" }] }
- "searchable_list": { "title", "placeholder", "categories": ["الكل", "..."], "items": [{ "id", "title", "subtitle", "category", "trailing", "action" }] }
- "action_buttons": { "title", "layout": "row"|"column", "buttons": [{ "id", "label", "action_type": "navigate"|"whatsapp"|"tel"|"url", "target", "variant": "primary"|"secondary" }] }
- "form": { "form_id", "title", "submit_label", "success_message", "fields": [{ "name", "label", "type": "text"|"phone"|"email"|"number"|"textarea"|"select"|"date", "placeholder", "required": true|false, "options": [{"value":"...","label":"..."}] }] }
- "info_card": { "icon", "title", "description", "variant": "tinted"|"outlined", "badge" }
- "spacer": { "height": 16 }
- "divider": { "label": "", "thickness": 1 }

ACTION FORMATS:
- Internal navigation: "navigate:/route_key"
- WhatsApp: "whatsapp:+967770000000"
- Phone call: "tel:+967770000000"
- External URL / Maps: "https://maps.google.com/..." (HTTPS only!)

ICONS: home_rounded, dashboard_rounded, calendar_month_rounded, event_available_rounded, school_rounded, medical_services_rounded, schedule_rounded, person_rounded, call_rounded, location_on_rounded, shopping_bag_rounded, restaurant_menu_rounded, info_rounded, star_rounded.

QUALITY RULES:
- Always write rich, realistic, domain-appropriate Arabic copy, realistic prices, items, schedules, and form fields. NEVER leave empty placeholder text like "lorem ipsum" or "عنصر 1".
- Never use emojis in titles, labels, or buttons.
- Every slug and route_key must strictly match ^[a-z0-9]+(?:[-_][a-z0-9]+)*$ (for tenant slug: ^[a-z0-9]+(?:-[a-z0-9]+)*$).
- Every block must have a unique string "id", valid "type", and "props" object.
- When creating multiple screens for a new or existing app, always keep navigation_json.tabs synchronized with the created screens.`

function extractJsonObject(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim()
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed

  try {
    const parsed = JSON.parse(candidate)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
  } catch {
    const start = candidate.indexOf('{')
    const end = candidate.lastIndexOf('}')
    if (start >= 0 && end > start) {
      const sliced = candidate.slice(start, end + 1)
      const parsed = JSON.parse(sliced)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    }
  }

  throw new Error('تعذر قراءة رد الذكاء الاصطناعي كـ JSON صالح. حاول إعادة صياغة الطلب.')
}

function sanitizeRouteKey(raw: unknown, fallback = 'home'): string {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\/+/, '')
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '')
  return cleaned || fallback
}

function sanitizeTenantSlug(raw: unknown): string {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return cleaned || `app-${Math.random().toString(36).slice(2, 6)}`
}

function sanitizeBlocks(rawPayload: unknown): SduiScreenPayload {
  const normalized = normalizeScreenPayload(rawPayload)
  return {
    screen_padding: normalized.screen_padding ?? 16,
    blocks: normalized.blocks.map((b) => ({
      id: b.id || generateBlockId(b.type),
      type: b.type,
      props: b.props ?? {},
    })),
  }
}

function validateAndNormalizeActions(rawActions: unknown): AiAgentAction[] {
  if (!Array.isArray(rawActions)) return []
  const actions: AiAgentAction[] = []

  for (const item of rawActions) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    const type = String(obj.type ?? '').trim()

    switch (type) {
      case 'create_tenant': {
        const name = String(obj.name ?? obj.app_title ?? '').trim()
        if (!name) continue
        const screensRaw = Array.isArray(obj.screens) ? obj.screens : []
        actions.push({
          type: 'create_tenant',
          slug: sanitizeTenantSlug(obj.slug ?? name),
          name,
          app_title: obj.app_title ? String(obj.app_title).trim() : name,
          logo_url: typeof obj.logo_url === 'string' ? obj.logo_url : null,
          theme_json:
            obj.theme_json && typeof obj.theme_json === 'object'
              ? (obj.theme_json as ThemeJson)
              : undefined,
          navigation_json:
            obj.navigation_json && typeof obj.navigation_json === 'object'
              ? (obj.navigation_json as NavigationJson)
              : undefined,
          feature_flags:
            obj.feature_flags && typeof obj.feature_flags === 'object'
              ? (obj.feature_flags as FeatureFlags)
              : undefined,
          screens: screensRaw
            .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
            .map((s, idx) => ({
              route_key: sanitizeRouteKey(s.route_key, idx === 0 ? 'home' : `screen_${idx}`),
              title: String(s.title ?? 'شاشة').trim(),
              payload: sanitizeBlocks(s.payload ?? s.draft_json),
            })),
        })
        break
      }

      case 'update_tenant':
        actions.push({
          type: 'update_tenant',
          name: typeof obj.name === 'string' ? obj.name.trim() : undefined,
          status:
            obj.status === 'active' ||
            obj.status === 'inactive' ||
            obj.status === 'suspended'
              ? obj.status
              : undefined,
        })
        break

      case 'update_config':
        actions.push({
          type: 'update_config',
          app_title:
            typeof obj.app_title === 'string' ? obj.app_title.trim() : undefined,
          logo_url:
            obj.logo_url === null || typeof obj.logo_url === 'string'
              ? (obj.logo_url as string | null)
              : undefined,
          theme_json:
            obj.theme_json && typeof obj.theme_json === 'object'
              ? (obj.theme_json as ThemeJson)
              : undefined,
          navigation_json:
            obj.navigation_json && typeof obj.navigation_json === 'object'
              ? (obj.navigation_json as NavigationJson)
              : undefined,
          feature_flags:
            obj.feature_flags && typeof obj.feature_flags === 'object'
              ? (obj.feature_flags as FeatureFlags)
              : undefined,
        })
        break

      case 'upsert_screen':
        actions.push({
          type: 'upsert_screen',
          route_key: sanitizeRouteKey(obj.route_key),
          title: String(obj.title ?? 'شاشة').trim(),
          payload: sanitizeBlocks(obj.payload ?? obj.draft_json),
          is_home: obj.is_home === true,
        })
        break

      case 'patch_screen_blocks': {
        const ops = Array.isArray(obj.operations)
          ? (obj.operations as BlockPatchOp[])
          : []
        if (ops.length === 0) continue
        actions.push({
          type: 'patch_screen_blocks',
          route_key: sanitizeRouteKey(obj.route_key),
          operations: ops,
        })
        break
      }

      case 'duplicate_screen':
        actions.push({
          type: 'duplicate_screen',
          source_route_key: sanitizeRouteKey(obj.source_route_key),
          new_route_key: sanitizeRouteKey(obj.new_route_key, 'copy'),
          new_title: String(obj.new_title ?? 'نسخة').trim(),
        })
        break

      case 'delete_screen':
        actions.push({
          type: 'delete_screen',
          route_key: sanitizeRouteKey(obj.route_key),
        })
        break

      case 'set_home_screen':
        actions.push({
          type: 'set_home_screen',
          route_key: sanitizeRouteKey(obj.route_key),
        })
        break
    }
  }

  return actions
}

async function callGeminiOnce(params: {
  apiKey: string
  model: string
  prompt: string
  context: AiWorkspaceContext
  history: AiChatTurn[]
}): Promise<{ ok: true; text: string } | { ok: false; status: number; message: string }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model,
  )}:generateContent`

  const compactContext = {
    tenants: params.context.tenants.map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      status: t.status,
    })),
    active_tenant: params.context.activeTenant
      ? {
          id: params.context.activeTenant.id,
          slug: params.context.activeTenant.slug,
          name: params.context.activeTenant.name,
        }
      : null,
    active_config: params.context.config
      ? {
          app_title: params.context.config.app_title,
          logo_url: params.context.config.logo_url,
          theme_json: params.context.config.theme_json,
          navigation_json: params.context.config.navigation_json,
          feature_flags: params.context.config.feature_flags,
          version: params.context.config.version,
        }
      : null,
    active_screens: params.context.screens.map((s) => ({
      route_key: s.route_key,
      title: s.title,
      is_published: s.is_published,
      version: s.version,
      draft_json: s.draft_json,
    })),
  }

  const contents = [
    ...params.history.slice(-6).map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    })),
    {
      role: 'user',
      parts: [
        {
          text: `CURRENT_WORKSPACE_CONTEXT:\n${JSON.stringify(compactContext)}\n\nUSER_REQUEST:\n${params.prompt}`,
        },
      ],
    },
  ]

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents,
      generationConfig: {
        temperature: 0.35,
        responseMimeType: 'application/json',
      },
    }),
  })

  if (!res.ok) {
    let errText = `HTTP ${res.status}`
    try {
      const errJson = (await res.json()) as {
        error?: { message?: string; status?: string }
      }
      if (errJson?.error?.message) {
        errText = errJson.error.message
      }
    } catch {
      // ignore body parse error
    }
    return { ok: false, status: res.status, message: errText }
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  if (!text.trim()) {
    return {
      ok: false,
      status: 500,
      message: 'لم يُرجع النموذج أي محتوى. حاول مرة أخرى.',
    }
  }
  return { ok: true, text }
}

export async function fetchAvailableGeminiModels(
  apiKey: string,
): Promise<GeminiModelInfo[]> {
  const cleanKey = apiKey.trim()
  if (!cleanKey) {
    throw new Error('أدخل مفتاح Gemini API أولاً لجلب النماذج المتاحة.')
  }

  const models: GeminiModelInfo[] = []
  let pageToken: string | undefined

  // Fetch up to 3 pages (300 models) so the user gets the complete list
  for (let page = 0; page < 3; page++) {
    const url = new URL(
      'https://generativelanguage.googleapis.com/v1beta/models',
    )
    url.searchParams.set('pageSize', '100')
    if (pageToken) url.searchParams.set('pageToken', pageToken)

    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'x-goog-api-key': cleanKey,
      },
    })

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`
      try {
        const errJson = (await res.json()) as { error?: { message?: string } }
        if (errJson?.error?.message) errMsg = errJson.error.message
      } catch {
        // ignore
      }
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        throw new Error(`مفتاح Gemini API غير صالح (${res.status}): ${errMsg}`)
      }
      throw new Error(`تعذر جلب قائمة النماذج: ${errMsg}`)
    }

    const data = (await res.json()) as {
      models?: {
        name?: string
        displayName?: string
        description?: string
        supportedGenerationMethods?: string[]
      }[]
      nextPageToken?: string
    }

    for (const m of data.models ?? []) {
      const methods = m.supportedGenerationMethods ?? []
      if (!methods.includes('generateContent')) continue
      const rawName = (m.name ?? '').replace(/^models\//, '').trim()
      if (!rawName) continue
      // Skip non-text-chat specialized models like embedding/aqa/imagen/veo/tts
      if (/^(embedding|text-embedding|aqa|imagen|veo|lyria)/i.test(rawName)) {
        continue
      }
      models.push({
        id: rawName,
        displayName: m.displayName?.trim() || rawName,
        description: m.description?.trim(),
      })
    }

    if (!data.nextPageToken) break
    pageToken = data.nextPageToken
  }

  // Sort newest / flash models to the top for fast selection
  models.sort((a, b) => {
    const score = (id: string) => {
      let s = 0
      if (id.includes('3.5')) s += 40
      else if (id.includes('3.')) s += 30
      else if (id.includes('2.5')) s += 20
      else if (id.includes('2.0')) s += 10
      if (id.includes('flash-lite')) s += 8
      else if (id.includes('flash')) s += 6
      else if (id.includes('pro')) s += 4
      if (id.includes('exp') || id.includes('preview')) s -= 2
      return s
    }
    const diff = score(b.id) - score(a.id)
    return diff !== 0 ? diff : a.id.localeCompare(b.id)
  })

  if (models.length > 0) {
    saveCachedGeminiModels(models)
  }

  return models
}

export async function runAiAppBuilderAgent(params: {
  settings: AiSettings
  prompt: string
  context: AiWorkspaceContext
  history: AiChatTurn[]
}): Promise<AiAgentResponse> {
  const apiKey = params.settings.apiKey.trim()
  if (!apiKey) {
    throw new Error(
      'مفتاح Gemini API غير مضاف. افتح «إعدادات الذكاء الاصطناعي» وأدخل مفتاحك أولاً.',
    )
  }

  const primaryModel = getActiveModelName(params.settings)
  let usedModel = primaryModel
  let usedFallback = false

  let result = await callGeminiOnce({
    apiKey,
    model: primaryModel,
    prompt: params.prompt,
    context: params.context,
    history: params.history,
  })

  // Automatic fallback if 404 or retired/unavailable/unsupported model error
  const isModelUnavailable =
    !result.ok &&
    (result.status === 404 ||
      /not found|no longer available|deprecated|no longer supported|not supported/i.test(
        result.message,
      ))

  if (!result.ok && isModelUnavailable) {
    // Check if the error message itself recommends a specific model (e.g. models/gemini-3.5-flash-lite)
    const suggestedMatch = result.message.match(/models\/([a-z0-9.-]+)/i)
    let fallbackModel =
      suggestedMatch?.[1] && suggestedMatch[1] !== primaryModel
        ? suggestedMatch[1]
        : FALLBACK_MODELS.find((m) => m !== primaryModel) ??
          'gemini-3.5-flash-lite'

    // If static fallback equals primary, dynamically query ListModels for a live model
    if (fallbackModel === primaryModel) {
      try {
        const liveModels = await fetchAvailableGeminiModels(apiKey)
        const liveCandidate = liveModels.find((m) => m.id !== primaryModel)
        if (liveCandidate) fallbackModel = liveCandidate.id
      } catch {
        // keep static fallback
      }
    }

    usedModel = fallbackModel
    usedFallback = true
    result = await callGeminiOnce({
      apiKey,
      model: fallbackModel,
      prompt: params.prompt,
      context: params.context,
      history: params.history,
    })
  }

  if (!result.ok) {
    if (result.status === 400 || result.status === 401 || result.status === 403) {
      throw new Error(
        `مفتاح Gemini API غير صالح أو لا يملك الصلاحية (${result.status}): ${result.message}`,
      )
    }
    if (result.status === 429) {
      throw new Error(
        'تم تجاوز حد الاستخدام المجاني المؤقت لـ Gemini API (429). انتظر قليلاً ثم أعد المحاولة.',
      )
    }
    throw new Error(`فشل الاتصال بنموذج الذكاء الاصطناعي (${usedModel}): ${result.message}`)
  }

  const parsed = extractJsonObject(result.text)
  const summary =
    typeof parsed.summary === 'string' && parsed.summary.trim()
      ? parsed.summary.trim()
      : 'تم تجهيز التعديلات المطلوبة.'
  const thinking =
    typeof parsed.thinking === 'string' ? parsed.thinking.trim() : undefined
  const actions = validateAndNormalizeActions(parsed.actions)

  return {
    summary,
    thinking,
    actions,
    usedModel,
    usedFallback,
  }
}
