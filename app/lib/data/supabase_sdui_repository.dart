import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/tenant_models.dart';

/// Callback bundle for Realtime changes on an active tenant.
class TenantRealtimeCallbacks {
  const TenantRealtimeCallbacks({
    required this.onConfigUpdated,
    required this.onScreenUpserted,
    required this.onScreenRemoved,
  });

  final void Function(TenantConfig config) onConfigUpdated;
  final void Function(ScreenModel screen) onScreenUpserted;
  final void Function(String screenId) onScreenRemoved;
}

/// Abstract repository interface to simplify testing and decouple Supabase SDK.
abstract class SduiRepository {
  Future<List<Tenant>> fetchActiveTenants();
  Future<TenantBundle?> fetchTenantBundleBySlug(String slug);
  Future<void> submitScreenForm({
    required String tenantId,
    required String screenId,
    required Map<String, dynamic> payload,
  });

  /// Subscribes to Realtime changes on `tenant_configs` and `screens` for
  /// [tenantId] and returns an async unsubscribe handle.
  Future<void> Function() subscribeToTenant({
    required String tenantId,
    required TenantRealtimeCallbacks callbacks,
  });
}

/// Supabase-backed implementation of [SduiRepository].
class SupabaseSduiRepository implements SduiRepository {
  SupabaseSduiRepository(this._client);

  final SupabaseClient _client;

  @override
  Future<List<Tenant>> fetchActiveTenants() async {
    final rows = await _client
        .from('tenants')
        .select('id, slug, name, status, created_at')
        .eq('status', 'active')
        .order('created_at', ascending: true);

    return (rows as List<dynamic>)
        .whereType<Map>()
        .map((e) => Tenant.fromJson(Map<String, dynamic>.from(e)))
        .toList(growable: false);
  }

  @override
  Future<TenantBundle?> fetchTenantBundleBySlug(String slug) async {
    final normalized = slug.trim().toLowerCase();
    if (normalized.isEmpty) return null;

    final tenantRow = await _client
        .from('tenants')
        .select('id, slug, name, status, created_at')
        .eq('slug', normalized)
        .eq('status', 'active')
        .maybeSingle();

    if (tenantRow == null) return null;

    final tenant = Tenant.fromJson(Map<String, dynamic>.from(tenantRow));

    final results = await Future.wait<dynamic>(<Future<dynamic>>[
      _client
          .from('tenant_configs')
          .select(
            'tenant_id, app_title, logo_url, theme_json, navigation_json, '
            'feature_flags, version, updated_at',
          )
          .eq('tenant_id', tenant.id)
          .maybeSingle(),
      _client
          .from('screens')
          .select(
            'id, tenant_id, route_key, title, published_json, '
            'is_published, version, updated_at',
          )
          .eq('tenant_id', tenant.id)
          .eq('is_published', true)
          .order('route_key', ascending: true),
    ]);

    final configRow = results[0] as Map<String, dynamic>?;
    final screenRows = results[1] as List<dynamic>;

    final config = configRow != null
        ? TenantConfig.fromJson(Map<String, dynamic>.from(configRow))
        : TenantConfig(
            tenantId: tenant.id,
            appTitle: tenant.name,
            themeJson: const <String, dynamic>{},
            navigationJson: const <String, dynamic>{},
            featureFlags: const <String, dynamic>{},
          );

    final screens = screenRows
        .whereType<Map>()
        .map((e) => ScreenModel.fromJson(Map<String, dynamic>.from(e)))
        .toList(growable: false);

    return TenantBundle(
      tenant: tenant,
      config: config,
      screens: screens,
    );
  }

  @override
  Future<void> submitScreenForm({
    required String tenantId,
    required String screenId,
    required Map<String, dynamic> payload,
  }) async {
    await _client.from('screen_submissions').insert(<String, dynamic>{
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
    final channelName =
        'qalib_tenant_${tenantId}_${DateTime.now().microsecondsSinceEpoch}';
    final channel = _client.channel(channelName);

    channel
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'tenant_configs',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'tenant_id',
            value: tenantId,
          ),
          callback: (payload) {
            if (payload.newRecord.isNotEmpty) {
              callbacks.onConfigUpdated(
                TenantConfig.fromJson(
                  Map<String, dynamic>.from(payload.newRecord),
                ),
              );
            }
          },
        )
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'screens',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'tenant_id',
            value: tenantId,
          ),
          callback: (payload) {
            if (payload.eventType == PostgresChangeEvent.delete) {
              final deletedId = payload.oldRecord['id']?.toString();
              if (deletedId != null && deletedId.isNotEmpty) {
                callbacks.onScreenRemoved(deletedId);
              }
              return;
            }

            if (payload.newRecord.isNotEmpty) {
              final screen = ScreenModel.fromJson(
                Map<String, dynamic>.from(payload.newRecord),
              );
              if (screen.isPublished) {
                callbacks.onScreenUpserted(screen);
              } else if (screen.id.isNotEmpty) {
                callbacks.onScreenRemoved(screen.id);
              }
            }
          },
        )
        .subscribe();

    return () async {
      await _client.removeChannel(channel);
    };
  }
}
