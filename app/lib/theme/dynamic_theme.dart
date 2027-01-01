import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

/// Typography helpers using `IBM Plex Sans Arabic` for UI prose and
/// `JetBrains Mono` exclusively for technical slugs, route keys, and versions.
class QalibTypography {
  static TextStyle arabic({
    double fontSize = 14,
    FontWeight fontWeight = FontWeight.w400,
    Color? color,
    double? height,
    double? letterSpacing,
    List<FontFeature>? fontFeatures,
  }) {
    final base = TextStyle(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      height: height,
      letterSpacing: letterSpacing,
      fontFeatures: fontFeatures,
    );
    try {
      return GoogleFonts.ibmPlexSansArabic(textStyle: base);
    } catch (_) {
      return base;
    }
  }

  static TextStyle mono({
    double fontSize = 12,
    FontWeight fontWeight = FontWeight.w500,
    Color? color,
    double? height,
  }) {
    final base = TextStyle(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      height: height,
      fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
    );
    try {
      return GoogleFonts.jetBrainsMono(textStyle: base);
    } catch (_) {
      return base.copyWith(fontFamily: 'monospace');
    }
  }
}

/// Parsed design tokens derived from `tenant_configs.theme_json`.
///
/// Anchored to a calm, neutral-first palette (`#FAFAFA` background, `#FFFFFF`
/// surfaces, `#E4E4E7` hairline borders, `#09090B` primary ink, `#71717A` muted
/// ink) while using the tenant's `primary` color with restraint.
@immutable
class DynamicThemeConfig {
  const DynamicThemeConfig({
    required this.primary,
    required this.secondary,
    required this.accent,
    required this.background,
    required this.surface,
    required this.border,
    required this.textPrimary,
    required this.textSecondary,
    required this.error,
    required this.success,
    required this.radius,
    required this.textDirection,
    required this.locale,
    this.fontFamily,
  });

  final Color primary;
  final Color secondary;
  final Color accent;
  final Color background;
  final Color surface;
  final Color border;
  final Color textPrimary;
  final Color textSecondary;
  final Color error;
  final Color success;
  final double radius;
  final TextDirection textDirection;
  final Locale locale;
  final String? fontFamily;

  static const DynamicThemeConfig fallback = DynamicThemeConfig(
    primary: Color(0xFF0F766E),
    secondary: Color(0xFF14B8A6),
    accent: Color(0xFFD97706),
    background: Color(0xFFFAFAFA),
    surface: Color(0xFFFFFFFF),
    border: Color(0xFFE4E4E7),
    textPrimary: Color(0xFF09090B),
    textSecondary: Color(0xFF71717A),
    error: Color(0xFFDC2626),
    success: Color(0xFF0F766E),
    radius: 10,
    textDirection: TextDirection.rtl,
    locale: Locale('ar'),
  );

  factory DynamicThemeConfig.fromJson(Map<String, dynamic>? json) {
    if (json == null || json.isEmpty) return fallback;

    final rawColors = json['colors'];
    final colors = rawColors is Map
        ? Map<String, dynamic>.from(rawColors)
        : const <String, dynamic>{};

    Color pickColor(String key, Color defaultValue) {
      final value = colors[key] ?? json[key];
      return parseHexColor(value?.toString()) ?? defaultValue;
    }

    final rawRadius = json['border_radius'] ?? json['radius'];
    final parsedRadius = rawRadius is num
        ? rawRadius.toDouble().clamp(0.0, 32.0)
        : (rawRadius is String
            ? (double.tryParse(rawRadius)?.clamp(0.0, 32.0) ?? fallback.radius)
            : fallback.radius);

    final rawLocale = (json['locale'] ?? 'ar').toString().trim().toLowerCase();
    final localeCode =
        rawLocale.isEmpty ? 'ar' : rawLocale.split(RegExp('[-_]')).first;

    final rawDirection =
        (json['direction'] ?? '').toString().trim().toLowerCase();
    final direction = switch (rawDirection) {
      'ltr' => TextDirection.ltr,
      'rtl' => TextDirection.rtl,
      _ => localeCode == 'en' ? TextDirection.ltr : TextDirection.rtl,
    };

    final rawFont = json['font_family']?.toString().trim();

    return DynamicThemeConfig(
      primary: pickColor('primary', fallback.primary),
      secondary: pickColor('secondary', fallback.secondary),
      accent: pickColor('accent', fallback.accent),
      background: pickColor('background', fallback.background),
      surface: pickColor('surface', fallback.surface),
      border: pickColor('border', fallback.border),
      textPrimary: pickColor('text_primary', fallback.textPrimary),
      textSecondary: pickColor('text_secondary', fallback.textSecondary),
      error: pickColor('error', fallback.error),
      success: pickColor('success', fallback.success),
      radius: parsedRadius,
      textDirection: direction,
      locale: Locale(localeCode),
      fontFamily: (rawFont != null && rawFont.isNotEmpty) ? rawFont : null,
    );
  }

