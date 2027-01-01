-- ============================================================================
-- qalib-engine: Demo Tenants Seed Data
-- Run AFTER schema.sql in the Supabase SQL Editor.
-- Idempotent: safe to re-run without creating duplicate records.
--
-- Demo Tenants:
--   1. clinic-noor    (عيادة النور)   - Arabic RTL medical clinic theme
--                                       Screens: home, booking
--   2. institute-tech (معهد التقنية)  - Modern tech institute theme
--                                       Screens: home, courses
--
-- Supported SDUI Block Types Demonstrated:
--   hero_banner, grid_actions, info_card, list_items, dynamic_form, spacer, button
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. TENANTS
-- ============================================================================

INSERT INTO public.tenants (id, slug, name, status)
VALUES
    ('11111111-1111-4111-8111-111111111111', 'clinic-noor',    'عيادة النور',  'active'),
    ('22222222-2222-4222-8222-222222222222', 'institute-tech', 'معهد التقنية', 'active')
ON CONFLICT (slug) DO UPDATE
SET
    name   = EXCLUDED.name,
    status = EXCLUDED.status;

-- ============================================================================
-- 2. TENANT CONFIGS
-- ============================================================================

-- 2.1 clinic-noor (Arabic RTL - Calming Medical Teal & Mint palette)
INSERT INTO public.tenant_configs (
    tenant_id,
    app_title,
    logo_url,
    theme_json,
    navigation_json,
    feature_flags,
    version
)
VALUES (
    '11111111-1111-4111-8111-111111111111',
    'عيادة النور التخصصية',
    'https://placehold.co/256x256/0D9488/FFFFFF/png?text=Noor',
    '{
      "direction": "rtl",
      "locale": "ar",
      "font_family": "Cairo",
      "border_radius": 16,
      "colors": {
        "primary": "#0D9488",
        "secondary": "#14B8A6",
        "accent": "#F59E0B",
        "background": "#F0FDFA",
        "surface": "#FFFFFF",
        "text_primary": "#0F172A",
        "text_secondary": "#475569",
        "error": "#DC2626",
        "success": "#16A34A"
      }
    }'::jsonb,
    '{
      "initial_route": "home",
      "type": "bottom_tabs",
      "tabs": [
        {
          "route_key": "home",
          "label": "الرئيسية",
          "icon": "home_rounded"
        },
        {
          "route_key": "booking",
          "label": "حجز موعد",
          "icon": "calendar_month_rounded"
        }
      ]
    }'::jsonb,
    '{
      "realtime_sync": true,
      "offline_cache": true,
      "push_notifications": false,
      "dark_mode_toggle": true
    }'::jsonb,
    1
)
ON CONFLICT (tenant_id) DO UPDATE
SET
    app_title       = EXCLUDED.app_title,
    logo_url        = EXCLUDED.logo_url,
    theme_json      = EXCLUDED.theme_json,
    navigation_json = EXCLUDED.navigation_json,
    feature_flags   = EXCLUDED.feature_flags,
    version         = EXCLUDED.version;

-- 2.2 institute-tech (Arabic RTL - Deep Indigo & Electric Cyan tech palette)
INSERT INTO public.tenant_configs (
    tenant_id,
    app_title,
    logo_url,
    theme_json,
    navigation_json,
    feature_flags,
    version
)
VALUES (
    '22222222-2222-4222-8222-222222222222',
    'معهد التقنية للتدريب',
    'https://placehold.co/256x256/4F46E5/FFFFFF/png?text=Tech',
    '{
      "direction": "rtl",
      "locale": "ar",
      "font_family": "Tajawal",
      "border_radius": 12,
      "colors": {
        "primary": "#4F46E5",
        "secondary": "#06B6D4",
        "accent": "#8B5CF6",
        "background": "#F8FAFC",
        "surface": "#FFFFFF",
        "text_primary": "#0F172A",
        "text_secondary": "#64748B",
        "error": "#E11D48",
        "success": "#059669"
      }
    }'::jsonb,
    '{
      "initial_route": "home",
      "type": "bottom_tabs",
      "tabs": [
        {
          "route_key": "home",
          "label": "الرئيسية",
          "icon": "dashboard_rounded"
        },
        {
          "route_key": "courses",
          "label": "الدورات",
          "icon": "school_rounded"
        }
      ]
    }'::jsonb,
    '{
      "realtime_sync": true,
      "offline_cache": true,
      "push_notifications": true,
      "dark_mode_toggle": true
    }'::jsonb,
    1
)
ON CONFLICT (tenant_id) DO UPDATE
SET
    app_title       = EXCLUDED.app_title,
    logo_url        = EXCLUDED.logo_url,
    theme_json      = EXCLUDED.theme_json,
    navigation_json = EXCLUDED.navigation_json,
    feature_flags   = EXCLUDED.feature_flags,
    version         = EXCLUDED.version;

