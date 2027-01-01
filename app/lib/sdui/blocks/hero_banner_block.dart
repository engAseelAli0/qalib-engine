import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders the `hero_banner` SDUI block supporting 3 variants:
/// - `overlay` (default): full background image/color with text overlaid.
/// - `split`: side-by-side text and image card.
/// - `minimal`: editorial text-only card with accent start border.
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

    final variant =
        block.stringProp('variant', fallback: 'overlay').trim().toLowerCase();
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

    if (variant == 'minimal') {
      return Container(
        width: double.infinity,
        decoration: tokens.cardDecoration(context, borderRadius: radius),
        clipBehavior: Clip.antiAlias,
        child: Container(
          decoration: BoxDecoration(
            border: BorderDirectional(
              start: BorderSide(color: theme.colorScheme.primary, width: 3.5),
            ),
          ),
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              if (badge.isNotEmpty) ...[
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.primary.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    badge,
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: theme.colorScheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
              ],
              if (title.isNotEmpty)
                Text(
                  title,
                  style: theme.textTheme.headlineSmall?.copyWith(
                    color: tokens.textPrimary,
                    fontWeight: FontWeight.w700,
                    height: 1.3,
                  ),
                ),
              if (subtitle.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text(
                  subtitle,
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: tokens.textSecondary,
                    height: 1.55,
                  ),
                ),
              ],
              if (ctaLabel.isNotEmpty) ...[
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: ctaAction == null
                      ? null
                      : () => actionHandler.handle(context, ctaAction),
                  child: Text(ctaLabel),
                ),
              ],
            ],
          ),
        ),
      );
    }

    if (variant == 'split') {
      return Container(
        width: double.infinity,
        decoration: tokens.cardDecoration(context, borderRadius: radius),
        clipBehavior: Clip.antiAlias,
        child: IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Expanded(
                flex: 3,
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: <Widget>[
                      if (badge.isNotEmpty) ...[
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.primary
                                .withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(5),
                          ),
                          child: Text(
                            badge,
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: theme.colorScheme.primary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                      ],
                      if (title.isNotEmpty)
                        Text(
                          title,
                          style: theme.textTheme.titleMedium?.copyWith(
                            color: tokens.textPrimary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      if (subtitle.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(
                          subtitle,
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: tokens.textSecondary,
                            height: 1.5,
                          ),
                        ),
                      ],
                      if (ctaLabel.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        ElevatedButton(
                          onPressed: ctaAction == null
                              ? null
                              : () => actionHandler.handle(context, ctaAction),
                          style: ElevatedButton.styleFrom(
                            minimumSize: const Size(0, 36),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 8,
                            ),
                          ),
                          child: Text(ctaLabel),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              Expanded(
                flex: 2,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 140),
                  child: hasValidImage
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
                          errorBuilder: (_, _, _) => Container(
                            color: bgColor.withValues(alpha: 0.14),
                            alignment: Alignment.center,
                            child: Icon(
                              Icons.image_outlined,
                              color: theme.colorScheme.primary,
                              size: 28,
                            ),
                          ),
                        )
                      : Container(
                          color: bgColor.withValues(alpha: 0.14),
                          alignment: Alignment.center,
                          child: Icon(
                            Icons.auto_awesome_mosaic_outlined,
                            color: theme.colorScheme.primary,
                            size: 28,
                          ),
                        ),
                ),
              ),
            ],
          ),
        ),
      );
    }

    // Default: overlay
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
                  errorBuilder: (_, _, _) => const SizedBox.shrink(),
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
                      borderRadius: BorderRadius.circular(
                        tokens.radius.clamp(4.0, 22.0),
                      ),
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
