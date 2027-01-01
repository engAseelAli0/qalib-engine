import 'package:material_ui/material_ui.dart';

import '../models/tenant_models.dart';
import '../sdui/sdui_action_handler.dart';
import '../sdui/sdui_icon_mapper.dart';
import '../sdui/sdui_models.dart';
import '../sdui/sdui_renderer.dart';
import '../state/tenant_session_controller.dart';
import '../theme/dynamic_theme.dart';

/// Main shell rendering the active tenant's AppBar, slim offline banner,
/// AnimatedSwitcher SDUI screen body, and minimal flat hairline bottom bar.
class TenantShellScreen extends StatelessWidget {
  const TenantShellScreen({
    super.key,
    required this.controller,
  });

  final TenantSessionController controller;

  @override
  Widget build(BuildContext context) {
    final bundle = controller.activeBundle;
    if (bundle == null) return const SizedBox.shrink();

    final config = bundle.config;
    final currentScreen = controller.currentScreen;
    final tabs = config.tabs;
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    final selectedTabIndex = tabs.indexWhere(
      (t) =>
          t.routeKey == (currentScreen?.routeKey ?? controller.currentRouteKey),
    );

    final actionHandler = SduiActionHandler(
      onNavigate: controller.navigateToRoute,
    );

    final payload = SduiScreenPayload.fromJson(currentScreen?.publishedJson);

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: <Widget>[
            _TenantLogo(logoUrl: config.logoUrl, title: config.appTitle),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  Text(
                    config.appTitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: tokens.textPrimary,
                    ),
                  ),
                  if (currentScreen != null && currentScreen.title.isNotEmpty)
                    Text(
                      currentScreen.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: tokens.textSecondary,
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
        actions: <Widget>[
          if (controller.isSyncing)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              child: Center(
                child: SizedBox(
                  width: 15,
                  height: 15,
                  child: CircularProgressIndicator(
                    strokeWidth: 1.8,
                    color: theme.colorScheme.primary,
                  ),
                ),
              ),
            )
          else if (controller.isRealtimeConnected &&
              !controller.isOfflineFallback)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Tooltip(
                message: 'متصل بالتحديثات المباشرة',
                child: Container(
                  width: 7,
                  height: 7,
                  decoration: BoxDecoration(
                    color: tokens.success,
                    shape: BoxShape.circle,
                  ),
                ),
              ),
            ),
          IconButton(
            tooltip: 'تبديل التطبيق',
            icon: Icon(
              Icons.swap_horiz_outlined,
              size: 20,
              color: tokens.textSecondary,
            ),
            onPressed: controller.openTenantSelector,
          ),
        ],
      ),
      body: Column(
        children: <Widget>[
          // Sleek slim top banner when viewing cached/offline data
          AnimatedSize(
            duration: const Duration(milliseconds: 200),
            curve: Curves.easeOut,
            child: controller.isOfflineFallback
                ? Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF3C7),
                      border: Border(
                        bottom: BorderSide(
                          color: const Color(0xFFFDE68A),
                          width: 1,
                        ),
                      ),
                    ),
                    child: Row(
                      children: <Widget>[
                        const Icon(
                          Icons.cloud_off_outlined,
                          size: 15,
                          color: Color(0xFF92400E),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'عرض نسخة مخزنة محلياً — لا يوجد اتصال بالخادم حالياً',
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: const Color(0xFF92400E),
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                        GestureDetector(
                          onTap: () =>
                              controller.refreshActiveTenant(silent: false),
                          child: Text(
                            'تحديث',
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: const Color(0xFF92400E),
                              fontWeight: FontWeight.w700,
                              decoration: TextDecoration.underline,
                            ),
                          ),
                        ),
                      ],
                    ),
                  )
                : const SizedBox.shrink(),
          ),
          Expanded(
            child: RefreshIndicator(
              color: theme.colorScheme.primary,
              onRefresh: () => controller.refreshActiveTenant(silent: false),
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 200),
                switchInCurve: Curves.easeOut,
                switchOutCurve: Curves.easeIn,
                child: currentScreen == null
                    ? ListView(
                        key: const ValueKey<String>('empty_screen'),
                        physics: const AlwaysScrollableScrollPhysics(),
                        padding: const EdgeInsets.all(24),
                        children: <Widget>[
                          const SizedBox(height: 80),
                          Center(
                            child: Container(
                              width: 48,
                              height: 48,
                              decoration: BoxDecoration(
                                color: theme.colorScheme.surface,
                                borderRadius: BorderRadius.circular(10),
                                border:
                                    Border.all(color: tokens.border, width: 1),
                              ),
                              child: Icon(
                                Icons.web_asset_off_outlined,
                                size: 22,
                                color: tokens.textSecondary,
                              ),
                            ),
                          ),
                          const SizedBox(height: 14),
                          Text(
                            'لا توجد شاشات منشورة لهذا التطبيق حالياً.',
                            textAlign: TextAlign.center,
                            style: theme.textTheme.bodyMedium,
                          ),
                        ],
                      )
                    : SduiRenderer(
                        key: ValueKey<String>(
                          '${bundle.tenant.id}_${currentScreen.id}_v${currentScreen.version}',
                        ),
                        payload: payload,
                        actionHandler: actionHandler,
                        onFormSubmit: controller.submitFormForCurrentScreen,
                      ),
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: tabs.length >= 2
          ? _MinimalBottomBar(
              tabs: tabs,
              selectedIndex: selectedTabIndex >= 0 ? selectedTabIndex : 0,
              onSelected: (index) {
                controller.navigateToRoute(tabs[index].routeKey);
              },
            )
          : null,
    );
  }
}