-- ============================================================================
-- 3. SCREENS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 3.1 clinic-noor -> "home" screen
-- ----------------------------------------------------------------------------
INSERT INTO public.screens (
    id,
    tenant_id,
    route_key,
    title,
    draft_json,
    published_json,
    is_published,
    version
)
VALUES (
    '11111111-1111-4111-8111-000000000001',
    '11111111-1111-4111-8111-111111111111',
    'home',
    'الرئيسية - عيادة النور',
    '{
      "screen_padding": 16,
      "blocks": [
        {
          "id": "noor-hero-1",
          "type": "hero_banner",
          "props": {
            "badge": "رعاية طبية متكاملة",
            "title": "أهلاً بك في عيادة النور",
            "subtitle": "نخبة من الأطباء والاستشاريين لخدمتكم بأحدث الأجهزة الطبية",
            "image_url": "https://placehold.co/800x420/0D9488/FFFFFF/png?text=Al-Noor+Clinic",
            "background_color": "#0D9488",
            "text_color": "#FFFFFF",
            "cta_label": "احجز موعدك الآن",
            "cta_action": {
              "type": "navigate",
              "target": "booking"
            }
          }
        },
        {
          "id": "noor-spacer-1",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-grid-1",
          "type": "grid_actions",
          "props": {
            "title": "العيادات والأقسام",
            "columns": 2,
            "items": [
              {
                "id": "dept-dental",
                "title": "طب الأسنان",
                "subtitle": "تجميل وعلاج",
                "icon": "medical_services_rounded",
                "color": "#0D9488",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "dept-pediatrics",
                "title": "طب الأطفال",
                "subtitle": "رعاية ومتابعة",
                "icon": "child_care_rounded",
                "color": "#0284C7",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "dept-derma",
                "title": "الجلدية والليزر",
                "subtitle": "عناية متقدمة",
                "icon": "spa_rounded",
                "color": "#D97706",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "dept-lab",
                "title": "المختبر والتحاليل",
                "subtitle": "نتائج فورية",
                "icon": "biotech_rounded",
                "color": "#7C3AED",
                "action": { "type": "navigate", "target": "booking" }
              }
            ]
          }
        },
        {
          "id": "noor-spacer-2",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-info-1",
          "type": "info_card",
          "props": {
            "icon": "schedule_rounded",
            "title": "ساعات العمل والموقع",
            "description": "السبت - الخميس: 9:00 صباحاً حتى 10:00 مساءً\nالعنوان: شارع الستين، برج النور الطبي - الدور الثاني",
            "variant": "tinted",
            "badge": "مفتوح الآن"
          }
        },
        {
          "id": "noor-spacer-3",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-list-1",
          "type": "list_items",
          "props": {
            "title": "أبرز الأطباء المتاحين اليوم",
            "items": [
              {
                "id": "doc-1",
                "title": "د. سارة المنصور",
                "subtitle": "استشارية طب وتجميل الأسنان • خبرة 12 عاماً",
                "trailing": "متاح",
                "icon": "person_rounded",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "doc-2",
                "title": "د. أحمد الحميري",
                "subtitle": "أخصائي طب الأطفال وحديثي الولادة",
                "trailing": "متاح",
                "icon": "person_rounded",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "doc-3",
                "title": "د. ليلى العولقي",
                "subtitle": "أخصائية الأمراض الجلدية والتجميل",
                "trailing": "4:00 م",
                "icon": "person_rounded",
                "action": { "type": "navigate", "target": "booking" }
              }
            ]
          }
        },
        {
          "id": "noor-spacer-4",
          "type": "spacer",
          "props": {
            "height": 20
          }
        },
        {
          "id": "noor-btn-1",
          "type": "button",
          "props": {
            "label": "الانتقال إلى نموذج الحجز السريع",
            "variant": "primary",
            "full_width": true,
            "icon": "event_available_rounded",
            "action": {
              "type": "navigate",
              "target": "booking"
            }
          }
        }
      ]
    }'::jsonb,
    '{
      "screen_padding": 16,
      "blocks": [
        {
          "id": "noor-hero-1",
          "type": "hero_banner",
          "props": {
            "badge": "رعاية طبية متكاملة",
            "title": "أهلاً بك في عيادة النور",
            "subtitle": "نخبة من الأطباء والاستشاريين لخدمتكم بأحدث الأجهزة الطبية",
            "image_url": "https://placehold.co/800x420/0D9488/FFFFFF/png?text=Al-Noor+Clinic",
            "background_color": "#0D9488",
            "text_color": "#FFFFFF",
            "cta_label": "احجز موعدك الآن",
            "cta_action": {
              "type": "navigate",
              "target": "booking"
            }
          }
        },
        {
          "id": "noor-spacer-1",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-grid-1",
          "type": "grid_actions",
          "props": {
            "title": "العيادات والأقسام",
            "columns": 2,
            "items": [
              {
                "id": "dept-dental",
                "title": "طب الأسنان",
                "subtitle": "تجميل وعلاج",
                "icon": "medical_services_rounded",
                "color": "#0D9488",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "dept-pediatrics",
                "title": "طب الأطفال",
                "subtitle": "رعاية ومتابعة",
                "icon": "child_care_rounded",
                "color": "#0284C7",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "dept-derma",
                "title": "الجلدية والليزر",
                "subtitle": "عناية متقدمة",
                "icon": "spa_rounded",
                "color": "#D97706",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "dept-lab",
                "title": "المختبر والتحاليل",
                "subtitle": "نتائج فورية",
                "icon": "biotech_rounded",
                "color": "#7C3AED",
                "action": { "type": "navigate", "target": "booking" }
              }
            ]
          }
        },
        {
          "id": "noor-spacer-2",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-info-1",
          "type": "info_card",
          "props": {
            "icon": "schedule_rounded",
            "title": "ساعات العمل والموقع",
            "description": "السبت - الخميس: 9:00 صباحاً حتى 10:00 مساءً\nالعنوان: شارع الستين، برج النور الطبي - الدور الثاني",
            "variant": "tinted",
            "badge": "مفتوح الآن"
          }
        },
        {
          "id": "noor-spacer-3",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-list-1",
          "type": "list_items",
          "props": {
            "title": "أبرز الأطباء المتاحين اليوم",
            "items": [
              {
                "id": "doc-1",
                "title": "د. سارة المنصور",
                "subtitle": "استشارية طب وتجميل الأسنان • خبرة 12 عاماً",
                "trailing": "متاح",
                "icon": "person_rounded",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "doc-2",
                "title": "د. أحمد الحميري",
                "subtitle": "أخصائي طب الأطفال وحديثي الولادة",
                "trailing": "متاح",
                "icon": "person_rounded",
                "action": { "type": "navigate", "target": "booking" }
              },
              {
                "id": "doc-3",
                "title": "د. ليلى العولقي",
                "subtitle": "أخصائية الأمراض الجلدية والتجميل",
                "trailing": "4:00 م",
                "icon": "person_rounded",
                "action": { "type": "navigate", "target": "booking" }
              }
            ]
          }
        },
        {
          "id": "noor-spacer-4",
          "type": "spacer",
          "props": {
            "height": 20
          }
        },
        {
          "id": "noor-btn-1",
          "type": "button",
          "props": {
            "label": "الانتقال إلى نموذج الحجز السريع",
            "variant": "primary",
            "full_width": true,
            "icon": "event_available_rounded",
            "action": {
              "type": "navigate",
              "target": "booking"
            }
          }
        }
      ]
    }'::jsonb,
    true,
    1
)
ON CONFLICT (tenant_id, route_key) DO UPDATE
SET
    title          = EXCLUDED.title,
    draft_json     = EXCLUDED.draft_json,
    published_json = EXCLUDED.published_json,
    is_published   = EXCLUDED.is_published,
    version        = EXCLUDED.version;

