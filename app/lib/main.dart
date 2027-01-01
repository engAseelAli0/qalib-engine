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
    lockedTenantSlug: Env.lockedTenant,
    customAppName: Env.appName,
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
      title: Env.appName.isNotEmpty ? Env.appName : 'qalib-engine',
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

/// Main Multi-Tenant / White-Label SDUI Application widget.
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
          title: widget.controller.effectiveAppTitle,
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

    if (controller.isSingleTenantLocked && controller.activeBundle == null) {
      return _LockedTenantRetryScreen(
        key: const ValueKey<String>('locked_retry'),
        appTitle: controller.effectiveAppTitle,
        errorMessage: controller.errorMessage,
        isLoading: controller.isSwitchingTenant,
        onRetry: () => controller.selectTenantBySlug(
          controller.normalizedLockedSlug,
          silentErrors: false,
        ),
      );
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
        appTitle: controller.effectiveAppTitle,
        message: controller.activeConfig?.maintenanceMessage,
        onRetry: () => controller.refreshActiveTenant(silent: false),
        onSwitchTenant: controller.isSingleTenantLocked
            ? null
            : controller.openTenantSelector,
      );
    }

    return TenantShellScreen(
      key: ValueKey<String>('shell_${controller.activeTenant?.id ?? ''}'),
      controller: controller,
    );
  }
}

/// Clean White-Label offline/error screen shown when a dedicated client APK
/// cannot reach the server on first launch (never reveals multi-tenant UI).
class _LockedTenantRetryScreen extends StatelessWidget {
  const _LockedTenantRetryScreen({
    super.key,
    required this.appTitle,
    required this.isLoading,
    required this.onRetry,
    this.errorMessage,
  });

  final String appTitle;
  final String? errorMessage;
  final bool isLoading;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 400),
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: tokens.cardDecoration(context),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    Center(
                      child: Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: theme.scaffoldBackgroundColor,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: tokens.border, width: 1),
                        ),
                        child: Icon(
                          Icons.wifi_off_outlined,
                          size: 22,
                          color: tokens.textPrimary,
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      appTitle,
                      textAlign: TextAlign.center,
                      style: theme.textTheme.headlineSmall,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      errorMessage ??
                          'تعذر تحميل بيانات التطبيق حالياً. تحقق من اتصال الإنترنت ثم أعد المحاولة.',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 20),
                    ElevatedButton.icon(
                      onPressed: isLoading ? null : onRetry,
                      icon: isLoading
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : const Icon(Icons.refresh_outlined, size: 18),
                      label: Text(isLoading ? 'جاري التحميل...' : 'إعادة المحاولة'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
