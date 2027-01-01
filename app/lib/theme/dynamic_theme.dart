import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

enum QalibColorMode { light, dark }

enum QalibCardStyle { flat, outlined, elevated }

enum QalibSurfaceLanguage { classic, editorial, glass, bold }

enum QalibHeaderStyle { standard, transparent, centered }

enum QalibNavStyle { docked, floating, drawer, topTabs }

enum QalibFloatingActionType { none, whatsapp, call, navigate }

@immutable
class QalibFloatingActionConfig {
  const QalibFloatingActionConfig({
    required this.type,
    this.target,
    this.label,
  });

  final QalibFloatingActionType type;
  final String? target;
  final String? label;

  static const QalibFloatingActionConfig none = QalibFloatingActionConfig(
    type: QalibFloatingActionType.none,
  );

  bool get isEnabled => type != QalibFloatingActionType.none;

  factory QalibFloatingActionConfig.fromJson(dynamic raw) {
    if (raw is! Map) return none;
    final map = Map<String, dynamic>.from(raw);
    final rawType = (map['type'] ?? 'none').toString().trim().toLowerCase();
    final type = switch (rawType) {
      'whatsapp' => QalibFloatingActionType.whatsapp,
      'call' => QalibFloatingActionType.call,
      'navigate' => QalibFloatingActionType.navigate,
      _ => QalibFloatingActionType.none,
    };
    final target = map['target']?.toString().trim();
    final label = map['label']?.toString().trim();
    return QalibFloatingActionConfig(
      type: type,
      target: (target != null && target.isNotEmpty) ? target : null,
      label: (label != null && label.isNotEmpty) ? label : null,
    );
  }
}

