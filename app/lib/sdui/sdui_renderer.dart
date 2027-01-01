import 'package:material_ui/material_ui.dart';

import '../theme/dynamic_theme.dart';
import 'blocks/action_buttons_block.dart';
import 'blocks/banner_slider_block.dart';
import 'blocks/bento_grid_block.dart';
import 'blocks/button_block.dart';
import 'blocks/card_list_block.dart';
import 'blocks/category_tabs_block.dart';
import 'blocks/divider_block.dart';
import 'blocks/dynamic_form_block.dart';
import 'blocks/editorial_list_block.dart';
import 'blocks/floating_hero_block.dart';
import 'blocks/grid_actions_block.dart';
import 'blocks/hero_banner_block.dart';
import 'blocks/info_card_block.dart';
import 'blocks/list_items_block.dart';
import 'blocks/searchable_list_block.dart';
import 'blocks/spacer_block.dart';
import 'blocks/story_strip_block.dart';
import 'blocks/text_block.dart';
import 'blocks/unknown_block.dart';
import 'sdui_action_handler.dart';
import 'sdui_models.dart';

/// Callback invoked when a `form` / `dynamic_form` block submits its validated payload.
typedef SduiFormSubmitCallback = Future<void> Function(
  String formId,
  Map<String, dynamic> payload,
);

/// Modular Server-Driven UI renderer.
///
/// Renders a parsed [SduiScreenPayload] into native Flutter widgets. Unknown
/// block types gracefully render [UnknownBlockWidget] instead of crashing.
class SduiRenderer extends StatelessWidget {
  const SduiRenderer({
    super.key,
    required this.payload,
    required this.actionHandler,
    required this.onFormSubmit,
    this.physics,
    this.shrinkWrap = false,
  });

  final SduiScreenPayload payload;
  final SduiActionHandler actionHandler;
  final SduiFormSubmitCallback onFormSubmit;
  final ScrollPhysics? physics;
  final bool shrinkWrap;

  @override
  Widget build(BuildContext context) {
    if (payload.blocks.isEmpty) {
      final tokens = QalibThemeTokens.of(context);
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.surface,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: tokens.border, width: 1),
                ),
                child: Icon(
                  Icons.layers_clear_outlined,
                  size: 22,
                  color: tokens.textSecondary,
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'لا توجد عناصر منشورة في هذه الشاشة بعد.',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
            ],
          ),
        ),
      );
    }

    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
        payload.screenPadding,
        payload.screenPadding,
        payload.screenPadding,
        payload.screenPadding + 16,
      ),
      physics: physics ?? const AlwaysScrollableScrollPhysics(),
      shrinkWrap: shrinkWrap,
      itemCount: payload.blocks.length,
      itemBuilder: (context, index) {
        final block = payload.blocks[index];
        return KeyedSubtree(
          key: ValueKey<String>('${block.id}_$index'),
          child: buildBlock(context, block),
        );
      },
    );
  }

  /// Dispatches a single [SduiBlock] to its modular widget builder.
  Widget buildBlock(BuildContext context, SduiBlock block) {
    switch (block.type) {
      case 'floating_hero':
        return FloatingHeroBlock(block: block, actionHandler: actionHandler);
      case 'bento_grid':
        return BentoGridBlock(block: block, actionHandler: actionHandler);
      case 'story_strip':
        return StoryStripBlock(block: block, actionHandler: actionHandler);
      case 'editorial_list':
        return EditorialListBlock(block: block, actionHandler: actionHandler);
      case 'category_tabs':
        return CategoryTabsBlock(block: block, actionHandler: actionHandler);
      case 'hero_banner':
        return HeroBannerBlock(block: block, actionHandler: actionHandler);
      case 'banner_slider':
        return BannerSliderBlock(block: block, actionHandler: actionHandler);
      case 'text_block':
        return TextBlockWidget(block: block);
      case 'card_list':
        return CardListBlock(block: block, actionHandler: actionHandler);
      case 'searchable_list':
        return SearchableListBlock(block: block, actionHandler: actionHandler);
      case 'action_buttons':
        return ActionButtonsBlock(block: block, actionHandler: actionHandler);
      case 'form':
      case 'dynamic_form':
        return DynamicFormBlock(block: block, onSubmit: onFormSubmit);
      case 'info_card':
        return InfoCardBlock(block: block, actionHandler: actionHandler);
      case 'spacer':
        return SpacerBlock(block: block);
      case 'divider':
        return DividerBlock(block: block);
      // Legacy aliases kept for full backward compatibility
      case 'grid_actions':
        return GridActionsBlock(block: block, actionHandler: actionHandler);
      case 'list_items':
        return ListItemsBlock(block: block, actionHandler: actionHandler);
      case 'button':
        return ButtonBlock(block: block, actionHandler: actionHandler);
      default:
        return UnknownBlockWidget(block: block);
    }
  }
}
