import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Sparkles,
  X,
  Send,
  Settings,
  Loader2,
  RotateCcw,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Trash2,
  RefreshCw,
} from 'lucide-react'
import {
  fetchAvailableGeminiModels,
  runMultiStepAiAgent,
  type AgentLiveStep,
  type AiChatTurn,
  type AiWorkspaceContext,
} from '../lib/aiAgent'
import { revertAiUndoSnapshot, type AiUndoSnapshot } from '../lib/aiExecutor'
import {
  getActiveModelName,
  loadCachedGeminiModels,
  saveAiSettings,
  type AiExecutionMode,
  type AiSettings,
  type GeminiModelInfo,
} from '../lib/aiSettings'

interface AssistantMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  error?: boolean
  steps?: AgentLiveStep[]
  addedItems?: string[]
  updatedItems?: string[]
  failedItems?: string[]
  usedModel?: string
  usedFallback?: boolean
  undoSnapshot?: AiUndoSnapshot | null
  undone?: boolean
  modifiedScreenIds?: string[]
  published?: boolean
}

interface AiAssistantDrawerProps {
  settings: AiSettings
  context: AiWorkspaceContext
  onUpdateSettings: (next: AiSettings) => void
  onOpenSettings: () => void
  onSyncWorkspace: (targetTenantId?: string, newTenant?: boolean) => Promise<void>
  onPublishScreens: (screenIds: string[]) => Promise<void>
}

const QUICK_PROMPTS: string[] = [
  'اصنع لي تطبيق مطعم كامل بأربع شاشات وهوية أنيقة ومنيو بأسعار واقعية ونموذج طلب وتبويبات سفلية',
  'راجع التطبيق الحالي وحسّن هويته وألوانه وأضف شاشة تواصل بأزرار اتصال وواتساب وخريطة',
  'أضف شاشة عروض جديدة فيها سلايدر صور وبطاقات عروض واربطها في شريط التنقل السفلي',
  'أعد تصميم الشاشة الرئيسية للتطبيق الحالي بمحتوى عربي غني ومنظم',
]

