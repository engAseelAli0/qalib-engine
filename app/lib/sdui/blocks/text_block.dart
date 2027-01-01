import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_models.dart';

/// Renders the `text_block` SDUI block with configurable title, body, size, and alignment.
class TextBlockWidget extends StatelessWidget {
  const TextBlockWidget({super.key, required this.block});

  final SduiBlock block;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    final title = block.stringProp('title').trim();
    final body = block.stringProp('body').trim();
    final size = block.stringProp('size', fallback: 'md').toLowerCase();
    final align = block.stringProp('align', fallback: 'start').toLowerCase();

    if (title.isEmpty && body.isEmpty) return const SizedBox.shrink();

    final textAlign = switch (align) {
      'center' => TextAlign.center,
      'end' => TextAlign.end,
      _ => TextAlign.start,
    };

    final crossAlign = switch (align) {
      'center' => CrossAxisAlignment.center,
      'end' => CrossAxisAlignment.end,
      _ => CrossAxisAlignment.start,
    };

    final titleStyle = switch (size) {
      'lg' => theme.textTheme.headlineSmall,
      'sm' => theme.textTheme.titleSmall,
      _ => theme.textTheme.titleMedium,
    };

    final bodyStyle = switch (size) {
      'lg' => theme.textTheme.bodyLarge?.copyWith(color: tokens.textSecondary),
      'sm' => theme.textTheme.bodySmall?.copyWith(color: tokens.textSecondary),
      _ => theme.textTheme.bodyMedium?.copyWith(color: tokens.textSecondary),
    };

    return Column(
      crossAxisAlignment: crossAlign,
      children: <Widget>[
        if (title.isNotEmpty)
          Text(
            title,
            textAlign: textAlign,
            style: titleStyle?.copyWith(
              color: tokens.textPrimary,
              fontWeight: FontWeight.w700,
            ),
          ),
        if (body.isNotEmpty) ...[
          if (title.isNotEmpty) const SizedBox(height: 6),
          Text(
            body,
            textAlign: textAlign,
            style: bodyStyle?.copyWith(height: 1.6),
          ),
        ],
      ],
    );
  }
}
