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
    type: 'floating_hero',
    label: 'واجهة بصرية عريضة (Floating Hero)',
    description: 'صورة غلاف تندمج بالخلفية مع عنوان بارز وزر عائم بدون صندوق',
  },
  {
    type: 'bento_grid',
    label: 'شبكة بينتو (Bento Grid)',
    description: 'خلايا غير متماثلة بأحجام متعددة (full / half / tall) لعرض مميز',
  },
  {
    type: 'story_strip',
    label: 'شريط قصص وعروض (Story Strip)',
    description: 'شريط أفقي من دوائر أو بطاقات قصيرة للعروض والتصنيفات السريعة',
  },
  {
    type: 'editorial_list',
    label: 'قائمة تحريرية (Editorial List)',
    description: 'قائمة أنيقة بدون بطاقات تفصلها خطوط رفيعة 1px مع تركيز على النص والسعر',
  },
  {
    type: 'category_tabs',
    label: 'تبويبات تصنيفات (Category Tabs)',
    description: 'شريط تبويبات أفقي يبدّل محتوى القائمة مباشرة بدون شريط تمرير',
  },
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
  { value: 'IBM Plex Sans Arabic', label: 'IBM Plex Sans Arabic' },
  { value: 'Cairo', label: 'Cairo' },
  { value: 'Tajawal', label: 'Tajawal' },
  { value: 'Almarai', label: 'Almarai' },
]

export interface DesignPresetDefinition {
  id: 'medical_clean' | 'luxury_dark' | 'modern_store' | 'corporate_formal'
  name: string
  subtitle: string
  tokens: {
    fontFamily: string
    colorMode: 'light' | 'dark'
    radiusPreset: 'sharp' | 'rounded' | 'pill'
    cardStyle: 'flat' | 'outlined' | 'elevated'
    surfaceLanguage: 'classic' | 'editorial' | 'glass' | 'bold'
    headerStyle: 'standard' | 'transparent' | 'centered'
    navStyle: 'docked' | 'floating' | 'drawer' | 'top_tabs'
    primary: string
    secondary: string
    accent: string
    background: string
    surface: string
    floatingAction: {
      type: 'none' | 'whatsapp' | 'call' | 'navigate'
      target?: string
      label?: string
    }
  }
}

export const DESIGN_PRESETS: DesignPresetDefinition[] = [
  {
    id: 'medical_clean',
    name: 'عيادة نظيفة (Medical Clean)',
    subtitle: 'Tajawal · Classic · Outlined · شريط ثابت',
    tokens: {
      fontFamily: 'Tajawal',
      colorMode: 'light',
      radiusPreset: 'rounded',
      cardStyle: 'outlined',
      surfaceLanguage: 'classic',
      headerStyle: 'standard',
      navStyle: 'docked',
      primary: '#0F766E',
      secondary: '#14B8A6',
      accent: '#0284C7',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      floatingAction: { type: 'call', target: '+967770000000', label: 'اتصال' },
    },
  },
  {
    id: 'luxury_dark',
    name: 'فاخر داكن (Luxury Dark)',
    subtitle: 'Almarai · Glass داكن · كبسولة عائمة',
    tokens: {
      fontFamily: 'Almarai',
      colorMode: 'dark',
      radiusPreset: 'rounded',
      cardStyle: 'outlined',
      surfaceLanguage: 'glass',
      headerStyle: 'transparent',
      navStyle: 'floating',
      primary: '#D97706',
      secondary: '#F59E0B',
      accent: '#FBBF24',
      background: '#09090B',
      surface: '#18181B',
      floatingAction: { type: 'none' },
    },
  },
  {
    id: 'modern_store',
    name: 'متجر عصري (Modern Store)',
    subtitle: 'Cairo · Bold · كبسولة عائمة · واتساب عائم',
    tokens: {
      fontFamily: 'Cairo',
      colorMode: 'light',
      radiusPreset: 'rounded',
      cardStyle: 'elevated',
      surfaceLanguage: 'bold',
      headerStyle: 'centered',
      navStyle: 'floating',
      primary: '#18181B',
      secondary: '#0F766E',
      accent: '#D97706',
      background: '#FAFAFA',
      surface: '#FFFFFF',
      floatingAction: { type: 'whatsapp', target: '+967770000000', label: 'واتساب' },
    },
  },
  {
    id: 'corporate_formal',
    name: 'تحريري / مؤسسي (Editorial)',
    subtitle: 'IBM Plex · بدون بطاقات · تبويبات علوية',
    tokens: {
      fontFamily: 'IBM Plex Sans Arabic',
      colorMode: 'light',
      radiusPreset: 'sharp',
      cardStyle: 'flat',
      surfaceLanguage: 'editorial',
      headerStyle: 'standard',
      navStyle: 'top_tabs',
      primary: '#1D4ED8',
      secondary: '#0F766E',
      accent: '#475569',
      background: '#F4F4F5',
      surface: '#FFFFFF',
      floatingAction: { type: 'none' },
    },
  },
]

