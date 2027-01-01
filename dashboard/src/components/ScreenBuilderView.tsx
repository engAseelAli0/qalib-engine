import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Plus,
  Save,
  UploadCloud,
  Code2,
  Blocks,
  ArrowUp,
  ArrowDown,
  Trash2,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  FileText,
} from 'lucide-react'
import {
  SDUI_BLOCK_CATALOG,
  createDefaultBlock,
  normalizeScreenPayload,
} from '../lib/sduiTemplates'
import type {
  ScreenRecord,
  SduiBlock,
  SduiBlockType,
  SduiScreenPayload,
  TenantConfig,
} from '../types/sdui'
import { BlockFieldsEditor } from './sdui/BlockFieldsEditor'
import { MobilePreviewFrame } from './sdui/MobilePreviewFrame'

interface ScreenBuilderViewProps {
  config: TenantConfig | null
  screens: ScreenRecord[]
  loading: boolean
  onCreateScreen: (params: { routeKey: string; title: string }) => Promise<ScreenRecord>
  onSaveDraft: (params: {
    screenId: string
    title: string
    routeKey: string
    draftJson: SduiScreenPayload
  }) => Promise<void>
  onPublish: (params: {
    screenId: string
    title: string
    routeKey: string
    draftJson: SduiScreenPayload
    currentVersion: number
  }) => Promise<void>
  onDeleteScreen: (screenId: string) => Promise<void>
  onDirtyChange?: (dirty: boolean) => void
}

const ROUTE_REGEX = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/

