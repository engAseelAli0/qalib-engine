import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders `category_tabs`: sleek horizontal pill tabs (no visible scrollbar)
/// that switch the displayed list of items interactively.
class CategoryTabsBlock extends StatefulWidget {
  const CategoryTabsBlock({
    super.key,
    required this.block,
    required this.actionHandler,
  });

  final SduiBlock block;
  final SduiActionHandler actionHandler;

  @override
  State<CategoryTabsBlock> createState() => _CategoryTabsBlockState();
}

class _CategoryTabsBlockState extends State<CategoryTabsBlock> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);
    final title = widget.block.stringProp('title').trim();
    final tabs = widget.block.mapListProp('tabs');

    if (tabs.isEmpty) return const SizedBox.shrink();

    final safeIdx = _selectedIndex.clamp(0, tabs.length - 1);
    final activeTab = tabs[safeIdx];
    final rawItems = activeTab['items'];
    final items = rawItems is List
        ? rawItems
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList(growable: false)
        : const <Map<String, dynamic>>[];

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
          const SizedBox(height: 10),
        ],
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: List<Widget>.generate(tabs.length, (i) {
              final active = i == safeIdx;
              final label = (tabs[i]['label'] ?? 'تصنيف ${i + 1}').toString();
              return Padding(
                padding: EdgeInsetsDirectional.only(
                  end: i < tabs.length - 1 ? 8 : 0,
                ),
                child: InkWell(
                  borderRadius: BorderRadius.circular(999),
                  onTap: () => setState(() => _selectedIndex = i),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: active
                          ? theme.colorScheme.primary
                          : Colors.transparent,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: active
                            ? theme.colorScheme.primary
                            : tokens.border,
                        width: 1,
                      ),
                    ),
                    child: Text(
                      label,
                      style: theme.textTheme.labelMedium?.copyWith(
                        color: active ? Colors.white : tokens.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
        const SizedBox(height: 10),
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 180),
          child: ListView.separated(
            key: ValueKey<int>(safeIdx),
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: items.length,
            separatorBuilder: (_, _) => Divider(
              height: 1,
              thickness: 1,
              color: tokens.border,
            ),
            itemBuilder: (context, idx) {
              final item = items[idx];
              final itemTitle = (item['title'] ?? '').toString().trim();
              final subtitle = (item['subtitle'] ?? '').toString().trim();
              final price = (item['price'] ?? '').toString().trim();
              final action = item['action'];
              final onTap = action == null || action.toString().trim().isEmpty
                  ? null
                  : () => widget.actionHandler.handle(context, action);

              return InkWell(
                onTap: onTap,
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  child: Row(
                    children: <Widget>[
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
                            if (subtitle.isNotEmpty) ...[
                              const SizedBox(height: 3),
                              Text(
                                subtitle,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: tokens.textSecondary,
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
        ),
      ],
    );
  }
}
