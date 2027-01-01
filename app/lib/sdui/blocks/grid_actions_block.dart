import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_icon_mapper.dart';
import '../sdui_models.dart';

/// Renders the `grid_actions` SDUI block with flat hairline-bordered cards and
/// restrained tinted outline icon containers.
class GridActionsBlock extends StatelessWidget {
  const GridActionsBlock({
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
    final columns = block.intProp('columns', fallback: 2).clamp(1, 4);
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
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: columns,
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            childAspectRatio: columns <= 2 ? 1.42 : 1.05,
          ),
          itemCount: items.length,
          itemBuilder: (context, index) {
            final item = items[index];
            final itemTitle = (item['title'] ?? '').toString().trim();
            final itemSubtitle = (item['subtitle'] ?? '').toString().trim();
            final itemColor =
                DynamicThemeConfig.parseHexColor(item['color']?.toString()) ??
                    theme.colorScheme.primary;
            final iconData = mapSduiIcon(item['icon']?.toString());
            final action = item['action'];

            return Material(
              color: theme.colorScheme.surface,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(tokens.radius),
                side: BorderSide(color: tokens.border, width: 1),
              ),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: action == null
                    ? null
                    : () => actionHandler.handle(context, action),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: <Widget>[
                      Container(
                        width: 36,
                        height: 36,
                        decoration: BoxDecoration(
                          color: itemColor.withValues(alpha: 0.10),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Icon(iconData, color: itemColor, size: 19),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            itemTitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.titleSmall?.copyWith(
                              color: tokens.textPrimary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          if (itemSubtitle.isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text(
                              itemSubtitle,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: tokens.textSecondary,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ],
    );
  }
}
