import {
  FALLBACK_MODELS,
  getActiveModelName,
  loadCachedGeminiModels,
  saveCachedGeminiModels,
  type AiSettings,
  type GeminiModelInfo,
} from './aiSettings'
import {
  AI_TOOL_DECLARATIONS,
  SDUI_AGENT_SYSTEM_PROMPT,
} from './aiToolDeclarations'
import {
  describeToolStartAr,
  executeAgentToolCall,
  type ToolRunContext,
} from './aiToolRunner'
import type { AiUndoSnapshot } from './aiExecutor'
import type { ScreenRecord, Tenant, TenantConfig } from '../types/sdui'

export interface AiWorkspaceContext {
  userId: string
  tenants: Tenant[]
  activeTenant: Tenant | null
  config: TenantConfig | null
  screens: ScreenRecord[]
}

export interface AiChatTurn {
  role: 'user' | 'model'
  text: string
}

export interface AgentLiveStep {
  id: string
  toolName: string
  label: string
  status: 'running' | 'done' | 'error'
  detail?: string
}

export interface AgentRunReport {
  summary: string
  steps: AgentLiveStep[]
  addedItems: string[]
  updatedItems: string[]
  failedItems: string[]
  usedModel: string
  usedFallback: boolean
  undoSnapshot: AiUndoSnapshot | null
  modifiedScreenIds: string[]
  targetTenantId: string | null
  createdTenant?: Tenant
  publishedImmediately: boolean
}

interface GeminiFunctionCall {
  name: string
  args?: Record<string, unknown>
}

interface GeminiPart {
  text?: string
  functionCall?: GeminiFunctionCall
  functionResponse?: {
    name: string
    response: Record<string, unknown>
  }
}

interface GeminiContent {
  role: 'user' | 'model' | 'function'
  parts: GeminiPart[]
}

const MAX_AGENT_STEPS = 8

