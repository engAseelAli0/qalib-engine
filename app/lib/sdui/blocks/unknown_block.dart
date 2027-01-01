import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_models.dart';

/// Graceful fallback widget shown when an unsupported or unknown block type
/// arrives from the server. Ensures the SDUI renderer never crashes.
class UnknownBlockWidget extends StatelessWidget {
  const UnknownBlockWidget({super.key, required this.block});

  final SduiBlock block;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: tokens.border, width: 1),
      ),
      child: Row(
        children: <Widget>[
          Icon(
            Icons.extension_off_outlined,
            size: 18,
            color: tokens.textSecondary,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'عنصر غير مدعوم في هذا الإصدار (${block.type})',
              style: theme.textTheme.bodySmall?.copyWith(
                color: tokens.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
