import type {
  AppTemplateId,
  NavigationTab,
  SduiScreenPayload,
} from '../types/sdui'

export interface TemplateScreenSeed {
  route_key: string
  title: string
  payload: SduiScreenPayload
}

export interface AppTemplateDefinition {
  id: AppTemplateId
  name: string
  subtitle: string
  defaultPrimary: string
  defaultSecondary: string
  defaultAccent: string
  tabs: NavigationTab[]
  screens: TemplateScreenSeed[]
}

export const APP_TEMPLATES: AppTemplateDefinition[] = [
  {
    id: 'clinic',
    name: 'عيادة / مركز طبي',
    subtitle: 'الرئيسية، الخدمات، احجز موعد، تواصل معنا',
    defaultPrimary: '#0F766E',
    defaultSecondary: '#14B8A6',
    defaultAccent: '#D97706',
    tabs: [
      { route_key: 'home', label: 'الرئيسية', icon: 'home_rounded' },
      { route_key: 'services', label: 'الخدمات', icon: 'medical_services_rounded' },
      { route_key: 'booking', label: 'احجز موعد', icon: 'calendar_month_rounded' },
      { route_key: 'contact', label: 'تواصل معنا', icon: 'call_rounded' },
    ],
    screens: [
      {
        route_key: 'home',
        title: 'الرئيسية',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'clinic_hero',
              type: 'hero_banner',
              props: {
                badge: 'رعاية طبية موثوقة',
                title: 'مرحباً بك في عيادتنا',
                subtitle: 'فريق طبي متخصص وأجهزة حديثة لخدمتك طوال الأسبوع.',
                image_url: '',
                background_color: '#0F766E',
                text_color: '#FFFFFF',
                cta_label: 'احجز موعدك الآن',
                cta_action: 'navigate:/booking',
              },
            },
            { id: 'clinic_sp1', type: 'spacer', props: { height: 16 } },
            {
              id: 'clinic_cards',
              type: 'card_list',
              props: {
                title: 'أبرز العيادات والأقسام',
                items: [
                  {
                    id: 'c_srv1',
                    title: 'طب وتجميل الأسنان',
                    price: 'كشفية 15$',
                    badge: 'متاح اليوم',
                    description: 'تنظيف، تبييض، تقويم وعلاج جذور بأحدث الأجهزة.',
                    image_url: '',
                    action: 'navigate:/booking',
                  },
                  {
                    id: 'c_srv2',
                    title: 'طب الأطفال وحديثي الولادة',
                    price: 'كشفية 12$',
                    badge: 'استشاري',
                    description: 'متابعة دورية وتطعيمات واستشارات متخصصة.',
                    image_url: '',
                    action: 'navigate:/booking',
                  },
                ],
              },
            },
            { id: 'clinic_sp2', type: 'spacer', props: { height: 16 } },
            {
              id: 'clinic_info',
              type: 'info_card',
              props: {
                icon: 'schedule_rounded',
                title: 'أوقات الدوام',
                description: 'السبت - الخميس: 9:00 صباحاً حتى 10:00 مساءً',
                variant: 'tinted',
                badge: 'مفتوح',
              },
            },
          ],
        },
      },
      {
        route_key: 'services',
        title: 'الخدمات والأقسام',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'clinic_search',
              type: 'searchable_list',
              props: {
                title: 'دليل الخدمات الطبية',
                placeholder: 'ابحث عن خدمة أو عيادة...',
                categories: ['الكل', 'الأسنان', 'الأطفال', 'المختبر'],
                items: [
                  {
                    id: 's1',
                    title: 'تنظيف وتلميع الأسنان',
                    subtitle: 'جلسة كاملة خلال 30 دقيقة',
                    category: 'الأسنان',
                    trailing: '25$',
                    action: 'navigate:/booking',
                  },
                  {
                    id: 's2',
                    title: 'فحص شامل للأطفال',
                    subtitle: 'تقييم النمو والمناعة',
                    category: 'الأطفال',
                    trailing: '15$',
                    action: 'navigate:/booking',
                  },
                  {
                    id: 's3',
                    title: 'تحاليل الدم الشاملة (CBC)',
                    subtitle: 'نتائج خلال ساعتين',
                    category: 'المختبر',
                    trailing: '20$',
                    action: 'navigate:/booking',
                  },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'booking',
        title: 'حجز موعد',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'clinic_book_form',
              type: 'form',
              props: {
                form_id: 'clinic_booking',
                title: 'احجز موعدك بسهولة',
                submit_label: 'تأكيد الحجز',
                success_message: 'تم استلام طلب حجزك وسنتواصل معك لتأكيد الموعد.',
                fields: [
                  { name: 'patient_name', label: 'اسم المريض', type: 'text', placeholder: 'الاسم الكامل', required: true },
                  { name: 'phone', label: 'رقم الجوال', type: 'phone', placeholder: '77XXXXXXX', required: true },
                  {
                    name: 'department',
                    label: 'القسم',
                    type: 'select',
                    required: true,
                    options: [
                      { value: 'dental', label: 'الأسنان' },
                      { value: 'pediatrics', label: 'الأطفال' },
                      { value: 'lab', label: 'المختبر' },
                    ],
                  },
                  { name: 'date', label: 'التاريخ المفضل', type: 'date', required: true },
                  { name: 'notes', label: 'ملاحظات إضافية', type: 'textarea', placeholder: 'اختياري', required: false },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'contact',
        title: 'تواصل معنا',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'clinic_contact_info',
              type: 'info_card',
              props: {
                icon: 'location_on_rounded',
                title: 'موقع العيادة',
                description: 'الشارع الرئيسي - البرج الطبي - الدور الثاني',
                variant: 'outlined',
                badge: 'العنوان',
              },
            },
            { id: 'clinic_sp3', type: 'spacer', props: { height: 14 } },
            {
              id: 'clinic_actions',
              type: 'action_buttons',
              props: {
                title: 'قنوات التواصل المباشر',
                layout: 'column',
                buttons: [
                  { id: 'cb1', label: 'اتصال بالاستقبال', action_type: 'tel', target: '+967770000000', variant: 'primary' },
                  { id: 'cb2', label: 'مراسلة عبر واتساب', action_type: 'whatsapp', target: '+967770000000', variant: 'secondary' },
                  { id: 'cb3', label: 'فتح الموقع على الخريطة', action_type: 'url', target: 'https://maps.google.com', variant: 'secondary' },
                ],
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'institute',
    name: 'معهد / مركز تدريبي',
    subtitle: 'الرئيسية، الدورات، تسجيل طالب، تواصل معنا',
    defaultPrimary: '#4F46E5',
    defaultSecondary: '#06B6D4',
    defaultAccent: '#8B5CF6',
    tabs: [
      { route_key: 'home', label: 'الرئيسية', icon: 'dashboard_rounded' },
      { route_key: 'courses', label: 'الدورات', icon: 'school_rounded' },
      { route_key: 'register', label: 'تسجيل طالب', icon: 'how_to_reg_rounded' },
      { route_key: 'contact', label: 'تواصل معنا', icon: 'call_rounded' },
    ],
    screens: [
      {
        route_key: 'home',
        title: 'الرئيسية',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'inst_hero',
              type: 'hero_banner',
              props: {
                badge: 'التسجيل مفتوح',
                title: 'ابدأ مسارك المهني اليوم',
                subtitle: 'برامج تدريبية عملية مع نخبة من المدربين وشهادات معتمدة.',
                image_url: '',
                background_color: '#4F46E5',
                text_color: '#FFFFFF',
                cta_label: 'استعرض الدورات',
                cta_action: 'navigate:/courses',
              },
            },
            { id: 'inst_sp1', type: 'spacer', props: { height: 16 } },
            {
              id: 'inst_text',
              type: 'text_block',
              props: {
                title: 'لماذا تختار معهدنا؟',
                body: 'نركز على التطبيق العملي وبناء مشاريع حقيقية تؤهلك لسوق العمل مباشرة مع متابعة أسبوعية.',
                size: 'md',
                align: 'start',
              },
            },
            { id: 'inst_sp2', type: 'spacer', props: { height: 16 } },
            {
              id: 'inst_actions',
              type: 'action_buttons',
              props: {
                title: 'وصول سريع',
                layout: 'row',
                buttons: [
                  { id: 'ib1', label: 'سجّل الآن', action_type: 'navigate', target: '/register', variant: 'primary' },
                  { id: 'ib2', label: 'استفسار واتساب', action_type: 'whatsapp', target: '+967770000000', variant: 'secondary' },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'courses',
        title: 'الدورات التدريبية',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'inst_courses',
              type: 'searchable_list',
              props: {
                title: 'دليل الدورات المتاحة',
                placeholder: 'ابحث عن دورة أو مسار...',
                categories: ['الكل', 'البرمجة', 'التصميم', 'اللغات'],
                items: [
                  { id: 'cr1', title: 'تطوير تطبيقات Flutter', subtitle: '48 ساعة تدريبية • عملي', category: 'البرمجة', trailing: '180$', action: 'navigate:/register' },
                  { id: 'cr2', title: 'تصميم واجهات UI/UX', subtitle: '36 ساعة تدريبية • Figma', category: 'التصميم', trailing: '140$', action: 'navigate:/register' },
                  { id: 'cr3', title: 'اللغة الإنجليزية للأعمال', subtitle: 'مستوى متوسط ومتقدم', category: 'اللغات', trailing: '90$', action: 'navigate:/register' },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'register',
        title: 'تسجيل طالب',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'inst_form',
              type: 'form',
              props: {
                form_id: 'student_registration',
                title: 'استمارة التسجيل في دورة',
                submit_label: 'إرسال طلب التسجيل',
                success_message: 'تم استلام طلب تسجيلك وسيتواصل معك فريق القبول قريباً.',
                fields: [
                  { name: 'student_name', label: 'اسم المتدرب', type: 'text', placeholder: 'الاسم الثلاثي', required: true },
                  { name: 'email', label: 'البريد الإلكتروني', type: 'email', placeholder: 'name@example.com', required: true },
                  { name: 'phone', label: 'رقم الهاتف', type: 'phone', placeholder: '77XXXXXXX', required: true },
                  {
                    name: 'course',
                    label: 'الدورة المطلوبة',
                    type: 'select',
                    required: true,
                    options: [
                      { value: 'flutter', label: 'تطوير تطبيقات Flutter' },
                      { value: 'uiux', label: 'تصميم واجهات UI/UX' },
                      { value: 'english', label: 'اللغة الإنجليزية للأعمال' },
                    ],
                  },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'contact',
        title: 'تواصل معنا',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'inst_contact',
              type: 'info_card',
              props: {
                icon: 'schedule_rounded',
                title: 'مواعيد الاستقبال والتسجيل',
                description: 'السبت - الخميس: 8:30 صباحاً حتى 8:00 مساءً',
                variant: 'tinted',
                badge: 'مفتوح',
              },
            },
            { id: 'inst_sp3', type: 'spacer', props: { height: 14 } },
            {
              id: 'inst_contact_btns',
              type: 'action_buttons',
              props: {
                title: 'تواصل مع القبول والتسجيل',
                layout: 'column',
                buttons: [
                  { id: 'ic1', label: 'اتصال مباشر', action_type: 'tel', target: '+967770000000', variant: 'primary' },
                  { id: 'ic2', label: 'واتساب المعهد', action_type: 'whatsapp', target: '+967770000000', variant: 'secondary' },
                ],
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'store',
    name: 'متجر / كتالوج منتجات',
    subtitle: 'الرئيسية، المنتجات، طلب منتج، تواصل معنا',
    defaultPrimary: '#18181B',
    defaultSecondary: '#0F766E',
    defaultAccent: '#D97706',
    tabs: [
      { route_key: 'home', label: 'الرئيسية', icon: 'home_rounded' },
      { route_key: 'products', label: 'المنتجات', icon: 'shopping_bag_rounded' },
      { route_key: 'order', label: 'طلب منتج', icon: 'event_available_rounded' },
      { route_key: 'contact', label: 'تواصل معنا', icon: 'call_rounded' },
    ],
    screens: [
      {
        route_key: 'home',
        title: 'الرئيسية',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'store_slider',
              type: 'banner_slider',
              props: {
                height: 176,
                slides: [
                  { id: 'st_s1', title: 'تشكيلة الموسم الجديد', subtitle: 'توصيل سريع لجميع المناطق', image_url: '', background_color: '#18181B', action: 'navigate:/products' },
                  { id: 'st_s2', title: 'عروض نهاية الأسبوع', subtitle: 'خصم يصل إلى 25% على المختارات', image_url: '', background_color: '#0F766E', action: 'navigate:/products' },
                ],
              },
            },
            { id: 'store_sp1', type: 'spacer', props: { height: 16 } },
            {
              id: 'store_featured',
              type: 'card_list',
              props: {
                title: 'منتجات مميزة',
                items: [
                  { id: 'p1', title: 'سماعة لاسلكية احترافية', price: '45$', badge: 'الأكثر مبيعاً', description: 'عزل ضوضاء نشط وبطارية تدوم 30 ساعة.', image_url: '', action: 'navigate:/order' },
                  { id: 'p2', title: 'ساعة ذكية رياضية', price: '65$', badge: 'جديد', description: 'مقاومة للماء مع شاشة AMOLED ومتابعة يومية.', image_url: '', action: 'navigate:/order' },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'products',
        title: 'المنتجات',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'store_catalog',
              type: 'searchable_list',
              props: {
                title: 'كتالوج المتجر',
                placeholder: 'ابحث عن منتج...',
                categories: ['الكل', 'إلكترونيات', 'إكسسوارات'],
                items: [
                  { id: 'pr1', title: 'سماعة لاسلكية احترافية', subtitle: 'ضمان سنة كاملة', category: 'إلكترونيات', trailing: '45$', action: 'navigate:/order' },
                  { id: 'pr2', title: 'ساعة ذكية رياضية', subtitle: 'شحن سريع ومقاومة للماء', category: 'إلكترونيات', trailing: '65$', action: 'navigate:/order' },
                  { id: 'pr3', title: 'حافظة جلدية فاخرة', subtitle: 'خامة متينة بألوان متعددة', category: 'إكسسوارات', trailing: '15$', action: 'navigate:/order' },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'order',
        title: 'طلب منتج',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'store_order_form',
              type: 'form',
              props: {
                form_id: 'product_order',
                title: 'نموذج الطلب السريع',
                submit_label: 'إرسال الطلب',
                success_message: 'تم استلام طلبك بنجاح وسنتواصل معك لتأكيد التوصيل.',
                fields: [
                  { name: 'customer_name', label: 'الاسم الكامل', type: 'text', placeholder: 'أدخل اسمك', required: true },
                  { name: 'phone', label: 'رقم الجوال', type: 'phone', placeholder: '77XXXXXXX', required: true },
                  { name: 'product', label: 'اسم المنتج', type: 'text', placeholder: 'مثال: سماعة لاسلكية', required: true },
                  { name: 'quantity', label: 'الكمية', type: 'number', placeholder: '1', required: true },
                  { name: 'address', label: 'عنوان التوصيل', type: 'textarea', placeholder: 'المدينة، الحي، أقرب معلم', required: true },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'contact',
        title: 'تواصل معنا',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'store_contact',
              type: 'action_buttons',
              props: {
                title: 'خدمة العملاء والطلبات',
                layout: 'column',
                buttons: [
                  { id: 'sc1', label: 'اطلب عبر واتساب', action_type: 'whatsapp', target: '+967770000000', variant: 'primary' },
                  { id: 'sc2', label: 'اتصال مباشر', action_type: 'tel', target: '+967770000000', variant: 'secondary' },
                ],
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'restaurant',
    name: 'مطعم / منيو رقمي',
    subtitle: 'الرئيسية، القائمة، طلب سريع، الموقع والتواصل',
    defaultPrimary: '#B45309',
    defaultSecondary: '#D97706',
    defaultAccent: '#0F766E',
    tabs: [
      { route_key: 'home', label: 'الرئيسية', icon: 'home_rounded' },
      { route_key: 'menu', label: 'القائمة', icon: 'restaurant_menu_rounded' },
      { route_key: 'quick_order', label: 'طلب سريع', icon: 'event_available_rounded' },
      { route_key: 'contact', label: 'الموقع', icon: 'location_on_rounded' },
    ],
    screens: [
      {
        route_key: 'home',
        title: 'الرئيسية',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'rest_hero',
              type: 'hero_banner',
              props: {
                badge: 'طازج يومياً',
                title: 'أشهى الأطباق الأصيلة',
                subtitle: 'مكونات طازجة وتحضير فوري مع خدمة توصيل سريعة.',
                image_url: '',
                background_color: '#B45309',
                text_color: '#FFFFFF',
                cta_label: 'تصفح القائمة',
                cta_action: 'navigate:/menu',
              },
            },
            { id: 'rest_sp1', type: 'spacer', props: { height: 16 } },
            {
              id: 'rest_picks',
              type: 'card_list',
              props: {
                title: 'الأكثر طلباً اليوم',
                items: [
                  { id: 'm1', title: 'وجبة مشاوي مشكلة', price: '12$', badge: 'مميز', description: 'تُقدّم مع الخبز الطازج والسلطات والصوص الخاص.', image_url: '', action: 'navigate:/quick_order' },
                  { id: 'm2', title: 'برجر لحم مشوي على الفحم', price: '7$', badge: 'جديد', description: 'لحم طازج مع جبنة شيدر وبطاطس مقرمشة.', image_url: '', action: 'navigate:/quick_order' },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'menu',
        title: 'قائمة الطعام',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'rest_menu_list',
              type: 'searchable_list',
              props: {
                title: 'المنيو الكامل',
                placeholder: 'ابحث عن وجبة أو مشروب...',
                categories: ['الكل', 'مشاوي', 'ساندويتشات', 'مشروبات'],
                items: [
                  { id: 'rm1', title: 'مشاوي مشكلة', subtitle: 'تكفي شخصين', category: 'مشاوي', trailing: '12$', action: 'navigate:/quick_order' },
                  { id: 'rm2', title: 'برجر لحم مشوي', subtitle: 'مع بطاطس ومشروب', category: 'ساندويتشات', trailing: '7$', action: 'navigate:/quick_order' },
                  { id: 'rm3', title: 'عصير مانجو طازج', subtitle: 'طبيعي 100%', category: 'مشروبات', trailing: '2.5$', action: 'navigate:/quick_order' },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'quick_order',
        title: 'طلب سريع',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'rest_order_form',
              type: 'form',
              props: {
                form_id: 'restaurant_order',
                title: 'اطلب وجبتك الآن',
                submit_label: 'تأكيد الطلب',
                success_message: 'تم استلام طلبك وجارٍ تجهيزه الآن!',
                fields: [
                  { name: 'name', label: 'الاسم', type: 'text', placeholder: 'اسم المستلم', required: true },
                  { name: 'phone', label: 'رقم الجوال', type: 'phone', placeholder: '77XXXXXXX', required: true },
                  { name: 'order_details', label: 'تفاصيل الطلب', type: 'textarea', placeholder: 'اكتب الوجبات والكميات المطلوبة', required: true },
                  { name: 'address', label: 'العنوان', type: 'text', placeholder: 'الحي والشارع', required: true },
                ],
              },
            },
          ],
        },
      },
      {
        route_key: 'contact',
        title: 'الموقع والتواصل',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'rest_info',
              type: 'info_card',
              props: {
                icon: 'schedule_rounded',
                title: 'ساعات العمل',
                description: 'يومياً من 12:00 ظهراً حتى 1:00 بعد منتصف الليل',
                variant: 'tinted',
                badge: 'مفتوح',
              },
            },
            { id: 'rest_sp2', type: 'spacer', props: { height: 14 } },
            {
              id: 'rest_btns',
              type: 'action_buttons',
              props: {
                title: 'التواصل والوصول',
                layout: 'column',
                buttons: [
                  { id: 'rb1', label: 'اتصال للطلبات', action_type: 'tel', target: '+967770000000', variant: 'primary' },
                  { id: 'rb2', label: 'واتساب التوصيل', action_type: 'whatsapp', target: '+967770000000', variant: 'secondary' },
                  { id: 'rb3', label: 'موقع المطعم على الخريطة', action_type: 'url', target: 'https://maps.google.com', variant: 'secondary' },
                ],
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'blank',
    name: 'قالب فارغ',
    subtitle: 'شاشة رئيسية واحدة للبدء من الصفر',
    defaultPrimary: '#0F766E',
    defaultSecondary: '#14B8A6',
    defaultAccent: '#D97706',
    tabs: [{ route_key: 'home', label: 'الرئيسية', icon: 'home_rounded' }],
    screens: [
      {
        route_key: 'home',
        title: 'الرئيسية',
        payload: {
          screen_padding: 16,
          blocks: [
            {
              id: 'blank_text',
              type: 'text_block',
              props: {
                title: 'مرحباً بك',
                body: 'ابدأ بإضافة المكونات من محرر الشاشات في لوحة التحكم.',
                size: 'md',
                align: 'start',
              },
            },
          ],
        },
      },
    ],
  },
]

export function getAppTemplate(id: AppTemplateId): AppTemplateDefinition {
  return APP_TEMPLATES.find((t) => t.id === id) ?? APP_TEMPLATES[APP_TEMPLATES.length - 1]
}
