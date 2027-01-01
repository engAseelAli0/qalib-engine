import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders the `action_buttons` SDUI block supporting `navigate`, `whatsapp`,
/// `tel`, and `url` actions in a row or column layout.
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
    final layout = block.stringProp('layout', fallback: 'row').toLowerCase();
    final buttons = block.mapListProp('buttons');

    if (buttons.isEmpty) return const SizedBox.shrink();

    Widget buildOne(Map<String, dynamic> btn) {
      final label = (btn['label'] ?? 'إجراء').toString().trim();
      final actionType =
          (btn['action_type'] ?? btn['type'] ?? 'navigate').toString().trim();
      final target = (btn['target'] ?? '').toString().trim();
      final variant =
          (btn['variant'] ?? 'primary').toString().trim().toLowerCase();

      final icon = switch (actionType.toLowerCase()) {
        'tel' || 'phone' || 'call' => Icons.call_outlined,
        'whatsapp' || 'wa' => Icons.chat_outlined,
        'url' || 'https' || 'map' => Icons.open_in_new_outlined,
        _ => Icons.arrow_back_outlined,
      };

      final actionPayload = target.isEmpty
          ? null
          : <String, dynamic>{
              'type': actionType,
              'target': target,
            };

      final onPressed = actionPayload == null
          ? null
          : () => actionHandler.handle(context, actionPayload);

      if (variant == 'secondary' || variant == 'outlined') {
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
        if (layout == 'column')
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              for (var i = 0; i < buttons.length; i++) ...[
                buildOne(buttons[i]),
                if (i < buttons.length - 1) const SizedBox(height: 10),
              ],
            ],
          )
        else
          Row(
            children: <Widget>[
              for (var i = 0; i < buttons.length; i++) ...[
                Expanded(child: buildOne(buttons[i])),
                if (i < buttons.length - 1) const SizedBox(width: 10),
              ],
            ],
          ),
      ],
    );
  }
}
