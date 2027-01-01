import 'package:material_ui/material_ui.dart';

import '../theme/dynamic_theme.dart';

/// Understated shimmer skeleton loader replacing big centered spinners.
class QalibScreenSkeleton extends StatefulWidget {
  const QalibScreenSkeleton({super.key});

  @override
  State<QalibScreenSkeleton> createState() => _QalibScreenSkeletonState();
}

class _QalibScreenSkeletonState extends State<QalibScreenSkeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final tokens = QalibThemeTokens.of(context);
    final surface = Theme.of(context).colorScheme.surface;

    return Scaffold(
      appBar: AppBar(
        title: AnimatedBuilder(
          animation: _controller,
          builder: (context, _) {
            final shade = Color.lerp(
              const Color(0xFFE4E4E7),
              const Color(0xFFF4F4F5),
              _controller.value,
            )!;
            return Row(
              children: <Widget>[
                _Bone(width: 32, height: 32, radius: 8, color: shade),
                const SizedBox(width: 10),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    _Bone(width: 120, height: 12, radius: 4, color: shade),
                    const SizedBox(height: 6),
                    _Bone(width: 72, height: 9, radius: 4, color: shade),
                  ],
                ),
              ],
            );
          },
        ),
      ),
      body: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          final shade = Color.lerp(
            const Color(0xFFE4E4E7),
            const Color(0xFFF4F4F5),
            _controller.value,
          )!;

          return ListView(
            padding: const EdgeInsets.all(16),
            physics: const NeverScrollableScrollPhysics(),
            children: <Widget>[
              // Hero skeleton
              Container(
                height: 156,
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: surface,
                  borderRadius: BorderRadius.circular(tokens.radius),
                  border: Border.all(color: tokens.border, width: 1),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: <Widget>[
                    _Bone(width: 84, height: 20, radius: 6, color: shade),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        _Bone(width: 200, height: 16, radius: 4, color: shade),
                        const SizedBox(height: 8),
                        _Bone(width: 150, height: 12, radius: 4, color: shade),
                      ],
                    ),
                    _Bone(width: 108, height: 34, radius: 8, color: shade),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              // 2-column grid skeleton
              Row(
                children: <Widget>[
                  Expanded(child: _CardBone(shade: shade, tokens: tokens)),
                  const SizedBox(width: 12),
                  Expanded(child: _CardBone(shade: shade, tokens: tokens)),
                ],
              ),
              const SizedBox(height: 16),
              // List skeleton
              Container(
                decoration: BoxDecoration(
                  color: surface,
                  borderRadius: BorderRadius.circular(tokens.radius),
                  border: Border.all(color: tokens.border, width: 1),
                ),
                child: Column(
                  children: <Widget>[
                    _ListRowBone(shade: shade),
                    Divider(height: 1, color: tokens.border),
                    _ListRowBone(shade: shade),
                    Divider(height: 1, color: tokens.border),
                    _ListRowBone(shade: shade),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _CardBone extends StatelessWidget {
  const _CardBone({required this.shade, required this.tokens});

  final Color shade;
  final QalibThemeTokens tokens;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 112,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(tokens.radius),
        border: Border.all(color: tokens.border, width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: <Widget>[
          _Bone(width: 34, height: 34, radius: 8, color: shade),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              _Bone(width: 90, height: 12, radius: 4, color: shade),
              const SizedBox(height: 6),
              _Bone(width: 60, height: 10, radius: 4, color: shade),
            ],
          ),
        ],
      ),
    );
  }
}

class _ListRowBone extends StatelessWidget {
  const _ListRowBone({required this.shade});

  final Color shade;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      child: Row(
        children: <Widget>[
          _Bone(width: 36, height: 36, radius: 8, color: shade),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                _Bone(width: 140, height: 12, radius: 4, color: shade),
                const SizedBox(height: 6),
                _Bone(width: 200, height: 10, radius: 4, color: shade),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Bone extends StatelessWidget {
  const _Bone({
    required this.width,
    required this.height,
    required this.radius,
    required this.color,
  });

  final double width;
  final double height;
  final double radius;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(radius),
      ),
    );
  }
}
