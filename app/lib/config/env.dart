/// Runtime environment configuration passed via `--dart-define`.
///
/// Example:
/// ```bash
/// flutter run \
///   --dart-define=SUPABASE_URL=https://your-project.supabase.co \
///   --dart-define=SUPABASE_ANON_KEY=your-anon-key \
///   --dart-define=DEFAULT_TENANT_SLUG=clinic-noor
/// ```
class Env {
  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: '',
  );

  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: '',
  );

  static const String defaultTenantSlug = String.fromEnvironment(
    'DEFAULT_TENANT_SLUG',
    defaultValue: '',
  );

  static bool get hasValidSupabaseUrl {
    final trimmed = supabaseUrl.trim();
    if (trimmed.isEmpty) return false;
    final uri = Uri.tryParse(trimmed);
    return uri != null &&
        (uri.scheme == 'https' || uri.scheme == 'http') &&
        uri.host.isNotEmpty;
  }

  static bool get hasAnonKey => supabaseAnonKey.trim().isNotEmpty;

  static bool get isConfigured => hasValidSupabaseUrl && hasAnonKey;

  static List<String> get configurationErrors {
    final errors = <String>[];
    if (supabaseUrl.trim().isEmpty) {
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
