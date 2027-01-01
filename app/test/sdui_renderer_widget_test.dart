import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qalib_app/data/local_cache_service.dart';
import 'package:qalib_app/data/supabase_sdui_repository.dart';
import 'package:qalib_app/main.dart';
import 'package:qalib_app/models/tenant_models.dart';
import 'package:qalib_app/sdui/sdui_action_handler.dart';
import 'package:qalib_app/sdui/sdui_models.dart';
import 'package:qalib_app/sdui/sdui_renderer.dart';
import 'package:qalib_app/state/tenant_session_controller.dart';
import 'package:qalib_app/theme/dynamic_theme.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _FakeSduiRepository implements SduiRepository {
  _FakeSduiRepository({required this.bundles});

  final Map<String, TenantBundle> bundles;
  TenantRealtimeCallbacks? lastCallbacks;
  final List<Map<String, dynamic>> submissions = <Map<String, dynamic>>[];

  @override
  Future<List<Tenant>> fetchActiveTenants() async {
    return bundles.values.map((b) => b.tenant).toList(growable: false);
  }

  @override
  Future<TenantBundle?> fetchTenantBundleBySlug(String slug) async {
    return bundles[slug.trim().toLowerCase()];
  }

  @override
  Future<void> submitScreenForm({
    required String tenantId,
    required String screenId,
    required Map<String, dynamic> payload,
  }) async {
    submissions.add(<String, dynamic>{
      'tenant_id': tenantId,
      'screen_id': screenId,
      'payload': payload,
    });
  }

  @override
  Future<void> Function() subscribeToTenant({
    required String tenantId,
    required TenantRealtimeCallbacks callbacks,
  }) {
    lastCallbacks = callbacks;
    return () async {};
  }
}