-- ----------------------------------------------------------------------------
-- 3.2 clinic-noor -> "booking" screen
-- ----------------------------------------------------------------------------
INSERT INTO public.screens (
    id,
    tenant_id,
    route_key,
    title,
    draft_json,
    published_json,
    is_published,
    version
)
VALUES (
    '11111111-1111-4111-8111-000000000002',
    '11111111-1111-4111-8111-111111111111',
    'booking',
    'حجز موعد - عيادة النور',
    '{
      "screen_padding": 16,
      "blocks": [
        {
          "id": "noor-booking-info",
          "type": "info_card",
          "props": {
            "icon": "verified_user_rounded",
            "title": "تأكيد فوري للحجز",
            "description": "يرجى تعبئة بياناتك أدناه وسيتواصل معك فريق الاستقبال خلال دقائق لتأكيد الموعد.",
            "variant": "outlined",
            "badge": "مجاني"
          }
        },
        {
          "id": "noor-booking-spacer-1",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-booking-form",
          "type": "dynamic_form",
          "props": {
            "form_id": "clinic_appointment_form",
            "title": "بيانات المريض والموعد",
            "submit_label": "تأكيد حجز الموعد",
            "success_message": "تم استلام طلب حجزك بنجاح! سنتواصل معك قريباً.",
            "fields": [
              {
                "name": "patient_name",
                "label": "الاسم الكامل",
                "type": "text",
                "placeholder": "أدخل اسم المريض",
                "required": true
              },
              {
                "name": "phone",
                "label": "رقم الجوال",
                "type": "phone",
                "placeholder": "77XXXXXXX",
                "required": true
              },
              {
                "name": "department",
                "label": "القسم المطلوب",
                "type": "select",
                "required": true,
                "options": [
                  { "value": "dental", "label": "طب الأسنان" },
                  { "value": "pediatrics", "label": "طب الأطفال" },
                  { "value": "dermatology", "label": "الجلدية والليزر" },
                  { "value": "lab", "label": "المختبر والتحاليل" }
                ]
              },
              {
                "name": "preferred_date",
                "label": "التاريخ المفضل",
                "type": "date",
                "required": true
              },
              {
                "name": "notes",
                "label": "ملاحظات إضافية",
                "type": "textarea",
                "placeholder": "اذكر أي أعراض أو استفسارات (اختياري)",
                "required": false
              }
            ]
          }
        },
        {
          "id": "noor-booking-spacer-2",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-booking-back-btn",
          "type": "button",
          "props": {
            "label": "العودة إلى الرئيسية",
            "variant": "secondary",
            "full_width": true,
            "icon": "arrow_forward_rounded",
            "action": {
              "type": "navigate",
              "target": "home"
            }
          }
        }
      ]
    }'::jsonb,
    '{
      "screen_padding": 16,
      "blocks": [
        {
          "id": "noor-booking-info",
          "type": "info_card",
          "props": {
            "icon": "verified_user_rounded",
            "title": "تأكيد فوري للحجز",
            "description": "يرجى تعبئة بياناتك أدناه وسيتواصل معك فريق الاستقبال خلال دقائق لتأكيد الموعد.",
            "variant": "outlined",
            "badge": "مجاني"
          }
        },
        {
          "id": "noor-booking-spacer-1",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-booking-form",
          "type": "dynamic_form",
          "props": {
            "form_id": "clinic_appointment_form",
            "title": "بيانات المريض والموعد",
            "submit_label": "تأكيد حجز الموعد",
            "success_message": "تم استلام طلب حجزك بنجاح! سنتواصل معك قريباً.",
            "fields": [
              {
                "name": "patient_name",
                "label": "الاسم الكامل",
                "type": "text",
                "placeholder": "أدخل اسم المريض",
                "required": true
              },
              {
                "name": "phone",
                "label": "رقم الجوال",
                "type": "phone",
                "placeholder": "77XXXXXXX",
                "required": true
              },
              {
                "name": "department",
                "label": "القسم المطلوب",
                "type": "select",
                "required": true,
                "options": [
                  { "value": "dental", "label": "طب الأسنان" },
                  { "value": "pediatrics", "label": "طب الأطفال" },
                  { "value": "dermatology", "label": "الجلدية والليزر" },
                  { "value": "lab", "label": "المختبر والتحاليل" }
                ]
              },
              {
                "name": "preferred_date",
                "label": "التاريخ المفضل",
                "type": "date",
                "required": true
              },
              {
                "name": "notes",
                "label": "ملاحظات إضافية",
                "type": "textarea",
                "placeholder": "اذكر أي أعراض أو استفسارات (اختياري)",
                "required": false
              }
            ]
          }
        },
        {
          "id": "noor-booking-spacer-2",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "noor-booking-back-btn",
          "type": "button",
          "props": {
            "label": "العودة إلى الرئيسية",
            "variant": "secondary",
            "full_width": true,
            "icon": "arrow_forward_rounded",
            "action": {
              "type": "navigate",
              "target": "home"
            }
          }
        }
      ]
    }'::jsonb,
    true,
    1
)
ON CONFLICT (tenant_id, route_key) DO UPDATE
SET
    title          = EXCLUDED.title,
    draft_json     = EXCLUDED.draft_json,
    published_json = EXCLUDED.published_json,
    is_published   = EXCLUDED.is_published,
    version        = EXCLUDED.version;

