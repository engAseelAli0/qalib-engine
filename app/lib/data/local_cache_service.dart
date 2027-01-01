import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../models/tenant_models.dart';

/// Offline cache backed by `shared_preferences`.
///
/// Stores:
/// - The last selected tenant slug
/// - Each tenant's `TenantBundle` (tenant metadata, `tenant_config`, and
///   published `screens`) keyed by tenant slug so switching back is instant.
class LocalCacheService {
  static const String _lastSlugKey = 'qalib_last_tenant_slug';
  static const String _bundlePrefix = 'qalib_tenant_bundle_v1_';
  static const String _activeTenantsKey = 'qalib_active_tenants_v1';

  Future<String?> getLastTenantSlug() async {
    final prefs = await SharedPreferences.getInstance();
    final slug = prefs.getString(_lastSlugKey)?.trim();
    return (slug != null && slug.isNotEmpty) ? slug : null;
  }

  Future<void> saveLastTenantSlug(String slug) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_lastSlugKey, slug.trim().toLowerCase());
  }

  Future<TenantBundle?> loadTenantBundle(String slug) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString('$_bundlePrefix${slug.trim().toLowerCase()}');
      if (raw == null || raw.isEmpty) return null;
      final decoded = jsonDecode(raw);
      if (decoded is! Map) return null;
      final bundle = TenantBundle.fromJson(Map<String, dynamic>.from(decoded));
      if (bundle.tenant.id.isEmpty || bundle.tenant.slug.isEmpty) return null;
      return bundle;
    } catch (_) {
      return null;
    }
  }

  Future<void> saveTenantBundle(TenantBundle bundle) async {
    final prefs = await SharedPreferences.getInstance();
    final slug = bundle.tenant.slug.trim().toLowerCase();
    await prefs.setString('$_bundlePrefix$slug', jsonEncode(bundle.toJson()));
    await prefs.setString(_lastSlugKey, slug);
  }

  Future<List<Tenant>> loadActiveTenants() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_activeTenantsKey);
      if (raw == null || raw.isEmpty) return const <Tenant>[];
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const <Tenant>[];
      return decoded
          .whereType<Map>()
          .map((e) => Tenant.fromJson(Map<String, dynamic>.from(e)))
          .where((t) => t.slug.isNotEmpty)
          .toList(growable: false);
    } catch (_) {
      return const <Tenant>[];
    }
  }

  Future<void> saveActiveTenants(List<Tenant> tenants) async {
    final prefs = await SharedPreferences.getInstance();
    final payload = tenants.map((t) => t.toJson()).toList(growable: false);
    await prefs.setString(_activeTenantsKey, jsonEncode(payload));
  }
}
