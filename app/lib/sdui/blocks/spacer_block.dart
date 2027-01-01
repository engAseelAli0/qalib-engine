import 'package:material_ui/material_ui.dart';

import '../sdui_models.dart';

/// Renders the `spacer` SDUI block.
class SpacerBlock extends StatelessWidget {
  const SpacerBlock({super.key, required this.block});

  final SduiBlock block;

  @override
  Widget build(BuildContext context) {
    final height = block.doubleProp('height', fallback: 16).clamp(0.0, 200.0);
    return SizedBox(height: height);
  }
}
