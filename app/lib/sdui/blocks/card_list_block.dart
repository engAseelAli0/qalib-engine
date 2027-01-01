import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders the `card_list` SDUI block supporting 3 variants:
/// - `list_tile` (default): vertical detailed cards.
/// - `grid_2`: two-column product/service grid.
/// - `horizontal`: horizontal scrollable card strip.
class CardListBlock extends StatelessWidget {
  const CardListBlock({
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
    final title = block.stringProp('title').trim();
    final variant =
        block.stringProp('variant', fallback: 'list_tile').trim().toLowerCase();
    final items = block.mapListProp('items');

    if (items.isEmpty) return const SizedBox.shrink();

    Widget buildCard(Map<String, dynamic> item, {bool compact = false}) {
      final itemTitle = (item['title'] ?? '').toString().trim();
      final price = (item['price'] ?? '').toString().trim();
      final badge = (item['badge'] ?? '').toString().trim();
      final description = (item['description'] ?? '').toString().trim();
      final imageUrl = (item['image_url'] ?? '').toString().trim();
      final action = item['action'];
      final hasImage = _isSafeHttps(imageUrl);

      return Container(
        decoration: tokens.cardDecoration(context),
        clipBehavior: Clip.antiAlias,
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: action == null || action.toString().trim().isEmpty
                ? null
                : () => actionHandler.handle(context, action),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                if (hasImage)
                  AspectRatio(
                    aspectRatio: compact ? 4 / 3 : 16 / 9,
                    child: Image.network(
                      imageUrl,
                      fit: BoxFit.cover,
                      frameBuilder: (context, child, frame, wasSync) {
                        if (wasSync) return child;
                        return AnimatedOpacity(
                          opacity: frame == null ? 0.0 : 1.0,
                          duration: const Duration(milliseconds: 200),
                          child: child,
                        );
                      },
                      errorBuilder: (_, _, _) => const SizedBox.shrink(),
                    ),
                  ),
                Padding(
                  padding: EdgeInsets.all(compact ? 11 : 14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      if (compact) ...[
                        Text(
                          itemTitle,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.titleSmall?.copyWith(
                            color: tokens.textPrimary,
                            fontWeight: FontWeight.w600,
                            fontSize: 13,
                          ),
                        ),
                        if (price.isNotEmpty) ...[
                          const SizedBox(height: 4),
                          Text(
                            price,
                            style: theme.textTheme.labelMedium?.copyWith(
                              color: theme.colorScheme.primary,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ] else
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Expanded(
                              child: Text(
                                itemTitle,
                                style: theme.textTheme.titleSmall?.copyWith(
                                  color: tokens.textPrimary,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            if (price.isNotEmpty) ...[
                              const SizedBox(width: 8),
                              Text(
                                price,
                                style: theme.textTheme.labelLarge?.copyWith(
                                  color: theme.colorScheme.primary,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ],
                        ),
                      if (badge.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.primary
                                .withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            badge,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: theme.colorScheme.primary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                      if (description.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(
                          description,
                          maxLines: compact ? 2 : 4,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: tokens.textSecondary,
                            height: 1.45,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    Widget content;
    if (variant == 'grid_2') {
      final rows = <Widget>[];
      for (var i = 0; i < items.length; i += 2) {
        rows.add(
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Expanded(child: buildCard(items[i], compact: true)),
              const SizedBox(width: 10),
              Expanded(
                child: i + 1 < items.length
                    ? buildCard(items[i + 1], compact: true)
                    : const SizedBox.shrink(),
              ),
            ],
          ),
        );
        if (i + 2 < items.length) {
          rows.add(const SizedBox(height: 10));
        }
      }
      content = Column(children: rows);
    } else if (variant == 'horizontal') {
      content = SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            for (var i = 0; i < items.length; i++) ...[
              SizedBox(
                width: 210,
                child: buildCard(items[i], compact: true),
              ),
              if (i < items.length - 1) const SizedBox(width: 10),
            ],
          ],
        ),
      );
    } else {
      content = ListView.separated(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        itemCount: items.length,
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (context, index) => buildCard(items[index]),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (title.isNotEmpty) ...[
          Text(
            title,
            style: theme.textTheme.titleSmall?.copyWith(
              color: tokens.textPrimary,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 12),
        ],
        content,
      ],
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
