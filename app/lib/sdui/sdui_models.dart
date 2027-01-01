import 'package:flutter/foundation.dart';

/// Supported action kinds parsed from SDUI JSON.
enum SduiActionType {
  navigate,
  tel,
  whatsapp,
  externalUrl,
  invalid,
}

/// Represents a parsed and validated SDUI action.
///
/// Accepts both shorthand strings:
/// - `"navigate:/booking"` or `"navigate:booking"`
/// - `"tel:+967771234567"`
/// - `"whatsapp:+967771234567"`
/// - `"https://example.com"`
///
/// And structured maps:
/// - `{"type": "navigate", "target": "booking"}`
/// - `{"type": "tel", "target": "+967771234567"}`
/// - `{"type": "whatsapp", "target": "+967771234567"}`
/// - `{"type": "url", "url": "https://example.com"}`
@immutable
class SduiAction {
  const SduiAction({
    required this.type,
    required this.value,
    this.raw,
    this.errorReason,
  });

  final SduiActionType type;
  final String value;
  final Object? raw;
  final String? errorReason;

  bool get isValid => type != SduiActionType.invalid && value.isNotEmpty;

  static final RegExp _routeKeyPattern = RegExp(r'^[a-z0-9]+(?:[-_][a-z0-9]+)*$');
  static final RegExp _phonePattern = RegExp(r'^[0-9+\-\s()]{3,25}$');

  static SduiAction? parse(dynamic raw) {
    if (raw == null) return null;

    if (raw is String) {
      return _parseStringAction(raw);
    }

    if (raw is Map) {
      final map = Map<String, dynamic>.from(raw);
      final typeStr = (map['type'] ?? map['action_type'] ?? '').toString().trim().toLowerCase();
      final target = (map['target'] ?? map['route'] ?? map['url'] ?? map['phone'] ?? '')
          .toString()
          .trim();

      if (typeStr == 'navigate' || typeStr == 'route') {
        return _validateNavigate(target, raw: raw);
      }
      if (typeStr == 'tel' || typeStr == 'phone' || typeStr == 'call') {
        return _validateTel(target, raw: raw);
      }
      if (typeStr == 'whatsapp' || typeStr == 'wa') {
        return _validateWhatsApp(target, raw: raw);
      }
      if (typeStr == 'url' || typeStr == 'https' || typeStr == 'external_url' || typeStr == 'link' || typeStr == 'map') {
        return _validateHttpsUrl(target, raw: raw);
      }
      if (target.isNotEmpty) {
        return _parseStringAction(target, originalRaw: raw);
      }
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'نوع الإجراء غير مدعوم',
      );
    }

