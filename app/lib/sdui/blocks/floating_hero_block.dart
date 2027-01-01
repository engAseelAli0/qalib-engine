import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders `floating_hero`: an edge-to-edge full cover image/backdrop that
/// smoothly fades into the scaffold background with a bold title and floating
/// pill CTA button (no surrounding card box).
class FloatingHeroBlock extends StatelessWidget {
  const FloatingHeroBlock({
    super.key,
    required this.block,
    required this.actionHandler,
  });

  final SduiBlock block;
  final SduiActionHandler actionHandler;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    final eyebrow = block.stringProp('eyebrow').trim();
    final title = block.stringProp('title').trim();
    final subtitle = block.stringProp('subtitle').trim();
    final imageUrl = block.stringProp('image_url').trim();
    final ctaLabel = block.stringProp('cta_label').trim();
    final ctaAction = block.props['cta_action'] ?? block.props['action'];
    final bgColor =
        DynamicThemeConfig.parseHexColor(block.stringProp('background_color')) ??
            const Color(0xFF0F172A);
    final hasImage = _isSafeHttps(imageUrl);

    return ClipRRect(
      borderRadius: BorderRadius.circular(tokens.radius),
      child: SizedBox(
        width: double.infinity,
        child: Stack(
          children: <Widget>[
            Positioned.fill(
              child: hasImage
                  ? Image.network(
                      imageUrl,
                      fit: BoxFit.cover,
                      frameBuilder: (context, child, frame, wasSync) {
                        if (wasSync) return child;
                        return AnimatedOpacity(
                          opacity: frame == null ? 0.0 : 1.0,
                          duration: const Duration(milliseconds: 220),
                          child: child,
                        );
                      },
                      errorBuilder: (_, _, _) => ColoredBox(color: bgColor),
                    )
                  : ColoredBox(color: bgColor),
            ),
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: <Color>[
                      Colors.black.withValues(alpha: 0.14),
                      theme.scaffoldBackgroundColor.withValues(alpha: 0.85),
                      theme.scaffoldBackgroundColor,
                    ],
                    stops: const <double>[0.0, 0.72, 1.0],
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 84, 18, 18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  if (eyebrow.isNotEmpty) ...[
                    Text(
                      eyebrow,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: theme.colorScheme.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 4),
                  ],
                  if (title.isNotEmpty)
                    Text(
                      title,
                      style: theme.textTheme.headlineSmall?.copyWith(
                        fontSize: tokens.surfaceLanguage == QalibSurfaceLanguage.bold
                            ? 24
                            : 21,
                        fontWeight: FontWeight.w800,
                        color: tokens.textPrimary,
                        height: 1.25,
                      ),
                    ),
                  if (subtitle.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text(
                      subtitle,
                      style: theme.textTheme.bodyMedium?.copyWith(
                        color: tokens.textSecondary,
                        height: 1.5,
                      ),
                    ),
                  ],
                  if (ctaLabel.isNotEmpty) ...[
                    const SizedBox(height: 14),
                    ElevatedButton.icon(
                      onPressed: ctaAction == null
                          ? null
                          : () => actionHandler.handle(context, ctaAction),
                      style: ElevatedButton.styleFrom(
                        shape: const StadiumBorder(),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 18,
                          vertical: 10,
                        ),
                      ),
                      icon: const Icon(Icons.arrow_back_outlined, size: 16),
                      label: Text(ctaLabel),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  bool _isSafeHttps(String url) {
    if (url.isEmpty) return false;
    final uri = Uri.tryParse(url);
    return uri != null &&
        uri.scheme.toLowerCase() == 'https' &&
        uri.host.isNotEmpty;
  }
}
