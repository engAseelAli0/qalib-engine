import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders `editorial_list`: a clean cardless list separated by crisp 1px
/// hairlines, emphasizing typography, tags, and tabular prices.
class EditorialListBlock extends StatelessWidget {
  const EditorialListBlock({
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
    final items = block.mapListProp('items');

    if (items.isEmpty) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (title.isNotEmpty) ...[
          Text(
            title,
            style: theme.textTheme.titleSmall?.copyWith(
              color: tokens.textPrimary,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),
        ],
        ListView.separated(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: items.length,
          separatorBuilder: (_, _) => Divider(
            height: 1,
            thickness: 1,
            color: tokens.border,
          ),
          itemBuilder: (context, index) {
            final item = items[index];
            final itemTitle = (item['title'] ?? '').toString().trim();
            final subtitle = (item['subtitle'] ?? '').toString().trim();
            final price = (item['price'] ?? '').toString().trim();
            final tag = (item['tag'] ?? '').toString().trim();
            final action = item['action'];
            final onTap = action == null || action.toString().trim().isEmpty
                ? null
                : () => actionHandler.handle(context, action);

            return InkWell(
              onTap: onTap,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 14),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Wrap(
                            crossAxisAlignment: WrapCrossAlignment.center,
                            spacing: 6,
                            runSpacing: 4,
                            children: <Widget>[
                              Text(
                                itemTitle,
                                style: theme.textTheme.titleSmall?.copyWith(
                                  color: tokens.textPrimary,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              if (tag.isNotEmpty)
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 6,
                                    vertical: 2,
                                  ),
                                  decoration: BoxDecoration(
                                    color: theme.colorScheme.primary
                                        .withValues(alpha: 0.12),
                                    borderRadius: BorderRadius.circular(5),
                                  ),
                                  child: Text(
                                    tag,
                                    style: theme.textTheme.labelSmall?.copyWith(
                                      color: theme.colorScheme.primary,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                          if (subtitle.isNotEmpty) ...[
                            const SizedBox(height: 4),
                            Text(
                              subtitle,
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: tokens.textSecondary,
                                height: 1.5,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    if (price.isNotEmpty) ...[
                      const SizedBox(width: 12),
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
              ),
            );
          },
        ),
      ],
    );
  }
}
