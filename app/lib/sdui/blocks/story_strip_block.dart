import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_icon_mapper.dart';
import '../sdui_models.dart';

/// Renders `story_strip`: horizontal story circles or compact visual cards
/// for quick offers, highlights, or categories.
class StoryStripBlock extends StatelessWidget {
  const StoryStripBlock({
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
    final style =
        block.stringProp('style', fallback: 'circle').trim().toLowerCase();
    final items = block.mapListProp('items');

    if (items.isEmpty) return const SizedBox.shrink();

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: List<Widget>.generate(items.length, (index) {
          final item = items[index];
          final label = (item['label'] ?? '').toString().trim();
          final badge = (item['badge'] ?? '').toString().trim();
          final iconName = (item['icon'] ?? 'star_rounded').toString().trim();
          final imageUrl = (item['image_url'] ?? '').toString().trim();
          final action = item['action'];
          final hasImage = _isSafeHttps(imageUrl);
          final onTap = action == null || action.toString().trim().isEmpty
              ? null
              : () => actionHandler.handle(context, action);

          Widget child;
          if (style == 'card') {
            child = InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(tokens.radius),
              child: Container(
                width: 102,
                padding: const EdgeInsets.all(8),
                decoration: tokens.cardDecoration(context),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Container(
                      height: 54,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: theme.colorScheme.primary.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(
                          (tokens.radius - 2).clamp(4.0, 14.0),
                        ),
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: hasImage
                          ? Image.network(
                              imageUrl,
                              fit: BoxFit.cover,
                              errorBuilder: (_, _, _) => Icon(
                                mapSduiIcon(iconName),
                                color: theme.colorScheme.primary,
                              ),
                            )
                          : Icon(
                              mapSduiIcon(iconName),
                              color: theme.colorScheme.primary,
                            ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: tokens.textPrimary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            );
          } else {
            child = InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(12),
              child: SizedBox(
                width: 68,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Stack(
                      clipBehavior: Clip.none,
                      alignment: Alignment.bottomCenter,
                      children: <Widget>[
                        Container(
                          width: 58,
                          height: 58,
                          padding: const EdgeInsets.all(2.5),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: theme.colorScheme.primary,
                              width: 1.8,
                            ),
                          ),
                          child: ClipOval(
                            child: Container(
                              color: theme.colorScheme.primary
                                  .withValues(alpha: 0.12),
                              alignment: Alignment.center,
                              child: hasImage
                                  ? Image.network(
                                      imageUrl,
                                      fit: BoxFit.cover,
                                      width: 53,
                                      height: 53,
                                      errorBuilder: (_, _, _) => Icon(
                                        mapSduiIcon(iconName),
                                        size: 22,
                                        color: theme.colorScheme.primary,
                                      ),
                                    )
                                  : Icon(
                                      mapSduiIcon(iconName),
                                      size: 22,
                                      color: theme.colorScheme.primary,
                                    ),
                            ),
                          ),
                        ),
                        if (badge.isNotEmpty)
                          Positioned(
                            bottom: -4,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 6,
                                vertical: 1.5,
                              ),
                              decoration: BoxDecoration(
                                color: theme.colorScheme.primary,
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                badge,
                                style: theme.textTheme.labelSmall?.copyWith(
                                  color: Colors.white,
                                  fontSize: 9,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: tokens.textPrimary,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }

          return Padding(
            padding: EdgeInsetsDirectional.only(
              end: index < items.length - 1 ? 10 : 0,
            ),
            child: child,
          );
        }),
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
