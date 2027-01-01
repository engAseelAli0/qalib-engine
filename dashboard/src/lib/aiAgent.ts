import {
  FALLBACK_MODELS,
  getActiveModelName,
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
  | { ok: false; status: number; message: string }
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
    try {
      const errJson = (await res.json()) as { error?: { message?: string } }
      if (errJson?.error?.message) errText = errJson.error.message
    } catch {
      // ignore
    }
    return { ok: false, status: res.status, message: errText }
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
  let finalText = ''

  for (let stepNum = 0; stepNum < MAX_AGENT_STEPS; stepNum++) {
    let response = await callGeminiWithTools({
      apiKey,
      model: activeModel,
      contents,
      includeTools: true,
    })

    // Automatic 1-time fallback if 404 or retired/unavailable model
    const isModelUnavailable =
      !response.ok &&
      (response.status === 404 ||
        /not found|no longer available|deprecated|no longer supported|not supported/i.test(
          response.message,
        ))

    if (!response.ok && isModelUnavailable && !usedFallback) {
      const suggestedMatch = response.message.match(/models\/([a-z0-9.-]+)/i)
      let fallbackModel =
        suggestedMatch?.[1] && suggestedMatch[1] !== activeModel
          ? suggestedMatch[1]
          : FALLBACK_MODELS.find((m) => m !== activeModel) ??
            'gemini-3.5-flash-lite'

      if (fallbackModel === activeModel) {
        try {
          const liveModels = await fetchAvailableGeminiModels(apiKey)
          const candidate = liveModels.find((m) => m.id !== activeModel)
          if (candidate) fallbackModel = candidate.id
        } catch {
          // keep fallback
        }
      }

      activeModel = fallbackModel
      usedFallback = true
      response = await callGeminiWithTools({
        apiKey,
        model: activeModel,
        contents,
        includeTools: true,
      })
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
      if (response.status === 429) {
        throw new Error(
          'تم تجاوز حد الاستخدام المجاني المؤقت لـ Gemini API (429). انتظر قليلاً ثم أعد المحاولة.',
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

      responseParts.push({
        functionResponse: {
          name: fc.name,
          response: {
            ok: execOut.ok,
            ...(execOut.data !== undefined ? { result: execOut.data } : {}),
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
