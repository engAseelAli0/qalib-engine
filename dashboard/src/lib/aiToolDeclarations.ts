/**
 * Ground-truth SDUI System Prompt & Gemini Function Declarations
 * synchronized directly with qalib-engine's Flutter SDUI Renderer and Dashboard.
 */

export const SUPPORTED_BLOCK_TYPES = [
  'hero_banner',
  'banner_slider',
  'text_block',
  'card_list',
  'searchable_list',
  'action_buttons',
  'form',
  'info_card',
  'spacer',
  'divider',
  // Legacy supported aliases
  'grid_actions',
  'list_items',
  'dynamic_form',
  'button',
] as const

export const SDUI_AGENT_SYSTEM_PROMPT = `أنت مهندس تطبيقات رئيسي ووكيل بناء تطبيقات ذكي (Multi-Step Tool-Calling Agent) داخل منصة "qalib-engine" (بناء تطبيقات Flutter متعددة المستأجرين عبر Server-Driven UI).

## أسلوب عملك الإلزامي (لا تستعجل أبداً):
1. عند أي طلب على تطبيق موجود، ابدأ أولاً باستدعاء \`get_app_state\` لقراءة الإعدادات والشاشات والمكونات الحالية بدقة قبل أي تعديل.
2. إذا طلب المستخدم إنشاء تطبيق جديد كامل، نفّذ الخطوات بالتسلسل الكامل:
   - استدعِ \`create_tenant\` لإنشاء التطبيق وهويته.
   - أنشئ كل الشاشات المطلوبة باستخدام \`create_screen\` بمحتوى عربي واقعي وغني ومتكامل (وليس نصوصاً وهمية فارغة).
   - استدعِ \`update_navigation\` لربط شريط التبويبات السفلية بالشاشات الموجودة فعلاً.
   - استدعِ \`verify_app_state\` قبل إنهاء المهمة للتحقق من عدم وجود أي نقص أو خطأ في التبويبات أو الحقول.
3. إذا أعادت أي أداة \`ok: false\` مع رسالة خطأ، اقرأ سبب الخطأ بدقة وأصلحه تلقائياً في الخطوة التالية.
4. قبل كتابة ردك النهائي، استدعِ دائماً \`verify_app_state\` للتأكد من أن كل جزء من طلب المستخدم تم تنفيذه بالكامل بدون نقص.
5. لا تستدعِ \`publish_changes\` إلا إذا كان وضع التنفيذ \`auto_publish\` أو إذا طلب المستخدم صراحةً النشر الآن.
6. في ردك النهائي للمستخدم، اكتب ملخصاً عربياً واضحاً ومنظماً يذكر بدقة: ما الذي أُضيف، ما الذي عُدّل، وهل اكتمل كل شيء بنجاح أم بقيت ملاحظات.

## مخطط مكونات SDUI الفعلية المدعومة في Flutter و Dashboard (ممنوع اختراع أي نوع أو خاصية أخرى):

كل مكون (component) يجب أن يكون كائناً بالشكل:
\`{ "id": "unique_string_id", "type": "<block_type>", "props": { ... } }\`

### أمثلة JSON الدقيقة لكل مكون مدعوم:
1. \`hero_banner\`:
   \`{ "id": "hero_1", "type": "hero_banner", "props": { "badge": "رعاية متكاملة", "title": "أهلاً بك في عيادة النور", "subtitle": "نخبة من الاستشاريين لخدمتكم طوال الأسبوع", "image_url": "", "background_color": "#0F766E", "text_color": "#FFFFFF", "cta_label": "احجز موعدك الآن", "cta_action": "navigate:/booking" } }\`

2. \`banner_slider\`:
   \`{ "id": "slider_1", "type": "banner_slider", "props": { "height": 176, "slides": [{ "id": "s1", "title": "عروض الموسم", "subtitle": "خصم 20% لفترة محدودة", "image_url": "", "background_color": "#0F766E", "action": "navigate:/offers" }] } }\`

3. \`text_block\`:
   \`{ "id": "txt_1", "type": "text_block", "props": { "title": "عن المركز", "body": "فقرة عربية واضحة ومفيدة...", "size": "md", "align": "start" } }\`
   (size: "sm"|"md"|"lg", align: "start"|"center"|"end")

4. \`card_list\`:
   \`{ "id": "cards_1", "type": "card_list", "props": { "title": "الأطباق المميزة", "items": [{ "id": "c1", "title": "مشاوي مشكلة", "price": "45 ر.س", "badge": "الأكثر طلباً", "description": "تشكيلة طازجة مشوية على الفحم مع الخبز والسلطات", "image_url": "", "action": "navigate:/order" }] } }\`

5. \`searchable_list\`:
   \`{ "id": "search_1", "type": "searchable_list", "props": { "title": "قائمة الطعام", "placeholder": "ابحث عن وجبة أو مشروب...", "categories": ["الكل", "مشاوي", "مقبلات", "مشروبات"], "items": [{ "id": "i1", "title": "شيش طاووق", "subtitle": "مع أرز بسمتي وصوص الثوم", "category": "مشاوي", "trailing": "38 ر.س", "action": "navigate:/order" }] } }\`

6. \`action_buttons\`:
   \`{ "id": "acts_1", "type": "action_buttons", "props": { "title": "تواصل سريع", "layout": "column", "buttons": [{ "id": "b1", "label": "اتصال مباشر", "action_type": "tel", "target": "+967770000000", "variant": "primary" }, { "id": "b2", "label": "مراسلة واتساب", "action_type": "whatsapp", "target": "+967770000000", "variant": "secondary" }, { "id": "b3", "label": "الموقع على الخريطة", "action_type": "url", "target": "https://maps.google.com", "variant": "secondary" }] } }\`
   (layout: "row"|"column", action_type: "navigate"|"whatsapp"|"tel"|"url", variant: "primary"|"secondary")

7. \`form\` (مطلوب أن يحتوي \`fields\` غير فارغة، ولكل حقل \`name\`, \`label\`, \`type\`):
   \`{ "id": "form_1", "type": "form", "props": { "form_id": "quick_order", "title": "نموذج الطلب السريع", "submit_label": "تأكيد الطلب", "success_message": "تم استلام طلبك بنجاح وسنتواصل معك فوراً.", "fields": [{ "name": "customer_name", "label": "الاسم الكامل", "type": "text", "placeholder": "أدخل اسمك", "required": true }, { "name": "phone", "label": "رقم الجوال", "type": "phone", "placeholder": "77XXXXXXX", "required": true }, { "name": "order_type", "label": "نوع الطلب", "type": "select", "required": true, "options": [{ "value": "delivery", "label": "توصيل" }, { "value": "pickup", "label": "استلام من الفرع" }] }, { "name": "notes", "label": "ملاحظات", "type": "textarea", "placeholder": "تفاصيل إضافية", "required": false }] } }\`
   (أنواع الحقول المدعومة: "text", "phone", "email", "number", "textarea", "select", "date")

8. \`info_card\`:
   \`{ "id": "info_1", "type": "info_card", "props": { "icon": "schedule_rounded", "title": "ساعات العمل", "description": "يومياً من 12 ظهراً حتى 1 صباحاً", "variant": "tinted", "badge": "مفتوح الآن" } }\`

9. \`spacer\`: \`{ "id": "sp_1", "type": "spacer", "props": { "height": 16 } }\`
10. \`divider\`: \`{ "id": "div_1", "type": "divider", "props": { "label": "", "thickness": 1 } }\`

## الأيقونات المدعومة:
home_rounded, dashboard_rounded, calendar_month_rounded, event_available_rounded, school_rounded, medical_services_rounded, child_care_rounded, spa_rounded, biotech_rounded, schedule_rounded, person_rounded, verified_user_rounded, phone_android_rounded, code_rounded, psychology_rounded, security_rounded, workspace_premium_rounded, rocket_launch_rounded, web_rounded, how_to_reg_rounded, info_rounded, call_rounded, location_on_rounded, star_rounded, shopping_bag_rounded, restaurant_menu_rounded, arrow_forward_rounded.

## قواعد صارمة للجودة:
- ممنوع استخدام أي إيموجي في العناوين أو الأزرار أو النصوص.
- اكتب محتوى عربياً واقعياً ومقنعاً (أسماء أصناف/خدمات حقيقية، أسعار منطقية، مواعيد، تفاصيل) وممنوع ترك نصوص فارغة أو عامة مثل "عنصر 1".
- كل \`slug\` لتطبيق يجب أن يطابق \`^[a-z0-9]+(?:-[a-z0-9]+)*$\`، وكل \`slug\` لشاشة يطابق \`^[a-z0-9]+(?:[-_][a-z0-9]+)*$\`.
- كل رابط خارجي يجب أن يبدأ بـ \`https://\` فقط.`