class _MinimalBottomBar extends StatelessWidget {
  const _MinimalBottomBar({
    required this.tabs,
    required this.selectedIndex,
    required this.onSelected,
  });

  final List<TenantNavTab> tabs;
  final int selectedIndex;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    return Container(
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        border: Border(top: BorderSide(color: tokens.border, width: 1)),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 58,
          child: Row(
            children: List<Widget>.generate(tabs.length, (index) {
              final tab = tabs[index];
              final isSelected = index == selectedIndex;
              final activeColor = theme.colorScheme.primary;
              final inactiveColor = tokens.textSecondary;

              return Expanded(
                child: InkWell(
                  onTap: () => onSelected(index),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: <Widget>[
                      AnimatedContainer(
                        duration: const Duration(milliseconds: 180),
                        curve: Curves.easeOut,
                        width: isSelected ? 20 : 0,
                        height: 2,
                        margin: const EdgeInsets.only(bottom: 6),
                        decoration: BoxDecoration(
                          color: activeColor,
                          borderRadius: BorderRadius.circular(1),
                        ),
                      ),
                      Icon(
                        mapSduiIcon(tab.icon),
                        size: 20,
                        color: isSelected ? activeColor : inactiveColor,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        tab.label.isNotEmpty ? tab.label : tab.routeKey,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: isSelected ? activeColor : inactiveColor,
                          fontWeight:
                              isSelected ? FontWeight.w600 : FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }),
          ),
        ),
      ),
    );
  }
}

class _TenantLogo extends StatelessWidget {
  const _TenantLogo({required this.logoUrl, required this.title});

  final String? logoUrl;
  final String title;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);
    final url = logoUrl?.trim() ?? '';
    final uri = Uri.tryParse(url);
    final hasValidUrl = uri != null &&
        uri.scheme.toLowerCase() == 'https' &&
        uri.host.isNotEmpty;

    final fallback = Container(
      width: 32,
      height: 32,
      decoration: BoxDecoration(
        color: theme.colorScheme.primary.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: theme.colorScheme.primary.withValues(alpha: 0.18),
          width: 1,
        ),
      ),
      alignment: Alignment.center,
      child: Text(
        title.isNotEmpty ? title.characters.first : 'Q',
        style: theme.textTheme.titleSmall?.copyWith(
          color: theme.colorScheme.primary,
          fontWeight: FontWeight.w700,
        ),
      ),
    );

    if (!hasValidUrl) return fallback;

    return Container(
      width: 32,
      height: 32,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: tokens.border, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: Image.network(
        url,
        width: 32,
        height: 32,
        fit: BoxFit.cover,
        errorBuilder: (context, error, stackTrace) => fallback,
      ),
    );
  }
}
