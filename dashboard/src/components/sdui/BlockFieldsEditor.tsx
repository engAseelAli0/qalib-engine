import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react'
import {
  ICON_OPTIONS,
  actionToString,
  generateBlockId,
} from '../../lib/sduiTemplates'
import type { SduiBlock } from '../../types/sdui'
import { ImageUploader } from '../ImageUploader'

interface BlockFieldsEditorProps {
  tenantId: string
  block: SduiBlock
  onChange: (nextProps: Record<string, unknown>) => void
}

const inputCls =
  'w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/20 focus-visible:border-teal-700'

export function BlockFieldsEditor({
  tenantId,
  block,
  onChange,
}: BlockFieldsEditorProps) {
  const props = block.props ?? {}

  function setProp(key: string, value: unknown) {
    onChange({ ...props, [key]: value })
  }

  switch (block.type) {
    case 'floating_hero':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="عنوان علوي صغير (eyebrow)">
            <input
              type="text"
              className={inputCls}
              value={String(props.eyebrow ?? '')}
              onChange={(e) => setProp('eyebrow', e.target.value)}
            />
          </Field>
          <Field label="العنوان البارز (title)">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>
          <Field label="الوصف (subtitle)" className="sm:col-span-2">
            <textarea
              rows={2}
              className={inputCls}
              value={String(props.subtitle ?? '')}
              onChange={(e) => setProp('subtitle', e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <ImageUploader
              tenantId={tenantId}
              label="صورة الغلاف العريضة (رفع أو رابط HTTPS)"
              value={String(props.image_url ?? '')}
              onChange={(url) => setProp('image_url', url)}
            />
          </div>
          <Field label="لون الخلفية البديل">
            <input
              type="text"
              dir="ltr"
              className={`${inputCls} font-mono`}
              value={String(props.background_color ?? '#0F172A')}
              onChange={(e) => setProp('background_color', e.target.value)}
            />
          </Field>
          <Field label="نص الزر العائم">
            <input
              type="text"
              className={inputCls}
              value={String(props.cta_label ?? '')}
              onChange={(e) => setProp('cta_label', e.target.value)}
            />
          </Field>
          <Field label="الإجراء (navigate:/... | whatsapp:... | tel:... | https://...)" className="sm:col-span-2">
            <input
              type="text"
              dir="ltr"
              className={`${inputCls} font-mono`}
              value={actionToString(props.cta_action ?? props.action)}
              onChange={(e) => setProp('cta_action', e.target.value)}
            />
          </Field>
        </div>
      )

    case 'bento_grid': {
      const cells = Array.isArray(props.cells)
        ? (props.cells as Record<string, unknown>[])
        : []
      const updateCell = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'cells',
          cells.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
        )
      }
      return (
        <div className="space-y-3">
          <Field label="عنوان القسم">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-600">
              خلايا البينتو ({cells.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setProp('cells', [
                  ...cells,
                  {
                    id: generateBlockId('cell'),
                    span: 'half',
                    title: 'خلية جديدة',
                    subtitle: '',
                    meta: '',
                    icon: 'star_rounded',
                    image_url: '',
                    action: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة خلية</span>
            </button>
          </div>
          {cells.map((cell, idx) => (
            <div
              key={idx}
              className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-700">
                  خلية #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setProp(
                      'cells',
                      cells.filter((_, i) => i !== idx),
                    )
                  }
                  className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  className={inputCls}
                  value={String(cell.span ?? 'half')}
                  onChange={(e) => updateCell(idx, { span: e.target.value })}
                >
                  <option value="full">عرض كامل (full)</option>
                  <option value="half">نصف العرض (half)</option>
                  <option value="tall">طويلة مميزة (tall)</option>
                </select>
                <input
                  type="text"
                  placeholder="العنوان"
                  className={inputCls}
                  value={String(cell.title ?? '')}
                  onChange={(e) => updateCell(idx, { title: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="رقم / سعر / وسم (meta)"
                  className={inputCls}
                  value={String(cell.meta ?? '')}
                  onChange={(e) => updateCell(idx, { meta: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="وصف قصير"
                  className={inputCls}
                  value={String(cell.subtitle ?? '')}
                  onChange={(e) => updateCell(idx, { subtitle: e.target.value })}
                />
                <select
                  className={inputCls}
                  value={String(cell.icon ?? 'star_rounded')}
                  onChange={(e) => updateCell(idx, { icon: e.target.value })}
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="navigate:/route"
                  className={`${inputCls} font-mono`}
                  value={actionToString(cell.action)}
                  onChange={(e) => updateCell(idx, { action: e.target.value })}
                />
              </div>
              <ImageUploader
                tenantId={tenantId}
                compact
                value={String(cell.image_url ?? '')}
                onChange={(url) => updateCell(idx, { image_url: url })}
              />
            </div>
          ))}
        </div>
      )
    }

    case 'story_strip': {
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      const updateItem = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'items',
          items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
        )
      }
      return (
        <div className="space-y-3">
          <Field label="شكل العناصر">
            <select
              className={inputCls}
              value={String(props.style ?? 'circle')}
              onChange={(e) => setProp('style', e.target.value)}
            >
              <option value="circle">دوائر ستوريز (circle)</option>
              <option value="card">بطاقات قصيرة (card)</option>
            </select>
          </Field>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-600">
              العناصر ({items.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setProp('items', [
                  ...items,
                  {
                    id: generateBlockId('story'),
                    label: 'تصنيف جديد',
                    badge: '',
                    icon: 'star_rounded',
                    image_url: '',
                    action: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة عنصر</span>
            </button>
          </div>
          {items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5 space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="الاسم"
                  className={`${inputCls} sm:col-span-3`}
                  value={String(item.label ?? '')}
                  onChange={(e) => updateItem(idx, { label: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="وسم (20%)"
                  className={`${inputCls} sm:col-span-2`}
                  value={String(item.badge ?? '')}
                  onChange={(e) => updateItem(idx, { badge: e.target.value })}
                />
                <select
                  className={`${inputCls} sm:col-span-3`}
                  value={String(item.icon ?? 'star_rounded')}
                  onChange={(e) => updateItem(idx, { icon: e.target.value })}
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="navigate:/offers"
                  className={`${inputCls} font-mono sm:col-span-3`}
                  value={actionToString(item.action)}
                  onChange={(e) => updateItem(idx, { action: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() =>
                    setProp(
                      'items',
                      items.filter((_, i) => i !== idx),
                    )
                  }
                  className="sm:col-span-1 flex items-center justify-center rounded text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <ImageUploader
                tenantId={tenantId}
                compact
                value={String(item.image_url ?? '')}
                onChange={(url) => updateItem(idx, { image_url: url })}
              />
            </div>
          ))}
        </div>
      )
    }

    case 'editorial_list': {
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      const updateItem = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'items',
          items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
        )
      }
      return (
        <div className="space-y-3">
          <Field label="عنوان القسم">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-600">
              العناصر ({items.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setProp('items', [
                  ...items,
                  {
                    id: generateBlockId('ed'),
                    title: 'عنصر جديد',
                    subtitle: '',
                    price: '',
                    tag: '',
                    action: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة عنصر</span>
            </button>
          </div>
          {items.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5"
            >
              <input
                type="text"
                placeholder="العنوان"
                className={`${inputCls} sm:col-span-3`}
                value={String(item.title ?? '')}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
              />
              <input
                type="text"
                placeholder="الوصف"
                className={`${inputCls} sm:col-span-4`}
                value={String(item.subtitle ?? '')}
                onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
              />
              <input
                type="text"
                placeholder="السعر"
                className={`${inputCls} sm:col-span-2`}
                value={String(item.price ?? '')}
                onChange={(e) => updateItem(idx, { price: e.target.value })}
              />
              <input
                type="text"
                dir="ltr"
                placeholder="إجراء"
                className={`${inputCls} font-mono sm:col-span-2`}
                value={actionToString(item.action)}
                onChange={(e) => updateItem(idx, { action: e.target.value })}
              />
              <button
                type="button"
                onClick={() =>
                  setProp(
                    'items',
                    items.filter((_, i) => i !== idx),
                  )
                }
                className="sm:col-span-1 flex items-center justify-center rounded text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )
    }

    case 'category_tabs': {
      const tabs = Array.isArray(props.tabs)
        ? (props.tabs as Record<string, unknown>[])
        : []
      const updateTab = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'tabs',
          tabs.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
        )
      }
      return (
        <div className="space-y-3">
          <Field label="عنوان القسم (اختياري)">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-600">
              التبويبات ({tabs.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setProp('tabs', [
                  ...tabs,
                  {
                    id: generateBlockId('ctab'),
                    label: `تصنيف ${tabs.length + 1}`,
                    items: [
                      {
                        id: generateBlockId('citem'),
                        title: 'عنصر جديد',
                        subtitle: '',
                        price: '',
                        action: '',
                      },
                    ],
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة تبويب</span>
            </button>
          </div>
          {tabs.map((tab, tIdx) => {
            const tabItems = Array.isArray(tab.items)
              ? (tab.items as Record<string, unknown>[])
              : []
            return (
              <div
                key={tIdx}
                className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="اسم التبويب"
                    className={`${inputCls} flex-1 font-medium`}
                    value={String(tab.label ?? '')}
                    onChange={(e) => updateTab(tIdx, { label: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateTab(tIdx, {
                        items: [
                          ...tabItems,
                          {
                            id: generateBlockId('citem'),
                            title: 'عنصر جديد',
                            subtitle: '',
                            price: '',
                            action: '',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-teal-700 hover:text-teal-800 px-2 py-1 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>عنصر</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setProp(
                        'tabs',
                        tabs.filter((_, i) => i !== tIdx),
                      )
                    }
                    className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {tabItems.map((it, iIdx) => (
                  <div key={iIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                    <input
                      type="text"
                      placeholder="العنوان"
                      className={`${inputCls} sm:col-span-4`}
                      value={String(it.title ?? '')}
                      onChange={(e) =>
                        updateTab(tIdx, {
                          items: tabItems.map((x, j) =>
                            j === iIdx ? { ...x, title: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <input
                      type="text"
                      placeholder="الوصف"
                      className={`${inputCls} sm:col-span-4`}
                      value={String(it.subtitle ?? '')}
                      onChange={(e) =>
                        updateTab(tIdx, {
                          items: tabItems.map((x, j) =>
                            j === iIdx ? { ...x, subtitle: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <input
                      type="text"
                      placeholder="السعر"
                      className={`${inputCls} sm:col-span-3`}
                      value={String(it.price ?? '')}
                      onChange={(e) =>
                        updateTab(tIdx, {
                          items: tabItems.map((x, j) =>
                            j === iIdx ? { ...x, price: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateTab(tIdx, {
                          items: tabItems.filter((_, j) => j !== iIdx),
                        })
                      }
                      className="sm:col-span-1 flex items-center justify-center rounded text-zinc-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )
    }

    case 'hero_banner':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="نمط التخطيط (variant)" className="sm:col-span-2">
            <select
              className={inputCls}
              value={String(props.variant ?? 'overlay')}
              onChange={(e) => setProp('variant', e.target.value)}
            >
              <option value="overlay">صورة خلفية كاملة ونص فوقها (overlay)</option>
              <option value="split">صورة بجانب النص (split)</option>
              <option value="minimal">ترحيب نصي أنيق بدون صورة ثقيلة (minimal)</option>
            </select>
          </Field>
          <Field label="الشارة (badge)">
            <input
              type="text"
              className={inputCls}
              value={String(props.badge ?? '')}
              onChange={(e) => setProp('badge', e.target.value)}
            />
          </Field>
          <Field label="العنوان (title)">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>
          <Field label="الوصف (subtitle)" className="sm:col-span-2">
            <textarea
              rows={2}
              className={inputCls}
              value={String(props.subtitle ?? '')}
              onChange={(e) => setProp('subtitle', e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <ImageUploader
              tenantId={tenantId}
              label="صورة البانر (رفع أو رابط HTTPS)"
              value={String(props.image_url ?? '')}
              onChange={(url) => setProp('image_url', url)}
            />
          </div>
          <Field label="لون الخلفية">
            <input
              type="text"
              dir="ltr"
              className={`${inputCls} font-mono`}
              value={String(props.background_color ?? '#0F766E')}
              onChange={(e) => setProp('background_color', e.target.value)}
            />
          </Field>
          <Field label="لون النص">
            <input
              type="text"
              dir="ltr"
              className={`${inputCls} font-mono`}
              value={String(props.text_color ?? '#FFFFFF')}
              onChange={(e) => setProp('text_color', e.target.value)}
            />
          </Field>
          <Field label="نص زر الإجراء">
            <input
              type="text"
              className={inputCls}
              value={String(props.cta_label ?? '')}
              onChange={(e) => setProp('cta_label', e.target.value)}
            />
          </Field>
          <Field label="الإجراء (navigate:/route | whatsapp:... | tel:... | https://...)">
            <input
              type="text"
              dir="ltr"
              className={`${inputCls} font-mono`}
              placeholder="navigate:/booking"
              value={actionToString(props.cta_action ?? props.action)}
              onChange={(e) => setProp('cta_action', e.target.value)}
            />
          </Field>
        </div>
      )

    case 'banner_slider': {
      const slides = Array.isArray(props.slides)
        ? (props.slides as Record<string, unknown>[])
        : []
      const updateSlide = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'slides',
          slides.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
        )
      }
      return (
        <div className="space-y-3">
          <Field label="نمط التخطيط (variant)">
            <select
              className={inputCls}
              value={String(props.variant ?? 'full_width')}
              onChange={(e) => setProp('variant', e.target.value)}
            >
              <option value="full_width">عرض كامل (full_width)</option>
              <option value="card_carousel">بطاقات بحواف ظاهرة (card_carousel)</option>
            </select>
          </Field>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-600">
              الشرائح ({slides.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setProp('slides', [
                  ...slides,
                  {
                    id: generateBlockId('slide'),
                    title: 'شريحة جديدة',
                    subtitle: '',
                    image_url: '',
                    background_color: '#0F766E',
                    action: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة شريحة</span>
            </button>
          </div>
          {slides.map((slide, idx) => (
            <div
              key={idx}
              className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-700">
                  شريحة #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setProp(
                      'slides',
                      slides.filter((_, i) => i !== idx),
                    )
                  }
                  className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="العنوان"
                  className={inputCls}
                  value={String(slide.title ?? '')}
                  onChange={(e) => updateSlide(idx, { title: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="النص الفرعي"
                  className={inputCls}
                  value={String(slide.subtitle ?? '')}
                  onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
                />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="navigate:/products"
                  className={`${inputCls} font-mono`}
                  value={actionToString(slide.action)}
                  onChange={(e) => updateSlide(idx, { action: e.target.value })}
                />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="#0F766E"
                  className={`${inputCls} font-mono`}
                  value={String(slide.background_color ?? '#0F766E')}
                  onChange={(e) =>
                    updateSlide(idx, { background_color: e.target.value })
                  }
                />
              </div>
              <ImageUploader
                tenantId={tenantId}
                compact
                value={String(slide.image_url ?? '')}
                onChange={(url) => updateSlide(idx, { image_url: url })}
              />
            </div>
          ))}
        </div>
      )
    }

    case 'text_block':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="العنوان" className="sm:col-span-2">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>
          <Field label="النص / الفقرة" className="sm:col-span-2">
            <textarea
              rows={3}
              className={inputCls}
              value={String(props.body ?? '')}
              onChange={(e) => setProp('body', e.target.value)}
            />
          </Field>
          <Field label="حجم النص">
            <select
              className={inputCls}
              value={String(props.size ?? 'md')}
              onChange={(e) => setProp('size', e.target.value)}
            >
              <option value="sm">صغير (sm)</option>
              <option value="md">متوسط (md)</option>
              <option value="lg">كبير (lg)</option>
            </select>
          </Field>
          <Field label="المحاذاة">
            <select
              className={inputCls}
              value={String(props.align ?? 'start')}
              onChange={(e) => setProp('align', e.target.value)}
            >
              <option value="start">بداية السطر (يمين)</option>
              <option value="center">توسيط</option>
              <option value="end">نهاية السطر (يسار)</option>
            </select>
          </Field>
        </div>
      )

    case 'card_list': {
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      const updateItem = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'items',
          items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
        )
      }
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="عنوان القسم">
              <input
                type="text"
                className={inputCls}
                value={String(props.title ?? '')}
                onChange={(e) => setProp('title', e.target.value)}
              />
            </Field>
            <Field label="نمط التخطيط (variant)">
              <select
                className={inputCls}
                value={String(props.variant ?? 'list_tile')}
                onChange={(e) => setProp('variant', e.target.value)}
              >
                <option value="list_tile">صفوف تفصيلية (list_tile)</option>
                <option value="grid_2">شبكة عمودين للمتاجر (grid_2)</option>
                <option value="horizontal">تمرير أفقي للعروض والمطاعم (horizontal)</option>
              </select>
            </Field>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-600">
              البطاقات ({items.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setProp('items', [
                  ...items,
                  {
                    id: generateBlockId('card'),
                    title: 'بطاقة جديدة',
                    price: '',
                    badge: '',
                    description: '',
                    image_url: '',
                    action: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة بطاقة</span>
            </button>
          </div>
          {items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-700">
                  بطاقة #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setProp(
                      'items',
                      items.filter((_, i) => i !== idx),
                    )
                  }
                  className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="العنوان"
                  className={inputCls}
                  value={String(item.title ?? '')}
                  onChange={(e) => updateItem(idx, { title: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="السعر (مثال: 25$)"
                  className={inputCls}
                  value={String(item.price ?? '')}
                  onChange={(e) => updateItem(idx, { price: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="وسم (مثال: جديد)"
                  className={inputCls}
                  value={String(item.badge ?? '')}
                  onChange={(e) => updateItem(idx, { badge: e.target.value })}
                />
              </div>
              <textarea
                rows={2}
                placeholder="وصف الخدمة أو المنتج"
                className={inputCls}
                value={String(item.description ?? '')}
                onChange={(e) => updateItem(idx, { description: e.target.value })}
              />
              <input
                type="text"
                dir="ltr"
                placeholder="إجراء عند الضغط (navigate:/booking)"
                className={`${inputCls} font-mono`}
                value={actionToString(item.action)}
                onChange={(e) => updateItem(idx, { action: e.target.value })}
              />
              <ImageUploader
                tenantId={tenantId}
                compact
                value={String(item.image_url ?? '')}
                onChange={(url) => updateItem(idx, { image_url: url })}
              />
            </div>
          ))}
        </div>
      )
    }

    case 'searchable_list': {
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      const categories = Array.isArray(props.categories)
        ? (props.categories as string[])
        : []
      const updateItem = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'items',
          items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
        )
      }
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="العنوان">
              <input
                type="text"
                className={inputCls}
                value={String(props.title ?? '')}
                onChange={(e) => setProp('title', e.target.value)}
              />
            </Field>
            <Field label="نص حقل البحث">
              <input
                type="text"
                className={inputCls}
                value={String(props.placeholder ?? '')}
                onChange={(e) => setProp('placeholder', e.target.value)}
              />
            </Field>
            <Field
              label="التصنيفات (افصل بينها بفاصلة، مثال: الكل, الأسنان, الأطفال)"
              className="sm:col-span-2"
            >
              <input
                type="text"
                className={inputCls}
                value={categories.join(', ')}
                onChange={(e) =>
                  setProp(
                    'categories',
                    e.target.value
                      .split(/[,،]/)
                      .map((c) => c.trim())
                      .filter(Boolean),
                  )
                }
              />
            </Field>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-600">
              العناصر ({items.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setProp('items', [
                  ...items,
                  {
                    id: generateBlockId('sitem'),
                    title: 'عنصر جديد',
                    subtitle: '',
                    category: categories[1] ?? 'عام',
                    trailing: '',
                    action: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة عنصر</span>
            </button>
          </div>

          {items.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5"
            >
              <input
                type="text"
                placeholder="العنوان"
                className={`${inputCls} sm:col-span-3`}
                value={String(item.title ?? '')}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
              />
              <input
                type="text"
                placeholder="التفاصيل"
                className={`${inputCls} sm:col-span-3`}
                value={String(item.subtitle ?? '')}
                onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
              />
              <input
                type="text"
                placeholder="التصنيف"
                className={`${inputCls} sm:col-span-2`}
                value={String(item.category ?? '')}
                onChange={(e) => updateItem(idx, { category: e.target.value })}
              />
              <input
                type="text"
                placeholder="سعر/وسم"
                className={`${inputCls} sm:col-span-3`}
                value={String(item.trailing ?? '')}
                onChange={(e) => updateItem(idx, { trailing: e.target.value })}
              />
              <button
                type="button"
                aria-label="حذف"
                onClick={() =>
                  setProp(
                    'items',
                    items.filter((_, i) => i !== idx),
                  )
                }
                className="sm:col-span-1 flex items-center justify-center rounded text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )
    }

    case 'action_buttons': {
      const buttons = Array.isArray(props.buttons)
        ? (props.buttons as Record<string, unknown>[])
        : []
      const updateBtn = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'buttons',
          buttons.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
        )
      }
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="عنوان القسم (اختياري)">
              <input
                type="text"
                className={inputCls}
                value={String(props.title ?? '')}
                onChange={(e) => setProp('title', e.target.value)}
              />
            </Field>
            <Field label="نمط التخطيط (variant)">
              <select
                className={inputCls}
                value={String(
                  props.variant ??
                    (props.layout === 'column' ? 'stacked' : 'grid'),
                )}
                onChange={(e) => setProp('variant', e.target.value)}
              >
                <option value="grid">مربعات بأيقونات (grid)</option>
                <option value="pills">أزرار دائرية أفقية (pills)</option>
                <option value="stacked">أزرار عريضة متراصة (stacked)</option>
              </select>
            </Field>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-600">
              الأزرار ({buttons.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setProp('buttons', [
                  ...buttons,
                  {
                    id: generateBlockId('act'),
                    label: 'زر جديد',
                    action_type: 'navigate',
                    target: '/home',
                    variant: 'primary',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة زر</span>
            </button>
          </div>
          {buttons.map((btn, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5"
            >
              <input
                type="text"
                placeholder="النص"
                className={`${inputCls} sm:col-span-3`}
                value={String(btn.label ?? '')}
                onChange={(e) => updateBtn(idx, { label: e.target.value })}
              />
              <select
                className={`${inputCls} sm:col-span-3`}
                value={String(btn.action_type ?? 'navigate')}
                onChange={(e) => updateBtn(idx, { action_type: e.target.value })}
              >
                <option value="navigate">شاشة داخلية</option>
                <option value="whatsapp">واتساب</option>
                <option value="tel">اتصال هاتفي</option>
                <option value="url">رابط / خريطة</option>
              </select>
              <input
                type="text"
                dir="ltr"
                placeholder="/booking أو +967... أو https://..."
                className={`${inputCls} font-mono sm:col-span-3`}
                value={String(btn.target ?? '')}
                onChange={(e) => updateBtn(idx, { target: e.target.value })}
              />
              <select
                className={`${inputCls} sm:col-span-2`}
                value={String(btn.variant ?? 'primary')}
                onChange={(e) => updateBtn(idx, { variant: e.target.value })}
              >
                <option value="primary">أساسي</option>
                <option value="secondary">ثانوي</option>
              </select>
              <button
                type="button"
                aria-label="حذف"
                onClick={() =>
                  setProp(
                    'buttons',
                    buttons.filter((_, i) => i !== idx),
                  )
                }
                className="sm:col-span-1 flex items-center justify-center rounded text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )
    }

    case 'info_card':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="العنوان">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>
          <Field label="شارة جانبية (badge)">
            <input
              type="text"
              className={inputCls}
              value={String(props.badge ?? '')}
              onChange={(e) => setProp('badge', e.target.value)}
            />
          </Field>
          <Field label="الوصف" className="sm:col-span-2">
            <textarea
              rows={2}
              className={inputCls}
              value={String(props.description ?? '')}
              onChange={(e) => setProp('description', e.target.value)}
            />
          </Field>
          <Field label="الأيقونة">
            <select
              className={inputCls}
              value={String(props.icon ?? 'info_rounded')}
              onChange={(e) => setProp('icon', e.target.value)}
            >
              {ICON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="النمط (variant)">
            <select
              className={inputCls}
              value={String(props.variant ?? 'tinted')}
              onChange={(e) => setProp('variant', e.target.value)}
            >
              <option value="tinted">مظلل بلون التطبيق (tinted)</option>
              <option value="outlined">بإطار بسيط (outlined)</option>
            </select>
          </Field>
        </div>
      )

    case 'spacer':
      return (
        <div className="max-w-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium text-zinc-600">
              الارتفاع (height)
            </span>
            <span className="font-mono text-xs tabular-nums text-zinc-600">
              {Number(props.height ?? 16)}px
            </span>
          </div>
          <input
            type="range"
            min={4}
            max={64}
            step={4}
            value={Number(props.height ?? 16)}
            onChange={(e) => setProp('height', Number(e.target.value))}
            className="w-full accent-[#0F766E] cursor-pointer"
          />
        </div>
      )

    case 'divider':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="عنوان وسط الخط (اختياري)">
            <input
              type="text"
              className={inputCls}
              value={String(props.label ?? '')}
              onChange={(e) => setProp('label', e.target.value)}
            />
          </Field>
          <Field label="السماكة (px)">
            <input
              type="number"
              min={1}
              max={4}
              className={`${inputCls} font-mono`}
              value={Number(props.thickness ?? 1)}
              onChange={(e) => setProp('thickness', Number(e.target.value) || 1)}
            />
          </Field>
        </div>
      )

    case 'form':
    case 'dynamic_form': {
      const fields = Array.isArray(props.fields)
        ? (props.fields as Record<string, unknown>[])
        : []
      const updateField = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'fields',
          fields.map((f, i) => (i === idx ? { ...f, ...patch } : f)),
        )
      }
      const moveField = (idx: number, delta: -1 | 1) => {
        const target = idx + delta
        if (target < 0 || target >= fields.length) return
        const next = [...fields]
        const [item] = next.splice(idx, 1)
        next.splice(target, 0, item)
        setProp('fields', next)
      }
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="عنوان النموذج">
              <input
                type="text"
                className={inputCls}
                value={String(props.title ?? '')}
                onChange={(e) => setProp('title', e.target.value)}
              />
            </Field>
            <Field label="معرّف النموذج (form_id)">
              <input
                type="text"
                dir="ltr"
                className={`${inputCls} font-mono`}
                value={String(props.form_id ?? '')}
                onChange={(e) => setProp('form_id', e.target.value)}
              />
            </Field>
            <Field label="نص زر الإرسال">
              <input
                type="text"
                className={inputCls}
                value={String(props.submit_label ?? '')}
                onChange={(e) => setProp('submit_label', e.target.value)}
              />
            </Field>
            <Field label="رسالة النجاح">
              <input
                type="text"
                className={inputCls}
                value={String(props.success_message ?? '')}
                onChange={(e) => setProp('success_message', e.target.value)}
              />
            </Field>
            <Field label="نمط النموذج (variant)" className="sm:col-span-2">
              <select
                className={inputCls}
                value={String(props.variant ?? 'outlined')}
                onChange={(e) => setProp('variant', e.target.value)}
              >
                <option value="outlined">بإطار واضح (outlined)</option>
                <option value="filled">خلفية ناعمة (filled)</option>
                <option value="compact">مسافات مضغوطة (compact)</option>
              </select>
            </Field>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-600">
                الحقول ({fields.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setProp('fields', [
                    ...fields,
                    {
                      name: `field_${fields.length + 1}`,
                      label: 'حقل جديد',
                      type: 'text',
                      placeholder: '',
                      required: false,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                <span>إضافة حقل</span>
              </button>
            </div>
            {fields.map((field, idx) => {
              const isSelect = String(field.type ?? 'text') === 'select'
              const optionsText = Array.isArray(field.options)
                ? (field.options as Record<string, unknown>[])
                    .map((o) =>
                      typeof o === 'string'
                        ? o
                        : String(o.label ?? o.value ?? ''),
                    )
                    .join(', ')
                : ''
              return (
                <div
                  key={idx}
                  className="rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="name"
                      className={`${inputCls} font-mono sm:col-span-3`}
                      value={String(field.name ?? '')}
                      onChange={(e) => updateField(idx, { name: e.target.value })}
                    />
                    <input
                      type="text"
                      placeholder="التسمية"
                      className={`${inputCls} sm:col-span-3`}
                      value={String(field.label ?? '')}
                      onChange={(e) => updateField(idx, { label: e.target.value })}
                    />
                    <select
                      className={`${inputCls} sm:col-span-2`}
                      value={String(field.type ?? 'text')}
                      onChange={(e) => updateField(idx, { type: e.target.value })}
                    >
                      <option value="text">نص</option>
                      <option value="phone">هاتف</option>
                      <option value="email">بريد</option>
                      <option value="number">رقم</option>
                      <option value="date">تاريخ</option>
                      <option value="textarea">نص طويل</option>
                      <option value="select">قائمة</option>
                    </select>
                    <label className="sm:col-span-2 flex items-center gap-1 text-[11px] text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(field.required)}
                        onChange={(e) =>
                          updateField(idx, { required: e.target.checked })
                        }
                        className="accent-[#0F766E]"
                      />
                      <span>إجباري</span>
                    </label>
                    <div className="sm:col-span-2 flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveField(idx, -1)}
                        className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === fields.length - 1}
                        onClick={() => moveField(idx, 1)}
                        className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setProp(
                            'fields',
                            fields.filter((_, i) => i !== idx),
                          )
                        }
                        className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {isSelect && (
                    <input
                      type="text"
                      placeholder="خيارات القائمة (افصل بفاصلة، مثال: خيار 1, خيار 2)"
                      className={inputCls}
                      value={optionsText}
                      onChange={(e) =>
                        updateField(idx, {
                          options: e.target.value
                            .split(/[,،]/)
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .map((label) => ({ value: label, label })),
                        })
                      }
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    case 'button':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="نص الزر">
            <input
              type="text"
              className={inputCls}
              value={String(props.label ?? '')}
              onChange={(e) => setProp('label', e.target.value)}
            />
          </Field>
          <Field label="النمط">
            <select
              className={inputCls}
              value={String(props.variant ?? 'primary')}
              onChange={(e) => setProp('variant', e.target.value)}
            >
              <option value="primary">أساسي</option>
              <option value="secondary">ثانوي</option>
              <option value="text">نصي</option>
            </select>
          </Field>
          <Field label="الإجراء" className="sm:col-span-2">
            <input
              type="text"
              dir="ltr"
              className={`${inputCls} font-mono`}
              value={actionToString(props.action)}
              onChange={(e) => setProp('action', e.target.value)}
            />
          </Field>
        </div>
      )

    case 'grid_actions':
    case 'list_items': {
      const items = Array.isArray(props.items)
        ? (props.items as Record<string, unknown>[])
        : []
      const updateItem = (idx: number, patch: Record<string, unknown>) => {
        setProp(
          'items',
          items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
        )
      }
      return (
        <div className="space-y-3">
          <Field label="العنوان">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>
          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5"
              >
                <input
                  type="text"
                  placeholder="العنوان"
                  className={`${inputCls} sm:col-span-4`}
                  value={String(item.title ?? '')}
                  onChange={(e) => updateItem(idx, { title: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="التفاصيل"
                  className={`${inputCls} sm:col-span-4`}
                  value={String(item.subtitle ?? '')}
                  onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="navigate:/home"
                  className={`${inputCls} font-mono sm:col-span-3`}
                  value={actionToString(item.action)}
                  onChange={(e) => updateItem(idx, { action: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() =>
                    setProp(
                      'items',
                      items.filter((_, i) => i !== idx),
                    )
                  }
                  className="sm:col-span-1 flex items-center justify-center rounded text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )
    }

    default:
      return (
        <p className="text-xs text-zinc-500">
          يمكنك تعديل خصائص هذا المكون عبر وضع JSON المتقدم.
        </p>
      )
  }
}

function Field({
  label,
  className = '',
  children,
}: {
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={className}>
      <label className="block text-[11px] font-medium text-zinc-600 mb-1">
        {label}
      </label>
      {children}
    </div>
  )
}
