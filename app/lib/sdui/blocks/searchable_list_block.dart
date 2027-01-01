import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders the `searchable_list` SDUI block with instant search filtering and
/// category filter chips.
class SearchableListBlock extends StatefulWidget {
  const SearchableListBlock({
    super.key,
    required this.block,
    required this.actionHandler,
  });

  final SduiBlock block;
  final SduiActionHandler actionHandler;

  @override
  State<SearchableListBlock> createState() => _SearchableListBlockState();
}

class _SearchableListBlockState extends State<SearchableListBlock> {
  final TextEditingController _searchController = TextEditingController();
  String _query = '';
  String? _selectedCategory;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);
    final title = widget.block.stringProp('title').trim();
    final placeholder =
        widget.block.stringProp('placeholder', fallback: 'ابحث...');
    final rawCategories = widget.block.props['categories'];
    final categories = rawCategories is List
        ? rawCategories
            .map((e) => e.toString().trim())
            .where((e) => e.isNotEmpty)
            .toList(growable: false)
        : const <String>[];
    final items = widget.block.mapListProp('items');

    final activeCat = _selectedCategory ??
        (categories.isNotEmpty ? categories.first : null);

    final filtered = items.where((item) {
      final itemCat = (item['category'] ?? '').toString().trim();
      final isAll = activeCat == null ||
          activeCat == 'الكل' ||
          activeCat.toLowerCase() == 'all';
      if (!isAll && itemCat.isNotEmpty && itemCat != activeCat) {
        return false;
      }
      if (_query.isEmpty) return true;
      final q = _query.toLowerCase();
      final itemTitle = (item['title'] ?? '').toString().toLowerCase();
      final itemSub = (item['subtitle'] ?? '').toString().toLowerCase();
      return itemTitle.contains(q) ||
          itemSub.contains(q) ||
          itemCat.toLowerCase().contains(q);
    }).toList(growable: false);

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
          const SizedBox(height: 10),
        ],
        TextField(
          controller: _searchController,
          onChanged: (v) => setState(() => _query = v.trim()),
          decoration: InputDecoration(
            hintText: placeholder,
            prefixIcon: Icon(
              Icons.search_outlined,
              size: 18,
              color: tokens.textSecondary,
            ),
            suffixIcon: _query.isNotEmpty
                ? IconButton(
                    icon: const Icon(Icons.close_outlined, size: 16),
                    onPressed: () {
                      _searchController.clear();
                      setState(() => _query = '');
                    },
                  )
                : null,
          ),
        ),
        if (categories.isNotEmpty) ...[
          const SizedBox(height: 10),
          SizedBox(
            height: 34,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: categories.length,
              separatorBuilder: (context, index) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final cat = categories[index];
                final selected = cat == activeCat;
                return InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: () => setState(() => _selectedCategory = cat),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: selected
                          ? theme.colorScheme.primary
                          : theme.colorScheme.surface,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                        color: selected
                            ? theme.colorScheme.primary
                            : tokens.border,
                        width: 1,
                      ),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      cat,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: selected
                            ? theme.colorScheme.onPrimary
                            : tokens.textSecondary,
                        fontWeight:
                            selected ? FontWeight.w600 : FontWeight.w500,
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
        const SizedBox(height: 12),
        if (filtered.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              borderRadius: BorderRadius.circular(tokens.radius),
              border: Border.all(color: tokens.border, width: 1),
            ),
            child: Text(
              'لا توجد نتائج مطابقة للبحث.',
              textAlign: TextAlign.center,
              style: theme.textTheme.bodySmall,
            ),
          )
        else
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
              itemCount: filtered.length,
              separatorBuilder: (context, index) => Divider(
                height: 1,
                thickness: 1,
                color: tokens.border,
              ),
              itemBuilder: (context, index) {
                final item = filtered[index];
                final itemTitle = (item['title'] ?? '').toString().trim();
                final itemSubtitle = (item['subtitle'] ?? '').toString().trim();
                final trailing = (item['trailing'] ?? '').toString().trim();
                final action = item['action'];

                return InkWell(
                  onTap: action == null || action.toString().trim().isEmpty
                      ? null
                      : () => widget.actionHandler.handle(context, action),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 12,
                    ),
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
                                ),
                              ),
                              if (itemSubtitle.isNotEmpty) ...[
                                const SizedBox(height: 2),
                                Text(
                                  itemSubtitle,
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: tokens.textSecondary,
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
                              border:
                                  Border.all(color: tokens.border, width: 1),
                            ),
                            child: Text(
                              trailing,
                              style: theme.textTheme.labelSmall?.copyWith(
                                color: theme.colorScheme.primary,
                                fontWeight: FontWeight.w600,
                              ),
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