export function AiAssistantDrawer({
  settings,
  context,
  onUpdateSettings,
  onOpenSettings,
  onSyncWorkspace,
  onPublishScreens,
}: AiAssistantDrawerProps) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [running, setRunning] = useState(false)
  const [liveSteps, setLiveSteps] = useState<AgentLiveStep[]>([])
  const [busyMessageId, setBusyMessageId] = useState<string | null>(null)
  const [messages, setMessages] = useState<AssistantMessage[]>([])
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({})
  const [availableModels, setAvailableModels] = useState<GeminiModelInfo[]>(() =>
    loadCachedGeminiModels(),
  )
  const [refreshingModels, setRefreshingModels] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open || !settings.apiKey.trim()) return
    setAvailableModels(loadCachedGeminiModels())
    setRefreshingModels(true)
    fetchAvailableGeminiModels(settings.apiKey)
      .then((list) => {
        if (list.length > 0) setAvailableModels(list)
      })
      .catch(() => {
        // Keep cached models silently
      })
      .finally(() => setRefreshingModels(false))
  }, [open, settings.apiKey])

  async function handleRefreshModels() {
    if (!settings.apiKey.trim() || refreshingModels) return
    setRefreshingModels(true)
    try {
      const list = await fetchAvailableGeminiModels(settings.apiKey)
      if (list.length > 0) setAvailableModels(list)
    } finally {
      setRefreshingModels(false)
    }
  }

  function handleModelSwitch(nextModelId: string) {
    const next: AiSettings = {
      ...settings,
      model: nextModelId,
      useCustomModel: false,
    }
    saveAiSettings(next)
    onUpdateSettings(next)
  }

  function scrollToBottom() {
    setTimeout(() => {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }, 35)
  }

  function handleModeSwitch(mode: AiExecutionMode) {
    const next = { ...settings, executionMode: mode }
    saveAiSettings(next)
    onUpdateSettings(next)
  }

  async function submitPrompt(promptText: string) {
    const trimmed = promptText.trim()
    if (!trimmed || running) return

    const userMsg: AssistantMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setRunning(true)
    setLiveSteps([])
    scrollToBottom()

    try {
      const history: AiChatTurn[] = messages
        .filter((m) => !m.error)
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          text: m.text,
        }))

      const report = await runMultiStepAiAgent({
        settings,
        prompt: trimmed,
        context,
        history,
        onStepsChange: (steps) => {
          setLiveSteps(steps)
          scrollToBottom()
        },
      })

      if (report.targetTenantId) {
        await onSyncWorkspace(
          report.targetTenantId,
          Boolean(report.createdTenant),
        )
      }

      const assistantMsg: AssistantMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: report.summary,
        steps: report.steps,
        addedItems: report.addedItems,
        updatedItems: report.updatedItems,
        failedItems: report.failedItems,
        usedModel: report.usedModel,
        usedFallback: report.usedFallback,
        undoSnapshot: report.undoSnapshot,
        modifiedScreenIds: report.modifiedScreenIds,
        published:
          report.publishedImmediately || report.modifiedScreenIds.length === 0,
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء التنفيذ.'
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: errMsg,
          error: true,
          steps: liveSteps.length > 0 ? [...liveSteps] : undefined,
        },
      ])
    } finally {
      setRunning(false)
      setLiveSteps([])
      scrollToBottom()
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault()
    submitPrompt(input)
  }

  async function handleUndo(msg: AssistantMessage) {
    if (!msg.undoSnapshot || msg.undone || busyMessageId) return
    setBusyMessageId(msg.id)
    try {
      await revertAiUndoSnapshot(msg.undoSnapshot)
      await onSyncWorkspace(msg.undoSnapshot.tenantId, false)
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, undone: true } : m)),
      )
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `ue_${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error ? `تعذر التراجع: ${err.message}` : 'تعذر التراجع.',
          error: true,
        },
      ])
    } finally {
      setBusyMessageId(null)
    }
  }

  async function handlePublishNow(msg: AssistantMessage) {
    if (!msg.modifiedScreenIds?.length || msg.published || busyMessageId) return
    setBusyMessageId(msg.id)
    try {
      await onPublishScreens(msg.modifiedScreenIds)
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, published: true } : m)),
      )
    } finally {
      setBusyMessageId(null)
    }
  }

  const hasApiKey = Boolean(settings.apiKey.trim())

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed top-16 end-3 md:top-auto md:bottom-5 md:end-5 z-40 inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 md:px-3.5 md:py-2.5 text-xs font-medium text-white shadow-sm hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/40 transition-colors cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-teal-400" strokeWidth={1.75} />
          <span>المساعد الذكي</span>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-zinc-950/25"
          role="dialog"
          aria-modal="true"
          aria-label="المساعد الذكي"
        >
          <button
            type="button"
            aria-label="إغلاق الخلفية"
            className="flex-1"
            onClick={() => setOpen(false)}
          />

          <div className="w-full max-w-md bg-white border-s border-zinc-200 h-full flex flex-col">
            {/* Header */}
            <div className="border-b border-zinc-200 px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-7 w-7 rounded-md border border-zinc-200 bg-zinc-50 flex items-center justify-center shrink-0">
                  <Sparkles className="h-3.5 w-3.5 text-teal-700" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-zinc-950 truncate">
                    المساعد الذكي (Agent)
                  </h2>
                  <p className="text-[10px] text-zinc-500 truncate">
                    وكيل متعدد الخطوات — يبني ويتحقق تلقائياً
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    title="مسح المحادثة"
                    className="rounded p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenSettings}
                  title="إعدادات الذكاء الاصطناعي"
                  className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                >
                  <Settings className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="إغلاق"
                  className="rounded p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Context & Execution Mode Bar */}
            <div className="border-b border-zinc-100 bg-zinc-50/70 px-4 py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-600 truncate">
                السياق:{' '}
                <strong className="text-zinc-900">
                  {context.activeTenant?.name ?? 'لا يوجد تطبيق محدد'}
                </strong>
              </span>

              <div className="inline-flex rounded border border-zinc-200 bg-white p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('draft')}
                  className={`rounded px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                    settings.executionMode === 'draft'
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  مسودة
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('auto_publish')}
                  className={`rounded px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                    settings.executionMode === 'auto_publish'
                      ? 'bg-[#0F766E] text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  نشر فوري
                </button>
              </div>
            </div>

            {/* Live Model Switcher Bar */}
            {hasApiKey && (
              <div className="border-b border-zinc-100 bg-white px-4 py-1.5 flex items-center gap-2">
                <span className="text-[10px] font-medium text-zinc-500 shrink-0">
                  الموديل:
                </span>
                <select
                  aria-label="تبديل موديل الذكاء الاصطناعي"
                  dir="ltr"
                  value={getActiveModelName(settings)}
                  onChange={(e) => handleModelSwitch(e.target.value)}
                  className="flex-1 min-w-0 rounded border border-zinc-200 bg-zinc-50/70 px-2 py-1 text-[11px] font-mono text-zinc-800 focus-visible:outline-none focus-visible:border-teal-700 cursor-pointer"
                >
                  {!availableModels.some(
                    (m) => m.id === getActiveModelName(settings),
                  ) && (
                    <option value={getActiveModelName(settings)}>
                      {getActiveModelName(settings)}
                    </option>
                  )}
                  {availableModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={refreshingModels}
                  onClick={handleRefreshModels}
                  title="تحديث قائمة النماذج المتاحة"
                  className="rounded border border-zinc-200 bg-white p-1 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-45 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${refreshingModels ? 'animate-spin' : ''}`}
                    strokeWidth={1.75}
                  />
                </button>
              </div>
            )}

            {/* Missing API Key Banner */}
            {!hasApiKey && (
              <div className="m-3 rounded-md border border-amber-200 bg-amber-50 p-3 flex items-center justify-between gap-3">
                <p className="text-xs text-amber-900 leading-relaxed">
                  أضف مفتاح Gemini API في الإعدادات لبدء استخدام المساعد.
                </p>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="shrink-0 rounded-md bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-zinc-800 cursor-pointer"
                >
                  إضافة المفتاح
                </button>
              </div>
            )}

            {/* Chat Messages & Live Step Stream */}
            <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && !running ? (
                <div className="space-y-3 pt-2">
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    اطلب من الوكيل بالعربية بناء تطبيق متكامل أو تعديل أي شاشة أو مكون؛ سيقرأ الحالة، ينفّذ الخطوات بالتسلسل، ويراجع النتيجة تلقائياً قبل الانتهاء.
                  </p>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-zinc-500">
                      أمثلة سريعة:
                    </p>
                    {QUICK_PROMPTS.map((q, i) => (
                      <button
                        key={i}
                        type="button"
                        disabled={!hasApiKey || running}
                        onClick={() => submitPrompt(q)}
                        className="w-full text-start rounded-md border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-xs text-zinc-700 hover:border-teal-700/40 hover:bg-teal-50/40 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === 'user'
                  const logExpanded = Boolean(expandedLogs[msg.id])
                  const isBusy = busyMessageId === msg.id
                  const addedCount = msg.addedItems?.length ?? 0
                  const updatedCount = msg.updatedItems?.length ?? 0
                  const failedCount = msg.failedItems?.length ?? 0

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`w-full rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
                          isUser
                            ? 'border-zinc-200 bg-zinc-50 text-zinc-900'
                            : msg.error
                              ? 'border-red-200 bg-red-50 text-red-800'
                              : 'border-zinc-200 bg-white text-zinc-900'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {msg.error && (
                            <AlertCircle className="h-3.5 w-3.5 text-red-600 shrink-0 mt-0.5" />
                          )}
                          {!isUser && !msg.error && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 shrink-0 mt-0.5" />
                          )}
                          <p className="flex-1 whitespace-pre-line">{msg.text}</p>
                        </div>

                        {msg.usedFallback && msg.usedModel && (
                          <p className="mt-1.5 text-[10px] font-mono text-amber-700">
                            تم التحويل تلقائياً إلى الموديل البديل: {msg.usedModel}
                          </p>
                        )}

                        {/* Structured counts summary */}
                        {!isUser &&
                          !msg.error &&
                          (addedCount > 0 || updatedCount > 0 || failedCount > 0) && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {addedCount > 0 && (
                                <span className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-800 tabular-nums">
                                  أُضيف: {addedCount}
                                </span>
                              )}
                              {updatedCount > 0 && (
                                <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-medium text-zinc-700 tabular-nums">
                                  عُدّل: {updatedCount}
                                </span>
                              )}
                              {failedCount > 0 && (
                                <span className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700 tabular-nums">
                                  فشل: {failedCount}
                                </span>
                              )}
                            </div>
                          )}

                        {/* Collapsible tool execution trace */}
                        {msg.steps && msg.steps.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-zinc-100">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedLogs((prev) => ({
                                  ...prev,
                                  [msg.id]: !prev[msg.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-800 cursor-pointer"
                            >
                              {logExpanded ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                              <span>سجل الخطوات ({msg.steps.length})</span>
                            </button>
                            {logExpanded && (
                              <ul className="mt-1.5 space-y-1">
                                {msg.steps.map((s) => (
                                  <li
                                    key={s.id}
                                    className="flex items-start gap-1.5 text-[11px] text-zinc-600"
                                  >
                                    {s.status === 'done' ? (
                                      <CheckCircle2 className="h-3 w-3 text-teal-700 shrink-0 mt-0.5" />
                                    ) : (
                                      <AlertCircle className="h-3 w-3 text-red-600 shrink-0 mt-0.5" />
                                    )}
                                    <div className="min-w-0">
                                      <span>{s.label}</span>
                                      {s.detail && (
                                        <p className="text-[10px] text-red-600 font-mono break-all">
                                          {s.detail}
                                        </p>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}

                        {/* Undo & Publish Now actions */}
                        {!isUser &&
                          !msg.error &&
                          (msg.undoSnapshot ||
                            (msg.modifiedScreenIds &&
                              msg.modifiedScreenIds.length > 0)) && (
                            <div className="mt-2.5 pt-2 border-t border-zinc-100 flex flex-wrap items-center gap-2">
                              {msg.undoSnapshot && (
                                <button
                                  type="button"
                                  disabled={msg.undone || isBusy}
                                  onClick={() => handleUndo(msg)}
                                  className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-45 cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>
                                    {msg.undone ? 'تم التراجع' : 'تراجع (Undo)'}
                                  </span>
                                </button>
                              )}

                              {!msg.undone &&
                                msg.modifiedScreenIds &&
                                msg.modifiedScreenIds.length > 0 && (
                                  <button
                                    type="button"
                                    disabled={msg.published || isBusy}
                                    onClick={() => handlePublishNow(msg)}
                                    className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer disabled:opacity-50 ${
                                      msg.published
                                        ? 'border border-teal-200 bg-teal-50 text-teal-800'
                                        : 'bg-[#0F766E] text-white hover:bg-[#115E59]'
                                    }`}
                                  >
                                    <UploadCloud className="h-3 w-3" />
                                    <span>
                                      {msg.published ? 'تم النشر' : 'نشر الآن'}
                                    </span>
                                  </button>
                                )}
                            </div>
                          )}
                      </div>
                    </div>
                  )
                })
              )}

              {/* Live step-by-step execution stream */}
              {running && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-3 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-800">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700 shrink-0" />
                    <span>الوكيل يعمل الآن...</span>
                  </div>
                  {liveSteps.length > 0 && (
                    <ul className="space-y-1.5 ps-1 border-s-2 border-zinc-200 ms-1.5">
                      {liveSteps.map((s) => (
                        <li
                          key={s.id}
                          className="flex items-start gap-2 ps-2 text-[11px]"
                        >
                          {s.status === 'running' ? (
                            <Loader2 className="h-3 w-3 animate-spin text-teal-700 shrink-0 mt-0.5" />
                          ) : s.status === 'done' ? (
                            <CheckCircle2 className="h-3 w-3 text-teal-700 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="h-3 w-3 text-red-600 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <span
                              className={
                                s.status === 'error'
                                  ? 'text-red-700 font-medium'
                                  : 'text-zinc-700'
                              }
                            >
                              {s.label}
                            </span>
                            {s.detail && (
                              <p className="mt-0.5 text-[10px] text-red-600 leading-relaxed break-words">
                                {s.detail}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleFormSubmit}
              className="border-t border-zinc-200 p-3 bg-white"
            >
              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={input}
                  disabled={running}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      submitPrompt(input)
                    }
                  }}
                  placeholder="اطلب تعديلاً دقيقاً أو إنشاء تطبيق متكامل..."
                  className="flex-1 resize-none rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/20 focus-visible:border-teal-700"
                />
                <button
                  type="submit"
                  disabled={running || !input.trim()}
                  aria-label="إرسال"
                  className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md bg-[#0F766E] text-white hover:bg-[#115E59] disabled:opacity-45 cursor-pointer"
                >
                  {running ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
