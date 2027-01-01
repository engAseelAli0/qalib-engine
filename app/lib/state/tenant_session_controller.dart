import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/local_cache_service.dart';
import '../data/supabase_sdui_repository.dart';
import '../models/tenant_models.dart';
import '../theme/dynamic_theme.dart';

/// Orchestrates multi-tenant state:
/// - Offline-first startup from [LocalCacheService]
/// - Silent background refresh against [SduiRepository]
/// - Live Supabase Realtime sync for `tenant_configs` and `screens`
/// - Tenant switching and route navigation
class TenantSessionController extends ChangeNotifier {
  TenantSessionController({
    required this.repository,
    required this.cache,
    this.defaultTenantSlug = '',
    this.lockedTenantSlug = '',
    this.customAppName = '',
  });

  final SduiRepository repository;
  final LocalCacheService cache;
  final String defaultTenantSlug;
  final String lockedTenantSlug;
  final String customAppName;

  TenantBundle? _activeBundle;
  List<Tenant> _activeTenants = const <Tenant>[];
  String _currentRouteKey = 'home';

  bool _isBootstrapping = true;
  bool _isSwitchingTenant = false;
  bool _isSyncing = false;
  bool _isOfflineFallback = false;
  bool _isRealtimeConnected = false;
  bool _showTenantSelector = false;
  String? _errorMessage;
  String? _errorDetail;

  Future<void> Function()? _unsubscribeRealtime;
  String? _subscribedTenantId;

  bool get isSingleTenantLocked => lockedTenantSlug.trim().isNotEmpty;
  String get normalizedLockedSlug => lockedTenantSlug.trim().toLowerCase();

  String get effectiveAppTitle {
    final configTitle = activeConfig?.appTitle.trim() ?? '';
    if (configTitle.isNotEmpty) return configTitle;
    final overrideTitle = customAppName.trim();
    if (overrideTitle.isNotEmpty) return overrideTitle;
    if (isSingleTenantLocked) return normalizedLockedSlug;
    return 'qalib-engine';
  }

  TenantBundle? get activeBundle => _activeBundle;
  Tenant? get activeTenant => _activeBundle?.tenant;
  TenantConfig? get activeConfig => _activeBundle?.config;
  List<ScreenModel> get publishedScreens =>
      _activeBundle?.screens ?? const <ScreenModel>[];
  List<Tenant> get activeTenants => _activeTenants;
  String get currentRouteKey => _currentRouteKey;

  bool get isBootstrapping => _isBootstrapping;
  bool get isSwitchingTenant => _isSwitchingTenant;
  bool get isSyncing => _isSyncing;
  bool get isOfflineFallback => _isOfflineFallback;
  bool get isRealtimeConnected => _isRealtimeConnected;
  bool get showTenantSelector =>
      !isSingleTenantLocked && (_showTenantSelector || _activeBundle == null);
  String? get errorMessage => _errorMessage;
  String? get errorDetail => _errorDetail;

  bool get isMaintenanceMode => activeConfig?.isMaintenanceMode == true;

  DynamicThemeConfig get themeConfig =>
      DynamicThemeConfig.fromJson(activeConfig?.themeJson);

  ScreenModel? get currentScreen {
    final screens = publishedScreens;
    if (screens.isEmpty) return null;

    for (final screen in screens) {
      if (screen.routeKey == _currentRouteKey) return screen;
    }

    final initial = activeConfig?.initialRoute;
    if (initial != null) {
      for (final screen in screens) {
        if (screen.routeKey == initial) return screen;
      }
    }

    return screens.first;
  }

  /// Boots the engine: loads cached data immediately, then silently checks
  /// Supabase for updates and subscribes to Realtime.
  Future<void> initialize() async {
    _isBootstrapping = true;
    _errorMessage = null;
    _errorDetail = null;
    notifyListeners();

    try {
      if (isSingleTenantLocked) {
        final slug = normalizedLockedSlug;
        final cachedBundle = await cache.loadTenantBundle(slug);
        if (cachedBundle != null) {
          _applyBundle(cachedBundle, resetRoute: true);
          _showTenantSelector = false;
          _isBootstrapping = false;
          notifyListeners();

          unawaited(refreshActiveTenant(silent: true));
          _attachRealtime(cachedBundle.tenant.id);
          return;
        }

        await selectTenantBySlug(slug, silentErrors: false);
        return;
      }

      _activeTenants = await cache.loadActiveTenants();
      final lastSlug = await cache.getLastTenantSlug();
      final initialSlug = (lastSlug != null && lastSlug.isNotEmpty)
          ? lastSlug
          : defaultTenantSlug.trim().toLowerCase();

      if (initialSlug.isNotEmpty) {
        final cachedBundle = await cache.loadTenantBundle(initialSlug);
        if (cachedBundle != null) {
          _applyBundle(cachedBundle, resetRoute: true);
          _showTenantSelector = false;
          _isBootstrapping = false;
          notifyListeners();

          // Silently check Supabase for fresh updates & start Realtime.
          unawaited(_refreshActiveTenants(silent: true));
          unawaited(refreshActiveTenant(silent: true));
          _attachRealtime(cachedBundle.tenant.id);
          return;
        }

        // No cache yet for initialSlug -> fetch directly from Supabase.
        await selectTenantBySlug(initialSlug, silentErrors: false);
      } else {
        _showTenantSelector = true;
      }

      // Surface errors on initial selector load when no cached tenants exist.
      await _refreshActiveTenants(
        silent: _activeTenants.isNotEmpty || _activeBundle != null,
      );
    } finally {
      _isBootstrapping = false;
      notifyListeners();
    }
  }

