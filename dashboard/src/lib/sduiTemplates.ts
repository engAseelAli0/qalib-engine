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
    description: 'عنوان بارز مع شارة ووصف وصورة وزر إجراء',
  },
  {
    type: 'banner_slider',
    label: 'سلايدر صور',
    description: 'شرائح إعلانية متعددة بعناوين وروابط',
  },
  {
    type: 'text_block',
    label: 'نص وعنوان',
    description: 'عنوان وفقرة بتنسيق الحجم والمحاذاة',
  },
  {
    type: 'card_list',
    label: 'بطاقات محتوى',
    description: 'خدمات أو منتجات أو دورات مع صورة وسعر ووصف',
  },
  {
    type: 'searchable_list',
    label: 'قائمة قابلة للبحث',
    description: 'بحث فوري وتصفية حسب التصنيف',
  },
  {
    type: 'action_buttons',
    label: 'أزرار إجراءات',
    description: 'اتصال، واتساب، خريطة، رابط، أو تنقل داخلي',
  },
  {
    type: 'form',
    label: 'نموذج ديناميكي',
    description: 'حقول مخصصة تُرسل لصندوق الطلبات',
  },
  {
    type: 'info_card',
    label: 'بطاقة معلومات',
    description: 'معلومات تواصل أو أوقات عمل أو تنبيه',
  },
  {
    type: 'spacer',
    label: 'مسافة فاصلة',
    description: 'فراغ عمودي للتحكم بتباعد العناصر',
  },
  {
    type: 'divider',
    label: 'خط فاصل',
    description: 'خط أفقي رفيع مع عنوان اختياري',
  },
]

export const LEGACY_BLOCK_LABELS: Record<string, string> = {
  grid_actions: 'شبكة إجراءات',
  list_items: 'قائمة عناصر',
  dynamic_form: 'نموذج ديناميكي',
  button: 'زر إجراء',
}

export const FONT_OPTIONS: { value: string; label: string }[] = [
  { value: 'IBM Plex Sans Arabic', label: 'IBM Plex Sans Arabic (افتراضي)' },
  { value: 'Cairo', label: 'Cairo' },
  { value: 'Tajawal', label: 'Tajawal' },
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
  { value: 'location_on_rounded', label: 'موقع (location)' },
  { value: 'star_rounded', label: 'مميز (star)' },
  { value: 'shopping_bag_rounded', label: 'متجر (store)' },
  { value: 'restaurant_menu_rounded', label: 'قائمة طعام (menu)' },
  { value: 'arrow_forward_rounded', label: 'سهم (arrow)' },
]

export function generateBlockId(type: string): string {
  const rand = Math.random().toString(36).slice(2, 7)
  return `${type}_${rand}`
}

export function getBlockLabel(type: string): string {
  const found = SDUI_BLOCK_CATALOG.find((b) => b.type === type)
  if (found) return found.label
  return LEGACY_BLOCK_LABELS[type] ?? type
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
    case 'banner_slider':
      return {
        id,
        type,
        props: {
          height: 176,
          slides: [
            {
              id: generateBlockId('slide'),
              title: 'العرض الأول',
              subtitle: 'خصومات وعروض حصرية لفترة محدودة',
              image_url: '',
              background_color: '#0F766E',
              action: 'navigate:/home',
            },
            {
              id: generateBlockId('slide'),
              title: 'العرض الثاني',
              subtitle: 'اكتشف أحدث الخدمات المضافة',
              image_url: '',
              background_color: '#18181B',
              action: 'navigate:/home',
            },
          ],
        },
      }
    case 'text_block':
      return {
        id,
        type,
        props: {
          title: 'عنوان القسم',
          body: 'اكتب هنا نصاً توضيحياً أو وصفاً تفصيلياً يظهر للمستخدم بتنسيق واضح ومريح للقراءة.',
          size: 'md',
          align: 'start',
        },
      }
    case 'card_list':
      return {
        id,
        type,
        props: {
          title: 'الخدمات والمنتجات',
          items: [
            {
              id: generateBlockId('card'),
              title: 'الخدمة الأولى',
              price: '50$',
              badge: 'الأكثر طلباً',
              description: 'وصف مختصر يوضح تفاصيل الخدمة أو المنتج.',
              image_url: '',
              action: 'navigate:/home',
            },
          ],
        },
      }
    case 'searchable_list':
      return {
        id,
        type,
        props: {
          title: 'الدليل القابل للبحث',
          placeholder: 'ابحث بالاسم أو التصنيف...',
          categories: ['الكل', 'عام', 'مميز'],
          items: [
            {
              id: generateBlockId('sitem'),
              title: 'عنصر تجريبي أول',
              subtitle: 'وصف قصير للعنصر',
              category: 'عام',
              trailing: 'متاح',
              action: '',
            },
            {
              id: generateBlockId('sitem'),
              title: 'عنصر تجريبي ثانٍ',
              subtitle: 'تفاصيل إضافية',
              category: 'مميز',
              trailing: 'جديد',
              action: '',
            },
          ],
        },
      }
    case 'action_buttons':
      return {
        id,
        type,
        props: {
          title: 'تواصل سريع',
          layout: 'row',
          buttons: [
            {
              id: generateBlockId('act'),
              label: 'اتصال مباشر',
              action_type: 'tel',
              target: '+967770000000',
              variant: 'primary',
            },
            {
              id: generateBlockId('act'),
              label: 'واتساب',
              action_type: 'whatsapp',
              target: '+967770000000',
              variant: 'secondary',
            },
          ],
        },
      }
    case 'form':
    case 'dynamic_form':
      return {
        id,
        type: 'form',
        props: {
          form_id: `form_${Math.random().toString(36).slice(2, 6)}`,
          title: 'نموذج طلب جديد',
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
    case 'info_card':
      return {
        id,
        type,
        props: {
          icon: 'info_rounded',
          title: 'معلومات التواصل وأوقات العمل',
          description: 'السبت - الخميس: 9:00 صباحاً حتى 9:00 مساءً',
          variant: 'tinted',
          badge: 'مفتوح',
        },
      }
    case 'spacer':
      return {
        id,
        type,
        props: { height: 16 },
      }
    case 'divider':
      return {
        id,
        type,
        props: { label: '', thickness: 1 },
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
          ],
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
              subtitle: 'تفاصيل إضافية',
              trailing: 'متاح',
              icon: 'person_rounded',
              action: '',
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
  }
}

export function normalizeTheme(theme?: ThemeJson | null): NormalizedTheme {
  const colors = theme?.colors
  return {
    primary: colors?.primary || theme?.primary || '#0F766E',
    secondary: colors?.secondary || theme?.secondary || '#14B8A6',
    accent: colors?.accent || theme?.accent || '#D97706',
    background: colors?.background || theme?.background || '#FAFAFA',
    surface: colors?.surface || theme?.surface || '#FFFFFF',
    textPrimary: colors?.text_primary || '#09090B',
    textSecondary: colors?.text_secondary || '#71717A',
    radius:
      typeof theme?.border_radius === 'number'
        ? theme.border_radius
        : typeof theme?.radius === 'number'
          ? theme.radius
          : 10,
    direction: theme?.direction === 'ltr' ? 'ltr' : 'rtl',
    fontFamily: theme?.font_family || 'IBM Plex Sans Arabic',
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
    if (type === 'whatsapp' && target) {
      return target.startsWith('whatsapp:') ? target : `whatsapp:${target}`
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

export function slugifyArabicOrLatin(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return cleaned
}
