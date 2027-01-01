import 'package:material_ui/material_ui.dart';

import '../sdui_action_handler.dart';
import '../sdui_icon_mapper.dart';
import '../sdui_models.dart';

/// Renders the `button` SDUI block with crisp studio proportions and outline icons.
class ButtonBlock extends StatelessWidget {
  const ButtonBlock({
    super.key,
    required this.block,
    required this.actionHandler,
  });

  final SduiBlock block;
  final SduiActionHandler actionHandler;

  @override
  Widget build(BuildContext context) {
    final label = block.stringProp('label', fallback: 'متابعة').trim();
    final variant =
        block.stringProp('variant', fallback: 'primary').toLowerCase();
    final fullWidth = block.boolProp('full_width', fallback: true);
    final iconName = block.stringProp('icon').trim();
    final action = block.props['action'];

    final onPressed = action == null
        ? null
        : () => actionHandler.handle(context, action);

    final iconWidget = iconName.isNotEmpty
        ? Icon(mapSduiIcon(iconName), size: 18)
        : null;

    Widget button;
    if (variant == 'secondary' || variant == 'outlined') {
      button = iconWidget != null
          ? OutlinedButton.icon(
              onPressed: onPressed,
              icon: iconWidget,
              label: Text(label),
            )
          : OutlinedButton(
              onPressed: onPressed,
              child: Text(label),
            );
    } else if (variant == 'text') {
      button = iconWidget != null
          ? TextButton.icon(
              onPressed: onPressed,
              icon: iconWidget,
              label: Text(label),
            )
          : TextButton(
              onPressed: onPressed,
              child: Text(label),
            );
    } else {
      button = iconWidget != null
          ? ElevatedButton.icon(
              onPressed: onPressed,
              icon: iconWidget,
              label: Text(label),
            )
          : ElevatedButton(
              onPressed: onPressed,
              child: Text(label),
            );
    }

    if (fullWidth) {
      return SizedBox(width: double.infinity, child: button);
    }
    return Align(alignment: AlignmentDirectional.centerStart, child: button);
  }
}
