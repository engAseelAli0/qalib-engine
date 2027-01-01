import 'package:flutter/foundation.dart';

/// Represents a row from `public.tenants`.
@immutable
class Tenant {
  const Tenant({
    required this.id,
    required this.slug,
    required this.name,
    required this.status,
    this.createdAt,
  });

  final String id;
  final String slug;
  final String name;
  final String status;
  final DateTime? createdAt;

  bool get isActive => status == 'active';

  factory Tenant.fromJson(Map<String, dynamic> json) {
    return Tenant(
      id: (json['id'] ?? '').toString(),
      slug: (json['slug'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      status: (json['status'] ?? 'active').toString(),
      createdAt: json['created_at'] != null
          ? DateTime.tryParse(json['created_at'].toString())
          : null,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'slug': slug,
        'name': name,
        'status': status,
        if (createdAt != null) 'created_at': createdAt!.toIso8601String(),
      };
}

/// Represents a bottom navigation tab in `tenant_configs.navigation_json`.
@immutable
class TenantNavTab {
  const TenantNavTab({
    required this.routeKey,
    required this.label,
    required this.icon,
  });

  final String routeKey;
  final String label;
  final String icon;

  factory TenantNavTab.fromJson(Map<String, dynamic> json) {
    return TenantNavTab(
      routeKey: (json['route_key'] ?? json['routeKey'] ?? 'home').toString(),
      label: (json['label'] ?? '').toString(),
      icon: (json['icon'] ?? 'circle').toString(),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'route_key': routeKey,
        'label': label,
        'icon': icon,
      };
}

/// Represents a row from `public.tenant_configs`.
@immutable
class TenantConfig {
  const TenantConfig({
    required this.tenantId,
    required this.appTitle,
    this.logoUrl,
    required this.themeJson,
    required this.navigationJson,
    required this.featureFlags,
    this.version = 1,
    this.updatedAt,
  });

  final String tenantId;
  final String appTitle;
  final String? logoUrl;
  final Map<String, dynamic> themeJson;
  final Map<String, dynamic> navigationJson;
  final Map<String, dynamic> featureFlags;
  final int version;
  final DateTime? updatedAt;

  bool get isMaintenanceMode => featureFlags['maintenance_mode'] == true;

  String? get maintenanceMessage {
    final msg = featureFlags['maintenance_message'];
    if (msg is String && msg.trim().isNotEmpty) return msg.trim();
    return null;
  }

  String get initialRoute {
    final raw = navigationJson['initial_route'] ?? navigationJson['initialRoute'];
    if (raw is String && raw.trim().isNotEmpty) return raw.trim();
    if (tabs.isNotEmpty) return tabs.first.routeKey;
    return 'home';
  }

  List<TenantNavTab> get tabs {
    final rawTabs = navigationJson['tabs'];
    if (rawTabs is! List) return const <TenantNavTab>[];
    return rawTabs
        .whereType<Map>()
        .map((e) => TenantNavTab.fromJson(Map<String, dynamic>.from(e)))
        .where((t) => t.routeKey.isNotEmpty)
        .toList(growable: false);
  }

  factory TenantConfig.fromJson(Map<String, dynamic> json) {
    return TenantConfig(
      tenantId: (json['tenant_id'] ?? '').toString(),
      appTitle: (json['app_title'] ?? 'قالب').toString(),
      logoUrl: json['logo_url']?.toString(),
      themeJson: _asMap(json['theme_json']),
      navigationJson: _asMap(json['navigation_json']),
      featureFlags: _asMap(json['feature_flags']),
      version: _asInt(json['version'], fallback: 1),
      updatedAt: json['updated_at'] != null
          ? DateTime.tryParse(json['updated_at'].toString())
          : null,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'tenant_id': tenantId,
        'app_title': appTitle,
        'logo_url': logoUrl,
        'theme_json': themeJson,
        'navigation_json': navigationJson,
        'feature_flags': featureFlags,
        'version': version,
        if (updatedAt != null) 'updated_at': updatedAt!.toIso8601String(),
      };
}

/// Represents a published row from `public.screens`.
@immutable
class ScreenModel {
  const ScreenModel({
    required this.id,
    required this.tenantId,
    required this.routeKey,
    required this.title,
    required this.publishedJson,
    required this.isPublished,
    this.version = 1,
    this.updatedAt,
  });

  final String id;
  final String tenantId;
  final String routeKey;
  final String title;
  final Map<String, dynamic> publishedJson;
  final bool isPublished;
  final int version;
  final DateTime? updatedAt;

  factory ScreenModel.fromJson(Map<String, dynamic> json) {
    return ScreenModel(
      id: (json['id'] ?? '').toString(),
      tenantId: (json['tenant_id'] ?? '').toString(),
      routeKey: (json['route_key'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      publishedJson: _asMap(json['published_json']),
      isPublished: json['is_published'] == true,
      version: _asInt(json['version'], fallback: 1),
      updatedAt: json['updated_at'] != null
          ? DateTime.tryParse(json['updated_at'].toString())
          : null,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'tenant_id': tenantId,
        'route_key': routeKey,
        'title': title,
        'published_json': publishedJson,
        'is_published': isPublished,
        'version': version,
        if (updatedAt != null) 'updated_at': updatedAt!.toIso8601String(),
      };
}

/// Combined tenant bundle stored in cache or fetched remotely.
@immutable
class TenantBundle {
  const TenantBundle({
    required this.tenant,
    required this.config,
    required this.screens,
  });

  final Tenant tenant;
  final TenantConfig config;
  final List<ScreenModel> screens;

  Map<String, dynamic> toJson() => <String, dynamic>{
        'tenant': tenant.toJson(),
        'config': config.toJson(),
        'screens': screens.map((s) => s.toJson()).toList(growable: false),
      };

  factory TenantBundle.fromJson(Map<String, dynamic> json) {
    final rawScreens = json['screens'];
    final screens = rawScreens is List
        ? rawScreens
            .whereType<Map>()
            .map((e) => ScreenModel.fromJson(Map<String, dynamic>.from(e)))
            .toList(growable: false)
        : const <ScreenModel>[];

    return TenantBundle(
      tenant: Tenant.fromJson(_asMap(json['tenant'])),
      config: TenantConfig.fromJson(_asMap(json['config'])),
      screens: screens,
    );
  }
}

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const <String, dynamic>{};
}

int _asInt(dynamic value, {required int fallback}) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? fallback;
  return fallback;
}