    return SduiAction(
      type: SduiActionType.invalid,
      value: '',
      raw: raw,
      errorReason: 'صيغة الإجراء غير صالحة',
    );
  }

  static SduiAction _parseStringAction(String input, {Object? originalRaw}) {
    final trimmed = input.trim();
    final raw = originalRaw ?? input;

    if (trimmed.isEmpty) {
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'إجراء فارغ',
      );
    }

    final lower = trimmed.toLowerCase();

    if (lower.startsWith('navigate:')) {
      final routePart = trimmed.substring('navigate:'.length).trim();
      return _validateNavigate(routePart, raw: raw);
    }

    if (lower.startsWith('tel:')) {
      final phonePart = trimmed.substring('tel:'.length).trim();
      return _validateTel(phonePart, raw: raw);
    }

    if (lower.startsWith('whatsapp:')) {
      final phonePart = trimmed.substring('whatsapp:'.length).trim();
      return _validateWhatsApp(phonePart, raw: raw);
    }

    if (lower.startsWith('https://')) {
      return _validateHttpsUrl(trimmed, raw: raw);
    }

    return SduiAction(
      type: SduiActionType.invalid,
      value: '',
      raw: raw,
      errorReason: 'يُسمح فقط بروابط https:// أو whatsapp: أو tel: أو navigate:',
    );
  }

  static SduiAction _validateNavigate(String rawRoute, {Object? raw}) {
    var route = rawRoute.trim();
    while (route.startsWith('/')) {
      route = route.substring(1);
    }
    route = route.toLowerCase();
    if (!_routeKeyPattern.hasMatch(route)) {
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'مسار الشاشة غير صالح: $rawRoute',
      );
    }
    return SduiAction(
      type: SduiActionType.navigate,
      value: route,
      raw: raw,
    );
  }

  static SduiAction _validateTel(String rawPhone, {Object? raw}) {
    final cleaned = rawPhone.replaceFirst(RegExp(r'^tel:', caseSensitive: false), '').trim();
    if (!_phonePattern.hasMatch(cleaned)) {
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'رقم الهاتف غير صالح',
      );
    }
    final digitsOnly = cleaned.replaceAll(RegExp(r'[^0-9]'), '');
    if (digitsOnly.length < 3) {
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'رقم الهاتف قصير جداً',
      );
    }
    return SduiAction(
      type: SduiActionType.tel,
      value: cleaned,
      raw: raw,
    );
  }

  static SduiAction _validateWhatsApp(String rawPhone, {Object? raw}) {
    final cleaned =
        rawPhone.replaceFirst(RegExp(r'^whatsapp:', caseSensitive: false), '').trim();
    if (!_phonePattern.hasMatch(cleaned)) {
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'رقم واتساب غير صالح',
      );
    }
    final digitsOnly = cleaned.replaceAll(RegExp(r'[^0-9]'), '');
    if (digitsOnly.length < 6) {
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'رقم واتساب قصير جداً',
      );
    }
    return SduiAction(
      type: SduiActionType.whatsapp,
      value: digitsOnly,
      raw: raw,
    );
  }

  static SduiAction _validateHttpsUrl(String rawUrl, {Object? raw}) {
    final trimmed = rawUrl.trim();
    if (trimmed.contains(RegExp(r'\s'))) {
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'الرابط يحتوي على مسافات غير صالحة',
      );
    }

    final uri = Uri.tryParse(trimmed);
    if (uri == null ||
        uri.scheme.toLowerCase() != 'https' ||
        uri.host.isEmpty ||
        uri.userInfo.isNotEmpty ||
        (!uri.host.contains('.') && uri.host != 'localhost')) {
      return SduiAction(
        type: SduiActionType.invalid,
        value: '',
        raw: raw,
        errorReason: 'الرابط غير آمن أو غير صالح (يجب أن يكون https://)',
      );
    }

    return SduiAction(
      type: SduiActionType.externalUrl,
      value: uri.toString(),
      raw: raw,
    );
  }
}

/// Top-level parsed payload from `screens.published_json`.
@immutable
class SduiScreenPayload {
  const SduiScreenPayload({
    required this.blocks,
    this.screenPadding = 16.0,
  });

  final List<SduiBlock> blocks;
  final double screenPadding;

  factory SduiScreenPayload.fromJson(Map<String, dynamic>? json) {
    if (json == null || json.isEmpty) {
      return const SduiScreenPayload(blocks: <SduiBlock>[]);
    }

    final rawPadding = json['screen_padding'] ?? json['padding'];
    final padding = rawPadding is num
        ? rawPadding.toDouble().clamp(0.0, 48.0)
        : 16.0;

    final rawBlocks = json['blocks'];
    final blocks = <SduiBlock>[];

    if (rawBlocks is List) {
      for (var i = 0; i < rawBlocks.length; i++) {
        final item = rawBlocks[i];
        if (item is Map) {
          blocks.add(
            SduiBlock.fromJson(
              Map<String, dynamic>.from(item),
              fallbackId: 'block_$i',
            ),
          );
        }
      }
    }

    return SduiScreenPayload(
      blocks: List<SduiBlock>.unmodifiable(blocks),
      screenPadding: padding,
    );
  }
}