-- ----------------------------------------------------------------------------
-- 3.3 institute-tech -> "home" screen
-- ----------------------------------------------------------------------------
INSERT INTO public.screens (
    id,
    tenant_id,
    route_key,
    title,
    draft_json,
    published_json,
    is_published,
    version
)
VALUES (
    '22222222-2222-4222-8222-000000000001',
    '22222222-2222-4222-8222-222222222222',
    'home',
    'الرئيسية - معهد التقنية',
    '{
      "screen_padding": 16,
      "blocks": [
        {
          "id": "tech-hero-1",
          "type": "hero_banner",
          "props": {
            "badge": "دفعة 2027 مفتوحة الآن",
            "title": "طوّر مستقبلك في معهد التقنية",
            "subtitle": "معسكرات برمجية عملية في تطوير التطبيقات والذكاء الاصطناعي والأمن السيبراني",
            "image_url": "https://placehold.co/800x420/4F46E5/FFFFFF/png?text=Tech+Institute",
            "background_color": "#4F46E5",
            "text_color": "#FFFFFF",
            "cta_label": "تصفح الدورات المتاحة",
            "cta_action": {
              "type": "navigate",
              "target": "courses"
            }
          }
        },
        {
          "id": "tech-spacer-1",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-grid-1",
          "type": "grid_actions",
          "props": {
            "title": "المسارات التدريبية",
            "columns": 2,
            "items": [
              {
                "id": "track-flutter",
                "title": "تطوير تطبيقات Flutter",
                "subtitle": "12 أسبوعاً عملياً",
                "icon": "phone_android_rounded",
                "color": "#4F46E5",
                "action": { "type": "navigate", "target": "courses" }
              },
              {
                "id": "track-web",
                "title": "تطوير الويب Full-Stack",
                "subtitle": "React + Supabase",
                "icon": "code_rounded",
                "color": "#06B6D4",
                "action": { "type": "navigate", "target": "courses" }
              },
              {
                "id": "track-ai",
                "title": "هندسة الذكاء الاصطناعي",
                "subtitle": "Python & LLMs",
                "icon": "psychology_rounded",
                "color": "#8B5CF6",
                "action": { "type": "navigate", "target": "courses" }
              },
              {
                "id": "track-cyber",
                "title": "الأمن السيبراني",
                "subtitle": "مختبرات تطبيقية",
                "icon": "security_rounded",
                "color": "#0EA5E9",
                "action": { "type": "navigate", "target": "courses" }
              }
            ]
          }
        },
        {
          "id": "tech-spacer-2",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-info-1",
          "type": "info_card",
          "props": {
            "icon": "workspace_premium_rounded",
            "title": "شهادات معتمدة ومشاريع حقيقية",
            "description": "يحصل كل متدرب على شهادة إتمام معتمدة ومشروع تخرج منشور على GitHub مع متابعة أسبوعية من مهندسين خبراء.",
            "variant": "tinted",
            "badge": "خصم 20% للتسجيل المبكر"
          }
        },
        {
          "id": "tech-spacer-3",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-list-1",
          "type": "list_items",
          "props": {
            "title": "أقرب مواعيد البداية",
            "items": [
              {
                "id": "cohort-1",
                "title": "معسكر Flutter & Supabase المكثف",
                "subtitle": "يبدأ في 15 فبراير • حضوري وعن بُعد",
                "trailing": "12 مقعداً",
                "icon": "rocket_launch_rounded",
                "action": { "type": "navigate", "target": "courses" }
              },
              {
                "id": "cohort-2",
                "title": "دبلوم تطوير واجهات React و TypeScript",
                "subtitle": "يبدأ في 1 مارس • مسائي",
                "trailing": "8 مقاعد",
                "icon": "web_rounded",
                "action": { "type": "navigate", "target": "courses" }
              }
            ]
          }
        },
        {
          "id": "tech-spacer-4",
          "type": "spacer",
          "props": {
            "height": 20
          }
        },
        {
          "id": "tech-btn-1",
          "type": "button",
          "props": {
            "label": "سجّل في دورتك القادمة",
            "variant": "primary",
            "full_width": true,
            "icon": "how_to_reg_rounded",
            "action": {
              "type": "navigate",
              "target": "courses"
            }
          }
        }
      ]
    }'::jsonb,
    '{
      "screen_padding": 16,
      "blocks": [
        {
          "id": "tech-hero-1",
          "type": "hero_banner",
          "props": {
            "badge": "دفعة 2027 مفتوحة الآن",
            "title": "طوّر مستقبلك في معهد التقنية",
            "subtitle": "معسكرات برمجية عملية في تطوير التطبيقات والذكاء الاصطناعي والأمن السيبراني",
            "image_url": "https://placehold.co/800x420/4F46E5/FFFFFF/png?text=Tech+Institute",
            "background_color": "#4F46E5",
            "text_color": "#FFFFFF",
            "cta_label": "تصفح الدورات المتاحة",
            "cta_action": {
              "type": "navigate",
              "target": "courses"
            }
          }
        },
        {
          "id": "tech-spacer-1",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-grid-1",
          "type": "grid_actions",
          "props": {
            "title": "المسارات التدريبية",
            "columns": 2,
            "items": [
              {
                "id": "track-flutter",
                "title": "تطوير تطبيقات Flutter",
                "subtitle": "12 أسبوعاً عملياً",
                "icon": "phone_android_rounded",
                "color": "#4F46E5",
                "action": { "type": "navigate", "target": "courses" }
              },
              {
                "id": "track-web",
                "title": "تطوير الويب Full-Stack",
                "subtitle": "React + Supabase",
                "icon": "code_rounded",
                "color": "#06B6D4",
                "action": { "type": "navigate", "target": "courses" }
              },
              {
                "id": "track-ai",
                "title": "هندسة الذكاء الاصطناعي",
                "subtitle": "Python & LLMs",
                "icon": "psychology_rounded",
                "color": "#8B5CF6",
                "action": { "type": "navigate", "target": "courses" }
              },
              {
                "id": "track-cyber",
                "title": "الأمن السيبراني",
                "subtitle": "مختبرات تطبيقية",
                "icon": "security_rounded",
                "color": "#0EA5E9",
                "action": { "type": "navigate", "target": "courses" }
              }
            ]
          }
        },
        {
          "id": "tech-spacer-2",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-info-1",
          "type": "info_card",
          "props": {
            "icon": "workspace_premium_rounded",
            "title": "شهادات معتمدة ومشاريع حقيقية",
            "description": "يحصل كل متدرب على شهادة إتمام معتمدة ومشروع تخرج منشور على GitHub مع متابعة أسبوعية من مهندسين خبراء.",
            "variant": "tinted",
            "badge": "خصم 20% للتسجيل المبكر"
          }
        },
        {
          "id": "tech-spacer-3",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-list-1",
          "type": "list_items",
          "props": {
            "title": "أقرب مواعيد البداية",
            "items": [
              {
                "id": "cohort-1",
                "title": "معسكر Flutter & Supabase المكثف",
                "subtitle": "يبدأ في 15 فبراير • حضوري وعن بُعد",
                "trailing": "12 مقعداً",
                "icon": "rocket_launch_rounded",
                "action": { "type": "navigate", "target": "courses" }
              },
              {
                "id": "cohort-2",
                "title": "دبلوم تطوير واجهات React و TypeScript",
                "subtitle": "يبدأ في 1 مارس • مسائي",
                "trailing": "8 مقاعد",
                "icon": "web_rounded",
                "action": { "type": "navigate", "target": "courses" }
              }
            ]
          }
        },
        {
          "id": "tech-spacer-4",
          "type": "spacer",
          "props": {
            "height": 20
          }
        },
        {
          "id": "tech-btn-1",
          "type": "button",
          "props": {
            "label": "سجّل في دورتك القادمة",
            "variant": "primary",
            "full_width": true,
            "icon": "how_to_reg_rounded",
            "action": {
              "type": "navigate",
              "target": "courses"
            }
          }
        }
      ]
    }'::jsonb,
    true,
    1
)
ON CONFLICT (tenant_id, route_key) DO UPDATE
SET
    title          = EXCLUDED.title,
    draft_json     = EXCLUDED.draft_json,
    published_json = EXCLUDED.published_json,
    is_published   = EXCLUDED.is_published,
    version        = EXCLUDED.version;

