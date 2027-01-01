/// Build-time White-Label single-tenant lock (`--dart-define=TENANT_SLUG=...`).
const String lockedTenantSlug = String.fromEnvironment('TENANT_SLUG');

/// Build-time White-Label custom app name (`--dart-define=APP_NAME=...`).
const String customAppName = String.fromEnvironment('APP_NAME');

/// Runtime environment configuration passed via `--dart-define`.
///
/// Example:
/// ```bash
/// flutter run \
///   --dart-define=SUPABASE_URL=https://your-project.supabase.co \
///   --dart-define=SUPABASE_ANON_KEY=your-anon-key \
///   --dart-define=TENANT_SLUG=clinic-noor \
///   --dart-define=APP_NAME="عيادة النور"
/// ```
class Env {
  static const String _rawSupabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: '',
  );

  static const String _rawSupabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: '',
  );

  static const String _rawDefaultTenantSlug = String.fromEnvironment(
    'DEFAULT_TENANT_SLUG',
    defaultValue: '',
  );

  /// Trimmed Supabase URL with any accidental surrounding quotes or trailing slash removed.
  static String get supabaseUrl => _cleanValue(_rawSupabaseUrl).replaceAll(
        RegExp(r'/+$'),
        '',
      );

  /// Trimmed Supabase public anon key with any accidental surrounding quotes removed.
  static String get supabaseAnonKey => _cleanValue(_rawSupabaseAnonKey);

  static String get defaultTenantSlug => _cleanValue(_rawDefaultTenantSlug);

  /// Cleaned White-Label tenant slug when built for a single dedicated client.
  static String get lockedTenant => _cleanValue(lockedTenantSlug).toLowerCase();

  /// Whether this binary is locked to a single White-Label tenant.
  static bool get isSingleTenantLocked => lockedTenant.isNotEmpty;

  /// Cleaned White-Label app name override (if provided via `--dart-define=APP_NAME`).
  static String get appName => _cleanValue(customAppName);

  static String _cleanValue(String raw) {
    var value = raw.trim();
    if (value.length >= 2 &&
        ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'")))) {
      value = value.substring(1, value.length - 1).trim();
    }
    return value;
  }

  static bool get hasValidSupabaseUrl {
    final trimmed = supabaseUrl;
    if (trimmed.isEmpty) return false;
    final uri = Uri.tryParse(trimmed);
    return uri != null &&
        (uri.scheme == 'https' || uri.scheme == 'http') &&
        uri.host.isNotEmpty;
  }

  static bool get hasAnonKey => supabaseAnonKey.isNotEmpty;

  static bool get isConfigured => hasValidSupabaseUrl && hasAnonKey;

  static List<String> get configurationErrors {
    final errors = <String>[];
    if (supabaseUrl.isEmpty) {
      errors.add('SUPABASE_URL غير مُعرّف (مطلوب عبر --dart-define)');
    } else if (!hasValidSupabaseUrl) {
      errors.add('SUPABASE_URL غير صالح — يجب أن يبدأ بـ https://');
    }
    if (!hasAnonKey) {
      errors.add('SUPABASE_ANON_KEY غير مُعرّف (مطلوب عبر --dart-define)');
    }
    return errors;
  }
}