void main() {
  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;
  });

  testWidgets('SduiRenderer renders all 7 blocks plus unknown block fallback cleanly',
      (WidgetTester tester) async {
    final navigatedRoutes = <String>[];
    final submittedForms = <Map<String, dynamic>>[];

    final payload = SduiScreenPayload.fromJson(<String, dynamic>{
      'blocks': <Map<String, dynamic>>[
        <String, dynamic>{
          'id': 'hero-1',
          'type': 'hero_banner',
          'props': <String, dynamic>{
            'badge': 'عرض خاص',
            'title': 'أهلاً بك في عيادة النور',
            'subtitle': 'رعاية طبية شاملة',
            'cta_label': 'احجز الآن',
            'cta_action': 'navigate:/booking',
          },
        },
        <String, dynamic>{
          'id': 'spacer-1',
          'type': 'spacer',
          'props': <String, dynamic>{'height': 12},
        },
        <String, dynamic>{
          'id': 'grid-1',
          'type': 'grid_actions',
          'props': <String, dynamic>{
            'title': 'الأقسام',
            'columns': 2,
            'items': <Map<String, dynamic>>[
              <String, dynamic>{
                'title': 'طب الأسنان',
                'subtitle': 'تجميل',
                'icon': 'medical_services_rounded',
                'action': 'navigate:/booking',
              },
            ],
          },
        },
        <String, dynamic>{
          'id': 'info-1',
          'type': 'info_card',
          'props': <String, dynamic>{
            'title': 'ساعات العمل',
            'description': 'يومياً من 9 صباحاً',
            'badge': 'مفتوح',
          },
        },
        <String, dynamic>{
          'id': 'list-1',
          'type': 'list_items',
          'props': <String, dynamic>{
            'title': 'الأطباء',
            'items': <Map<String, dynamic>>[
              <String, dynamic>{
                'title': 'د. سارة المنصور',
                'subtitle': 'استشارية أسنان',
                'trailing': 'متاح',
              },
            ],
          },
        },
        <String, dynamic>{
          'id': 'form-1',
          'type': 'dynamic_form',
          'props': <String, dynamic>{
            'form_id': 'quick_booking',
            'title': 'نموذج حجز سريع',
            'submit_label': 'إرسال الطلب',
            'success_message': 'تم الإرسال بنجاح',
            'fields': <Map<String, dynamic>>[
              <String, dynamic>{
                'name': 'patient_name',
                'label': 'الاسم الكامل',
                'type': 'text',
                'required': true,
              },
            ],
          },
        },
        <String, dynamic>{
          'id': 'btn-1',
          'type': 'button',
          'props': <String, dynamic>{
            'label': 'انتقال للحجز',
            'action': 'navigate:/booking',
          },
        },
        <String, dynamic>{
          'id': 'unknown-1',
          'type': 'future_3d_carousel',
          'props': <String, dynamic>{},
        },
      ],
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: DynamicThemeConfig.fallback.toThemeData(),
        home: Directionality(
          textDirection: TextDirection.rtl,
          child: Scaffold(
            body: SduiRenderer(
              payload: payload,
              actionHandler: SduiActionHandler(
                onNavigate: navigatedRoutes.add,
                uriLauncher: (_) async => true,
              ),
              onFormSubmit: (formId, data) async {
                submittedForms.add(<String, dynamic>{
                  'formId': formId,
                  'data': data,
                });
              },
            ),
          ),
        ),
      ),
    );

    expect(find.text('أهلاً بك في عيادة النور'), findsOneWidget);
    expect(find.text('طب الأسنان'), findsOneWidget);
    expect(find.text('ساعات العمل'), findsOneWidget);

    await tester.tap(find.text('احجز الآن'));
    await tester.pump();
    expect(navigatedRoutes, <String>['booking']);

    // Scroll down to form & unknown fallback block.
    final outerScrollable = find.byType(Scrollable).first;
    await tester.scrollUntilVisible(
      find.text('إرسال الطلب'),
      250,
      scrollable: outerScrollable,
    );
    await tester.enterText(find.byType(TextFormField).first, 'أحمد علي');
    await tester.tap(find.text('إرسال الطلب'));
    await tester.pumpAndSettle();

    expect(submittedForms, hasLength(1));
    expect(submittedForms.first['formId'], 'quick_booking');
    expect(submittedForms.first['data']['patient_name'], 'أحمد علي');
    expect(find.text('تم الإرسال بنجاح'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.textContaining('future_3d_carousel'),
      250,
      scrollable: outerScrollable,
    );
    expect(find.textContaining('future_3d_carousel'), findsOneWidget);
  });

  testWidgets('QalibApp reacts live to Realtime maintenance_mode and screen updates',
      (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues(<String, Object>{});

    const tenant = Tenant(
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'clinic-noor',
      name: 'عيادة النور',
      status: 'active',
    );
    const config = TenantConfig(
      tenantId: '11111111-1111-4111-8111-111111111111',
      appTitle: 'عيادة النور',
      themeJson: <String, dynamic>{'primary': '#0D9488', 'direction': 'rtl'},
      navigationJson: <String, dynamic>{'initial_route': 'home'},
      featureFlags: <String, dynamic>{'maintenance_mode': false},
    );
    const screen = ScreenModel(
      id: 'screen-home',
      tenantId: '11111111-1111-4111-8111-111111111111',
      routeKey: 'home',
      title: 'الرئيسية',
      isPublished: true,
      publishedJson: <String, dynamic>{
        'blocks': <Map<String, dynamic>>[
          <String, dynamic>{
            'id': 'b1',
            'type': 'info_card',
            'props': <String, dynamic>{
              'title': 'الإصدار الأول',
              'description': 'محتوى تجريبي',
            },
          },
        ],
      },
    );

    final repo = _FakeSduiRepository(
      bundles: <String, TenantBundle>{
        'clinic-noor': const TenantBundle(
          tenant: tenant,
          config: config,
          screens: <ScreenModel>[screen],
        ),
      },
    );

    final controller = TenantSessionController(
      repository: repo,
      cache: LocalCacheService(),
      defaultTenantSlug: 'clinic-noor',
    );

    await tester.pumpWidget(QalibApp(controller: controller));
    await tester.pumpAndSettle();

    expect(find.text('الإصدار الأول'), findsOneWidget);

    // Simulate live Realtime screen publish from dashboard.
    repo.lastCallbacks?.onScreenUpserted(
      const ScreenModel(
        id: 'screen-home',
        tenantId: '11111111-1111-4111-8111-111111111111',
        routeKey: 'home',
        title: 'الرئيسية',
        isPublished: true,
        version: 2,
        publishedJson: <String, dynamic>{
          'blocks': <Map<String, dynamic>>[
            <String, dynamic>{
              'id': 'b1',
              'type': 'info_card',
              'props': <String, dynamic>{
                'title': 'الإصدار الثاني المباشر',
                'description': 'تم التحديث عبر Realtime',
              },
            },
          ],
        },
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('الإصدار الثاني المباشر'), findsOneWidget);

    // Simulate live Realtime maintenance_mode = true toggle from dashboard.
    repo.lastCallbacks?.onConfigUpdated(
      const TenantConfig(
        tenantId: '11111111-1111-4111-8111-111111111111',
        appTitle: 'عيادة النور',
        themeJson: <String, dynamic>{'primary': '#0D9488', 'direction': 'rtl'},
        navigationJson: <String, dynamic>{'initial_route': 'home'},
        featureFlags: <String, dynamic>{
          'maintenance_mode': true,
          'maintenance_message': 'صيانة مجدولة لمدة 10 دقائق',
        },
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('التطبيق في وضع الصيانة'), findsOneWidget);
    expect(find.text('صيانة مجدولة لمدة 10 دقائق'), findsOneWidget);
  });

  testWidgets('QalibBootstrapErrorApp shows graceful missing-config screen',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      const QalibBootstrapErrorApp(
        errors: <String>['SUPABASE_URL غير مُعرّف'],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('إعدادات Supabase غير مكتملة'), findsOneWidget);
    expect(find.text('SUPABASE_URL غير مُعرّف'), findsOneWidget);
  });

  testWidgets('SduiRenderer renders new v2 blocks and filters searchable_list',
      (WidgetTester tester) async {
    final launchedUris = <Uri>[];

    final payload = SduiScreenPayload.fromJson(<String, dynamic>{
      'blocks': <Map<String, dynamic>>[
        <String, dynamic>{
          'id': 'slider-1',
          'type': 'banner_slider',
          'props': <String, dynamic>{
            'slides': <Map<String, dynamic>>[
              <String, dynamic>{
                'title': 'عرض الموسم',
                'subtitle': 'خصم 20%',
                'background_color': '#0F766E',
              },
            ],
          },
        },
        <String, dynamic>{
          'id': 'txt-1',
          'type': 'text_block',
          'props': <String, dynamic>{
            'title': 'عن المؤسسة',
            'body': 'وصف تعريفي مختصر',
          },
        },
        <String, dynamic>{
          'id': 'div-1',
          'type': 'divider',
          'props': <String, dynamic>{'label': 'القسم التالي'},
        },
        <String, dynamic>{
          'id': 'cards-1',
          'type': 'card_list',
          'props': <String, dynamic>{
            'title': 'الخدمات',
            'items': <Map<String, dynamic>>[
              <String, dynamic>{
                'title': 'خدمة متميزة',
                'price': '30\$',
                'badge': 'جديد',
                'description': 'تفاصيل الخدمة',
              },
            ],
          },
        },
        <String, dynamic>{
          'id': 'search-1',
          'type': 'searchable_list',
          'props': <String, dynamic>{
            'title': 'الدليل',
            'placeholder': 'ابحث...',
            'categories': <String>['الكل', 'برمجة', 'تصميم'],
            'items': <Map<String, dynamic>>[
              <String, dynamic>{
                'title': 'دورة Flutter',
                'category': 'برمجة',
                'trailing': '180\$',
              },
              <String, dynamic>{
                'title': 'دورة Figma',
                'category': 'تصميم',
                'trailing': '120\$',
              },
            ],
          },
        },
        <String, dynamic>{
          'id': 'acts-1',
          'type': 'action_buttons',
          'props': <String, dynamic>{
            'layout': 'row',
            'buttons': <Map<String, dynamic>>[
              <String, dynamic>{
                'label': 'واتساب',
                'action_type': 'whatsapp',
                'target': '+967770000000',
              },
            ],
          },
        },
      ],
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: DynamicThemeConfig.fallback.toThemeData(),
        home: Directionality(
          textDirection: TextDirection.rtl,
          child: Scaffold(
            body: SduiRenderer(
              payload: payload,
              actionHandler: SduiActionHandler(
                onNavigate: (_) {},
                uriLauncher: (uri) async {
                  launchedUris.add(uri);
                  return true;
                },
              ),
              onFormSubmit: (_, _) async {},
            ),
          ),
        ),
      ),
    );

    expect(find.text('عرض الموسم'), findsOneWidget);
    expect(find.text('عن المؤسسة'), findsOneWidget);
    expect(find.text('القسم التالي'), findsOneWidget);

    final outerScrollable = find.byType(Scrollable).first;
    await tester.scrollUntilVisible(
      find.text('دورة Flutter'),
      250,
      scrollable: outerScrollable,
    );
    expect(find.text('دورة Flutter'), findsOneWidget);
    expect(find.text('دورة Figma'), findsOneWidget);

    // Filter by category 'برمجة'
    await tester.tap(find.text('برمجة'));
    await tester.pumpAndSettle();
    expect(find.text('دورة Flutter'), findsOneWidget);
    expect(find.text('دورة Figma'), findsNothing);

    await tester.scrollUntilVisible(
      find.text('واتساب'),
      250,
      scrollable: outerScrollable,
    );
    await tester.tap(find.text('واتساب'));
    await tester.pump();
    expect(launchedUris, hasLength(1));
    expect(launchedUris.first.toString(), 'https://wa.me/967770000000');
  });

  testWidgets('SduiRenderer renders Component Variants cleanly under dark Design Tokens',
      (WidgetTester tester) async {
    final darkTheme = DynamicThemeConfig.fromJson(<String, dynamic>{
      'font_family': 'Cairo',
      'color_mode': 'dark',
      'border_radius': 'rounded',
      'card_style': 'elevated',
      'header_style': 'centered',
      'nav_style': 'floating',
    });

    final payload = SduiScreenPayload.fromJson(<String, dynamic>{
      'blocks': <Map<String, dynamic>>[
        <String, dynamic>{
          'id': 'hero-split',
          'type': 'hero_banner',
          'props': <String, dynamic>{
            'variant': 'split',
            'title': 'بانر مقسوم',
            'subtitle': 'وصف مختصر للبانر',
            'cta_label': 'ابدأ الآن',
          },
        },
        <String, dynamic>{
          'id': 'hero-minimal',
          'type': 'hero_banner',
          'props': <String, dynamic>{
            'variant': 'minimal',
            'title': 'بانر نصي أنيق',
          },
        },
        <String, dynamic>{
          'id': 'slider-carousel',
          'type': 'banner_slider',
          'props': <String, dynamic>{
            'variant': 'card_carousel',
            'slides': <Map<String, dynamic>>[
              <String, dynamic>{'title': 'شريحة كاروسيل 1'},
              <String, dynamic>{'title': 'شريحة كاروسيل 2'},
            ],
          },
        },
        <String, dynamic>{
          'id': 'cards-grid',
          'type': 'card_list',
          'props': <String, dynamic>{
            'variant': 'grid_2',
            'title': 'شبكة المنتجات',
            'items': <Map<String, dynamic>>[
              <String, dynamic>{'title': 'منتج أ', 'price': '50 ر.س'},
              <String, dynamic>{'title': 'منتج ب', 'price': '75 ر.س'},
            ],
          },
        },
        <String, dynamic>{
          'id': 'cards-horiz',
          'type': 'card_list',
          'props': <String, dynamic>{
            'variant': 'horizontal',
            'items': <Map<String, dynamic>>[
              <String, dynamic>{'title': 'طبق أفقي 1', 'price': '30 ر.س'},
            ],
          },
        },
        <String, dynamic>{
          'id': 'acts-pills',
          'type': 'action_buttons',
          'props': <String, dynamic>{
            'variant': 'pills',
            'buttons': <Map<String, dynamic>>[
              <String, dynamic>{
                'label': 'زر دائري',
                'action_type': 'navigate',
                'target': '/home',
              },
            ],
          },
        },
        <String, dynamic>{
          'id': 'form-filled',
          'type': 'form',
          'props': <String, dynamic>{
            'variant': 'filled',
            'title': 'نموذج مملوء',
            'submit_label': 'حفظ',
            'fields': <Map<String, dynamic>>[
              <String, dynamic>{
                'name': 'full_name',
                'label': 'الاسم',
                'type': 'text',
              },
            ],
          },
        },
      ],
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: darkTheme.toThemeData(),
        home: Directionality(
          textDirection: TextDirection.rtl,
          child: Scaffold(
            body: SduiRenderer(
              payload: payload,
              actionHandler: SduiActionHandler(
                onNavigate: (_) {},
                uriLauncher: (_) async => true,
              ),
              onFormSubmit: (_, _) async {},
            ),
          ),
        ),
      ),
    );

    expect(find.text('بانر مقسوم'), findsOneWidget);
    expect(find.text('بانر نصي أنيق'), findsOneWidget);
    expect(find.text('شريحة كاروسيل 1'), findsOneWidget);

    final outerScrollable = find.byType(Scrollable).first;
    await tester.scrollUntilVisible(
      find.text('نموذج مملوء'),
      300,
      scrollable: outerScrollable,
    );
    expect(find.text('نموذج مملوء'), findsOneWidget);
  });

  testWidgets('QalibApp White-Label locked mode skips selector and hides switch-tenant UI',
      (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues(<String, Object>{});

    const tenant = Tenant(
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'clinic-noor',
      name: 'عيادة النور',
      status: 'active',
    );
    const config = TenantConfig(
      tenantId: '11111111-1111-4111-8111-111111111111',
      appTitle: 'عيادة النور المستقلة',
      themeJson: <String, dynamic>{'primary': '#0F766E', 'direction': 'rtl'},
      navigationJson: <String, dynamic>{'initial_route': 'home'},
      featureFlags: <String, dynamic>{'maintenance_mode': false},
    );
    const screen = ScreenModel(
      id: 'screen-home',
      tenantId: '11111111-1111-4111-8111-111111111111',
      routeKey: 'home',
      title: 'الرئيسية',
      isPublished: true,
      publishedJson: <String, dynamic>{
        'blocks': <Map<String, dynamic>>[
          <String, dynamic>{
            'id': 'b1',
            'type': 'text_block',
            'props': <String, dynamic>{'title': 'مرحباً بكم في تطبيق العيادة'},
          },
        ],
      },
    );

    final repo = _FakeSduiRepository(
      bundles: <String, TenantBundle>{
        'clinic-noor': const TenantBundle(
          tenant: tenant,
          config: config,
          screens: <ScreenModel>[screen],
        ),
      },
    );

    final controller = TenantSessionController(
      repository: repo,
      cache: LocalCacheService(),
      lockedTenantSlug: 'clinic-noor',
      customAppName: 'عيادة النور',
    );

    await tester.pumpWidget(QalibApp(controller: controller));
    await tester.pumpAndSettle();

    expect(find.text('عيادة النور المستقلة'), findsOneWidget);
    expect(find.text('مرحباً بكم في تطبيق العيادة'), findsOneWidget);
    // Switch-tenant button must be completely hidden in White-Label builds
    expect(find.byTooltip('تبديل التطبيق'), findsNothing);
    expect(find.textContaining('qalib-engine'), findsNothing);

    // Trying to open tenant selector must be a no-op
    controller.openTenantSelector();
    await tester.pumpAndSettle();
    expect(controller.showTenantSelector, isFalse);
  });

  testWidgets('SduiRenderer renders 5 structural layout primitives and switches category_tabs',
      (WidgetTester tester) async {
    final editorialTheme = DynamicThemeConfig.fromJson(<String, dynamic>{
      'surface_language': 'editorial',
      'nav_style': 'top_tabs',
      'font_family': 'Cairo',
    });

    final payload = SduiScreenPayload.fromJson(<String, dynamic>{
      'blocks': <Map<String, dynamic>>[
        <String, dynamic>{
          'id': 'fhero-1',
          'type': 'floating_hero',
          'props': <String, dynamic>{
            'eyebrow': 'مختارات الموسم',
            'title': 'غلاف بصري مستقل',
            'cta_label': 'استكشف',
          },
        },
        <String, dynamic>{
          'id': 'stories-1',
          'type': 'story_strip',
          'props': <String, dynamic>{
            'style': 'circle',
            'items': <Map<String, dynamic>>[
              <String, dynamic>{'label': 'عرض اليوم', 'badge': '20%'},
            ],
          },
        },
        <String, dynamic>{
          'id': 'bento-1',
          'type': 'bento_grid',
          'props': <String, dynamic>{
            'title': 'شبكة بينتو',
            'cells': <Map<String, dynamic>>[
              <String, dynamic>{
                'span': 'full',
                'title': 'خلية كاملة',
                'meta': 'جديد',
              },
              <String, dynamic>{'span': 'half', 'title': 'خلية نصف 1'},
              <String, dynamic>{'span': 'half', 'title': 'خلية نصف 2'},
            ],
          },
        },
        <String, dynamic>{
          'id': 'ed-1',
          'type': 'editorial_list',
          'props': <String, dynamic>{
            'title': 'قائمة تحريرية',
            'items': <Map<String, dynamic>>[
              <String, dynamic>{
                'title': 'طبق تحريري فاخر',
                'price': '55 ر.س',
                'tag': 'مميز',
              },
            ],
          },
        },
        <String, dynamic>{
          'id': 'ctabs-1',
          'type': 'category_tabs',
          'props': <String, dynamic>{
            'title': 'الأقسام',
            'tabs': <Map<String, dynamic>>[
              <String, dynamic>{
                'label': 'القهوة',
                'items': <Map<String, dynamic>>[
                  <String, dynamic>{'title': 'إسبريسو مزدوج', 'price': '16 ر.س'},
                ],
              },
              <String, dynamic>{
                'label': 'الحلويات',
                'items': <Map<String, dynamic>>[
                  <String, dynamic>{'title': 'تشيز كيك', 'price': '24 ر.س'},
                ],
              },
            ],
          },
        },
      ],
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: editorialTheme.toThemeData(),
        home: Directionality(
          textDirection: TextDirection.rtl,
          child: Scaffold(
            body: SduiRenderer(
              payload: payload,
              actionHandler: SduiActionHandler(
                onNavigate: (_) {},
                uriLauncher: (_) async => true,
              ),
              onFormSubmit: (_, _) async {},
            ),
          ),
        ),
      ),
    );

    expect(find.text('غلاف بصري مستقل'), findsOneWidget);
    expect(find.text('عرض اليوم'), findsOneWidget);
    expect(find.text('خلية كاملة'), findsOneWidget);

    final outerScrollable = find.byType(Scrollable).first;
    await tester.scrollUntilVisible(
      find.text('إسبريسو مزدوج'),
      300,
      scrollable: outerScrollable,
    );
    expect(find.text('طبق تحريري فاخر'), findsOneWidget);
    expect(find.text('إسبريسو مزدوج'), findsOneWidget);
    expect(find.text('تشيز كيك'), findsNothing);

    await tester.tap(find.text('الحلويات'));
    await tester.pumpAndSettle();
    expect(find.text('تشيز كيك'), findsOneWidget);
    expect(find.text('إسبريسو مزدوج'), findsNothing);
  });
}