  /// Safely parses `#RRGGBB`, `RRGGBB`, or `#AARRGGBB` hex color strings.
  static Color? parseHexColor(String? input) {
    if (input == null) return null;
    final cleaned = input.trim().replaceFirst('#', '');
    if (cleaned.length == 6) {
      final value = int.tryParse('FF$cleaned', radix: 16);
      return value != null ? Color(value) : null;
    }
    if (cleaned.length == 8) {
      final value = int.tryParse(cleaned, radix: 16);
      return value != null ? Color(value) : null;
    }
    return null;
  }

  /// Crisp studio radius clamped to 8–12px for consistent visual craft.
  double get controlRadius => radius.clamp(8.0, 12.0);

  ThemeData toThemeData() {
    final brightness =
        ThemeData.estimateBrightnessForColor(background) == Brightness.dark
            ? Brightness.dark
            : Brightness.light;

    final onPrimary =
        ThemeData.estimateBrightnessForColor(primary) == Brightness.dark
            ? Colors.white
            : const Color(0xFF09090B);

    final colorScheme = ColorScheme.fromSeed(
      seedColor: primary,
      brightness: brightness,
      primary: primary,
      onPrimary: onPrimary,
      secondary: secondary,
      surface: surface,
      onSurface: textPrimary,
      outline: border,
      outlineVariant: border,
      error: error,
    );

    final cardRadius = BorderRadius.circular(controlRadius);
    final inputRadius = BorderRadius.circular(controlRadius.clamp(8.0, 10.0));

    final baseTextTheme = TextTheme(
      headlineSmall: QalibTypography.arabic(
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: textPrimary,
        height: 1.35,
        letterSpacing: -0.25,
      ),
      titleLarge: QalibTypography.arabic(
        fontSize: 18,
        fontWeight: FontWeight.w700,
        color: textPrimary,
        height: 1.35,
        letterSpacing: -0.2,
      ),
      titleMedium: QalibTypography.arabic(
        fontSize: 16,
        fontWeight: FontWeight.w600,
        color: textPrimary,
        height: 1.4,
        letterSpacing: -0.15,
      ),
      titleSmall: QalibTypography.arabic(
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: textPrimary,
        height: 1.4,
      ),
      bodyLarge: QalibTypography.arabic(
        fontSize: 15,
        fontWeight: FontWeight.w400,
        color: textPrimary,
        height: 1.55,
      ),
      bodyMedium: QalibTypography.arabic(
        fontSize: 14,
        fontWeight: FontWeight.w400,
        color: textSecondary,
        height: 1.55,
      ),
      bodySmall: QalibTypography.arabic(
        fontSize: 12,
        fontWeight: FontWeight.w400,
        color: textSecondary,
        height: 1.5,
      ),
      labelLarge: QalibTypography.arabic(
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: textPrimary,
        fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
      ),
      labelMedium: QalibTypography.arabic(
        fontSize: 12,
        fontWeight: FontWeight.w500,
        color: textSecondary,
        fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
      ),
      labelSmall: QalibTypography.arabic(
        fontSize: 11,
        fontWeight: FontWeight.w500,
        color: textSecondary,
        fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
      ),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: background,
      textTheme: baseTextTheme,
      splashFactory: InkRipple.splashFactory,
      dividerTheme: DividerThemeData(
        color: border,
        thickness: 1,
        space: 1,
      ),
      cardTheme: CardThemeData(
        color: surface,
        elevation: 0,
        shadowColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: cardRadius,
          side: BorderSide(color: border, width: 1),
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: surface,
        foregroundColor: textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
        centerTitle: false,
        titleSpacing: 16,
        shape: Border(bottom: BorderSide(color: border, width: 1)),
        titleTextStyle: baseTextTheme.titleMedium,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: onPrimary,
          elevation: 0,
          shadowColor: Colors.transparent,
          minimumSize: const Size(0, 44),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          shape: RoundedRectangleBorder(borderRadius: inputRadius),
          textStyle: QalibTypography.arabic(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: textPrimary,
          backgroundColor: surface,
          elevation: 0,
          minimumSize: const Size(0, 44),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          side: BorderSide(color: border, width: 1),
          shape: RoundedRectangleBorder(borderRadius: inputRadius),
          textStyle: QalibTypography.arabic(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: primary,
          minimumSize: const Size(0, 40),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          shape: RoundedRectangleBorder(borderRadius: inputRadius),
          textStyle: QalibTypography.arabic(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: surface,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 12,
          vertical: 13,
        ),
        labelStyle: baseTextTheme.bodySmall?.copyWith(
          color: textSecondary,
          fontWeight: FontWeight.w500,
        ),
        hintStyle: baseTextTheme.bodyMedium?.copyWith(
          color: textSecondary.withValues(alpha: 0.72),
        ),
        border: OutlineInputBorder(
          borderRadius: inputRadius,
          borderSide: BorderSide(color: border, width: 1),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: inputRadius,
          borderSide: BorderSide(color: border, width: 1),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: inputRadius,
          borderSide: BorderSide(color: primary, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: inputRadius,
          borderSide: BorderSide(color: error, width: 1),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: inputRadius,
          borderSide: BorderSide(color: error, width: 1.5),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: const Color(0xFF18181B),
        contentTextStyle: QalibTypography.arabic(
          fontSize: 13,
          fontWeight: FontWeight.w500,
          color: Colors.white,
        ),
        behavior: SnackBarBehavior.floating,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
        ),
      ),
      extensions: <ThemeExtension<dynamic>>[
        QalibThemeTokens(
          radius: controlRadius,
          border: border,
          success: success,
          accent: accent,
          textPrimary: textPrimary,
          textSecondary: textSecondary,
        ),
      ],
    );
  }
}

/// Custom theme extension exposing extra tenant design tokens to SDUI blocks.
@immutable
class QalibThemeTokens extends ThemeExtension<QalibThemeTokens> {
  const QalibThemeTokens({
    required this.radius,
    required this.border,
    required this.success,
    required this.accent,
    required this.textPrimary,
    required this.textSecondary,
  });

  final double radius;
  final Color border;
  final Color success;
  final Color accent;
  final Color textPrimary;
  final Color textSecondary;

  static QalibThemeTokens of(BuildContext context) {
    return Theme.of(context).extension<QalibThemeTokens>() ??
        const QalibThemeTokens(
          radius: 10,
          border: Color(0xFFE4E4E7),
          success: Color(0xFF0F766E),
          accent: Color(0xFFD97706),
          textPrimary: Color(0xFF09090B),
          textSecondary: Color(0xFF71717A),
        );
  }

  @override
  QalibThemeTokens copyWith({
    double? radius,
    Color? border,
    Color? success,
    Color? accent,
    Color? textPrimary,
    Color? textSecondary,
  }) {
    return QalibThemeTokens(
      radius: radius ?? this.radius,
      border: border ?? this.border,
      success: success ?? this.success,
      accent: accent ?? this.accent,
      textPrimary: textPrimary ?? this.textPrimary,
      textSecondary: textSecondary ?? this.textSecondary,
    );
  }

  @override
  QalibThemeTokens lerp(ThemeExtension<QalibThemeTokens>? other, double t) {
    if (other is! QalibThemeTokens) return this;
    return QalibThemeTokens(
      radius: radius + (other.radius - radius) * t,
      border: Color.lerp(border, other.border, t) ?? border,
      success: Color.lerp(success, other.success, t) ?? success,
      accent: Color.lerp(accent, other.accent, t) ?? accent,
      textPrimary: Color.lerp(textPrimary, other.textPrimary, t) ?? textPrimary,
      textSecondary:
          Color.lerp(textSecondary, other.textSecondary, t) ?? textSecondary,
    );
  }
}
