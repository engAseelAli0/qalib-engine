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
  Copy,
  Home,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  FileText,
  Smartphone,
} from 'lucide-react'
import {
  SDUI_BLOCK_CATALOG,
  createDefaultBlock,
  generateBlockId,
  getBlockLabel,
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
  tenantId: string
  config: TenantConfig | null
  screens: ScreenRecord[]
  loading: boolean
  onCreateScreen: (params: {
    routeKey: string
    title: string
    initialPayload?: SduiScreenPayload
  }) => Promise<ScreenRecord>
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
  onSetHomeScreen: (routeKey: string) => Promise<void>
  onDirtyChange?: (dirty: boolean) => void
}

const ROUTE_REGEX = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/

export function ScreenBuilderView({
  tenantId,
  config,
  screens,
  loading,
  onCreateScreen,
  onSaveDraft,
  onPublish,
  onDeleteScreen,
  onSetHomeScreen,
  onDirtyChange,
}: ScreenBuilderViewProps) {
  const [selectedScreenId, setSelectedScreenId] = useState<string | null>(null)
  const [editorMode, setEditorMode] = useState<'visual' | 'json'>('visual')
  const [expandedBlockId, setExpandedBlockId] = useState<string | null>(null)
  const [showMobilePreview, setShowMobilePreview] = useState(true)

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
  const [duplicating, setDuplicating] = useState(false)

  // New screen inline form
  const [showNewForm, setShowNewForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newRouteKey, setNewRouteKey] = useState('')
  const [creatingScreen, setCreatingScreen] = useState(false)
  const [newScreenError, setNewScreenError] = useState<string | null>(null)

  const homeRouteKey = config?.navigation_json?.initial_route ?? 'home'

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

  const hasUnpublishedChanges = useMemo(() => {
    if (!activeScreen || !activeScreen.is_published) return false
    const pub = JSON.stringify(normalizeScreenPayload(activeScreen.published_json))
    const cur = JSON.stringify(draftPayload)
    return pub !== cur || isDirty
  }, [activeScreen, draftPayload, isDirty])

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

  function handleDuplicateBlock(index: number) {
    const source = draftPayload.blocks[index]
    if (!source) return
    const clone: SduiBlock = {
      id: generateBlockId(source.type),
      type: source.type,
      props: JSON.parse(JSON.stringify(source.props)) as Record<string, unknown>,
    }
    const next = [...draftPayload.blocks]
    next.splice(index + 1, 0, clone)
    syncBlocks(next)
    setExpandedBlockId(clone.id)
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

  async function handleDuplicateScreen() {
    if (!activeScreen || duplicating) return
    setDuplicating(true)
    try {
      const suffix = Math.random().toString(36).slice(2, 5)
      const created = await onCreateScreen({
        routeKey: `${activeScreen.route_key}_${suffix}`,
        title: `${activeScreen.title} (نسخة)`,
        initialPayload: JSON.parse(JSON.stringify(draftPayload)) as SduiScreenPayload,
      })
      setSelectedScreenId(created.id)
    } finally {
      setDuplicating(false)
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

  const isCurrentHome = activeScreen?.route_key === homeRouteKey

  return (
    <div className="space-y-4">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950">
            باني الشاشات (SDUI)
          </h1>
          {activeScreen && (
            <>
              {!activeScreen.is_published ? (
                <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium border border-zinc-200 bg-zinc-100 text-zinc-600">
                  مسودة
                </span>
              ) : hasUnpublishedChanges ? (
                <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium border border-amber-200 bg-amber-50 text-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  تعديلات غير منشورة
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium border border-teal-200 bg-teal-50 text-teal-800">
                  منشور
                </span>
              )}
              <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                v{activeScreen.version}
              </span>
            </>
          )}
        </div>

        {activeScreen && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Show/Hide Preview toggle on small/medium screens */}
            <button
              type="button"
              onClick={() => setShowMobilePreview((v) => !v)}
              className="xl:hidden inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{showMobilePreview ? 'إخفاء المعاينة' : 'إظهار المعاينة'}</span>
            </button>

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
                <span>مرئي</span>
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
              <span>نشر التطبيق</span>
            </button>
          </div>
        )}
      </div>

      {/* Main 3-column Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Column 1: Screens List */}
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
                placeholder="عنوان الشاشة (مثال: الخدمات)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs focus-visible:outline-none focus-visible:border-teal-700"
              />
              <input
                type="text"
                required
                dir="ltr"
                placeholder="slug (e.g. services)"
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
                const isHome = scr.route_key === homeRouteKey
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
                      <div className="flex items-center gap-1.5">
                        {isHome && (
                          <Home
                            className="h-3 w-3 text-teal-700 shrink-0"
                            strokeWidth={2}
                          />
                        )}
                        <p className="truncate text-xs font-medium text-zinc-950">
                          {scr.title}
                        </p>
                      </div>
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
                      {scr.is_published ? 'منشور' : 'مسودة'}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Column 2: Visual Builder / JSON Editor */}
        <div className="xl:col-span-5 space-y-4 min-w-0">
          {!activeScreen ? (
            <div className="rounded-lg border border-zinc-200 bg-white p-10 text-center">
              <p className="text-sm font-medium text-zinc-800">
                اختر شاشة أو أنشئ شاشة جديدة
              </p>
            </div>
          ) : (
            <>
              {/* Screen Metadata & Actions */}
              <div className="rounded-lg border border-zinc-200 bg-white p-4 space-y-3">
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
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                      route_key (المسار)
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
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isCurrentHome}
                      onClick={() => onSetHomeScreen(activeScreen.route_key)}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Home className="h-3 w-3 text-teal-700" strokeWidth={1.75} />
                      <span>
                        {isCurrentHome ? 'الشاشة الافتراضية' : 'تعيين كشاشة رئيسية'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={duplicating}
                      onClick={handleDuplicateScreen}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" strokeWidth={1.75} />
                      <span>نسخ الشاشة</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteScreen(activeScreen.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                    <span>حذف</span>
                  </button>
                </div>
              </div>

              {editorMode === 'visual' ? (
                <div className="space-y-3">
                  {/* Add block catalog */}
                  <div className="rounded-lg border border-zinc-200 bg-white p-3">
                    <p className="text-[11px] font-medium text-zinc-500 mb-2">
                      إضافة مكون جديد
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
                        لا توجد مكونات في هذه الشاشة بعد
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-1">
                        اختر مكوناً من الشريط أعلاه لبناء الواجهة مرئياً.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {draftPayload.blocks.map((block, index) => {
                        const expanded = expandedBlockId === block.id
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
                                  {getBlockLabel(block.type)}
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
                                  onClick={() => handleDuplicateBlock(index)}
                                  title="نسخ المكون"
                                  aria-label="نسخ المكون"
                                  className="rounded p-1 text-zinc-500 hover:bg-zinc-200/70 cursor-pointer"
                                >
                                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBlock(index)}
                                  aria-label="حذف المكون"
                                  className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                              </div>
                            </div>

                            {expanded && (
                              <div className="p-3.5">
                                <BlockFieldsEditor
                                  tenantId={tenantId}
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

        {/* Column 3: Live Mobile Preview */}
        <div
          className={`xl:col-span-4 xl:sticky xl:top-18 ${
            showMobilePreview ? 'block' : 'hidden xl:block'
          }`}
        >
          <MobilePreviewFrame
            config={config}
            screenTitle={title}
            routeKey={routeKey}
            payload={draftPayload}
            onSelectRoute={(rk) => {
              const target = screens.find((s) => s.route_key === rk)
              if (target) setSelectedScreenId(target.id)
            }}
          />
        </div>
      </div>
    </div>
  )
}