/// Typography helpers supporting `IBM Plex Sans Arabic`, `Cairo`, `Tajawal`,
/// and `Almarai` for Arabic UI prose, paired with `JetBrains Mono` for
/// technical slugs, route keys, and versions.
class QalibTypography {
  static TextStyle arabic({
    double fontSize = 14,
    FontWeight fontWeight = FontWeight.w400,
    Color? color,
    double? height,
    double? letterSpacing,
    List<FontFeature>? fontFeatures,
    String? fontFamily,
  }) {
    final base = TextStyle(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      height: height,
      letterSpacing: letterSpacing,
      fontFeatures: fontFeatures,
    );
    final normalized = (fontFamily ?? '').trim().toLowerCase();
    try {
      if (normalized == 'cairo') {
        return GoogleFonts.cairo(textStyle: base);
      }
      if (normalized == 'tajawal') {
        return GoogleFonts.tajawal(textStyle: base);
      }
      if (normalized == 'almarai') {
        return GoogleFonts.almarai(textStyle: base);
      }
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
/// Supports per-tenant Design Tokens (`font_family`, `color_mode`,
/// `border_radius`, `card_style`, `header_style`, `nav_style`,
/// `floating_action`) with backward-compatible defaults.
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
    this.colorMode = QalibColorMode.light,
    this.cardStyle = QalibCardStyle.outlined,
    this.surfaceLanguage = QalibSurfaceLanguage.classic,
    this.headerStyle = QalibHeaderStyle.standard,
    this.navStyle = QalibNavStyle.docked,
    this.floatingAction = QalibFloatingActionConfig.none,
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
  final QalibColorMode colorMode;
  final QalibCardStyle cardStyle;
  final QalibSurfaceLanguage surfaceLanguage;
  final QalibHeaderStyle headerStyle;
  final QalibNavStyle navStyle;
  final QalibFloatingActionConfig floatingAction;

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

    final rawColorMode =
        (json['color_mode'] ?? 'light').toString().trim().toLowerCase();
    final colorMode =
        rawColorMode == 'dark' ? QalibColorMode.dark : QalibColorMode.light;
    final isDark = colorMode == QalibColorMode.dark;

    Color pickColor(String key, Color defaultValue) {
      final value = colors[key] ?? json[key];
      return parseHexColor(value?.toString()) ?? defaultValue;
    }

    final rawRadius = json['border_radius'] ?? json['radius'];
    final parsedRadius = _parseRadius(rawRadius, fallback.radius);

    final rawCardStyle =
        (json['card_style'] ?? 'outlined').toString().trim().toLowerCase();
    final cardStyle = switch (rawCardStyle) {
      'flat' => QalibCardStyle.flat,
      'elevated' => QalibCardStyle.elevated,
      _ => QalibCardStyle.outlined,
    };

    final rawSurfaceLang =
        (json['surface_language'] ?? 'classic').toString().trim().toLowerCase();
    final surfaceLanguage = switch (rawSurfaceLang) {
      'editorial' => QalibSurfaceLanguage.editorial,
      'glass' => QalibSurfaceLanguage.glass,
      'bold' => QalibSurfaceLanguage.bold,
      _ => QalibSurfaceLanguage.classic,
    };

    final rawHeaderStyle =
        (json['header_style'] ?? 'standard').toString().trim().toLowerCase();
    final headerStyle = switch (rawHeaderStyle) {
      'transparent' => QalibHeaderStyle.transparent,
      'centered' => QalibHeaderStyle.centered,
      _ => QalibHeaderStyle.standard,
    };

    final rawNavStyle =
        (json['nav_style'] ?? 'docked').toString().trim().toLowerCase();
    final navStyle = switch (rawNavStyle) {
      'floating' => QalibNavStyle.floating,
      'drawer' => QalibNavStyle.drawer,
      'top_tabs' => QalibNavStyle.topTabs,
      _ => QalibNavStyle.docked,
    };

    final floatingAction =
        QalibFloatingActionConfig.fromJson(json['floating_action']);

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
      background: pickColor(
        'background',
        isDark ? const Color(0xFF09090B) : fallback.background,
      ),
      surface: pickColor(
        'surface',
        isDark ? const Color(0xFF18181B) : fallback.surface,
      ),
      border: pickColor(
        'border',
        isDark ? const Color(0xFF27272A) : fallback.border,
      ),
      textPrimary: pickColor(
        'text_primary',
        isDark ? const Color(0xFFFAFAFA) : fallback.textPrimary,
      ),
      textSecondary: pickColor(
        'text_secondary',
        isDark ? const Color(0xFFA1A1AA) : fallback.textSecondary,
      ),
      error: pickColor('error', fallback.error),
      success: pickColor('success', fallback.success),
      radius: parsedRadius,
      textDirection: direction,
      locale: Locale(localeCode),
      fontFamily: (rawFont != null && rawFont.isNotEmpty) ? rawFont : null,
      colorMode: colorMode,
      cardStyle: cardStyle,
      surfaceLanguage: surfaceLanguage,
      headerStyle: headerStyle,
      navStyle: navStyle,
      floatingAction: floatingAction,
    );
  }

