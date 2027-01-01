import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:qalib_app/data/local_cache_service.dart';
import 'package:qalib_app/models/tenant_models.dart';
import 'package:qalib_app/sdui/sdui_models.dart';
import 'package:qalib_app/theme/dynamic_theme.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  group('SduiScreenPayload & SduiBlock parser', () {
    test('parses valid screen payload with all supported block types', () {
      final payload = SduiScreenPayload.fromJson(<String, dynamic>{
        'screen_padding': 20,
        'blocks': <Map<String, dynamic>>[
          <String, dynamic>{
            'id': 'b1',
            'type': 'hero_banner',
            'props': <String, dynamic>{'title': 'عيادة النور'},
          },
          <String, dynamic>{
            'id': 'b2',
            'type': 'spacer',
            'props': <String, dynamic>{'height': 12},
          },
          <String, dynamic>{
            'id': 'b3',
            'type': 'unknown_future_widget',
            'props': <String, dynamic>{'foo': 'bar'},
          },
        ],
      });

      expect(payload.screenPadding, 20.0);
      expect(payload.blocks, hasLength(3));
      expect(payload.blocks[0].type, 'hero_banner');
      expect(payload.blocks[0].stringProp('title'), 'عيادة النور');
      expect(payload.blocks[1].doubleProp('height', fallback: 16), 12.0);
      expect(payload.blocks[2].type, 'unknown_future_widget');
    });

    test('handles null, empty, and malformed block lists gracefully', () {
      expect(SduiScreenPayload.fromJson(null).blocks, isEmpty);
      expect(SduiScreenPayload.fromJson(const <String, dynamic>{}).blocks, isEmpty);

      final malformed = SduiScreenPayload.fromJson(<String, dynamic>{
        'blocks': <dynamic>['not_a_map', 123, null, <String, dynamic>{'type': 'spacer'}],
      });
      expect(malformed.blocks, hasLength(1));
      expect(malformed.blocks.first.type, 'spacer');
    });

    test('supports flat block properties when props wrapper is omitted', () {
      final block = SduiBlock.fromJson(<String, dynamic>{
        'id': 'flat-btn',
        'type': 'button',
        'label': 'احجز الآن',
        'action': 'navigate:/booking',
      });

      expect(block.id, 'flat-btn');
      expect(block.stringProp('label'), 'احجز الآن');
      expect(block.props['action'], 'navigate:/booking');
    });
  });

  group('SduiAction strict parser & URL validator', () {
    test('parses valid navigate string and map actions', () {
      final a1 = SduiAction.parse('navigate:/booking');
      expect(a1?.isValid, isTrue);
      expect(a1?.type, SduiActionType.navigate);
      expect(a1?.value, 'booking');

      final a2 = SduiAction.parse(<String, dynamic>{
        'type': 'navigate',
        'target': '/courses_2027',
      });
      expect(a2?.isValid, isTrue);
      expect(a2?.type, SduiActionType.navigate);
      expect(a2?.value, 'courses_2027');
    });

    test('parses valid tel and https actions', () {
      final tel = SduiAction.parse('tel:+967 771-234-567');
      expect(tel?.isValid, isTrue);
      expect(tel?.type, SduiActionType.tel);
      expect(tel?.value, '+967 771-234-567');

      final url = SduiAction.parse('https://qalib.example.com/docs?ref=app');
      expect(url?.isValid, isTrue);
      expect(url?.type, SduiActionType.externalUrl);
      expect(url?.value, 'https://qalib.example.com/docs?ref=app');

      final mapUrl = SduiAction.parse(<String, dynamic>{
        'type': 'url',
        'url': 'https://supabase.com',
      });
      expect(mapUrl?.isValid, isTrue);
      expect(mapUrl?.type, SduiActionType.externalUrl);

      final wa = SduiAction.parse('whatsapp:+967 771-234-567');
      expect(wa?.isValid, isTrue);
      expect(wa?.type, SduiActionType.whatsapp);
      expect(wa?.value, '967771234567');

      final waMap = SduiAction.parse(<String, dynamic>{
        'action_type': 'whatsapp',
        'target': '+967770000000',
      });
      expect(waMap?.isValid, isTrue);
      expect(waMap?.type, SduiActionType.whatsapp);
      expect(waMap?.value, '967770000000');
    });

    test('rejects unsafe schemes, http links, path traversal, and invalid phones', () {
      final rejected = <dynamic>[
        'http://insecure.example.com',
        'javascript:alert(1)',
        'file:///etc/passwd',
        'data:text/html,<h1>x</h1>',
        'https://user:pass@evil.example.com',
        'https://no-dot-host',
        'navigate:../secret',
        'navigate:foo/bar',
        'tel:abc',
        'tel:12',
        '',
      ];

      for (final raw in rejected) {
        final parsed = SduiAction.parse(raw);
        expect(
          parsed?.isValid,
          isFalse,
          reason: 'Expected "$raw" to be rejected as invalid',
        );
      }
    });
  });

  group('DynamicThemeConfig', () {
    test('parses nested colors, border_radius, and RTL direction', () {
      final theme = DynamicThemeConfig.fromJson(<String, dynamic>{
        'direction': 'rtl',
        'locale': 'ar',
        'border_radius': 18,
        'colors': <String, dynamic>{
          'primary': '#0D9488',
          'background': '#F0FDFA',
          'surface': '#FFFFFF',
        },
      });

      expect(theme.primary, const Color(0xFF0D9488));
      expect(theme.background, const Color(0xFFF0FDFA));
      expect(theme.surface, const Color(0xFFFFFFFF));
      expect(theme.radius, 18.0);
      expect(theme.textDirection, TextDirection.rtl);
      expect(theme.locale, const Locale('ar'));
    });

    test('supports flat keys (primary, background, surface, radius)', () {
      final theme = DynamicThemeConfig.fromJson(<String, dynamic>{
        'primary': '#4F46E5',
        'background': '#F8FAFC',
        'surface': '#FFFFFF',
        'radius': 10,
        'direction': 'ltr',
        'locale': 'en',
      });

      expect(theme.primary, const Color(0xFF4F46E5));
      expect(theme.radius, 10.0);
      expect(theme.textDirection, TextDirection.ltr);
    });

    test('parses Design Tokens (dark mode, radius presets, card/header/nav styles, FAB)', () {
      final dark = DynamicThemeConfig.fromJson(<String, dynamic>{
        'font_family': 'Almarai',
        'color_mode': 'dark',
        'border_radius': 'pill',
        'card_style': 'elevated',
        'header_style': 'centered',
        'nav_style': 'floating',
        'floating_action': <String, dynamic>{
          'type': 'whatsapp',
          'target': '+967770000000',
          'label': 'واتساب',
        },
      });

      expect(dark.fontFamily, 'Almarai');
      expect(dark.colorMode, QalibColorMode.dark);
      expect(dark.radius, 22.0);
      expect(dark.cardStyle, QalibCardStyle.elevated);
      expect(dark.headerStyle, QalibHeaderStyle.centered);
      expect(dark.navStyle, QalibNavStyle.floating);
      expect(dark.floatingAction.type, QalibFloatingActionType.whatsapp);
      expect(dark.floatingAction.label, 'واتساب');
      expect(dark.background, const Color(0xFF09090B));

      final sharp = DynamicThemeConfig.fromJson(<String, dynamic>{
        'border_radius': 'sharp',
        'card_style': 'flat',
        'header_style': 'transparent',
        'nav_style': 'drawer',
      });
      expect(sharp.radius, 4.0);
      expect(sharp.cardStyle, QalibCardStyle.flat);
      expect(sharp.headerStyle, QalibHeaderStyle.transparent);
      expect(sharp.navStyle, QalibNavStyle.drawer);
    });
  });

  group('LocalCacheService', () {
    test('saves and loads last tenant slug, config, and screens offline', () async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final cache = LocalCacheService();

      const bundle = TenantBundle(
        tenant: Tenant(
          id: '11111111-1111-4111-8111-111111111111',
          slug: 'clinic-noor',
          name: 'عيادة النور',
          status: 'active',
        ),
        config: TenantConfig(
          tenantId: '11111111-1111-4111-8111-111111111111',
          appTitle: 'عيادة النور التخصصية',
          themeJson: <String, dynamic>{'primary': '#0D9488', 'radius': 16},
          navigationJson: <String, dynamic>{'initial_route': 'home'},
          featureFlags: <String, dynamic>{'maintenance_mode': false},
        ),
        screens: <ScreenModel>[
          ScreenModel(
            id: 's1',
            tenantId: '11111111-1111-4111-8111-111111111111',
            routeKey: 'home',
            title: 'الرئيسية',
            publishedJson: <String, dynamic>{'blocks': <dynamic>[]},
            isPublished: true,
          ),
        ],
      );

      await cache.saveTenantBundle(bundle);

      expect(await cache.getLastTenantSlug(), 'clinic-noor');
      final loaded = await cache.loadTenantBundle('clinic-noor');
      expect(loaded, isNotNull);
      expect(loaded!.tenant.name, 'عيادة النور');
      expect(loaded.config.appTitle, 'عيادة النور التخصصية');
      expect(loaded.screens, hasLength(1));
      expect(loaded.screens.first.routeKey, 'home');
    });
  });
}