  /// Opens the tenant selector overlay/screen so the user can switch anytime.
  /// Disabled when the app is compiled in White-Label single-tenant mode.
  void openTenantSelector() {
    if (isSingleTenantLocked) return;
    _showTenantSelector = true;
    _errorMessage = null;
    _errorDetail = null;
    notifyListeners();
    unawaited(_refreshActiveTenants(silent: _activeTenants.isNotEmpty));
  }

  /// Closes the tenant selector if an active tenant is already loaded.
  void closeTenantSelector() {
    if (_activeBundle == null) return;
    _showTenantSelector = false;
    _errorMessage = null;
    _errorDetail = null;
    notifyListeners();
  }

  /// Switches to a tenant by [slug]. Loads cached data immediately if present,
  /// then validates and refreshes from Supabase.
  Future<bool> selectTenantBySlug(
    String rawSlug, {
    bool silentErrors = false,
  }) async {
    final slug = rawSlug.trim().toLowerCase();
    if (slug.isEmpty) {
      _errorMessage = 'يرجى إدخال معرّف التطبيق (slug) مثل clinic-noor';
      _errorDetail = null;
      notifyListeners();
      return false;
    }

    _errorMessage = null;
    _errorDetail = null;

    // 1. Instant offline cache hit if available.
    final cached = await cache.loadTenantBundle(slug);
    if (cached != null) {
      _applyBundle(cached, resetRoute: true);
      _showTenantSelector = false;
      notifyListeners();
      await cache.saveLastTenantSlug(slug);
      _attachRealtime(cached.tenant.id);
      unawaited(refreshActiveTenant(silent: true));
      return true;
    }

    // 2. Fetch remotely from Supabase.
    _isSwitchingTenant = true;
    notifyListeners();

    try {
      final remote = await repository.fetchTenantBundleBySlug(slug);
      if (remote == null) {
        if (!silentErrors) {
          _errorMessage = 'لم يتم العثور على تطبيق نشط بالمعرّف "$slug".';
          _errorDetail = null;
        }
        return false;
      }

      _applyBundle(remote, resetRoute: true);
      _isOfflineFallback = false;
      _showTenantSelector = false;
      await cache.saveTenantBundle(remote);
      _attachRealtime(remote.tenant.id);
      return true;
    } catch (error) {
      if (!silentErrors) {
        _errorMessage =
            'تعذر الاتصال بالخادم حالياً. تأكد من اتصال الإنترنت وإعدادات Supabase.';
        _errorDetail = formatDiagnosticError(error);
      }
      return false;
    } finally {
      _isSwitchingTenant = false;
      notifyListeners();
    }
  }

  /// Refreshes the currently active tenant config and published screens.
  Future<void> refreshActiveTenant({bool silent = false}) async {
    final current = _activeBundle;
    if (current == null) return;

    _isSyncing = true;
    if (!silent) {
      _errorMessage = null;
      _errorDetail = null;
    }
    notifyListeners();

    try {
      final fresh = await repository.fetchTenantBundleBySlug(
        current.tenant.slug,
      );
      if (fresh != null) {
        _applyBundle(fresh, resetRoute: false);
        _isOfflineFallback = false;
        await cache.saveTenantBundle(fresh);
        _attachRealtime(fresh.tenant.id);
      }
    } catch (_) {
      // Keep cached data usable seamlessly when offline.
      _isOfflineFallback = true;
    } finally {
      _isSyncing = false;
      notifyListeners();
    }
  }

  /// Refreshes the list of active tenants shown in the selector.
  Future<void> refreshActiveTenants() => _refreshActiveTenants(silent: false);

  Future<void> _refreshActiveTenants({required bool silent}) async {
    try {
      final tenants = await repository.fetchActiveTenants();
      _activeTenants = tenants;
      if (!silent) {
        _errorMessage = null;
        _errorDetail = null;
      }
      await cache.saveActiveTenants(tenants);
      notifyListeners();
    } catch (error) {
      if (!silent) {
        _errorMessage = 'تعذر تحميل قائمة التطبيقات النشطة من Supabase.';
        _errorDetail = formatDiagnosticError(error);
        notifyListeners();
      }
    }
  }