  static double _parseRadius(dynamic rawRadius, double defaultValue) {
    if (rawRadius is num) {
      return rawRadius.toDouble().clamp(0.0, 32.0);
    }
    if (rawRadius is String) {
      final token = rawRadius.trim().toLowerCase();
      if (token == 'sharp') return 4.0;
      if (token == 'rounded') return 12.0;
      if (token == 'pill') return 22.0;
      return double.tryParse(token)?.clamp(0.0, 32.0) ?? defaultValue;
    }
    return defaultValue;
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

  /// Radius clamped to the Design Token range (4px sharp – 22px pill).
  double get controlRadius => radius.clamp(4.0, 22.0);

  ThemeData toThemeData() {
    final brightness = colorMode == QalibColorMode.dark ||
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
    final inputRadius = BorderRadius.circular(controlRadius.clamp(4.0, 16.0));
    final ff = fontFamily;

    final baseTextTheme = TextTheme(
      headlineSmall: QalibTypography.arabic(
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: textPrimary,
        height: 1.35,
        letterSpacing: -0.25,
        fontFamily: ff,
      ),
      titleLarge: QalibTypography.arabic(
        fontSize: 18,
        fontWeight: FontWeight.w700,
        color: textPrimary,
        height: 1.35,
        letterSpacing: -0.2,
        fontFamily: ff,
      ),
      titleMedium: QalibTypography.arabic(
        fontSize: 16,
        fontWeight: FontWeight.w600,
        color: textPrimary,
        height: 1.4,
        letterSpacing: -0.15,
        fontFamily: ff,
      ),
      titleSmall: QalibTypography.arabic(
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: textPrimary,
        height: 1.4,
        fontFamily: ff,
      ),
      bodyLarge: QalibTypography.arabic(
        fontSize: 15,
        fontWeight: FontWeight.w400,
        color: textPrimary,
        height: 1.55,
        fontFamily: ff,
      ),
      bodyMedium: QalibTypography.arabic(
        fontSize: 14,
        fontWeight: FontWeight.w400,
        color: textSecondary,
        height: 1.55,
        fontFamily: ff,
      ),
      bodySmall: QalibTypography.arabic(
        fontSize: 12,
        fontWeight: FontWeight.w400,
        color: textSecondary,
        height: 1.5,
        fontFamily: ff,
      ),
      labelLarge: QalibTypography.arabic(
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: textPrimary,
        fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
        fontFamily: ff,
      ),
      labelMedium: QalibTypography.arabic(
        fontSize: 12,
        fontWeight: FontWeight.w500,
        color: textSecondary,
        fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
        fontFamily: ff,
      ),
      labelSmall: QalibTypography.arabic(
        fontSize: 11,
        fontWeight: FontWeight.w500,
        color: textSecondary,
        fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
        fontFamily: ff,
      ),
    );

    final cardSide = switch (cardStyle) {
      QalibCardStyle.flat => BorderSide.none,
      QalibCardStyle.elevated => BorderSide(
          color: border.withValues(alpha: 0.4),
          width: 0.5,
        ),
      QalibCardStyle.outlined => BorderSide(color: border, width: 1),
    };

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
        elevation: cardStyle == QalibCardStyle.elevated ? 2.5 : 0,
        shadowColor: cardStyle == QalibCardStyle.elevated
            ? Colors.black.withValues(alpha: brightness == Brightness.dark ? 0.4 : 0.1)
            : Colors.transparent,
        surfaceTintColor: Colors.transparent,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: cardRadius,
          side: cardSide,
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor:
            headerStyle == QalibHeaderStyle.transparent ? Colors.transparent : surface,
        foregroundColor: textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
        centerTitle: headerStyle == QalibHeaderStyle.centered,
        titleSpacing: 16,
        shape: headerStyle == QalibHeaderStyle.transparent
            ? null
            : Border(bottom: BorderSide(color: border, width: 1)),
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
            fontFamily: ff,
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
            fontFamily: ff,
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
            fontFamily: ff,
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
          fontFamily: ff,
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
          colorMode: colorMode,
          cardStyle: cardStyle,
          surfaceLanguage: surfaceLanguage,
          headerStyle: headerStyle,
          navStyle: navStyle,
          floatingAction: floatingAction,
          fontFamily: ff,
        ),
      ],
    );
  }
}

/// Custom theme extension exposing tenant design tokens to SDUI blocks & shell.
@immutable
class QalibThemeTokens extends ThemeExtension<QalibThemeTokens> {
  const QalibThemeTokens({
    required this.radius,
    required this.border,
    required this.success,
    required this.accent,
    required this.textPrimary,
    required this.textSecondary,
    this.colorMode = QalibColorMode.light,
    this.cardStyle = QalibCardStyle.outlined,
    this.surfaceLanguage = QalibSurfaceLanguage.classic,
    this.headerStyle = QalibHeaderStyle.standard,
    this.navStyle = QalibNavStyle.docked,
    this.floatingAction = QalibFloatingActionConfig.none,
    this.fontFamily,
  });

  final double radius;
  final Color border;
  final Color success;
  final Color accent;
  final Color textPrimary;
  final Color textSecondary;
  final QalibColorMode colorMode;
  final QalibCardStyle cardStyle;
  final QalibSurfaceLanguage surfaceLanguage;
  final QalibHeaderStyle headerStyle;
  final QalibNavStyle navStyle;
  final QalibFloatingActionConfig floatingAction;
  final String? fontFamily;

