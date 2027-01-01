import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_models.dart';

/// Renders the `divider` SDUI block with optional centered label.
class DividerBlock extends StatelessWidget {
  const DividerBlock({super.key, required this.block});

  final SduiBlock block;

  @override
  Widget build(BuildContext context) {
    final tokens = QalibThemeTokens.of(context);
    final label = block.stringProp('label').trim();
    final thickness =
        block.doubleProp('thickness', fallback: 1).clamp(1.0, 4.0);

    if (label.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Divider(
          height: thickness,
          thickness: thickness,
          color: tokens.border,
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(
        children: <Widget>[
          Expanded(
            child: Divider(
              height: thickness,
              thickness: thickness,
              color: tokens.border,
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            child: Text(
              label,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: tokens.textSecondary,
                  ),
            ),
          ),
          Expanded(
            child: Divider(
              height: thickness,
              thickness: thickness,
              color: tokens.border,
            ),
          ),
        ],
      ),
    );
  }
}
