import type {
  NormalizedTheme,
  SduiBlock,
  SduiBlockType,
  SduiScreenPayload,
  ThemeJson,
} from '../types/sdui'

export interface BlockTypeMeta {
  type: SduiBlockType
  label: string
  description: string
}

export const SDUI_BLOCK_CATALOG: BlockTypeMeta[] = [
  {
    type: 'hero_banner',
    label: 'بانر رئيسي',
    description: 'عنوان بارز مع شارة ونص فرعي وزر إجراء',
  },
  {
    type: 'grid_actions',
    label: 'شبكة إجراءات',
    description: 'بطاقات تفاعلية موزعة في أعمدة',
  },
  {
    type: 'info_card',
    label: 'بطاقة معلومات',
    description: 'تنبيه أو معلومات مهمة مع أيقونة وشارة',
  },
  {
    type: 'list_items',
    label: 'قائمة عناصر',
    description: 'صفوف منظمة بعناوين فرعية وقيمة جانبية',
  },
  {
    type: 'dynamic_form',
    label: 'نموذج ديناميكي',
    description: 'حقول قابلة للتخصيص تُرسل إلى جدول الإرسالات',
  },
  {
    type: 'button',
    label: 'زر إجراء',
    description: 'زر للتنقل بين الشاشات أو فتح رابط',
  },
  {
    type: 'spacer',
    label: 'مسافة فاصلة',
    description: 'فراغ عمودي للتحكم بتباعد العناصر',
  },
]

export const ICON_OPTIONS: { value: string; label: string }[] = [
  { value: 'home_rounded', label: 'الرئيسية (home)' },
  { value: 'dashboard_rounded', label: 'لوحة (dashboard)' },
  { value: 'calendar_month_rounded', label: 'تقويم (calendar)' },
  { value: 'event_available_rounded', label: 'حجز (event)' },
  { value: 'school_rounded', label: 'تعليم (school)' },
  { value: 'medical_services_rounded', label: 'طبي (medical)' },
  { value: 'child_care_rounded', label: 'أطفال (child_care)' },
  { value: 'spa_rounded', label: 'عناية (spa)' },
  { value: 'biotech_rounded', label: 'مختبر (biotech)' },
  { value: 'schedule_rounded', label: 'وقت (schedule)' },
  { value: 'person_rounded', label: 'شخص (person)' },
  { value: 'verified_user_rounded', label: 'توثيق (verified)' },
  { value: 'phone_android_rounded', label: 'جوال (phone)' },
  { value: 'code_rounded', label: 'برمجة (code)' },
  { value: 'psychology_rounded', label: 'ذكاء (psychology)' },
  { value: 'security_rounded', label: 'أمان (security)' },
  { value: 'workspace_premium_rounded', label: 'شهادة (premium)' },
  { value: 'rocket_launch_rounded', label: 'انطلاق (rocket)' },
  { value: 'web_rounded', label: 'ويب (web)' },
  { value: 'how_to_reg_rounded', label: 'تسجيل (register)' },
  { value: 'info_rounded', label: 'معلومات (info)' },
  { value: 'call_rounded', label: 'اتصال (call)' },
  { value: 'arrow_forward_rounded', label: 'سهم (arrow)' },
]

export function generateBlockId(type: string): string {
  const rand = Math.random().toString(36).slice(2, 7)
  return `${type}_${rand}`
}