/// Represents an individual SDUI block item.
@immutable
class SduiBlock {
  const SduiBlock({
    required this.id,
    required this.type,
    required this.props,
  });

  final String id;
  final String type;
  final Map<String, dynamic> props;

  factory SduiBlock.fromJson(
    Map<String, dynamic> json, {
    String fallbackId = 'block',
  }) {
    final id = (json['id']?.toString().trim().isNotEmpty ?? false)
        ? json['id'].toString().trim()
        : fallbackId;
    final type = (json['type'] ?? 'unknown').toString().trim().toLowerCase();

    final rawProps = json['props'];
    final Map<String, dynamic> props;
    if (rawProps is Map) {
      props = Map<String, dynamic>.from(rawProps);
    } else {
      // Allow flat block schemas where properties live alongside `type`/`id`.
      props = Map<String, dynamic>.from(json)
        ..remove('id')
        ..remove('type');
    }

    return SduiBlock(
      id: id,
      type: type.isEmpty ? 'unknown' : type,
      props: Map<String, dynamic>.unmodifiable(props),
    );
  }

  String stringProp(String key, {String fallback = ''}) {
    final v = props[key];
    if (v == null) return fallback;
    return v.toString();
  }

  bool boolProp(String key, {bool fallback = false}) {
    final v = props[key];
    if (v is bool) return v;
    if (v is String) return v.toLowerCase() == 'true';
    return fallback;
  }

  double doubleProp(String key, {required double fallback}) {
    final v = props[key];
    if (v is num) return v.toDouble();
    if (v is String) return double.tryParse(v) ?? fallback;
    return fallback;
  }

  int intProp(String key, {required int fallback}) {
    final v = props[key];
    if (v is int) return v;
    if (v is num) return v.toInt();
    if (v is String) return int.tryParse(v) ?? fallback;
    return fallback;
  }

  List<Map<String, dynamic>> mapListProp(String key) {
    final v = props[key];
    if (v is! List) return const <Map<String, dynamic>>[];
    return v
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList(growable: false);
  }
}

/// Option item inside a `select` field of `dynamic_form`.
@immutable
class SduiFieldOption {
  const SduiFieldOption({
    required this.value,
    required this.label,
  });

  final String value;
  final String label;

  factory SduiFieldOption.fromDynamic(dynamic raw) {
    if (raw is Map) {
      final map = Map<String, dynamic>.from(raw);
      final value = (map['value'] ?? map['label'] ?? '').toString();
      final label = (map['label'] ?? map['value'] ?? '').toString();
      return SduiFieldOption(value: value, label: label);
    }
    final str = raw.toString();
    return SduiFieldOption(value: str, label: str);
  }
}

/// Field definition inside a `dynamic_form` block.
@immutable
class SduiFormField {
  const SduiFormField({
    required this.name,
    required this.label,
    required this.type,
    this.placeholder = '',
    this.required = false,
    this.options = const <SduiFieldOption>[],
  });

  final String name;
  final String label;
  final String type;
  final String placeholder;
  final bool required;
  final List<SduiFieldOption> options;

  factory SduiFormField.fromJson(Map<String, dynamic> json, {int index = 0}) {
    final rawOptions = json['options'];
    final options = rawOptions is List
        ? rawOptions
            .map(SduiFieldOption.fromDynamic)
            .where((o) => o.value.isNotEmpty)
            .toList(growable: false)
        : const <SduiFieldOption>[];

    final name = (json['name']?.toString().trim().isNotEmpty ?? false)
        ? json['name'].toString().trim()
        : 'field_$index';

    return SduiFormField(
      name: name,
      label: (json['label'] ?? name).toString(),
      type: (json['type'] ?? 'text').toString().trim().toLowerCase(),
      placeholder: (json['placeholder'] ?? '').toString(),
      required: json['required'] == true,
      options: options,
    );
  }
}