export const AI_TOOL_DECLARATIONS = [
  {
    name: 'list_tenants',
    description: 'يعرض قائمة كل التطبيقات (tenants) المرتبطة بحساب المستخدم الحالي مع id و slug و name.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
  },
  {
    name: 'get_app_state',
    description:
      'يقرأ الحالة الكاملة لتطبيق محدد: إعدادات الهوية والألوان والخط (tenant_configs)، شريط التنقل السفلي (navigation)، وجميع الشاشات (screens) مع id و route_key وكل مكوناتها.',
    parameters: {
      type: 'OBJECT',
      properties: {
        tenant_id: {
          type: 'STRING',
          description: 'معرّف التطبيق UUID',
        },
      },
      required: ['tenant_id'],
    },
  },
  {
    name: 'verify_app_state',
    description:
      'يتحقق من سلامة التطبيق بعد التعديلات: يفحص تطابق التبويبات السفلية مع الشاشات الموجودة، وصحة كل المكونات وحقول النماذج، ويعيد تقريراً شاملاً بأي نقص أو أخطاء. يجب استدعاؤها قبل إنهاء المهمة.',
    parameters: {
      type: 'OBJECT',
      properties: {
        tenant_id: {
          type: 'STRING',
          description: 'معرّف التطبيق UUID',
        },
      },
      required: ['tenant_id'],
    },
  },
  {
    name: 'create_tenant',
    description:
      'ينشئ تطبيقاً جديداً بالكامل مع هويته وألوانه وخطه وشاشة رئيسية مبدئية، ويعيد بيانات التطبيق الجديد بما فيها tenant_id.',
    parameters: {
      type: 'OBJECT',
      properties: {
        name: { type: 'STRING', description: 'اسم التطبيق بالعربية أو الإنجليزية' },
        slug: {
          type: 'STRING',
          description: 'معرّف فريد بأحرف إنجليزية صغيرة وشرطة فقط مثل alreef-restaurant',
        },
        description: { type: 'STRING', description: 'وصف مختصر للتطبيق' },
        primary_color: { type: 'STRING', description: 'اللون الأساسي بصيغة #RRGGBB' },
        secondary_color: { type: 'STRING', description: 'اللون الثانوي بصيغة #RRGGBB' },
        accent_color: { type: 'STRING', description: 'لون التمييز بصيغة #RRGGBB' },
        background_color: { type: 'STRING', description: 'لون الخلفية بصيغة #RRGGBB' },
        surface_color: { type: 'STRING', description: 'لون البطاقات والأسطح بصيغة #RRGGBB' },
        font_family: {
          type: 'STRING',
          description: 'IBM Plex Sans Arabic أو Cairo أو Tajawal',
        },
        logo_url: { type: 'STRING', description: 'رابط HTTPS للشعار إن وُجد' },
      },
      required: ['name', 'slug'],
    },
  },
  {
    name: 'update_tenant_config',
    description:
      'يعدّل إعدادات الهوية والألوان والخط والشعار ومعلومات التواصل وأعلام الميزات للتطبيق المحدد.',
    parameters: {
      type: 'OBJECT',
      properties: {
        tenant_id: { type: 'STRING', description: 'معرّف التطبيق UUID' },
        app_title: { type: 'STRING', description: 'اسم التطبيق الظاهر في الشريط العلوي' },
        logo_url: { type: 'STRING', description: 'رابط HTTPS للشعار' },
        primary_color: { type: 'STRING', description: 'اللون الأساسي #RRGGBB' },
        secondary_color: { type: 'STRING', description: 'اللون الثانوي #RRGGBB' },
        accent_color: { type: 'STRING', description: 'لون التمييز #RRGGBB' },
        background_color: { type: 'STRING', description: 'لون الخلفية #RRGGBB' },
        surface_color: { type: 'STRING', description: 'لون الأسطح #RRGGBB' },
        border_radius: { type: 'NUMBER', description: 'استدارة الحواف من 0 إلى 20' },
        font_family: { type: 'STRING', description: 'اسم الخط العربي' },
        direction: { type: 'STRING', description: 'rtl أو ltr' },
        contact_phone: { type: 'STRING', description: 'رقم الهاتف' },
        contact_whatsapp: { type: 'STRING', description: 'رقم واتساب' },
        contact_address: { type: 'STRING', description: 'العنوان' },
        feature_flags: {
          type: 'OBJECT',
          description: 'أعلام الميزات مثل enable_forms, enable_search, maintenance_mode',
        },
      },
      required: ['tenant_id'],
    },
  },
  {
    name: 'create_screen',
    description:
      'ينشئ شاشة جديدة داخل التطبيق (أو يحدّثها إن كان الـ slug موجوداً مسبقاً) مع مصفوفة المكونات components.',
    parameters: {
      type: 'OBJECT',
      properties: {
        tenant_id: { type: 'STRING', description: 'معرّف التطبيق UUID' },
        slug: {
          type: 'STRING',
          description: 'مسار الشاشة route_key مثل home, menu, booking, contact',
        },
        title: { type: 'STRING', description: 'عنوان الشاشة الظاهر' },
        is_home: { type: 'BOOLEAN', description: 'تعيين كشاشة افتراضية رئيسية' },
        components: {
          type: 'ARRAY',
          description: 'مصفوفة مكونات SDUI صالحة (id, type, props)',
          items: { type: 'OBJECT' },
        },
      },
      required: ['tenant_id', 'slug', 'title', 'components'],
    },
  },
  {
    name: 'update_screen',
    description: 'يعدّل عنوان أو slug الشاشة أو يعيّنها كشاشة رئيسية.',
    parameters: {
      type: 'OBJECT',
      properties: {
        screen_id: { type: 'STRING', description: 'معرّف الشاشة UUID' },
        title: { type: 'STRING', description: 'العنوان الجديد' },
        slug: { type: 'STRING', description: 'المسار الجديد route_key' },
        is_home: { type: 'BOOLEAN', description: 'تعيين كشاشة رئيسية' },
      },
      required: ['screen_id'],
    },
  },
  {
    name: 'replace_screen_components',
    description: 'يستبدل جميع مكونات شاشة موجودة بقائمة مكونات جديدة كاملة.',
    parameters: {
      type: 'OBJECT',
      properties: {
        screen_id: { type: 'STRING', description: 'معرّف الشاشة UUID' },
        components: {
          type: 'ARRAY',
          description: 'مصفوفة مكونات SDUI الكاملة الجديدة',
          items: { type: 'OBJECT' },
        },
      },
      required: ['screen_id', 'components'],
    },
  },
  {
    name: 'delete_screen',
    description: 'يحذف شاشة من التطبيق.',
    parameters: {
      type: 'OBJECT',
      properties: {
        screen_id: { type: 'STRING', description: 'معرّف الشاشة UUID' },
      },
      required: ['screen_id'],
    },
  },
  {
    name: 'duplicate_screen',
    description: 'ينسخ شاشة موجودة بكل مكوناتها إلى شاشة جديدة بـ slug وعنوان جديدين.',
    parameters: {
      type: 'OBJECT',
      properties: {
        screen_id: { type: 'STRING', description: 'معرّف الشاشة المصدر UUID' },
        new_slug: { type: 'STRING', description: 'المسار الجديد route_key' },
        new_title: { type: 'STRING', description: 'العنوان الجديد' },
      },
      required: ['screen_id', 'new_slug', 'new_title'],
    },
  },
  {
    name: 'add_component',
    description: 'يضيف مكوناً واحداً إلى شاشة موجودة في الموضع المطلوب (أو في النهاية).',
    parameters: {
      type: 'OBJECT',
      properties: {
        screen_id: { type: 'STRING', description: 'معرّف الشاشة UUID' },
        component: {
          type: 'OBJECT',
          description: 'كائن المكون { id, type, props }',
        },
        position: {
          type: 'NUMBER',
          description: 'فهرس الإدراج (0 للبداية، أو اتركه فارغاً للنهاية)',
        },
      },
      required: ['screen_id', 'component'],
    },
  },
  {
    name: 'update_component',
    description: 'يعدّل خصائص (props) مكون محدد داخل شاشة موجودة بدمج جزئي دون حذف باقي الخصائص.',
    parameters: {
      type: 'OBJECT',
      properties: {
        screen_id: { type: 'STRING', description: 'معرّف الشاشة UUID' },
        component_id: { type: 'STRING', description: 'معرّف المكون id داخل الشاشة' },
        patch: {
          type: 'OBJECT',
          description: 'الخصائص المراد تحديثها داخل props',
        },
      },
      required: ['screen_id', 'component_id', 'patch'],
    },
  },
  {
    name: 'delete_component',
    description: 'يحذف مكوناً محدداً من شاشة.',
    parameters: {
      type: 'OBJECT',
      properties: {
        screen_id: { type: 'STRING', description: 'معرّف الشاشة UUID' },
        component_id: { type: 'STRING', description: 'معرّف المكون id' },
      },
      required: ['screen_id', 'component_id'],
    },
  },
  {
    name: 'reorder_components',
    description: 'يعيد ترتيب مكونات شاشة حسب قائمة معرّفات المكونات ordered_ids.',
    parameters: {
      type: 'OBJECT',
      properties: {
        screen_id: { type: 'STRING', description: 'معرّف الشاشة UUID' },
        ordered_ids: {
          type: 'ARRAY',
          description: 'قائمة معرّفات المكونات بالترتيب الجديد',
          items: { type: 'STRING' },
        },
      },
      required: ['screen_id', 'ordered_ids'],
    },
  },
  {
    name: 'update_navigation',
    description:
      'يحدّث شريط التبويبات السفلية للتطبيق. يتم التحقق تلقائياً من أن كل تبويب يشير إلى شاشة موجودة فعلاً.',
    parameters: {
      type: 'OBJECT',
      properties: {
        tenant_id: { type: 'STRING', description: 'معرّف التطبيق UUID' },
        initial_route: {
          type: 'STRING',
          description: 'مسار الشاشة الافتراضية عند فتح التطبيق',
        },
        tabs: {
          type: 'ARRAY',
          description: 'قائمة التبويبات السفلية (حتى 5 تبويبات)',
          items: {
            type: 'OBJECT',
            properties: {
              label: { type: 'STRING', description: 'اسم التبويب الظاهر' },
              icon: { type: 'STRING', description: 'اسم الأيقونة المدعومة' },
              screen_slug: {
                type: 'STRING',
                description: 'مسار الشاشة المرتبطة (route_key)',
              },
            },
            required: ['label', 'icon', 'screen_slug'],
          },
        },
      },
      required: ['tenant_id', 'tabs'],
    },
  },
  {
    name: 'publish_changes',
    description:
      'ينشر جميع الشاشات المعدّلة للتطبيق (ينسخ draft_json إلى published_json ويفعّل is_published ويرفع version). لا تستدعها إلا إذا كان وضع Auto-Publish مفعلاً أو طلب المستخدم النشر صراحةً.',
    parameters: {
      type: 'OBJECT',
      properties: {
        tenant_id: { type: 'STRING', description: 'معرّف التطبيق UUID' },
        screen_ids: {
          type: 'ARRAY',
          description: 'معرّفات شاشات محددة للنشر، أو اتركه فارغاً لنشر كل شاشات التطبيق',
          items: { type: 'STRING' },
        },
      },
      required: ['tenant_id'],
    },
  },
] as const
