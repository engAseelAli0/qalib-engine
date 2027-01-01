import 'package:material_ui/material_ui.dart';

import '../models/tenant_models.dart';
import '../state/tenant_session_controller.dart';
import '../theme/dynamic_theme.dart';

/// Minimal, high-trust onboarding & tenant switcher screen.
class TenantSelectorScreen extends StatefulWidget {
  const TenantSelectorScreen({
    super.key,
    required this.controller,
  });

  final TenantSessionController controller;

  @override
  State<TenantSelectorScreen> createState() => _TenantSelectorScreenState();
}

class _TenantSelectorScreenState extends State<TenantSelectorScreen> {
  final TextEditingController _slugController = TextEditingController();

  @override
  void initState() {
    super.initState();
    final currentSlug = widget.controller.activeTenant?.slug;
    if (currentSlug != null && currentSlug.isNotEmpty) {
      _slugController.text = currentSlug;
    }
  }

  @override
  void dispose() {
    _slugController.dispose();
    super.dispose();
  }

  Future<void> _submitSlug() async {
    await widget.controller.selectTenantBySlug(_slugController.text);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);
    final controller = widget.controller;
    final hasActiveTenant = controller.activeBundle != null;

    return Scaffold(
      appBar: AppBar(
        leading: hasActiveTenant
            ? IconButton(
                tooltip: 'رجوع',
                icon: const Icon(Icons.close_outlined, size: 20),
                onPressed: controller.closeTenantSelector,
              )
            : null,
        title: Row(
          children: <Widget>[
            Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: theme.scaffoldBackgroundColor,
                borderRadius: BorderRadius.circular(7),
                border: Border.all(color: tokens.border, width: 1),
              ),
              child: Icon(
                Icons.layers_outlined,
                size: 16,
                color: tokens.textPrimary,
              ),
            ),
            const SizedBox(width: 10),
            Text(
              'qalib-engine',
              style: QalibTypography.mono(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: tokens.textPrimary,
              ),
            ),
          ],
        ),
        actions: <Widget>[
          IconButton(
            tooltip: 'تحديث القائمة',
            icon: const Icon(Icons.refresh_outlined, size: 20),
            onPressed: controller.refreshActiveTenants,
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: <Widget>[
                const SizedBox(height: 8),
                Text(
                  'اختر التطبيق',
                  style: theme.textTheme.headlineSmall,
                ),
                const SizedBox(height: 4),
                Text(
                  'أدخل معرّف المؤسسة أو اختر من التطبيقات النشطة للبدء فوراً.',
                  style: theme.textTheme.bodyMedium,
                ),
                const SizedBox(height: 20),

                // Slug input card
                Material(
                  color: theme.colorScheme.surface,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(tokens.radius),
                    side: BorderSide(color: tokens.border, width: 1),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: <Widget>[
                        Text(
                          'معرّف التطبيق (Slug)',
                          style: theme.textTheme.labelMedium?.copyWith(
                            color: tokens.textPrimary,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 8),
                        TextField(
                          controller: _slugController,
                          textDirection: TextDirection.ltr,
                          textInputAction: TextInputAction.go,
                          style: QalibTypography.mono(
                            fontSize: 13,
                            color: tokens.textPrimary,
                          ),
                          onSubmitted: (_) => _submitSlug(),
                          decoration: const InputDecoration(
                            hintText: 'clinic-noor',
                            prefixIcon: Icon(Icons.tag_outlined, size: 18),
                          ),
                        ),
                        if (controller.errorMessage != null) ...[
                          const SizedBox(height: 12),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 10,
                            ),
                            decoration: BoxDecoration(
                              color: theme.colorScheme.error
                                  .withValues(alpha: 0.06),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color: theme.colorScheme.error
                                    .withValues(alpha: 0.25),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: <Widget>[
                                Text(
                                  controller.errorMessage!,
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: theme.colorScheme.error,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                if (controller.errorDetail != null &&
                                    controller.errorDetail!.isNotEmpty) ...[
                                  const SizedBox(height: 6),
                                  Directionality(
                                    textDirection: TextDirection.ltr,
                                    child: SelectableText(
                                      controller.errorDetail!,
                                      style: QalibTypography.mono(
                                        fontSize: 11,
                                        color: theme.colorScheme.error
                                            .withValues(alpha: 0.85),
                                        height: 1.4,
                                      ),
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                        const SizedBox(height: 12),
                        ElevatedButton(
                          onPressed: controller.isSwitchingTenant
                              ? null
                              : _submitSlug,
                          child: controller.isSwitchingTenant
                              ? const SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Text('فتح التطبيق'),
                        ),
                      ],
                    ),
                  ),
                ),

                const SizedBox(height: 24),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: Text(
                        'التطبيقات النشطة',
                        style: theme.textTheme.titleSmall?.copyWith(
                          color: tokens.textPrimary,
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: theme.colorScheme.surface,
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(color: tokens.border, width: 1),
                      ),
                      child: Text(
                        '${controller.activeTenants.length}',
                        style: QalibTypography.mono(
                          fontSize: 11,
                          color: tokens.textSecondary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),

                if (controller.activeTenants.isEmpty)
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.surface,
                      borderRadius: BorderRadius.circular(tokens.radius),
                      border: Border.all(color: tokens.border, width: 1),
                    ),
                    child: Text(
                      'لا توجد تطبيقات محمّلة حالياً. أدخل المعرّف أعلاه أو اضغط على زر التحديث.',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodySmall,
                    ),
                  )
                else
                  Material(
                    color: theme.colorScheme.surface,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(tokens.radius),
                      side: BorderSide(color: tokens.border, width: 1),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: ListView.separated(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: controller.activeTenants.length,
                      separatorBuilder: (context, index) => Divider(
                        height: 1,
                        thickness: 1,
                        color: tokens.border,
                      ),
                      itemBuilder: (context, index) {
                        final Tenant tenant = controller.activeTenants[index];
                        final isSelected =
                            controller.activeTenant?.slug == tenant.slug;
                        final initial = tenant.name.trim().isNotEmpty
                            ? tenant.name.trim().characters.first
                            : 'Q';

                        return InkWell(
                          onTap: controller.isSwitchingTenant
                              ? null
                              : () {
                                  _slugController.text = tenant.slug;
                                  controller.selectTenantBySlug(tenant.slug);
                                },
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 12,
                            ),
                            child: Row(
                              children: <Widget>[
                                Container(
                                  width: 38,
                                  height: 38,
                                  decoration: BoxDecoration(
                                    color: isSelected
                                        ? theme.colorScheme.primary
                                        : theme.scaffoldBackgroundColor,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(
                                      color: isSelected
                                          ? theme.colorScheme.primary
                                          : tokens.border,
                                      width: 1,
                                    ),
                                  ),
                                  alignment: Alignment.center,
                                  child: Text(
                                    initial,
                                    style: theme.textTheme.titleSmall?.copyWith(
                                      color: isSelected
                                          ? theme.colorScheme.onPrimary
                                          : tokens.textPrimary,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: <Widget>[
                                      Text(
                                        tenant.name,
                                        style:
                                            theme.textTheme.titleSmall?.copyWith(
                                          color: tokens.textPrimary,
                                        ),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        tenant.slug,
                                        textDirection: TextDirection.ltr,
                                        style: QalibTypography.mono(
                                          fontSize: 11,
                                          color: tokens.textSecondary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                if (isSelected)
                                  Icon(
                                    Icons.check_outlined,
                                    size: 18,
                                    color: theme.colorScheme.primary,
                                  )
                                else
                                  Icon(
                                    Icons.chevron_right_outlined,
                                    size: 18,
                                    color: tokens.textSecondary,
                                  ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
