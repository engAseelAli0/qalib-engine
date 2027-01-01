import { Plus, Trash2 } from 'lucide-react'
import {
  ICON_OPTIONS,
  actionToString,
  generateBlockId,
} from '../../lib/sduiTemplates'
import type { SduiBlock } from '../../types/sdui'

interface BlockFieldsEditorProps {
  block: SduiBlock
  onChange: (nextProps: Record<string, unknown>) => void
}

const inputCls =
  'w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/20 focus-visible:border-teal-700'

export function BlockFieldsEditor({ block, onChange }: BlockFieldsEditorProps) {
  const props = block.props ?? {}

  function setProp(key: string, value: unknown) {
    onChange({ ...props, [key]: value })
  }

  switch (block.type) {
    case 'hero_banner':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          <Field label="النص الفرعي (subtitle)" className="sm:col-span-2">
            <textarea
              rows={2}
              className={inputCls}
              value={String(props.subtitle ?? '')}
              onChange={(e) => setProp('subtitle', e.target.value)}
            />
          </Field>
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
          <Field label="نص الزر (cta_label)">
            <input
              type="text"
              className={inputCls}
              value={String(props.cta_label ?? '')}
              onChange={(e) => setProp('cta_label', e.target.value)}
            />
          </Field>
          <Field label="إجراء الزر (navigate:/route أو https://)">
            <input
              type="text"
              dir="ltr"
              className={`${inputCls} font-mono`}
              placeholder="navigate:/booking"
              value={actionToString(props.cta_action ?? props.action)}
              onChange={(e) => setProp('cta_action', e.target.value)}
            />
          </Field>
          <Field label="رابط صورة اختيارية (HTTPS)" className="sm:col-span-2">
            <input
              type="url"
              dir="ltr"
              className={`${inputCls} font-mono`}
              placeholder="https://..."
              value={String(props.image_url ?? '')}
              onChange={(e) => setProp('image_url', e.target.value)}
            />
          </Field>
        </div>
      )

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
              <option value="primary">أساسي (primary)</option>
              <option value="secondary">ثانوي (secondary)</option>
              <option value="text">نصي (text)</option>
            </select>
          </Field>
          <Field label="الأيقونة">
            <select
              className={inputCls}
              value={String(props.icon ?? 'arrow_forward_rounded')}
              onChange={(e) => setProp('icon', e.target.value)}
            >
              {ICON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="الإجراء (navigate:/route | tel:... | https://...)">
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

    case 'grid_actions': {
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="عنوان القسم" className="sm:col-span-2">
              <input
                type="text"
                className={inputCls}
                value={String(props.title ?? '')}
                onChange={(e) => setProp('title', e.target.value)}
              />
            </Field>
            <Field label="الأعمدة">
              <select
                className={inputCls}
                value={Number(props.columns ?? 2)}
                onChange={(e) => setProp('columns', Number(e.target.value))}
              >
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </Field>
          </div>

          <div className="space-y-2">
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
                      id: generateBlockId('item'),
                      title: 'عنصر جديد',
                      subtitle: '',
                      icon: 'dashboard_rounded',
                      color: '#0F766E',
                      action: 'navigate:/home',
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
                  placeholder="وصف قصير"
                  className={`${inputCls} sm:col-span-3`}
                  value={String(item.subtitle ?? '')}
                  onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="navigate:/booking"
                  className={`${inputCls} font-mono sm:col-span-4`}
                  value={actionToString(item.action)}
                  onChange={(e) => updateItem(idx, { action: e.target.value })}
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
        </div>
      )
    }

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
          <Field label="عنوان القائمة">
            <input
              type="text"
              className={inputCls}
              value={String(props.title ?? '')}
              onChange={(e) => setProp('title', e.target.value)}
            />
          </Field>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-600">
                الصفوف ({items.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setProp('items', [
                    ...items,
                    {
                      id: generateBlockId('row'),
                      title: 'عنصر جديد',
                      subtitle: '',
                      trailing: '',
                      icon: 'person_rounded',
                      action: '',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                <span>إضافة صف</span>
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
                  placeholder="شارة جانبية"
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
        </div>
      )
    }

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
            {fields.map((field, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5"
              >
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
                  className={`${inputCls} sm:col-span-3`}
                  value={String(field.type ?? 'text')}
                  onChange={(e) => updateField(idx, { type: e.target.value })}
                >
                  <option value="text">نص (text)</option>
                  <option value="phone">هاتف (phone)</option>
                  <option value="email">بريد (email)</option>
                  <option value="date">تاريخ (date)</option>
                  <option value="textarea">نص طويل (textarea)</option>
                  <option value="select">قائمة (select)</option>
                </select>
                <label className="sm:col-span-2 flex items-center gap-1.5 text-[11px] text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(field.required)}
                    onChange={(e) =>
                      updateField(idx, { required: e.target.checked })
                    }
                    className="accent-[#0F766E]"
                  />
                  <span>مطلوب</span>
                </label>
                <button
                  type="button"
                  aria-label="حذف"
                  onClick={() =>
                    setProp(
                      'fields',
                      fields.filter((_, i) => i !== idx),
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
          يمكنك تعديل خصائص هذا البلوك عبر محرر JSON الخام.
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
