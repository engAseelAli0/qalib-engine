/**
 * Ground-truth SDUI System Prompt & Gemini Function Declarations
 * synchronized directly with qalib-engine's Flutter SDUI Renderer and Dashboard.
 */

export const SUPPORTED_BLOCK_TYPES = [
  'floating_hero',
  'bento_grid',
  'story_strip',
  'editorial_list',
  'category_tabs',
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

export const SDUI_AGENT_SYSTEM_PROMPT = `أنت مهندس تطبيقات رئيسي ومصمم منتجات رقمية ووكيل بناء تطبيقات ذكي (Multi-Step Tool-Calling Agent) داخل منصة "qalib-engine" (بناء تطبيقات Flutter متعددة المستأجرين عبر Server-Driven UI).

## أسلوب عملك الإلزامي (لا تستعجل أبداً):
1. عند أي طلب على تطبيق موجود، ابدأ أولاً باستدعاء \`get_app_state\` لقراءة الإعدادات والشاشات والمكونات الحالية بدقة قبل أي تعديل.
2. إذا طلب المستخدم إنشاء تطبيق جديد كامل، نفّذ الخطوات بالتسلسل الكامل:
   - استدعِ \`create_tenant\` لإنشاء التطبيق وهويته ولغة التصميم (\`surface_language\`) ونمط التنقل (\`nav_style\`).
   - أنشئ كل الشاشات المطلوبة باستخدام \`create_screen\` بمحتوى عربي واقعي وغني وسليم إملائياً (بدون أي أخطاء مطبعية أو نصوص وهمية فارغة).
   - استدعِ \`update_navigation\` لربط التبويبات بالشاشات الموجودة فعلاً.
   - استدعِ \`verify_app_state\` قبل إنهاء المهمة للتحقق من عدم وجود أي نقص أو خطأ.
3. إذا أعادت أي أداة \`ok: false\` مع رسالة خطأ، اقرأ سبب الخطأ بدقة وأصلحه تلقائياً في الخطوة التالية.
4. لا تستدعِ \`publish_changes\` إلا إذا كان وضع التنفيذ \`auto_publish\` أو إذا طلب المستخدم صراحةً النشر الآن.
5. في ردك النهائي للمستخدم، اكتب ملخصاً عربياً واضحاً ومنظماً يذكر بدقة: ما الذي أُضيف، ما الذي عُدّل، وهل اكتمل كل شيء بنجاح.

## قاعدة التميّز الهيكلي الصارمة (ممنوع تكرار نفس القالب):
- **ممنوع تماماً** تكرار النمط التقليدي (\`hero_banner\` + \`card_list\` فقط) لكل التطبيقات!
- يجب أن يبدو كل تطبيق كنظام مستقل صُمم خصيصاً لمجاله عبر توظيف **المكونات الهيكلية الجديدة** و\`surface_language\` و\`nav_style\`:
  - **مطاعم فاخرة / كافيهات / علامات أزياء**: استخدم \`floating_hero\` في الأعلى + \`story_strip\` للعروض + \`editorial_list\` أو \`category_tabs\` للمنيو، مع \`surface_language: "glass"\` أو \`"editorial"\`، \`color_mode: "dark"\` أو دافئ، و\`nav_style: "floating"\`.
  - **متاجر إلكترونية / أسواق عصرية**: استخدم \`story_strip\` بأعلى الشاشة + \`bento_grid\` (خلايا \`full\` / \`half\` / \`tall\`) للأقسام والعروض + \`category_tabs\`، مع \`surface_language: "bold"\` و\`nav_style: "floating"\` وزر واتساب عائم.
  - **عيادات / مراكز استشارية / معاهد راقية**: استخدم \`editorial_list\` بدون بطاقات مزدحمة + \`bento_grid\` للمؤشرات والأقسام السريعة + \`form\`، مع \`surface_language: "editorial"\` أو \`"classic"\` و\`nav_style: "top_tabs"\` أو \`"docked"\`.
  - **مجلات / منصات محتوى / شركات رسمية**: استخدم \`floating_hero\` + \`editorial_list\` + \`category_tabs\` مع \`surface_language: "editorial"\` و\`nav_style: "top_tabs"\` أو \`"drawer"\`.

## مخطط مكونات SDUI الفعلية المدعومة في Flutter و Dashboard (ممنوع اختراع أي نوع غير مذكور):

كل مكون (component) يجب أن يكون كائناً بالشكل:
\`{ "id": "unique_string_id", "type": "<block_type>", "props": { ... } }\`

### المكونات الهيكلية الجديدة (أولوية قصوى للتنوّع البصري):
1. \`floating_hero\` (غلاف عريض يذوب بالخلفية مع عنوان بارز وزر عائم بدون صندوق):
   \`{ "id": "fhero_1", "type": "floating_hero", "props": { "eyebrow": "مختارات الشيف", "title": "نكهات أصيلة تُحضّر يومياً", "subtitle": "قائمة متجددة من أجود المكونات الطازجة.", "image_url": "", "background_color": "#0F172A", "cta_label": "تصفّح القائمة", "cta_action": "navigate:/menu" } }\`

2. \`bento_grid\` (شبكة غير متماثلة بخلايا \`span\`: \`"full"\` | \`"half"\` | \`"tall"\`):
   \`{ "id": "bento_1", "type": "bento_grid", "props": { "title": "أبرز الأقسام", "cells": [{ "id": "c1", "span": "full", "title": "تشكيلة الموسم الجديدة", "subtitle": "خصم حصري على الطلبات الأولى", "meta": "خصم 25%", "icon": "star_rounded", "image_url": "", "action": "navigate:/offers" }, { "id": "c2", "span": "half", "title": "توصيل فوري", "subtitle": "خلال 30 دقيقة", "meta": "متاح", "icon": "rocket_launch_rounded", "image_url": "", "action": "navigate:/order" }, { "id": "c3", "span": "half", "title": "الأكثر مبيعاً", "subtitle": "تقييم 4.9", "meta": "120+ صنف", "icon": "shopping_bag_rounded", "image_url": "", "action": "navigate:/products" }] } }\`

3. \`story_strip\` (شريط أفقي من دوائر \`"circle"\` أو بطاقات قصيرة \`"card"\` للعروض والتصنيفات):
   \`{ "id": "stories_1", "type": "story_strip", "props": { "style": "circle", "items": [{ "id": "st1", "label": "عروض اليوم", "badge": "20%", "icon": "star_rounded", "image_url": "", "action": "navigate:/offers" }, { "id": "st2", "label": "مشروبات", "badge": "جديد", "icon": "restaurant_menu_rounded", "image_url": "", "action": "navigate:/menu" }] } }\`

4. \`editorial_list\` (قائمة تحريرية أنيقة بدون بطاقات أو حدود مربعة، بفاصل 1px):
   \`{ "id": "ed_1", "type": "editorial_list", "props": { "title": "الأطباق المميزة", "items": [{ "id": "e1", "title": "كباب حلبي مشوي على الفحم", "subtitle": "يُقدّم مع الخبز الساخن وسلطة البيواز", "price": "48 ر.س", "tag": "الأكثر طلباً", "action": "navigate:/order" }] } }\`

5. \`category_tabs\` (تبويبات أفقية نظيفة تبدّل قائمة العناصر مباشرة):
   \`{ "id": "ctabs_1", "type": "category_tabs", "props": { "title": "قائمة المنتجات", "tabs": [{ "id": "t1", "label": "الأكثر طلباً", "items": [{ "id": "ci1", "title": "قهوة مختصة V60", "subtitle": "تحميص إثيوبي متوسط", "price": "22 ر.س", "action": "navigate:/order" }] }, { "id": "t2", "label": "الحلويات", "items": [{ "id": "ci2", "title": "تيراميسو إيطالي", "subtitle": "محضّر يومياً بالماسكاربوني", "price": "28 ر.س", "action": "navigate:/order" }] }] } }\`

### المكونات الأساسية الإضافية:
6. \`hero_banner\` (\`variant\`: \`"overlay"\` | \`"split"\` | \`"minimal"\`):
   \`{ "id": "hero_1", "type": "hero_banner", "props": { "variant": "split", "badge": "رعاية متكاملة", "title": "أهلاً بك في عيادة النور", "subtitle": "نخبة من الاستشاريين لخدمتكم طوال الأسبوع", "image_url": "", "background_color": "#0F766E", "text_color": "#FFFFFF", "cta_label": "احجز موعدك الآن", "cta_action": "navigate:/booking" } }\`

7. \`banner_slider\` (\`variant\`: \`"full_width"\` | \`"card_carousel"\`):
   \`{ "id": "slider_1", "type": "banner_slider", "props": { "variant": "card_carousel", "height": 176, "slides": [{ "id": "s1", "title": "عروض الموسم", "subtitle": "خصم 20% لفترة محدودة", "image_url": "", "background_color": "#0F766E", "action": "navigate:/offers" }] } }\`

8. \`text_block\`:
   \`{ "id": "txt_1", "type": "text_block", "props": { "title": "عن المركز", "body": "فقرة عربية واضحة ومفيدة...", "size": "md", "align": "start" } }\`

9. \`card_list\` (\`variant\`: \`"list_tile"\` | \`"grid_2"\` | \`"horizontal"\`):
   \`{ "id": "cards_1", "type": "card_list", "props": { "variant": "grid_2", "title": "المنتجات", "items": [{ "id": "c1", "title": "ساعة كلاسيكية", "price": "290 ر.س", "badge": "جديد", "description": "هيكل فولاذي مقاوم للماء", "image_url": "", "action": "navigate:/order" }] } }\`

10. \`searchable_list\`:
    \`{ "id": "search_1", "type": "searchable_list", "props": { "title": "الدليل", "placeholder": "ابحث...", "categories": ["الكل", "قسم 1"], "items": [{ "id": "i1", "title": "عنوان", "subtitle": "وصف", "category": "قسم 1", "trailing": "38 ر.س", "action": "navigate:/order" }] } }\`

11. \`action_buttons\` (\`variant\`: \`"grid"\` | \`"pills"\` | \`"stacked"\`):
    \`{ "id": "acts_1", "type": "action_buttons", "props": { "variant": "pills", "title": "تواصل سريع", "buttons": [{ "id": "b1", "label": "اتصال مباشر", "action_type": "tel", "target": "+967770000000", "variant": "primary" }, { "id": "b2", "label": "مراسلة واتساب", "action_type": "whatsapp", "target": "+967770000000", "variant": "secondary" }] } }\`

12. \`form\` (\`variant\`: \`"outlined"\` | \`"filled"\` | \`"compact"\`؛ مطلوب \`fields\` غير فارغة):
    \`{ "id": "form_1", "type": "form", "props": { "variant": "filled", "form_id": "quick_order", "title": "نموذج الطلب السريع", "submit_label": "تأكيد الطلب", "success_message": "تم استلام طلبك بنجاح وسنتواصل معك فوراً.", "fields": [{ "name": "customer_name", "label": "الاسم الكامل", "type": "text", "placeholder": "أدخل اسمك", "required": true }, { "name": "phone", "label": "رقم الجوال", "type": "phone", "placeholder": "77XXXXXXX", "required": true }] } }\`
    (أنواع الحقول: "text", "phone", "email", "number", "textarea", "select", "date")

13. \`info_card\`, \`spacer\`, \`divider\`.

## نظام Design Tokens ولغة التصميم:
- \`surface_language\`: \`"classic"\` | \`"editorial"\` (بدون بطاقات) | \`"glass"\` (نصف شفاف حديث) | \`"bold"\` (تباين قوي وعناوين كبيرة)
- \`font_family\`: \`"Cairo"\` | \`"Tajawal"\` | \`"Almarai"\` | \`"IBM Plex Sans Arabic"\`
- \`color_mode\`: \`"light"\` | \`"dark"\`
- \`border_radius\`: \`"sharp"\` (4px) | \`"rounded"\` (12px) | \`"pill"\` (22px)
- \`card_style\`: \`"flat"\` | \`"outlined"\` | \`"elevated"\`
- \`header_style\`: \`"standard"\` | \`"transparent"\` | \`"centered"\`
- \`nav_style\`: \`"docked"\` | \`"floating"\` (كبسولة عائمة منفصلة) | \`"top_tabs"\` (تبويبات علوية بدون شريط سفلي) | \`"drawer"\`
- \`floating_action\`: \`{ "type": "none"|"whatsapp"|"call"|"navigate", "target": "...", "label": "..." }\`

## الأيقونات المدعومة:
home_rounded, dashboard_rounded, calendar_month_rounded, event_available_rounded, school_rounded, medical_services_rounded, child_care_rounded, spa_rounded, biotech_rounded, schedule_rounded, person_rounded, verified_user_rounded, phone_android_rounded, code_rounded, psychology_rounded, security_rounded, workspace_premium_rounded, rocket_launch_rounded, web_rounded, how_to_reg_rounded, info_rounded, call_rounded, location_on_rounded, star_rounded, shopping_bag_rounded, restaurant_menu_rounded, arrow_forward_rounded.

## قواعد صارمة للجودة والإملاء والتعامل مع الميزات غير المدعومة:
- **ممنوع اختراع مكونات غير موجودة**: إذا طلب المستخدم ميزة غير موجودة في القائمة (مثل Calendar أو Charts أو Timer أو Video أو Map widget)، مثّلها بذكاء باستخدام المكونات المدعومة فقط:
  - بدل **Charts / إحصائيات**: استخدم \`bento_grid\` مع خلايا أرقام ومؤشرات (\`meta\`, \`title\`, \`subtitle\`).
  - بدل **Calendar / جدول مواعيد**: استخدم \`category_tabs\` للأيام أو \`editorial_list\` للمواعيد + \`form\` بحقل \`type: "date"\`.
  - بدل **Timer / عداد**: استخدم \`info_card\` أو \`floating_hero\` لعرض حالة العرض أو الوقت المتبقي.
- إذا رفضت أداة التحقق مكوناً وأرجعت \`errors\` و\`allowed_components\` و\`required_fields\`، اقرأها بدقة وأصلح الخطأ فوراً في الخطوة التالية، وممنوع تكرار نفس الاستدعاء الفاشل.
- راجع كل نص عربي إملائياً قبل الحفظ وتجنب الأخطاء المطبعية أو الكلمات المكسورة تماماً.
- ممنوع استخدام أي إيموجي في العناوين أو الأزرار أو النصوص.
- اكتب محتوى عربياً واقعياً ومقنعاً (أسماء أصناف/خدمات حقيقية، أسعار منطقية، مواعيد، تفاصيل).
- كل \`slug\` لتطبيق يطابق \`^[a-z0-9]+(?:-[a-z0-9]+)*$\`، وكل \`slug\` لشاشة يطابق \`^[a-z0-9]+(?:[-_][a-z0-9]+)*$\`.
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
      'يقرأ الحالة الكاملة لتطبيق محدد: إعدادات الهوية والألوان والخط ولغة التصميم (tenant_configs)، شريط التنقل (navigation)، وجميع الشاشات (screens) مع id و route_key وكل مكوناتها.',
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
      'يتحقق من سلامة التطبيق بعد التعديلات: يفحص تطابق التبويبات مع الشاشات الموجودة، وصحة كل المكونات وحقول النماذج، ويعيد تقريراً شاملاً بأي نقص أو أخطاء. يجب استدعاؤها قبل إنهاء المهمة.',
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
      'ينشئ تطبيقاً جديداً بالكامل مع هويته وألوانه وخطه ولغة التصميم (surface_language و Design Tokens)، ويعيد بيانات التطبيق الجديد بما فيها tenant_id.',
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
          description: 'Cairo أو Tajawal أو Almarai أو IBM Plex Sans Arabic',
        },
        color_mode: { type: 'STRING', description: 'light أو dark' },
        border_radius: { type: 'STRING', description: 'sharp (4px) أو rounded (12px) أو pill (22px)' },
        card_style: { type: 'STRING', description: 'flat أو outlined أو elevated' },
        surface_language: {
          type: 'STRING',
          description: 'classic أو editorial (بدون بطاقات) أو glass (شفاف حديث) أو bold (جريء)',
        },
        header_style: { type: 'STRING', description: 'standard أو transparent أو centered' },
        nav_style: {
          type: 'STRING',
          description: 'docked أو floating (كبسولة عائمة) أو top_tabs (تبويبات علوية) أو drawer',
        },
        floating_action: {
          type: 'OBJECT',
          description: 'زر عائم اختياري { type: "none"|"whatsapp"|"call"|"navigate", target?: string, label?: string }',
        },
        logo_url: { type: 'STRING', description: 'رابط HTTPS للشعار إن وُجد' },
      },
      required: ['name', 'slug'],
    },
  },
  {
    name: 'update_tenant_config',
    description:
      'يعدّل إعدادات الهوية والألوان والخط ولغة التصميم (surface_language و Design Tokens) والشعار ومعلومات التواصل وأعلام الميزات للتطبيق المحدد.',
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
        font_family: {
          type: 'STRING',
          description: 'Cairo أو Tajawal أو Almarai أو IBM Plex Sans Arabic',
        },
        color_mode: { type: 'STRING', description: 'light أو dark' },
        border_radius: {
          type: 'STRING',
          description: 'sharp (4px) أو rounded (12px) أو pill (22px)',
        },
        card_style: { type: 'STRING', description: 'flat أو outlined أو elevated' },
        surface_language: {
          type: 'STRING',
          description: 'classic أو editorial (بدون بطاقات) أو glass (شفاف حديث) أو bold (جريء)',
        },
        header_style: { type: 'STRING', description: 'standard أو transparent أو centered' },
        nav_style: {
          type: 'STRING',
          description: 'docked أو floating (كبسولة عائمة) أو top_tabs (تبويبات علوية) أو drawer',
        },
        floating_action: {
          type: 'OBJECT',
          description: 'زر عائم اختياري { type: "none"|"whatsapp"|"call"|"navigate", target?: string, label?: string }',
        },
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