  /// Returns a concise, actionable diagnostic tag for runtime exceptions so
  /// network, DNS, SSL, or PostgREST permission errors are never hidden.
  static String formatDiagnosticError(Object error) {
    if (error is PostgrestException) {
      final code = (error.code != null && error.code!.isNotEmpty)
          ? ' [${error.code}]'
          : '';
      return 'PostgrestException$code: ${error.message}';
    }
    if (error is SocketException) {
      final osMsg = error.osError?.message ?? '';
      final suffix = osMsg.isNotEmpty ? ' ($osMsg)' : '';
      return 'SocketException: ${error.message}$suffix';
    }
    if (error is TimeoutException) {
      return 'TimeoutException: انتهت مهلة الاتصال بالخادم';
    }
    if (error is HandshakeException) {
      return 'HandshakeException: ${error.message}';
    }
    return '${error.runtimeType}: $error';
  }

  /// Navigates to a route inside the active tenant.
  void navigateToRoute(String routeKey) {
    final normalized = routeKey.trim().toLowerCase();
    if (normalized.isEmpty) return;
    _currentRouteKey = normalized;
    notifyListeners();
  }

  /// Submits a `dynamic_form` payload to `public.screen_submissions`.
  Future<void> submitFormForCurrentScreen(
    String formId,
    Map<String, dynamic> payload,
  ) async {
    final tenant = activeTenant;
    final screen = currentScreen;
    if (tenant == null || screen == null) {
      throw StateError('لا توجد شاشة نشطة لإرسال النموذج.');
    }

    await repository.submitScreenForm(
      tenantId: tenant.id,
      screenId: screen.id,
      payload: payload,
    );
  }

  void _applyBundle(TenantBundle bundle, {required bool resetRoute}) {
    _activeBundle = bundle;
    if (resetRoute) {
      _currentRouteKey = bundle.config.initialRoute;
    } else {
      final hasRoute =
          bundle.screens.any((s) => s.routeKey == _currentRouteKey);
      if (!hasRoute) {
        _currentRouteKey = bundle.config.initialRoute;
      }
    }
  }

  void _attachRealtime(String tenantId) {
    if (_subscribedTenantId == tenantId && _unsubscribeRealtime != null) {
      return;
    }

    unawaited(_detachRealtime());
    _subscribedTenantId = tenantId;

    try {
      _unsubscribeRealtime = repository.subscribeToTenant(
        tenantId: tenantId,
        callbacks: TenantRealtimeCallbacks(
          onConfigUpdated: _handleRealtimeConfig,
          onScreenUpserted: _handleRealtimeScreenUpsert,
          onScreenRemoved: _handleRealtimeScreenDelete,
        ),
      );
      _isRealtimeConnected = true;
    } catch (_) {
      _isRealtimeConnected = false;
    }
  }

  void _handleRealtimeConfig(TenantConfig updatedConfig) {
    final bundle = _activeBundle;
    if (bundle == null || updatedConfig.tenantId != bundle.tenant.id) return;

    final updatedBundle = TenantBundle(
      tenant: bundle.tenant,
      config: updatedConfig,
      screens: bundle.screens,
    );
    _applyBundle(updatedBundle, resetRoute: false);
    _isOfflineFallback = false;
    unawaited(cache.saveTenantBundle(updatedBundle));
    notifyListeners();
  }

  void _handleRealtimeScreenUpsert(ScreenModel updatedScreen) {
    final bundle = _activeBundle;
    if (bundle == null || updatedScreen.tenantId != bundle.tenant.id) return;

    final nextScreens = List<ScreenModel>.from(bundle.screens);
    final idx = nextScreens.indexWhere((s) => s.id == updatedScreen.id);
    if (idx >= 0) {
      nextScreens[idx] = updatedScreen;
    } else {
      nextScreens.add(updatedScreen);
    }

    final updatedBundle = TenantBundle(
      tenant: bundle.tenant,
      config: bundle.config,
      screens: nextScreens,
    );
    _applyBundle(updatedBundle, resetRoute: false);
    _isOfflineFallback = false;
    unawaited(cache.saveTenantBundle(updatedBundle));
    notifyListeners();
  }

  void _handleRealtimeScreenDelete(String screenId) {
    final bundle = _activeBundle;
    if (bundle == null) return;

    final nextScreens =
        bundle.screens.where((s) => s.id != screenId).toList(growable: false);

    final updatedBundle = TenantBundle(
      tenant: bundle.tenant,
      config: bundle.config,
      screens: nextScreens,
    );
    _applyBundle(updatedBundle, resetRoute: false);
    unawaited(cache.saveTenantBundle(updatedBundle));
    notifyListeners();
  }

  Future<void> _detachRealtime() async {
    final unsub = _unsubscribeRealtime;
    _unsubscribeRealtime = null;
    _subscribedTenantId = null;
    _isRealtimeConnected = false;
    if (unsub != null) {
      try {
        await unsub();
      } catch (_) {}
    }
  }

  @override
  void dispose() {
    unawaited(_detachRealtime());
    super.dispose();
  }
}