  /// Builds a BoxDecoration respecting the active tenant's `surfaceLanguage`,
  /// `cardStyle`, and `radius`.
  BoxDecoration cardDecoration(
    BuildContext context, {
    Color? color,
    BorderRadius? borderRadius,
  }) {
    final surface = color ?? Theme.of(context).colorScheme.surface;
    final br = borderRadius ?? BorderRadius.circular(radius);
    final isDark = colorMode == QalibColorMode.dark;

    if (surfaceLanguage == QalibSurfaceLanguage.editorial) {
      return BoxDecoration(
        color: Colors.transparent,
        border: Border(bottom: BorderSide(color: border, width: 1)),
      );
    }

    if (surfaceLanguage == QalibSurfaceLanguage.glass) {
      return BoxDecoration(
        color: surface.withValues(alpha: isDark ? 0.65 : 0.76),
        borderRadius: br,
        border: Border.all(
          color: (isDark ? Colors.white : const Color(0xFF09090B))
              .withValues(alpha: isDark ? 0.14 : 0.08),
          width: 1,
        ),
      );
    }

    if (surfaceLanguage == QalibSurfaceLanguage.bold) {
      return BoxDecoration(
        color: surface,
        borderRadius: br,
        border: Border.all(
          color: (isDark ? Colors.white : const Color(0xFF09090B))
              .withValues(alpha: 0.2),
          width: 1.5,
        ),
      );
    }

    return switch (cardStyle) {
      QalibCardStyle.flat => BoxDecoration(
          color: surface,
          borderRadius: br,
        ),
      QalibCardStyle.elevated => BoxDecoration(
          color: surface,
          borderRadius: br,
          border: Border.all(
            color: border.withValues(alpha: 0.4),
            width: 0.5,
          ),
          boxShadow: <BoxShadow>[
            BoxShadow(
              color: Colors.black.withValues(
                alpha: isDark ? 0.32 : 0.07,
              ),
              blurRadius: 12,
              offset: const Offset(0, 3),
            ),
          ],
        ),
      QalibCardStyle.outlined => BoxDecoration(
          color: surface,
          borderRadius: br,
          border: Border.all(color: border, width: 1),
        ),
    };
  }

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
    QalibColorMode? colorMode,
    QalibCardStyle? cardStyle,
    QalibSurfaceLanguage? surfaceLanguage,
    QalibHeaderStyle? headerStyle,
    QalibNavStyle? navStyle,
    QalibFloatingActionConfig? floatingAction,
    String? fontFamily,
  }) {
    return QalibThemeTokens(
      radius: radius ?? this.radius,
      border: border ?? this.border,
      success: success ?? this.success,
      accent: accent ?? this.accent,
      textPrimary: textPrimary ?? this.textPrimary,
      textSecondary: textSecondary ?? this.textSecondary,
      colorMode: colorMode ?? this.colorMode,
      cardStyle: cardStyle ?? this.cardStyle,
      surfaceLanguage: surfaceLanguage ?? this.surfaceLanguage,
      headerStyle: headerStyle ?? this.headerStyle,
      navStyle: navStyle ?? this.navStyle,
      floatingAction: floatingAction ?? this.floatingAction,
      fontFamily: fontFamily ?? this.fontFamily,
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
      colorMode: t < 0.5 ? colorMode : other.colorMode,
      cardStyle: t < 0.5 ? cardStyle : other.cardStyle,
      surfaceLanguage: t < 0.5 ? surfaceLanguage : other.surfaceLanguage,
      headerStyle: t < 0.5 ? headerStyle : other.headerStyle,
      navStyle: t < 0.5 ? navStyle : other.navStyle,
      floatingAction: t < 0.5 ? floatingAction : other.floatingAction,
      fontFamily: t < 0.5 ? fontFamily : other.fontFamily,
    );
  }
}
