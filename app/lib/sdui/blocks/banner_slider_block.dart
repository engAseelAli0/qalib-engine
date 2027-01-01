import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_action_handler.dart';
import '../sdui_models.dart';

/// Renders the `banner_slider` SDUI block using a clean horizontal [PageView]
/// with subtle dot indicators and safe HTTPS image fade-in.
class BannerSliderBlock extends StatefulWidget {
  const BannerSliderBlock({
    super.key,
    required this.block,
    required this.actionHandler,
  });

  final SduiBlock block;
  final SduiActionHandler actionHandler;

  @override
  State<BannerSliderBlock> createState() => _BannerSliderBlockState();
}

class _BannerSliderBlockState extends State<BannerSliderBlock> {
  final PageController _controller = PageController();
  int _currentIndex = 0;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final slides = widget.block.mapListProp('slides');
    if (slides.isEmpty) return const SizedBox.shrink();

    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);
    final height =
        widget.block.doubleProp('height', fallback: 176).clamp(120.0, 280.0);

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        SizedBox(
          height: height,
          child: PageView.builder(
            controller: _controller,
            itemCount: slides.length,
            onPageChanged: (index) => setState(() => _currentIndex = index),
            itemBuilder: (context, index) {
              final slide = slides[index];
              final title = (slide['title'] ?? '').toString().trim();
              final subtitle = (slide['subtitle'] ?? '').toString().trim();
              final imageUrl = (slide['image_url'] ?? '').toString().trim();
              final bgColor = DynamicThemeConfig.parseHexColor(
                    slide['background_color']?.toString(),
                  ) ??
                  theme.colorScheme.primary;
              final action = slide['action'];
              final hasImage = _isSafeHttps(imageUrl);

              return ClipRRect(
                borderRadius: BorderRadius.circular(tokens.radius),
                child: Material(
                  color: bgColor,
                  child: InkWell(
                    onTap: action == null || action.toString().trim().isEmpty
                        ? null
                        : () => widget.actionHandler.handle(context, action),
                    child: Stack(
                      fit: StackFit.expand,
                      children: <Widget>[
                        if (hasImage) ...[
                          Image.network(
                            imageUrl,
                            fit: BoxFit.cover,
                            frameBuilder: (context, child, frame, wasSync) {
                              if (wasSync) return child;
                              return AnimatedOpacity(
                                opacity: frame == null ? 0.0 : 1.0,
                                duration: const Duration(milliseconds: 220),
                                child: child,
                              );
                            },
                            errorBuilder: (context, error, stackTrace) =>
                                const SizedBox.shrink(),
                          ),
                          ColoredBox(
                            color:
                                const Color(0xFF09090B).withValues(alpha: 0.52),
                          ),
                        ],
                        Padding(
                          padding: const EdgeInsets.all(18),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.end,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              if (title.isNotEmpty)
                                Text(
                                  title,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: theme.textTheme.titleLarge?.copyWith(
                                    color: Colors.white,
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
                                    color: Colors.white.withValues(alpha: 0.9),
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
            },
          ),
        ),
        if (slides.length > 1) ...[
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List<Widget>.generate(slides.length, (i) {
              final active = i == _currentIndex;
              return AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                margin: const EdgeInsets.symmetric(horizontal: 3),
                width: active ? 18 : 6,
                height: 6,
                decoration: BoxDecoration(
                  color: active ? theme.colorScheme.primary : tokens.border,
                  borderRadius: BorderRadius.circular(3),
                ),
              );
            }),
          ),
        ],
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