export function radiusPresetToPx(preset: 'sharp' | 'rounded' | 'pill' | number | undefined): number {
  if (preset === 'sharp') return 4
  if (preset === 'rounded') return 12
  if (preset === 'pill') return 22
  if (typeof preset === 'number' && !Number.isNaN(preset)) return preset
  return 12
}

export function pxToRadiusPreset(raw: 'sharp' | 'rounded' | 'pill' | number | undefined): 'sharp' | 'rounded' | 'pill' {
  if (raw === 'sharp' || raw === 'rounded' || raw === 'pill') return raw
  if (typeof raw === 'number') {
    if (raw <= 6) return 'sharp'
    if (raw >= 18) return 'pill'
  }
  return 'rounded'
}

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
    case 'floating_hero':
      return {
        id,
        type,
        props: {
          eyebrow: 'مختارات الموسم',
          title: 'تجربة مصممة بعناية لكل تفصيلة',
          subtitle: 'اكتشف تشكيلتنا المختارة بأعلى جودة وخدمة سريعة.',
          image_url: '',
          background_color: '#0F172A',
          cta_label: 'استكشف الآن',
          cta_action: 'navigate:/home',
        },
      }
    case 'bento_grid':
      return {
        id,
        type,
        props: {
          title: 'أبرز الأقسام',
          cells: [
            {
              id: generateBlockId('cell'),
              span: 'full',
              title: 'العرض الرئيسي لهذا الأسبوع',
              subtitle: 'تشكيلة حصرية متوفرة لفترة محدودة',
              meta: 'خصم 25%',
              icon: 'star_rounded',
              image_url: '',
              action: 'navigate:/home',
            },
            {
              id: generateBlockId('cell'),
              span: 'half',
              title: 'الأكثر طلباً',
              subtitle: 'تقييم 4.9',
              meta: '120+ صنف',
              icon: 'shopping_bag_rounded',
              image_url: '',
              action: 'navigate:/home',
            },
            {
              id: generateBlockId('cell'),
              span: 'half',
              title: 'توصيل فوري',
              subtitle: 'خلال 30 دقيقة',
              meta: 'متاح الآن',
              icon: 'rocket_launch_rounded',
              image_url: '',
              action: 'navigate:/home',
            },
          ],
        },
      }
    case 'story_strip':
      return {
        id,
        type,
        props: {
          style: 'circle',
          items: [
            {
              id: generateBlockId('story'),
              label: 'جديد اليوم',
              badge: 'جديد',
              icon: 'star_rounded',
              image_url: '',
              action: 'navigate:/home',
            },
            {
              id: generateBlockId('story'),
              label: 'عروض خاصة',
              badge: '20%',
              icon: 'shopping_bag_rounded',
              image_url: '',
              action: 'navigate:/home',
            },
            {
              id: generateBlockId('story'),
              label: 'الأكثر مبيعاً',
              badge: '',
              icon: 'workspace_premium_rounded',
              image_url: '',
              action: 'navigate:/home',
            },
          ],
        },
      }
    case 'editorial_list':
      return {
        id,
        type,
        props: {
          title: 'القائمة المختارة',
          items: [
            {
              id: generateBlockId('ed'),
              title: 'العنصر الأول في القائمة',
              subtitle: 'وصف تحريري واضح ومختصر يبرز القيمة بدون ازدحام',
              price: '45 ر.س',
              tag: 'مميز',
              action: 'navigate:/home',
            },
            {
              id: generateBlockId('ed'),
              title: 'العنصر الثاني في القائمة',
              subtitle: 'تفاصيل دقيقة مع تركيز على التايبوجرافي',
              price: '60 ر.س',
              tag: '',
              action: 'navigate:/home',
            },
          ],
        },
      }
    case 'category_tabs':
      return {
        id,
        type,
        props: {
          title: 'تصفح حسب التصنيف',
          tabs: [
            {
              id: generateBlockId('ctab'),
              label: 'الأكثر طلباً',
              items: [
                {
                  id: generateBlockId('citem'),
                  title: 'المنتج الأول',
                  subtitle: 'وصف قصير وواضح',
                  price: '35 ر.س',
                  action: 'navigate:/home',
                },
              ],
            },
            {
              id: generateBlockId('ctab'),
              label: 'جديدنا',
              items: [
                {
                  id: generateBlockId('citem'),
                  title: 'إصدار حديث',
                  subtitle: 'وصل للتو بكمية محدودة',
                  price: '55 ر.س',
                  action: 'navigate:/home',
                },
              ],
            },
          ],
        },
      }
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
  const colorMode = theme?.color_mode === 'dark' ? 'dark' : 'light'
  const isDark = colorMode === 'dark'

  const rawBg = colors?.background || theme?.background
  const rawSurface = colors?.surface || theme?.surface
  const defaultBg = isDark ? '#09090B' : '#FAFAFA'
  const defaultSurface = isDark ? '#18181B' : '#FFFFFF'

  // If color_mode is dark and stored colors are still light defaults, swap cleanly
  const background =
    isDark && (!rawBg || rawBg.toUpperCase() === '#FAFAFA' || rawBg.toUpperCase() === '#F8FAFC')
      ? defaultBg
      : rawBg || defaultBg
  const surface =
    isDark && (!rawSurface || rawSurface.toUpperCase() === '#FFFFFF')
      ? defaultSurface
      : rawSurface || defaultSurface

  const rawRadius = theme?.border_radius ?? theme?.radius
  const radiusPreset = pxToRadiusPreset(rawRadius)
  const radius = radiusPresetToPx(rawRadius)

  const cardStyle =
    theme?.card_style === 'flat' ||
    theme?.card_style === 'outlined' ||
    theme?.card_style === 'elevated'
      ? theme.card_style
      : 'outlined'

  const surfaceLanguage =
    theme?.surface_language === 'classic' ||
    theme?.surface_language === 'editorial' ||
    theme?.surface_language === 'glass' ||
    theme?.surface_language === 'bold'
      ? theme.surface_language
      : 'classic'

  const headerStyle =
    theme?.header_style === 'standard' ||
    theme?.header_style === 'transparent' ||
    theme?.header_style === 'centered'
      ? theme.header_style
      : 'standard'

  const navStyle =
    theme?.nav_style === 'docked' ||
    theme?.nav_style === 'floating' ||
    theme?.nav_style === 'drawer' ||
    theme?.nav_style === 'top_tabs'
      ? theme.nav_style
      : 'docked'

  const rawFab = theme?.floating_action
  const fabType =
    rawFab?.type === 'whatsapp' ||
    rawFab?.type === 'call' ||
    rawFab?.type === 'navigate'
      ? rawFab.type
      : 'none'

  return {
    primary: colors?.primary || theme?.primary || '#0F766E',
    secondary: colors?.secondary || theme?.secondary || '#14B8A6',
    accent: colors?.accent || theme?.accent || '#D97706',
    background,
    surface,
    border: isDark ? '#27272A' : '#E4E4E7',
    textPrimary: isDark ? '#FAFAFA' : (colors?.text_primary || '#09090B'),
    textSecondary: isDark ? '#A1A1AA' : (colors?.text_secondary || '#71717A'),
    radius,
    radiusPreset,
    colorMode,
    cardStyle,
    surfaceLanguage,
    headerStyle,
    navStyle,
    floatingAction: {
      type: fabType,
      target: rawFab?.target ?? '',
      label: rawFab?.label ?? '',
    },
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
