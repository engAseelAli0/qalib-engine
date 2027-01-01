import 'package:material_ui/material_ui.dart';

import '../theme/dynamic_theme.dart';

/// Calm, restrained maintenance screen triggered when
/// `tenant_configs.feature_flags['maintenance_mode'] == true`.
class MaintenanceScreen extends StatelessWidget {
  const MaintenanceScreen({
    super.key,
    required this.appTitle,
    this.message,
    required this.onRetry,
    this.onSwitchTenant,
  });

  final String appTitle;
  final String? message;
  final VoidCallback onRetry;
  final VoidCallback? onSwitchTenant;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Material(
                color: theme.colorScheme.surface,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(tokens.radius),
                  side: BorderSide(color: tokens.border, width: 1),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: <Widget>[
                      Center(
                        child: Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            color: theme.scaffoldBackgroundColor,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: tokens.border, width: 1),
                          ),
                          child: Icon(
                            Icons.build_outlined,
                            size: 22,
                            color: tokens.textPrimary,
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        'التطبيق في وضع الصيانة',
                        textAlign: TextAlign.center,
                        style: theme.textTheme.headlineSmall,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        appTitle,
                        textAlign: TextAlign.center,
                        style: theme.textTheme.labelLarge?.copyWith(
                          color: theme.colorScheme.primary,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        message ??
                            'نقوم حالياً ببعض التحديثات لتحسين الخدمة. سيتم استعادة الوصول تلقائياً فور الانتهاء.',
                        textAlign: TextAlign.center,
                        style: theme.textTheme.bodyMedium,
                      ),
                      const SizedBox(height: 22),
                      ElevatedButton.icon(
                        onPressed: onRetry,
                        icon: const Icon(Icons.refresh_outlined, size: 18),
                        label: const Text('إعادة المحاولة'),
                      ),
                      if (onSwitchTenant != null) ...[
                        const SizedBox(height: 10),
                        OutlinedButton.icon(
                          onPressed: onSwitchTenant,
                          icon: const Icon(Icons.swap_horiz_outlined, size: 18),
                          label: const Text('تبديل التطبيق'),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