export function ScreenBuilderView({
  config,
  screens,
  loading,
  onCreateScreen,
  onSaveDraft,
  onPublish,
  onDeleteScreen,
  onDirtyChange,
}: ScreenBuilderViewProps) {
  const [selectedScreenId, setSelectedScreenId] = useState<string | null>(null)
  const [editorMode, setEditorMode] = useState<'visual' | 'json'>('visual')
  const [expandedBlockId, setExpandedBlockId] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [routeKey, setRouteKey] = useState('')
  const [draftPayload, setDraftPayload] = useState<SduiScreenPayload>({
    screen_padding: 16,
    blocks: [],
  })
  const [rawJson, setRawJson] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)

  const [savingDraft, setSavingDraft] = useState(false)
  const [publishing, setPublishing] = useState(false)

  // New screen inline form state
  const [showNewForm, setShowNewForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newRouteKey, setNewRouteKey] = useState('')
  const [creatingScreen, setCreatingScreen] = useState(false)
  const [newScreenError, setNewScreenError] = useState<string | null>(null)

  const activeScreen = useMemo(
    () => screens.find((s) => s.id === selectedScreenId) ?? screens[0] ?? null,
    [screens, selectedScreenId],
  )

  useEffect(() => {
    if (!activeScreen) {
      setSelectedScreenId(null)
      return
    }
    setSelectedScreenId(activeScreen.id)
    setTitle(activeScreen.title)
    setRouteKey(activeScreen.route_key)
    const normalized = normalizeScreenPayload(activeScreen.draft_json)
    setDraftPayload(normalized)
    setRawJson(JSON.stringify(normalized, null, 2))
    setJsonError(null)
    setExpandedBlockId(normalized.blocks[0]?.id ?? null)
  }, [activeScreen])

  const isDirty = useMemo(() => {
    if (!activeScreen) return false
    return (
      title !== activeScreen.title ||
      routeKey !== activeScreen.route_key ||
      JSON.stringify(draftPayload) !==
        JSON.stringify(normalizeScreenPayload(activeScreen.draft_json))
    )
  }, [activeScreen, title, routeKey, draftPayload])

  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  function syncBlocks(nextBlocks: SduiBlock[]) {
    const nextPayload: SduiScreenPayload = {
      ...draftPayload,
      blocks: nextBlocks,
    }
    setDraftPayload(nextPayload)
    setRawJson(JSON.stringify(nextPayload, null, 2))
    setJsonError(null)
  }

  function handleAddBlock(type: SduiBlockType) {
    const created = createDefaultBlock(type)
    syncBlocks([...draftPayload.blocks, created])
    setExpandedBlockId(created.id)
  }

  function handleMoveBlock(index: number, delta: -1 | 1) {
    const target = index + delta
    if (target < 0 || target >= draftPayload.blocks.length) return
    const next = [...draftPayload.blocks]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    syncBlocks(next)
  }

  function handleDeleteBlock(index: number) {
    syncBlocks(draftPayload.blocks.filter((_, i) => i !== index))
  }

  function handleUpdateBlockProps(
    index: number,
    nextProps: Record<string, unknown>,
  ) {
    syncBlocks(
      draftPayload.blocks.map((b, i) =>
        i === index ? { ...b, props: nextProps } : b,
      ),
    )
  }

  function handleRawJsonChange(value: string) {
    setRawJson(value)
    try {
      const parsed = JSON.parse(value)
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.blocks)) {
        setJsonError('يجب أن يحتوي JSON على مصفوفة "blocks" صالحة.')
        return
      }
      setDraftPayload(normalizeScreenPayload(parsed))
      setJsonError(null)
    } catch (err) {
      setJsonError(
        err instanceof Error ? `خطأ في صيغة JSON: ${err.message}` : 'صيغة JSON غير صالحة.',
      )
    }
  }

  async function handleSaveDraft() {
    if (!activeScreen || jsonError || savingDraft) return
    setSavingDraft(true)
    try {
      await onSaveDraft({
        screenId: activeScreen.id,
        title: title.trim() || activeScreen.title,
        routeKey: routeKey.trim().toLowerCase() || activeScreen.route_key,
        draftJson: draftPayload,
      })
    } finally {
      setSavingDraft(false)
    }
  }

  async function handlePublish() {
    if (!activeScreen || jsonError || publishing) return
    setPublishing(true)
    try {
      await onPublish({
        screenId: activeScreen.id,
        title: title.trim() || activeScreen.title,
        routeKey: routeKey.trim().toLowerCase() || activeScreen.route_key,
        draftJson: draftPayload,
        currentVersion: activeScreen.version,
      })
    } finally {
      setPublishing(false)
    }
  }

  async function handleCreateNewScreen(e: FormEvent) {
    e.preventDefault()
    const cleanRoute = newRouteKey.trim().toLowerCase()
    if (!ROUTE_REGEX.test(cleanRoute)) {
      setNewScreenError('route_key يجب أن يحتوي أحرف إنجليزية صغيرة وأرقام و - أو _ فقط.')
      return
    }
    if (!newTitle.trim()) {
      setNewScreenError('يرجى إدخال عنوان للشاشة.')
      return
    }
    setNewScreenError(null)
    setCreatingScreen(true)
    try {
      const created = await onCreateScreen({
        routeKey: cleanRoute,
        title: newTitle.trim(),
      })
      setSelectedScreenId(created.id)
      setNewTitle('')
      setNewRouteKey('')
      setShowNewForm(false)
    } catch (err) {
      setNewScreenError(
        err instanceof Error ? err.message : 'تعذر إنشاء الشاشة الجديدة.',
      )
    } finally {
      setCreatingScreen(false)
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 animate-pulse">
        <div className="xl:col-span-3 h-72 rounded-lg border border-zinc-200 bg-white" />
        <div className="xl:col-span-5 h-96 rounded-lg border border-zinc-200 bg-white" />
        <div className="xl:col-span-4 h-96 rounded-lg border border-zinc-200 bg-white" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
            محرر الشاشات (SDUI)
          </h1>
          {activeScreen && (
            <>
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium border ${
                  activeScreen.is_published
                    ? 'border-teal-200 bg-teal-50 text-teal-800'
                    : 'border-zinc-200 bg-zinc-100 text-zinc-600'
                }`}
              >
                {activeScreen.is_published ? 'منشورة' : 'مسودة'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                v{activeScreen.version}
              </span>
              {isDirty && (
                <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  غير محفوظة
                </span>
              )}
            </>
          )}
        </div>

        {activeScreen && (
          <div className="flex items-center gap-2">
            {/* Segmented Visual / Raw JSON toggle */}
            <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-100 p-0.5">
              <button
                type="button"
                onClick={() => setEditorMode('visual')}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  editorMode === 'visual'
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Blocks className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>بناء مرئي</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRawJson(JSON.stringify(draftPayload, null, 2))
                  setEditorMode('json')
                }}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  editorMode === 'json'
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>JSON</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={savingDraft || Boolean(jsonError)}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-45 cursor-pointer"
            >
              {savingDraft ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>حفظ مسودة</span>
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing || Boolean(jsonError)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#115E59] disabled:opacity-45 cursor-pointer"
            >
              {publishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UploadCloud className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>نشر</span>
            </button>
          </div>
        )}
      </div>

      {/* Main 3-column Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Column 1: Compact Screens List */}
        <div className="xl:col-span-3 rounded-lg border border-zinc-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-zinc-200 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-zinc-900">
              الشاشات ({screens.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setShowNewForm((v) => !v)
                setNewScreenError(null)
              }}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-teal-700 hover:bg-teal-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>جديدة</span>
            </button>
          </div>

          {showNewForm && (
            <form
              onSubmit={handleCreateNewScreen}
              className="border-b border-zinc-200 bg-zinc-50/70 p-3 space-y-2.5"
            >
              <input
                type="text"
                required
                placeholder="عنوان الشاشة (مثال: الحجز)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs focus-visible:outline-none focus-visible:border-teal-700"
              />
              <input
                type="text"
                required
                dir="ltr"
                placeholder="route_key (e.g. booking)"
                value={newRouteKey}
                onChange={(e) =>
                  setNewRouteKey(
                    e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
                  )
                }
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-mono focus-visible:outline-none focus-visible:border-teal-700"
              />
              {newScreenError && (
                <p className="text-[11px] text-red-600">{newScreenError}</p>
              )}
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="rounded px-2.5 py-1 text-[11px] text-zinc-600 hover:bg-zinc-200/70 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={creatingScreen}
                  className="rounded bg-[#0F766E] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#115E59] disabled:opacity-50 cursor-pointer"
                >
                  {creatingScreen ? '...' : 'إنشاء'}
                </button>
              </div>
            </form>
          )}

          {screens.length === 0 ? (
            <div className="p-6 text-center">
              <FileText className="h-6 w-6 text-zinc-300 mx-auto mb-2" strokeWidth={1.5} />
              <p className="text-xs text-zinc-500">لا توجد شاشات بعد.</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {screens.map((scr) => {
                const selected = scr.id === activeScreen?.id
                return (
                  <button
                    key={scr.id}
                    type="button"
                    onClick={() => setSelectedScreenId(scr.id)}
                    className={`w-full text-start px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      selected ? 'bg-zinc-100/90' : 'hover:bg-zinc-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-zinc-950">
                        {scr.title}
                      </p>
                      <p
                        dir="ltr"
                        className="truncate text-[11px] font-mono text-zinc-500 mt-0.5 text-end"
                      >
                        /{scr.route_key}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        scr.is_published
                          ? 'bg-teal-50 text-teal-800 border border-teal-200/80'
                          : 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                      }`}
                    >
                      {scr.is_published ? 'منشورة' : 'مسودة'}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Column 2: Visual Block Builder OR Raw JSON Editor */}
        <div className="xl:col-span-5 space-y-4 min-w-0">
          {!activeScreen ? (
            <div className="rounded-lg border border-zinc-200 bg-white p-10 text-center">
              <p className="text-sm font-medium text-zinc-800">اختر شاشة أو أنشئ شاشة جديدة</p>
            </div>
          ) : (
            <>
              {/* Screen Metadata */}
              <div className="rounded-lg border border-zinc-200 bg-white p-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                      عنوان الشاشة
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-950 focus-visible:outline-none focus-visible:border-teal-700"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                      route_key
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={routeKey}
                      onChange={(e) =>
                        setRouteKey(
                          e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
                        )
                      }
                      className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-mono text-zinc-900 focus-visible:outline-none focus-visible:border-teal-700"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onDeleteScreen(activeScreen.id)}
                      title="حذف الشاشة"
                      aria-label="حذف الشاشة"
                      className="inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white p-2 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>

              {editorMode === 'visual' ? (
                <div className="space-y-3">
                  {/* Add block strip */}
                  <div className="rounded-lg border border-zinc-200 bg-white p-3">
                    <p className="text-[11px] font-medium text-zinc-500 mb-2">
                      إضافة بلوك جديد
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {SDUI_BLOCK_CATALOG.map((meta) => (
                        <button
                          key={meta.type}
                          type="button"
                          onClick={() => handleAddBlock(meta.type)}
                          title={meta.description}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50/70 px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:border-teal-700/40 hover:bg-teal-50/60 hover:text-teal-900 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3 w-3 text-zinc-400" strokeWidth={2} />
                          <span>{meta.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Block list */}
                  {draftPayload.blocks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center">
                      <p className="text-xs font-medium text-zinc-700">
                        لا توجد بلوكات في هذه الشاشة بعد
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-1">
                        اختر نوع بلوك من الشريط أعلاه لبدء بناء الواجهة.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {draftPayload.blocks.map((block, index) => {
                        const expanded = expandedBlockId === block.id
                        const catalogMeta = SDUI_BLOCK_CATALOG.find(
                          (m) => m.type === block.type,
                        )
                        return (
                          <div
                            key={`${block.id}_${index}`}
                            className="rounded-lg border border-zinc-200 bg-white overflow-hidden"
                          >
                            <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-zinc-50/60 border-b border-zinc-100">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBlockId(expanded ? null : block.id)
                                }
                                className="flex items-center gap-2 min-w-0 flex-1 text-start cursor-pointer"
                              >
                                {expanded ? (
                                  <ChevronUp className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                                )}
                                <span className="text-xs font-semibold text-zinc-900 truncate">
                                  {catalogMeta?.label ?? block.type}
                                </span>
                                <span
                                  dir="ltr"
                                  className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-mono text-zinc-600"
                                >
                                  {block.type}
                                </span>
                              </button>

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleMoveBlock(index, -1)}
                                  disabled={index === 0}
                                  aria-label="تحريك لأعلى"
                                  className="rounded p-1 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveBlock(index, 1)}
                                  disabled={index === draftPayload.blocks.length - 1}
                                  aria-label="تحريك لأسفل"
                                  className="rounded p-1 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBlock(index)}
                                  aria-label="حذف البلوك"
                                  className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                              </div>
                            </div>

                            {expanded && (
                              <div className="p-3.5">
                                <BlockFieldsEditor
                                  block={block}
                                  onChange={(nextProps) =>
                                    handleUpdateBlockProps(index, nextProps)
                                  }
                                />
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-zinc-200 px-3.5 py-2 bg-zinc-50/70">
                    <span className="text-[11px] font-mono text-zinc-600">
                      draft_json
                    </span>
                    {jsonError ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600">
                        <AlertCircle className="h-3.5 w-3.5" />
                        صيغة غير صالحة
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-teal-700">
                        JSON صالح
                      </span>
                    )}
                  </div>
                  <textarea
                    dir="ltr"
                    spellCheck={false}
                    rows={22}
                    value={rawJson}
                    onChange={(e) => handleRawJsonChange(e.target.value)}
                    className="w-full p-3.5 font-mono text-xs leading-relaxed text-zinc-900 bg-white focus:outline-none resize-y"
                  />
                  {jsonError && (
                    <div className="border-t border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                      {jsonError}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Column 3: Side-by-Side Mobile Live Preview */}
        <div className="xl:col-span-4 xl:sticky xl:top-18">
          <MobilePreviewFrame
            config={config}
            screenTitle={title}
            routeKey={routeKey}
            payload={draftPayload}
          />
        </div>
      </div>
    </div>
  )
}
