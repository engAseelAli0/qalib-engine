import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders the `hero_banner` SDUI block with editorial proportions,
/// smooth image fade-in, and a restrained dark scrim only when text overlays an image.
class HeroBannerBlock extends StatelessWidget {
  const HeroBannerBlock({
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

    final badge = block.stringProp('badge').trim();
    final title = block.stringProp('title').trim();
    final subtitle = block.stringProp('subtitle').trim();
    final imageUrl = block.stringProp('image_url').trim();
    final ctaLabel = block.stringProp('cta_label').trim();
    final ctaAction = block.props['cta_action'] ?? block.props['action'];

    final bgColor =
        DynamicThemeConfig.parseHexColor(block.stringProp('background_color')) ??
            theme.colorScheme.primary;
    final textColor =
        DynamicThemeConfig.parseHexColor(block.stringProp('text_color')) ??
            Colors.white;

    final hasValidImage = _isSafeHttpsImage(imageUrl);
    final radius = BorderRadius.circular(tokens.radius);

    return ClipRRect(
      borderRadius: radius,
      child: Container(
        width: double.infinity,
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: radius,
          border: Border.all(
            color: Colors.black.withValues(alpha: 0.08),
            width: 1,
          ),
        ),
        child: Stack(
          children: <Widget>[
            if (hasValidImage) ...[
              Positioned.fill(
                child: Image.network(
                  imageUrl,
                  fit: BoxFit.cover,
                  frameBuilder: (context, child, frame, wasSync) {
                    if (wasSync) return child;
                    return AnimatedOpacity(
                      opacity: frame == null ? 0.0 : 1.0,
                      duration: const Duration(milliseconds: 220),
                      curve: Curves.easeOut,
                      child: child,
                    );
                  },
                  errorBuilder: (context, error, stackTrace) =>
                      const SizedBox.shrink(),
                ),
              ),
              Positioned.fill(
                child: ColoredBox(
                  color: const Color(0xFF09090B).withValues(alpha: 0.56),
                ),
              ),
            ],
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  if (badge.isNotEmpty) ...[
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: textColor.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(
                          color: textColor.withValues(alpha: 0.22),
                          width: 1,
                        ),
                      ),
                      child: Text(
                        badge,
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: textColor,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (title.isNotEmpty)
                    Text(
                      title,
                      style: theme.textTheme.headlineSmall?.copyWith(
                        color: textColor,
                        fontWeight: FontWeight.w700,
                        height: 1.3,
                      ),
                    ),
                  if (subtitle.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      subtitle,
                      style: theme.textTheme.bodyMedium?.copyWith(
                        color: textColor.withValues(alpha: 0.88),
                        height: 1.55,
                      ),
                    ),
                  ],
                  if (ctaLabel.isNotEmpty) ...[
                    const SizedBox(height: 16),
                    Material(
                      color: textColor,
                      borderRadius: BorderRadius.circular(8),
                      clipBehavior: Clip.antiAlias,
                      child: InkWell(
                        onTap: ctaAction == null
                            ? null
                            : () => actionHandler.handle(context, ctaAction),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 10,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: <Widget>[
                              Text(
                                ctaLabel,
                                style: theme.textTheme.labelLarge?.copyWith(
                                  color: bgColor,
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(width: 6),
                              Icon(
                                Icons.arrow_back_outlined,
                                size: 15,
                                color: bgColor,
                              ),
                            ],
                          ),
                        ),
                      ),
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

  bool _isSafeHttpsImage(String url) {
    if (url.isEmpty) return false;
    final uri = Uri.tryParse(url);
    return uri != null &&
        uri.scheme.toLowerCase() == 'https' &&
        uri.host.isNotEmpty;
  }
}