export function createDefaultBlock(type: SduiBlockType): SduiBlock {
  const id = generateBlockId(type)

  switch (type) {
    case 'hero_banner':
      return {
        id,
        type,
        props: {
          badge: 'جديد',
          title: 'عنوان البانر الرئيسي',
          subtitle: 'وصف مختصر يوضح القيمة الأساسية للمستخدم.',
          image_url: '',
          background_color: '#0F766E',
          text_color: '#FFFFFF',
          cta_label: 'ابدأ الآن',
          cta_action: 'navigate:/home',
        },
      }
    case 'grid_actions':
      return {
        id,
        type,
        props: {
          title: 'الخدمات الرئيسية',
          columns: 2,
          items: [
            {
              id: generateBlockId('item'),
              title: 'الخدمة الأولى',
              subtitle: 'وصف مختصر',
              icon: 'dashboard_rounded',
              color: '#0F766E',
              action: 'navigate:/home',
            },
            {
              id: generateBlockId('item'),
              title: 'الخدمة الثانية',
              subtitle: 'وصف مختصر',
              icon: 'calendar_month_rounded',
              color: '#0284C7',
              action: 'navigate:/home',
            },
          ],
        },
      }
    case 'info_card':
      return {
        id,
        type,
        props: {
          icon: 'info_rounded',
          title: 'معلومة مهمة',
          description: 'يمكنك تعديل هذا النص من محرر البلوكات.',
          variant: 'tinted',
          badge: 'محدث',
        },
      }
    case 'list_items':
      return {
        id,
        type,
        props: {
          title: 'قائمة العناصر',
          items: [
            {
              id: generateBlockId('row'),
              title: 'العنصر الأول',
              subtitle: 'تفاصيل إضافية عن العنصر',
              trailing: 'متاح',
              icon: 'person_rounded',
              action: '',
            },
          ],
        },
      }
    case 'dynamic_form':
      return {
        id,
        type,
        props: {
          form_id: `form_${Math.random().toString(36).slice(2, 6)}`,
          title: 'نموذج تواصل',
          submit_label: 'إرسال الطلب',
          success_message: 'تم استلام طلبك بنجاح.',
          fields: [
            {
              name: 'full_name',
              label: 'الاسم الكامل',
              type: 'text',
              placeholder: 'أدخل اسمك',
              required: true,
            },
            {
              name: 'phone',
              label: 'رقم الجوال',
              type: 'phone',
              placeholder: '77XXXXXXX',
              required: true,
            },
          ],
        },
      }
    case 'button':
      return {
        id,
        type,
        props: {
          label: 'متابعة',
          variant: 'primary',
          full_width: true,
          icon: 'arrow_forward_rounded',
          action: 'navigate:/home',
        },
      }
    case 'spacer':
      return {
        id,
        type,
        props: {
          height: 16,
        },
      }
  }
}

export function normalizeTheme(theme?: ThemeJson | null): NormalizedTheme {
  const colors = theme?.colors
  return {
    primary: colors?.primary || theme?.primary || '#0F766E',
    background: colors?.background || theme?.background || '#F8FAFC',
    surface: colors?.surface || theme?.surface || '#FFFFFF',
    textPrimary: colors?.text_primary || '#09090B',
    textSecondary: colors?.text_secondary || '#71717A',
    radius:
      typeof theme?.border_radius === 'number'
        ? theme.border_radius
        : typeof theme?.radius === 'number'
          ? theme.radius
          : 12,
    direction: theme?.direction === 'ltr' ? 'ltr' : 'rtl',
  }
}

export function normalizeScreenPayload(raw: unknown): SduiScreenPayload {
  if (!raw || typeof raw !== 'object') {
    return { screen_padding: 16, blocks: [] }
  }
  const obj = raw as Record<string, unknown>
  const blocks = Array.isArray(obj.blocks)
    ? obj.blocks
        .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
        .map((b, idx) => ({
          id: typeof b.id === 'string' && b.id.trim() ? b.id : `block_${idx}`,
          type: typeof b.type === 'string' && b.type.trim() ? b.type : 'unknown',
          props:
            b.props && typeof b.props === 'object'
              ? (b.props as Record<string, unknown>)
              : {},
        }))
    : []

  return {
    screen_padding:
      typeof obj.screen_padding === 'number' ? obj.screen_padding : 16,
    blocks,
  }
}

export function actionToString(action: unknown): string {
  if (!action) return ''
  if (typeof action === 'string') return action
  if (typeof action === 'object') {
    const obj = action as Record<string, unknown>
    const type = String(obj.type ?? '').toLowerCase()
    const target = String(obj.target ?? obj.url ?? obj.phone ?? obj.route ?? '')
    if (type === 'navigate' && target) {
      return `navigate:/${target.replace(/^\/+/, '')}`
    }
    if (type === 'tel' && target) {
      return target.startsWith('tel:') ? target : `tel:${target}`
    }
    if ((type === 'url' || type === 'https') && target) {
      return target
    }
    return target
  }
  return ''
}