export async function fetchAvailableGeminiModels(
  apiKey: string,
): Promise<GeminiModelInfo[]> {
  const cleanKey = apiKey.trim()
  if (!cleanKey) {
    throw new Error('أدخل مفتاح Gemini API أولاً لجلب النماذج المتاحة.')
  }

  const models: GeminiModelInfo[] = []
  let pageToken: string | undefined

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

  models.sort((a, b) => {
    const score = (id: string) => {
      let s = 0
      if (id.includes('3.5')) s += 40
      else if (id.includes('3.')) s += 30
      else if (id.includes('2.5')) s += 20
      else if (id.includes('2.0')) s += 10
      if (id.includes('pro')) s += 9
      else if (id.includes('flash') && !id.includes('lite')) s += 8
      else if (id.includes('flash-lite')) s += 7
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

async function callGeminiWithTools(params: {
  apiKey: string
  model: string
  contents: GeminiContent[]
  includeTools: boolean
}): Promise<
  | { ok: true; content: GeminiContent }
  | { ok: false; status: number; errorStatus?: string; message: string }
> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model,
  )}:generateContent`

  const body: Record<string, unknown> = {
    systemInstruction: {
      parts: [{ text: SDUI_AGENT_SYSTEM_PROMPT }],
    },
    contents: params.contents,
    generationConfig: {
      temperature: 0.25,
      maxOutputTokens: 8192,
    },
  }

  if (params.includeTools) {
    body.tools = [{ functionDeclarations: AI_TOOL_DECLARATIONS }]
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey,
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    let errText = `HTTP ${res.status}`
    let errStatus: string | undefined
    try {
      const errJson = (await res.json()) as {
        error?: { message?: string; status?: string }
      }
      if (errJson?.error?.message) errText = errJson.error.message
      if (errJson?.error?.status) errStatus = errJson.error.status
    } catch {
      // ignore
    }
    return { ok: false, status: res.status, errorStatus: errStatus, message: errText }
  }

  const data = (await res.json()) as {
    candidates?: { content?: GeminiContent }[]
  }
  const content = data.candidates?.[0]?.content
  if (!content || !Array.isArray(content.parts) || content.parts.length === 0) {
    return {
      ok: false,
      status: 500,
      message: 'لم يُرجع النموذج أي استجابة صالحة.',
    }
  }
  return { ok: true, content }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function classifyFallbackReason(err: {
  status: number
  errorStatus?: string
  message: string
}): 'overloaded' | 'unavailable_model' | null {
  const combined = `${err.errorStatus ?? ''} ${err.message}`
  if (
    err.status === 503 ||
    err.status === 429 ||
    /high demand|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|too many requests|rate limit/i.test(
      combined,
    )
  ) {
    return 'overloaded'
  }
  if (
    err.status === 404 ||
    /not found|no longer available|deprecated|no longer supported|not supported/i.test(
      combined,
    )
  ) {
    return 'unavailable_model'
  }
  return null
}

async function pickAlternateModel(
  activeModel: string,
  errorMessage: string,
  apiKey: string,
): Promise<string> {
  const suggestedMatch = errorMessage.match(/models\/([a-z0-9.-]+)/i)
  if (suggestedMatch?.[1] && suggestedMatch[1] !== activeModel) {
    return suggestedMatch[1]
  }

  const cached = loadCachedGeminiModels()
  const fromCached = cached.find((m) => m.id !== activeModel)
  if (fromCached) return fromCached.id

  const fromPresets = FALLBACK_MODELS.find((m) => m !== activeModel)
  if (fromPresets) return fromPresets

  try {
    const liveModels = await fetchAvailableGeminiModels(apiKey)
    const fromLive = liveModels.find((m) => m.id !== activeModel)
    if (fromLive) return fromLive.id
  } catch {
    // keep default fallback
  }

  return 'gemini-3.5-flash-lite'
}

export async function runMultiStepAiAgent(params: {
  settings: AiSettings
  prompt: string
  context: AiWorkspaceContext
  history: AiChatTurn[]
  onStepsChange: (steps: AgentLiveStep[]) => void
}): Promise<AgentRunReport> {
  const apiKey = params.settings.apiKey.trim()
  if (!apiKey) {
    throw new Error(
      'مفتاح Gemini API غير مضاف. افتح «إعدادات الذكاء الاصطناعي» وأدخل مفتاحك أولاً.',
    )
  }

  let activeModel = getActiveModelName(params.settings)
  let usedFallback = false

  const ctxSnapshot = {
    execution_mode: params.settings.executionMode,
    active_tenant: params.context.activeTenant
      ? {
          tenant_id: params.context.activeTenant.id,
          slug: params.context.activeTenant.slug,
          name: params.context.activeTenant.name,
        }
      : null,
    tenants_summary: params.context.tenants.map((t) => ({
      tenant_id: t.id,
      slug: t.slug,
      name: t.name,
    })),
    active_screens_summary: params.context.screens.map((s) => ({
      screen_id: s.id,
      route_key: s.route_key,
      title: s.title,
      components_count: s.draft_json.blocks.length,
    })),
  }

  const contents: GeminiContent[] = [
    ...params.history.slice(-12).map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user',
      parts: [
        {
          text: `WORKSPACE_SUMMARY:\n${JSON.stringify(ctxSnapshot)}\n\nUSER_REQUEST:\n${params.prompt}`,
        },
      ],
    },
  ]

  const toolCtx: ToolRunContext = {
    userId: params.context.userId,
    mode: params.settings.executionMode,
    activeTenantId: params.context.activeTenant?.id ?? null,
    targetTenantId: params.context.activeTenant?.id ?? null,
    undoSnapshot: null,
    modifiedScreenIds: new Set<string>(),
    addedItems: [],
    updatedItems: [],
    failedItems: [],
    publishedAny: false,
  }

  const liveSteps: AgentLiveStep[] = []
  const failedCallCounts = new Map<string, number>()
  let finalText = ''

  for (let stepNum = 0; stepNum < MAX_AGENT_STEPS; stepNum++) {
    let response = await callGeminiWithTools({
      apiKey,
      model: activeModel,
      contents,
      includeTools: true,
    })

    // Automatic 1-time fallback on 503, 429, high demand / UNAVAILABLE / RESOURCE_EXHAUSTED, or 404
    const fallbackReason = !response.ok
      ? classifyFallbackReason(response)
      : null

    if (!response.ok && fallbackReason && !usedFallback) {
      const fallbackModel = await pickAlternateModel(
        activeModel,
        response.message,
        apiKey,
      )

      const fallbackStepId = `step_fallback_${stepNum}_${Date.now()}`
      const noticeLabel =
        fallbackReason === 'overloaded'
          ? `الموديل مزدحم (${response.status})، جاري التبديل لموديل بديل (${fallbackModel})...`
          : `النموذج غير متاح، جاري التبديل إلى (${fallbackModel})...`

      liveSteps.push({
        id: fallbackStepId,
        toolName: 'model_fallback',
        label: noticeLabel,
        status: 'running',
      })
      params.onStepsChange([...liveSteps])

      if (fallbackReason === 'overloaded') {
        await delay(1500)
      }

      activeModel = fallbackModel
      usedFallback = true
      response = await callGeminiWithTools({
        apiKey,
        model: activeModel,
        contents,
        includeTools: true,
      })

      const fIdx = liveSteps.findIndex((s) => s.id === fallbackStepId)
      if (fIdx >= 0) {
        liveSteps[fIdx] = {
          ...liveSteps[fIdx],
          label: response.ok
            ? `تم التبديل بنجاح إلى الموديل البديل (${activeModel})`
            : `تعذر الاتصال أيضاً بالموديل البديل (${activeModel})`,
          status: response.ok ? 'done' : 'error',
          detail: response.ok ? undefined : response.message,
        }
        params.onStepsChange([...liveSteps])
      }
    }

    if (!response.ok) {
      if (
        response.status === 400 ||
        response.status === 401 ||
        response.status === 403
      ) {
        throw new Error(
          `مفتاح Gemini API غير صالح أو لا يملك الصلاحية (${response.status}): ${response.message}`,
        )
      }
      if (
        response.status === 429 ||
        /RESOURCE_EXHAUSTED/i.test(
          `${response.errorStatus ?? ''} ${response.message}`,
        )
      ) {
        throw new Error(
          'تم تجاوز حد الاستخدام المجاني المؤقت لـ Gemini API (429). انتظر قليلاً ثم أعد المحاولة.',
        )
      }
      if (
        response.status === 503 ||
        /high demand|UNAVAILABLE/i.test(
          `${response.errorStatus ?? ''} ${response.message}`,
        )
      ) {
        throw new Error(
          `الخادم مزدحم مؤقتاً (${response.status}) حتى بعد التبديل للموديل البديل (${activeModel}). أعد المحاولة بعد لحظات.`,
        )
      }
      throw new Error(
        `فشل الاتصال بنموذج الذكاء الاصطناعي (${activeModel}): ${response.message}`,
      )
    }

    const modelContent = response.content
    contents.push({
      role: 'model',
      parts: modelContent.parts,
    })

    const functionCalls = modelContent.parts
      .map((p) => p.functionCall)
      .filter((fc): fc is GeminiFunctionCall => Boolean(fc && fc.name))

    // Collect any assistant prose text
    const stepText = modelContent.parts
      .map((p) => p.text ?? '')
      .join('\n')
      .trim()

    if (functionCalls.length === 0) {
      finalText = stepText
      break
    }

    // Execute every requested tool call sequentially and stream live progress
    const responseParts: GeminiPart[] = []
    for (const fc of functionCalls) {
      const args =
        fc.args && typeof fc.args === 'object' ? fc.args : {}
      const callSignature = `${fc.name}::${JSON.stringify(args)}`
      const priorFailures = failedCallCounts.get(callSignature) ?? 0

      if (priorFailures >= 2) {
        const blockedMsg = `تم إيقاف تكرار الاستدعاء الفاشل (${fc.name}) بعد محاولتين متتاليتين بنفس المعطيات.`
        liveSteps.push({
          id: `step_blocked_${stepNum}_${liveSteps.length}`,
          toolName: fc.name,
          label: blockedMsg,
          status: 'error',
          detail:
            'توقف عن إعادة نفس الطلب؛ استخدم فقط المكونات المسموحة أو أبلغ المستخدم.',
        })
        params.onStepsChange([...liveSteps])
        toolCtx.failedItems.push(blockedMsg)

        responseParts.push({
          functionResponse: {
            name: fc.name,
            response: {
              ok: false,
              error: blockedMsg,
              stop_retrying: true,
              instruction:
                'ممنوع تكرار نفس الاستدعاء الفاشل. عدّل المكونات لتطابق allowed_components و required_fields أو أنهِ المهمة بملخص واضح للمستخدم.',
            },
          },
        })
        continue
      }

      const stepId = `step_${stepNum}_${liveSteps.length}`
      const runningStep: AgentLiveStep = {
        id: stepId,
        toolName: fc.name,
        label: describeToolStartAr(fc.name, args),
        status: 'running',
      }
      liveSteps.push(runningStep)
      params.onStepsChange([...liveSteps])

      const execOut = await executeAgentToolCall(fc.name, args, toolCtx)

      if (!execOut.ok) {
        failedCallCounts.set(callSignature, priorFailures + 1)
      }

      const idx = liveSteps.findIndex((s) => s.id === stepId)
      if (idx >= 0) {
        liveSteps[idx] = {
          ...liveSteps[idx],
          label: execOut.labelAr,
          status: execOut.ok ? 'done' : 'error',
          detail: execOut.error,
        }
        params.onStepsChange([...liveSteps])
      }

      const structuredErrorFields =
        !execOut.ok &&
        execOut.data &&
        typeof execOut.data === 'object' &&
        !Array.isArray(execOut.data)
          ? (execOut.data as Record<string, unknown>)
          : {}

      responseParts.push({
        functionResponse: {
          name: fc.name,
          response: {
            ok: execOut.ok,
            ...(execOut.ok && execOut.data !== undefined
              ? { result: execOut.data }
              : {}),
            ...(!execOut.ok ? structuredErrorFields : {}),
            ...(execOut.error ? { error: execOut.error } : {}),
          },
        },
      })
    }

    contents.push({
      role: 'user',
      parts: responseParts,
    })
  }

  // If Auto-Publish mode is enabled and screens were modified without explicit publish_changes, publish now.
  if (
    params.settings.executionMode === 'auto_publish' &&
    toolCtx.targetTenantId &&
    toolCtx.modifiedScreenIds.size > 0 &&
    !toolCtx.publishedAny
  ) {
    const pubStepId = `step_autopub_${Date.now()}`
    liveSteps.push({
      id: pubStepId,
      toolName: 'publish_changes',
      label: 'جاري النشر الفوري للتعديلات (Auto-Publish)...',
      status: 'running',
    })
    params.onStepsChange([...liveSteps])

    const pubOut = await executeAgentToolCall(
      'publish_changes',
      {
        tenant_id: toolCtx.targetTenantId,
        screen_ids: Array.from(toolCtx.modifiedScreenIds),
      },
      toolCtx,
    )
    const idx = liveSteps.findIndex((s) => s.id === pubStepId)
    if (idx >= 0) {
      liveSteps[idx] = {
        ...liveSteps[idx],
        label: pubOut.labelAr,
        status: pubOut.ok ? 'done' : 'error',
        detail: pubOut.error,
      }
      params.onStepsChange([...liveSteps])
    }
  }

  // If the loop reached MAX_AGENT_STEPS without a final prose summary, request a brief summary
  if (!finalText) {
    try {
      const wrapUp = await callGeminiWithTools({
        apiKey,
        model: activeModel,
        includeTools: false,
        contents: [
          ...contents,
          {
            role: 'user',
            parts: [
              {
                text: 'قدّم الآن ملخصاً عربياً واضحاً ومختصراً لكل ما تم إضافته وتعديله ونتيجة التحقق.',
              },
            ],
          },
        ],
      })
      if (wrapUp.ok) {
        finalText = wrapUp.content.parts
          .map((p) => p.text ?? '')
          .join('\n')
          .trim()
      }
    } catch {
      // Fallback summary below
    }
  }

  if (!finalText) {
    finalText =
      toolCtx.addedItems.length > 0 || toolCtx.updatedItems.length > 0
        ? 'تم تنفيذ الخطوات المطلوبة وتحديث التطبيق بنجاح.'
        : 'تمت معالجة الطلب.'
  }

  return {
    summary: finalText,
    steps: liveSteps,
    addedItems: toolCtx.addedItems,
    updatedItems: toolCtx.updatedItems,
    failedItems: toolCtx.failedItems,
    usedModel: activeModel,
    usedFallback,
    undoSnapshot: toolCtx.undoSnapshot,
    modifiedScreenIds: Array.from(toolCtx.modifiedScreenIds),
    targetTenantId: toolCtx.targetTenantId,
    createdTenant: toolCtx.createdTenant,
    publishedImmediately: toolCtx.publishedAny,
  }
}
