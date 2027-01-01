import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_icon_mapper.dart';
import '../sdui_models.dart';

/// Renders the `list_items` SDUI block as a clean hairline-separated editorial list.
class ListItemsBlock extends StatelessWidget {
  const ListItemsBlock({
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
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 12),
        ],
        Material(
          color: theme.colorScheme.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(tokens.radius),
            side: BorderSide(color: tokens.border, width: 1),
          ),
          clipBehavior: Clip.antiAlias,
          child: ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: items.length,
            separatorBuilder: (context, index) => Divider(
              height: 1,
              thickness: 1,
              color: tokens.border,
            ),
            itemBuilder: (context, index) {
              final item = items[index];
              final itemTitle = (item['title'] ?? '').toString().trim();
              final itemSubtitle = (item['subtitle'] ?? '').toString().trim();
              final trailing = (item['trailing'] ?? '').toString().trim();
              final iconData = mapSduiIcon(
                item['icon']?.toString(),
                fallback: Icons.article_outlined,
              );
              final action = item['action'];

              return InkWell(
                onTap: action == null
                    ? null
                    : () => actionHandler.handle(context, action),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 12,
                  ),
                  child: Row(
                    children: <Widget>[
                      Container(
                        width: 36,
                        height: 36,
                        decoration: BoxDecoration(
                          color: theme.colorScheme.primary
                              .withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Icon(
                          iconData,
                          size: 18,
                          color: theme.colorScheme.primary,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(
                              itemTitle,
                              style: theme.textTheme.titleSmall?.copyWith(
                                color: tokens.textPrimary,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            if (itemSubtitle.isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(
                                itemSubtitle,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: tokens.textSecondary,
                                  height: 1.45,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                      if (trailing.isNotEmpty) ...[
                        const SizedBox(width: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: theme.scaffoldBackgroundColor,
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(
                              color: tokens.border,
                              width: 1,
                            ),
                          ),
                          child: Text(
                            trailing,
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: tokens.textPrimary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ] else if (action != null) ...[
                        const SizedBox(width: 8),
                        Icon(
                          Icons.chevron_right_outlined,
                          size: 18,
                          color: tokens.textSecondary,
                        ),
                      ],
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}
