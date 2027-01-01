export type AiExecutionMode = 'draft' | 'auto_publish'

export interface GeminiModelInfo {
  id: string
  displayName: string
  description?: string
}

export interface AiSettings {
  apiKey: string
  model: string
  customModel: string
  useCustomModel: boolean
  executionMode: AiExecutionMode
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'

export const AI_MODEL_PRESETS: GeminiModelInfo[] = [
  {
    id: 'gemini-3.5-flash-lite',
    displayName: 'Gemini 3.5 Flash-Lite (افتراضي)',
  },
  {
    id: 'gemini-3.5-flash',
    displayName: 'Gemini 3.5 Flash',
  },
  {
    id: 'gemini-2.5-flash-lite',
    displayName: 'Gemini 2.5 Flash-Lite',
  },
]

export const FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.5-flash-lite',
]

const RETIRED_DEFAULTS = new Set(['gemini-2.5-flash', 'gemini-2.0-flash'])

const STORAGE_KEYS = {
  apiKey: 'qalib_ai_gemini_api_key',
  model: 'qalib_ai_gemini_model',
  customModel: 'qalib_ai_gemini_custom_model',
  useCustomModel: 'qalib_ai_gemini_use_custom',
  executionMode: 'qalib_ai_execution_mode',
  cachedModels: 'qalib_ai_gemini_cached_models',
} as const

export function loadAiSettings(): AiSettings {
  try {
    const apiKey = localStorage.getItem(STORAGE_KEYS.apiKey) ?? ''
    const storedModel = localStorage.getItem(STORAGE_KEYS.model) || ''
    const model =
      !storedModel || RETIRED_DEFAULTS.has(storedModel)
        ? DEFAULT_GEMINI_MODEL
        : storedModel
    const customModel = localStorage.getItem(STORAGE_KEYS.customModel) ?? ''
    const useCustomModel =
      localStorage.getItem(STORAGE_KEYS.useCustomModel) === 'true'
    const rawMode = localStorage.getItem(STORAGE_KEYS.executionMode)
    const executionMode: AiExecutionMode =
      rawMode === 'auto_publish' ? 'auto_publish' : 'draft'

    return {
      apiKey,
      model,
      customModel,
      useCustomModel,
      executionMode,
    }
  } catch {
    return {
      apiKey: '',
      model: DEFAULT_GEMINI_MODEL,
      customModel: '',
      useCustomModel: false,
      executionMode: 'draft',
    }
  }
}

export function saveAiSettings(settings: AiSettings): void {
  localStorage.setItem(STORAGE_KEYS.apiKey, settings.apiKey.trim())
  localStorage.setItem(STORAGE_KEYS.model, settings.model)
  localStorage.setItem(STORAGE_KEYS.customModel, settings.customModel.trim())
  localStorage.setItem(
    STORAGE_KEYS.useCustomModel,
    String(settings.useCustomModel),
  )
  localStorage.setItem(STORAGE_KEYS.executionMode, settings.executionMode)
}

export function clearAiApiKey(): void {
  localStorage.removeItem(STORAGE_KEYS.apiKey)
  localStorage.removeItem(STORAGE_KEYS.cachedModels)
}

export function loadCachedGeminiModels(): GeminiModelInfo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cachedModels)
    if (!raw) return AI_MODEL_PRESETS
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return AI_MODEL_PRESETS
    return parsed as GeminiModelInfo[]
  } catch {
    return AI_MODEL_PRESETS
  }
}

export function saveCachedGeminiModels(models: GeminiModelInfo[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.cachedModels, JSON.stringify(models))
  } catch {
    // ignore quota errors
  }
}

export function getActiveModelName(settings: AiSettings): string {
  if (settings.useCustomModel && settings.customModel.trim()) {
    return settings.customModel.trim()
  }
  return settings.model || DEFAULT_GEMINI_MODEL
}
