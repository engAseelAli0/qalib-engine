import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_icon_mapper.dart';
import '../sdui_models.dart';

/// Renders `bento_grid`: an asymmetric bento layout supporting `full`, `half`,
/// and `tall` cells with icon/image, title, subtitle, meta badge, and action.
class BentoGridBlock extends StatelessWidget {
  const BentoGridBlock({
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
    final cells = block.mapListProp('cells');

    if (cells.isEmpty) return const SizedBox.shrink();

    Widget buildCell(Map<String, dynamic> cell, {double minHeight = 112}) {
      final cellTitle = (cell['title'] ?? '').toString().trim();
      final subtitle = (cell['subtitle'] ?? '').toString().trim();
      final meta = (cell['meta'] ?? '').toString().trim();
      final iconName = (cell['icon'] ?? 'star_rounded').toString().trim();
      final imageUrl = (cell['image_url'] ?? '').toString().trim();
      final action = cell['action'];
      final hasImage = _isSafeHttps(imageUrl);

      final decoration = tokens.surfaceLanguage == QalibSurfaceLanguage.editorial
          ? BoxDecoration(
              color: theme.colorScheme.surface,
              borderRadius: BorderRadius.circular(tokens.radius),
              border: Border.all(color: tokens.border, width: 1),
            )
          : tokens.cardDecoration(context);

      return Container(
        constraints: BoxConstraints(minHeight: minHeight),
        decoration: decoration,
        clipBehavior: Clip.antiAlias,
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: action == null || action.toString().trim().isEmpty
                ? null
                : () => actionHandler.handle(context, action),
            child: Stack(
              children: <Widget>[
                if (hasImage) ...[
                  Positioned.fill(
                    child: Image.network(
                      imageUrl,
                      fit: BoxFit.cover,
                      errorBuilder: (_, _, _) => const SizedBox.shrink(),
                    ),
                  ),
                  Positioned.fill(
                    child: ColoredBox(
                      color: const Color(0xFF09090B).withValues(alpha: 0.55),
                    ),
                  ),
                ],
                Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: <Widget>[
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: <Widget>[
                          Container(
                            width: 30,
                            height: 30,
                            decoration: BoxDecoration(
                              color: hasImage
                                  ? Colors.white.withValues(alpha: 0.18)
                                  : theme.colorScheme.primary
                                      .withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Icon(
                              mapSduiIcon(iconName),
                              size: 16,
                              color: hasImage
                                  ? Colors.white
                                  : theme.colorScheme.primary,
                            ),
                          ),
                          if (meta.isNotEmpty)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: hasImage
                                    ? Colors.white.withValues(alpha: 0.2)
                                    : theme.colorScheme.primary
                                        .withValues(alpha: 0.12),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                meta,
                                style: theme.textTheme.labelSmall?.copyWith(
                                  color: hasImage
                                      ? Colors.white
                                      : theme.colorScheme.primary,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            cellTitle,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.titleSmall?.copyWith(
                              color: hasImage ? Colors.white : tokens.textPrimary,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          if (subtitle.isNotEmpty) ...[
                            const SizedBox(height: 4),
                            Text(
                              subtitle,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: hasImage
                                    ? Colors.white.withValues(alpha: 0.85)
                                    : tokens.textSecondary,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    // Group cells into responsive asymmetric rows (full, tall+pair, half+half)
    final rows = <Widget>[];
    var i = 0;
    while (i < cells.length) {
      final cell = cells[i];
      final span = (cell['span'] ?? 'half').toString().trim().toLowerCase();
      if (span == 'full') {
        rows.add(buildCell(cell, minHeight: 118));
        i += 1;
      } else if (span == 'tall' && i + 2 < cells.length) {
        rows.add(
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                Expanded(child: buildCell(cell, minHeight: 200)),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    children: <Widget>[
                      Expanded(child: buildCell(cells[i + 1], minHeight: 95)),
                      const SizedBox(height: 10),
                      Expanded(child: buildCell(cells[i + 2], minHeight: 95)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
        i += 3;
      } else {
        final next = i + 1 < cells.length ? cells[i + 1] : null;
        final nextIsFull =
            next != null && (next['span'] ?? '').toString().toLowerCase() == 'full';
        if (next != null && !nextIsFull) {
          rows.add(
            IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  Expanded(child: buildCell(cell, minHeight: 112)),
                  const SizedBox(width: 10),
                  Expanded(child: buildCell(next, minHeight: 112)),
                ],
              ),
            ),
          );
          i += 2;
        } else {
          rows.add(buildCell(cell, minHeight: 112));
          i += 1;
        }
      }
      if (i < cells.length) {
        rows.add(const SizedBox(height: 10));
      }
    }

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
          const SizedBox(height: 12),
        ],
        ...rows,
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
