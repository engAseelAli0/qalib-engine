import { useEffect, useState, type FormEvent } from 'react'
import {
  Eye,
  EyeOff,
  KeyRound,
  Trash2,
  X,
  ShieldCheck,
  RefreshCw,
  Loader2,
} from 'lucide-react'
import { fetchAvailableGeminiModels } from '../lib/aiAgent'
import {
  AI_MODEL_PRESETS,
  clearAiApiKey,
  loadCachedGeminiModels,
  saveAiSettings,
  type AiExecutionMode,
  type AiSettings,
  type GeminiModelInfo,
} from '../lib/aiSettings'

interface AiSettingsModalProps {
  open: boolean
  settings: AiSettings
  onClose: () => void
  onSaved: (next: AiSettings) => void
}

export function AiSettingsModal({
  open,
  settings,
  onClose,
  onSaved,
}: AiSettingsModalProps) {
  const [apiKey, setApiKey] = useState(settings.apiKey)
  const [showKey, setShowKey] = useState(false)
  const [model, setModel] = useState(settings.model)
  const [useCustomModel, setUseCustomModel] = useState(settings.useCustomModel)
  const [customModel, setCustomModel] = useState(settings.customModel)
  const [executionMode, setExecutionMode] = useState<AiExecutionMode>(
    settings.executionMode,
  )

  const [models, setModels] = useState<GeminiModelInfo[]>(() =>
    loadCachedGeminiModels(),
  )
  const [fetchingModels, setFetchingModels] = useState(false)
  const [modelsError, setModelsError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setApiKey(settings.apiKey)
    setShowKey(false)
    setModel(settings.model)
    setUseCustomModel(settings.useCustomModel)
    setCustomModel(settings.customModel)
    setExecutionMode(settings.executionMode)
    setModels(loadCachedGeminiModels())
    setModelsError(null)

    if (settings.apiKey.trim()) {
      setFetchingModels(true)
      fetchAvailableGeminiModels(settings.apiKey)
        .then((list) => {
          if (list.length > 0) {
            setModels(list)
            setModel((prev) =>
              list.some((m) => m.id === prev) ? prev : list[0].id,
            )
          }
        })
        .catch(() => {
          // Keep cached/preset models silently on auto-fetch
        })
        .finally(() => setFetchingModels(false))
    }
  }, [open, settings])

  if (!open) return null

  async function handleFetchModels() {
    setModelsError(null)
    setFetchingModels(true)
    try {
      const list = await fetchAvailableGeminiModels(apiKey)
      if (list.length === 0) {
        setModelsError('لم يتم العثور على نماذج تدعم generateContent لهذا المفتاح.')
        return
      }
      setModels(list)
      if (!list.some((m) => m.id === model)) {
        setModel(list[0].id)
      }
    } catch (err) {
      setModelsError(
        err instanceof Error ? err.message : 'تعذر جلب قائمة النماذج.',
      )
    } finally {
      setFetchingModels(false)
    }
  }

  function handleSave(e: FormEvent) {
    e.preventDefault()
    const next: AiSettings = {
      apiKey: apiKey.trim(),
      model,
      customModel: customModel.trim(),
      useCustomModel,
      executionMode,
    }
    saveAiSettings(next)
    onSaved(next)
    onClose()
  }

  function handleDeleteKey() {
    clearAiApiKey()
    setApiKey('')
    setModels(AI_MODEL_PRESETS)
    const next: AiSettings = {
      apiKey: '',
      model,
      customModel: customModel.trim(),
      useCustomModel,
      executionMode,
    }
    saveAiSettings(next)
    onSaved(next)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-settings-title"
    >
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-teal-700" strokeWidth={1.75} />
            <h2 id="ai-settings-title" className="text-sm font-semibold text-zinc-950">
              إعدادات الذكاء الاصطناعي
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          {/* API Key */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="gemini-api-key"
                className="text-xs font-medium text-zinc-700"
              >
                مفتاح Gemini API
              </label>
              {apiKey.trim() && (
                <button
                  type="button"
                  onClick={handleDeleteKey}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>حذف المفتاح</span>
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="gemini-api-key"
                type={showKey ? 'text' : 'password'}
                dir="ltr"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full rounded-md border border-zinc-200 bg-white ps-3 pe-9 py-2 text-xs font-mono text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'}
                className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                {showKey ? (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            </div>
            <div className="mt-1.5 flex items-start gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-700 shrink-0 mt-0.5" />
              <span>
                يُحفظ المفتاح محلياً في <code className="font-mono">localStorage</code>{' '}
                فقط ويُرسل عبر ترويسة <code className="font-mono">x-goog-api-key</code>.
              </span>
            </div>
          </div>

          {/* Live Model selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-700">
                الموديل المستخدم{' '}
                <span className="font-mono text-[11px] text-zinc-400">
                  ({models.length})
                </span>
              </label>
              <button
                type="button"
                disabled={fetchingModels || !apiKey.trim()}
                onClick={handleFetchModels}
                className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-45 cursor-pointer"
              >
                {fetchingModels ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                <span>جلب كل النماذج</span>
              </button>
            </div>

            <select
              disabled={useCustomModel}
              dir="ltr"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-mono text-zinc-900 disabled:opacity-50"
            >
              {!models.some((m) => m.id === model) && (
                <option value={model}>{model}</option>
              )}
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} — {m.displayName}
                </option>
              ))}
            </select>

            {modelsError && (
              <p className="text-[11px] text-red-600">{modelsError}</p>
            )}

            <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={useCustomModel}
                onChange={(e) => setUseCustomModel(e.target.checked)}
                className="accent-[#0F766E]"
              />
              <span>إدخال اسم موديل مخصص يدوياً</span>
            </label>

            {useCustomModel && (
              <input
                type="text"
                dir="ltr"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="gemini-3.5-flash-lite"
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-mono text-zinc-950 focus-visible:outline-none focus-visible:border-teal-700"
              />
            )}
          </div>

          {/* Default execution mode */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">
              وضع التنفيذ الافتراضي
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setExecutionMode('draft')}
                className={`rounded-md border px-3 py-2 text-start text-xs transition-colors cursor-pointer ${
                  executionMode === 'draft'
                    ? 'border-[#0F766E] bg-teal-50/50 text-zinc-950'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                <p className="font-semibold">وضع المسودة</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">
                  تعديل ومعاينة مع زر نشر وتراجع
                </p>
              </button>
              <button
                type="button"
                onClick={() => setExecutionMode('auto_publish')}
                className={`rounded-md border px-3 py-2 text-start text-xs transition-colors cursor-pointer ${
                  executionMode === 'auto_publish'
                    ? 'border-[#0F766E] bg-teal-50/50 text-zinc-950'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                <p className="font-semibold">نشر فوري (Auto-Publish)</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">
                  ينشر مباشرة لتطبيق Flutter
                </p>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#0F766E] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#115E59] cursor-pointer"
            >
              حفظ الإعدادات
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
