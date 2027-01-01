import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders the `action_buttons` SDUI block supporting 3 variants:
/// - `grid`: 2-column icon tiles.
/// - `pills`: horizontal wrapping rounded pill buttons.
/// - `stacked`: full-width stacked buttons.
/// Backward-compatible with legacy `layout: 'row' | 'column'`.
class ActionButtonsBlock extends StatelessWidget {
  const ActionButtonsBlock({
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
    final rawVariant = block.stringProp('variant').trim().toLowerCase();
    final layout = block.stringProp('layout', fallback: 'row').toLowerCase();
    final variant = switch (rawVariant) {
      'grid' || 'pills' || 'stacked' => rawVariant,
      _ => layout == 'column' ? 'stacked' : 'grid',
    };
    final buttons = block.mapListProp('buttons');

    if (buttons.isEmpty) return const SizedBox.shrink();

    IconData resolveIcon(String actionType) {
      return switch (actionType.toLowerCase()) {
        'tel' || 'phone' || 'call' => Icons.call_outlined,
        'whatsapp' || 'wa' => Icons.chat_outlined,
        'url' || 'https' || 'map' => Icons.open_in_new_outlined,
        _ => Icons.arrow_back_outlined,
      };
    }

    VoidCallback? resolveTap(String actionType, String target) {
      if (target.isEmpty) return null;
      return () => actionHandler.handle(context, <String, dynamic>{
            'type': actionType,
            'target': target,
          });
    }

    Widget buildStackedButton(Map<String, dynamic> btn) {
      final label = (btn['label'] ?? 'إجراء').toString().trim();
      final actionType =
          (btn['action_type'] ?? btn['type'] ?? 'navigate').toString().trim();
      final target = (btn['target'] ?? '').toString().trim();
      final btnStyle =
          (btn['variant'] ?? 'primary').toString().trim().toLowerCase();
      final icon = resolveIcon(actionType);
      final onPressed = resolveTap(actionType, target);

      if (btnStyle == 'secondary' || btnStyle == 'outlined') {
        return OutlinedButton.icon(
          onPressed: onPressed,
          icon: Icon(icon, size: 17),
          label: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
        );
      }
      return ElevatedButton.icon(
        onPressed: onPressed,
        icon: Icon(icon, size: 17),
        label: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
      );
    }

    Widget buildGridTile(Map<String, dynamic> btn) {
      final label = (btn['label'] ?? 'إجراء').toString().trim();
      final actionType =
          (btn['action_type'] ?? btn['type'] ?? 'navigate').toString().trim();
      final target = (btn['target'] ?? '').toString().trim();
      final isSecondary =
          (btn['variant'] ?? 'primary').toString().trim().toLowerCase() !=
              'primary';
      final icon = resolveIcon(actionType);
      final onPressed = resolveTap(actionType, target);

      final bg = isSecondary ? theme.colorScheme.surface : theme.colorScheme.primary;
      final fg = isSecondary ? tokens.textPrimary : theme.colorScheme.onPrimary;

      return Container(
        decoration: isSecondary
            ? tokens.cardDecoration(context)
            : BoxDecoration(
                color: bg,
                borderRadius: BorderRadius.circular(tokens.radius),
              ),
        clipBehavior: Clip.antiAlias,
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: onPressed,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  Icon(icon, size: 22, color: fg),
                  const SizedBox(height: 6),
                  Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: theme.textTheme.labelMedium?.copyWith(
                      color: fg,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    Widget buildPill(Map<String, dynamic> btn) {
      final label = (btn['label'] ?? 'إجراء').toString().trim();
      final actionType =
          (btn['action_type'] ?? btn['type'] ?? 'navigate').toString().trim();
      final target = (btn['target'] ?? '').toString().trim();
      final isSecondary =
          (btn['variant'] ?? 'primary').toString().trim().toLowerCase() !=
              'primary';
      final icon = resolveIcon(actionType);
      final onPressed = resolveTap(actionType, target);

      final pillShape = const StadiumBorder();
      if (isSecondary) {
        return OutlinedButton.icon(
          onPressed: onPressed,
          style: OutlinedButton.styleFrom(
            shape: pillShape,
            minimumSize: const Size(0, 38),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          ),
          icon: Icon(icon, size: 16),
          label: Text(label),
        );
      }
      return ElevatedButton.icon(
        onPressed: onPressed,
        style: ElevatedButton.styleFrom(
          shape: pillShape,
          minimumSize: const Size(0, 38),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        ),
        icon: Icon(icon, size: 16),
        label: Text(label),
      );
    }

    Widget body;
    if (variant == 'pills') {
      body = Wrap(
        spacing: 8,
        runSpacing: 8,
        children: buttons.map(buildPill).toList(growable: false),
      );
    } else if (variant == 'grid') {
      final rows = <Widget>[];
      for (var i = 0; i < buttons.length; i += 2) {
        rows.add(
          Row(
            children: <Widget>[
              Expanded(child: buildGridTile(buttons[i])),
              const SizedBox(width: 10),
              Expanded(
                child: i + 1 < buttons.length
                    ? buildGridTile(buttons[i + 1])
                    : const SizedBox.shrink(),
              ),
            ],
          ),
        );
        if (i + 2 < buttons.length) {
          rows.add(const SizedBox(height: 10));
        }
      }
      body = Column(children: rows);
    } else {
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          for (var i = 0; i < buttons.length; i++) ...[
            buildStackedButton(buttons[i]),
            if (i < buttons.length - 1) const SizedBox(height: 10),
          ],
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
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
        body,
      ],
    );
  }
}