-- ----------------------------------------------------------------------------
-- 3.4 institute-tech -> "courses" screen
-- ----------------------------------------------------------------------------
INSERT INTO public.screens (
    id,
    tenant_id,
    route_key,
    title,
    draft_json,
    published_json,
    is_published,
    version
)
VALUES (
    '22222222-2222-4222-8222-000000000002',
    '22222222-2222-4222-8222-222222222222',
    'courses',
    'الدورات والتسجيل - معهد التقنية',
    '{
      "screen_padding": 16,
      "blocks": [
        {
          "id": "tech-courses-list",
          "type": "list_items",
          "props": {
            "title": "دليل الدورات المفتوحة",
            "items": [
              {
                "id": "course-flutter",
                "title": "تطوير تطبيقات الجوال بـ Flutter",
                "subtitle": "من الصفر حتى النشر • 48 ساعة تدريبية • المدرب: م. طارق السالم",
                "trailing": "180$",
                "icon": "phone_android_rounded"
              },
              {
                "id": "course-react",
                "title": "بناء تطبيقات الويب بـ React + Vite + Tailwind",
                "subtitle": "مشاريع عملية حقيقية • 40 ساعة تدريبية • المدربة: م. ريم العلي",
                "trailing": "150$",
                "icon": "web_rounded"
              },
              {
                "id": "course-ai",
                "title": "أساسيات الذكاء الاصطناعي التوليدي بـ Python",
                "subtitle": "تطبيقات عملية للنماذج اللغوية • 36 ساعة • المدرب: د. عمر باوزير",
                "trailing": "220$",
                "icon": "psychology_rounded"
              }
            ]
          }
        },
        {
          "id": "tech-courses-spacer-1",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-courses-form",
          "type": "dynamic_form",
          "props": {
            "form_id": "course_enrollment_form",
            "title": "استمارة التسجيل في دورة",
            "submit_label": "إرسال طلب التسجيل",
            "success_message": "تم استلام طلب تسجيلك! سيرسل لك فريق القبول تفاصيل الدورة قريباً.",
            "fields": [
              {
                "name": "student_name",
                "label": "اسم المتدرب",
                "type": "text",
                "placeholder": "أدخل اسمك الثلاثي",
                "required": true
              },
              {
                "name": "email",
                "label": "البريد الإلكتروني",
                "type": "email",
                "placeholder": "name@example.com",
                "required": true
              },
              {
                "name": "phone",
                "label": "رقم الهاتف / واتساب",
                "type": "phone",
                "placeholder": "77XXXXXXX",
                "required": true
              },
              {
                "name": "course",
                "label": "اختر الدورة",
                "type": "select",
                "required": true,
                "options": [
                  { "value": "flutter", "label": "تطوير تطبيقات الجوال بـ Flutter" },
                  { "value": "react", "label": "بناء تطبيقات الويب بـ React + Vite" },
                  { "value": "ai", "label": "أساسيات الذكاء الاصطناعي بـ Python" }
                ]
              },
              {
                "name": "attendance_mode",
                "label": "نمط الحضور المفضل",
                "type": "select",
                "required": true,
                "options": [
                  { "value": "onsite", "label": "حضوري في مقر المعهد" },
                  { "value": "online", "label": "عن بُعد (مباشر)" }
                ]
              }
            ]
          }
        },
        {
          "id": "tech-courses-spacer-2",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-courses-back-btn",
          "type": "button",
          "props": {
            "label": "العودة إلى الرئيسية",
            "variant": "secondary",
            "full_width": true,
            "icon": "home_rounded",
            "action": {
              "type": "navigate",
              "target": "home"
            }
          }
        }
      ]
    }'::jsonb,
    '{
      "screen_padding": 16,
      "blocks": [
        {
          "id": "tech-courses-list",
          "type": "list_items",
          "props": {
            "title": "دليل الدورات المفتوحة",
            "items": [
              {
                "id": "course-flutter",
                "title": "تطوير تطبيقات الجوال بـ Flutter",
                "subtitle": "من الصفر حتى النشر • 48 ساعة تدريبية • المدرب: م. طارق السالم",
                "trailing": "180$",
                "icon": "phone_android_rounded"
              },
              {
                "id": "course-react",
                "title": "بناء تطبيقات الويب بـ React + Vite + Tailwind",
                "subtitle": "مشاريع عملية حقيقية • 40 ساعة تدريبية • المدربة: م. ريم العلي",
                "trailing": "150$",
                "icon": "web_rounded"
              },
              {
                "id": "course-ai",
                "title": "أساسيات الذكاء الاصطناعي التوليدي بـ Python",
                "subtitle": "تطبيقات عملية للنماذج اللغوية • 36 ساعة • المدرب: د. عمر باوزير",
                "trailing": "220$",
                "icon": "psychology_rounded"
              }
            ]
          }
        },
        {
          "id": "tech-courses-spacer-1",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-courses-form",
          "type": "dynamic_form",
          "props": {
            "form_id": "course_enrollment_form",
            "title": "استمارة التسجيل في دورة",
            "submit_label": "إرسال طلب التسجيل",
            "success_message": "تم استلام طلب تسجيلك! سيرسل لك فريق القبول تفاصيل الدورة قريباً.",
            "fields": [
              {
                "name": "student_name",
                "label": "اسم المتدرب",
                "type": "text",
                "placeholder": "أدخل اسمك الثلاثي",
                "required": true
              },
              {
                "name": "email",
                "label": "البريد الإلكتروني",
                "type": "email",
                "placeholder": "name@example.com",
                "required": true
              },
              {
                "name": "phone",
                "label": "رقم الهاتف / واتساب",
                "type": "phone",
                "placeholder": "77XXXXXXX",
                "required": true
              },
              {
                "name": "course",
                "label": "اختر الدورة",
                "type": "select",
                "required": true,
                "options": [
                  { "value": "flutter", "label": "تطوير تطبيقات الجوال بـ Flutter" },
                  { "value": "react", "label": "بناء تطبيقات الويب بـ React + Vite" },
                  { "value": "ai", "label": "أساسيات الذكاء الاصطناعي بـ Python" }
                ]
              },
              {
                "name": "attendance_mode",
                "label": "نمط الحضور المفضل",
                "type": "select",
                "required": true,
                "options": [
                  { "value": "onsite", "label": "حضوري في مقر المعهد" },
                  { "value": "online", "label": "عن بُعد (مباشر)" }
                ]
              }
            ]
          }
        },
        {
          "id": "tech-courses-spacer-2",
          "type": "spacer",
          "props": {
            "height": 16
          }
        },
        {
          "id": "tech-courses-back-btn",
          "type": "button",
          "props": {
            "label": "العودة إلى الرئيسية",
            "variant": "secondary",
            "full_width": true,
            "icon": "home_rounded",
            "action": {
              "type": "navigate",
              "target": "home"
            }
          }
        }
      ]
    }'::jsonb,
    true,
    1
)
ON CONFLICT (tenant_id, route_key) DO UPDATE
SET
    title          = EXCLUDED.title,
    draft_json     = EXCLUDED.draft_json,
    published_json = EXCLUDED.published_json,
    is_published   = EXCLUDED.is_published,
    version        = EXCLUDED.version;

-- ============================================================================
-- 4. OPTIONAL: ASSIGNING A DASHBOARD ADMIN USER
-- ============================================================================
-- After creating a user in Supabase Auth (Dashboard -> Authentication -> Users),
-- link them to a tenant by running:
--
-- INSERT INTO public.tenant_members (tenant_id, user_id, role)
-- VALUES (
--     '11111111-1111-4111-8111-111111111111', -- clinic-noor
--     '<YOUR_AUTH_USER_UUID>',
--     'owner'
-- )
-- ON CONFLICT (tenant_id, user_id) DO NOTHING;

COMMIT;
