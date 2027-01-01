import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'config/env.dart';
import 'data/local_cache_service.dart';
import 'data/supabase_sdui_repository.dart';
import 'screens/config_missing_screen.dart';
import 'screens/maintenance_screen.dart';
import 'screens/tenant_selector_screen.dart';
import 'screens/tenant_shell_screen.dart';
import 'state/tenant_session_controller.dart';
import 'theme/dynamic_theme.dart';
import 'widgets/skeleton_loader.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  if (!Env.isConfigured) {
    runApp(
      QalibBootstrapErrorApp(errors: Env.configurationErrors),
    );
    return;
  }

  try {
    await Supabase.initialize(
      url: Env.supabaseUrl.trim(),
      publishableKey: Env.supabaseAnonKey.trim(),
    );
  } catch (e) {
    runApp(
      QalibBootstrapErrorApp(
        errors: <String>['فشل تهيئة Supabase: $e'],
      ),
    );
    return;
  }

  final repository = SupabaseSduiRepository(Supabase.instance.client);
  final cache = LocalCacheService();
  final controller = TenantSessionController(
    repository: repository,
    cache: cache,
    defaultTenantSlug: Env.defaultTenantSlug,
  );

  runApp(QalibApp(controller: controller));
}

/// Fallback app shown when `--dart-define` Supabase config is missing/invalid.
class QalibBootstrapErrorApp extends StatelessWidget {
  const QalibBootstrapErrorApp({super.key, required this.errors});

  final List<String> errors;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'qalib-engine',
      locale: const Locale('ar'),
      supportedLocales: const <Locale>[Locale('ar'), Locale('en')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      theme: DynamicThemeConfig.fallback.toThemeData(),
      builder: (context, child) => Directionality(
        textDirection: TextDirection.rtl,
        child: child ?? const SizedBox.shrink(),
      ),
      home: ConfigMissingScreen(errors: errors),
    );
  }
}

/// Main Multi-Tenant SDUI Application widget.
class QalibApp extends StatefulWidget {
  const QalibApp({super.key, required this.controller});

  final TenantSessionController controller;

  @override
  State<QalibApp> createState() => _QalibAppState();
}

class _QalibAppState extends State<QalibApp> {
  @override
  void initState() {
    super.initState();
    widget.controller.initialize();
  }

  @override
  void dispose() {
    widget.controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.controller,
      builder: (context, _) {
        final themeConfig = widget.controller.themeConfig;

        return MaterialApp(
          debugShowCheckedModeBanner: false,
          title: widget.controller.activeConfig?.appTitle ?? 'qalib-engine',
          locale: themeConfig.locale,
          supportedLocales: const <Locale>[Locale('ar'), Locale('en')],
          localizationsDelegates: GlobalMaterialLocalizations.delegates,
          theme: themeConfig.toThemeData(),
          builder: (context, child) => Directionality(
            textDirection: themeConfig.textDirection,
            child: child ?? const SizedBox.shrink(),
          ),
          home: AnimatedSwitcher(
            duration: const Duration(milliseconds: 220),
            switchInCurve: Curves.easeOut,
            switchOutCurve: Curves.easeIn,
            child: _buildHome(context),
          ),
        );
      },
    );
  }

  Widget _buildHome(BuildContext context) {
    final controller = widget.controller;

    if (controller.isBootstrapping) {
      return const QalibScreenSkeleton(key: ValueKey<String>('skeleton'));
    }

    if (controller.showTenantSelector) {
      return TenantSelectorScreen(
        key: const ValueKey<String>('selector'),
        controller: controller,
      );
    }

    if (controller.isMaintenanceMode) {
      return MaintenanceScreen(
        key: const ValueKey<String>('maintenance'),
        appTitle: controller.activeConfig?.appTitle ?? 'qalib-engine',
        message: controller.activeConfig?.maintenanceMessage,
        onRetry: () => controller.refreshActiveTenant(silent: false),
        onSwitchTenant: controller.openTenantSelector,
      );
    }

    return TenantShellScreen(
      key: ValueKey<String>('shell_${controller.activeTenant?.id ?? ''}'),
      controller: controller,
    );
  }
}
