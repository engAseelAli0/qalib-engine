import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_icon_mapper.dart';
import '../sdui_models.dart';

/// Renders the `info_card` SDUI block with editorial clarity and 1px hairline border.
class InfoCardBlock extends StatelessWidget {
  const InfoCardBlock({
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
    final description = block.stringProp('description').trim();
    final badge = block.stringProp('badge').trim();
    final variant =
        block.stringProp('variant', fallback: 'tinted').toLowerCase();
    final iconData = mapSduiIcon(
      block.stringProp('icon'),
      fallback: Icons.info_outline,
    );
    final action = block.props['action'];

    final isTinted = variant == 'tinted';
    final bgColor = isTinted
        ? theme.colorScheme.primary.withValues(alpha: 0.05)
        : theme.colorScheme.surface;
    final borderColor = isTinted
        ? theme.colorScheme.primary.withValues(alpha: 0.22)
        : tokens.border;

    return Material(
      color: bgColor,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(tokens.radius),
        side: BorderSide(color: borderColor, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: action == null
            ? null
            : () => actionHandler.handle(context, action),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: theme.colorScheme.primary.withValues(alpha: 0.10),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(
                  iconData,
                  color: theme.colorScheme.primary,
                  size: 19,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: <Widget>[
                        Expanded(
                          child: Text(
                            title,
                            style: theme.textTheme.titleSmall?.copyWith(
                              color: tokens.textPrimary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        if (badge.isNotEmpty) ...[
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: theme.colorScheme.primary
                                  .withValues(alpha: 0.10),
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(
                                color: theme.colorScheme.primary
                                    .withValues(alpha: 0.22),
                                width: 1,
                              ),
                            ),
                            child: Text(
                              badge,
                              style: theme.textTheme.labelSmall?.copyWith(
                                color: theme.colorScheme.primary,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    if (description.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        description,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: tokens.textSecondary,
                          height: 1.55,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
