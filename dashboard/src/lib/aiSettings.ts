export type AiExecutionMode = 'draft' | 'auto_publish'

export interface AiSettings {
  apiKey: string
  model: string
  customModel: string
  useCustomModel: boolean
  executionMode: AiExecutionMode
}

export const AI_MODEL_PRESETS: { value: string; label: string }[] = [
  { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (افتراضي — مجاني وسريع)' },
  { value: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (خفيف جداً)' },
  { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (بديل مستقر)' },
]

export const FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.5-flash-lite',
]

const STORAGE_KEYS = {
  apiKey: 'qalib_ai_gemini_api_key',
  model: 'qalib_ai_gemini_model',
  customModel: 'qalib_ai_gemini_custom_model',
  useCustomModel: 'qalib_ai_gemini_use_custom',
  executionMode: 'qalib_ai_execution_mode',
} as const

export function loadAiSettings(): AiSettings {
  try {
    const apiKey = localStorage.getItem(STORAGE_KEYS.apiKey) ?? ''
    const model = localStorage.getItem(STORAGE_KEYS.model) || 'gemini-2.5-flash'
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
      model: 'gemini-2.5-flash',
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
}

export function getActiveModelName(settings: AiSettings): string {
  if (settings.useCustomModel && settings.customModel.trim()) {
    return settings.customModel.trim()
  }
  return settings.model || 'gemini-2.5-flash'
}
