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
}
