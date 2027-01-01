import 'package:material_ui/material_ui.dart';

import '../models/tenant_models.dart';
import '../sdui/sdui_action_handler.dart';
import '../sdui/sdui_icon_mapper.dart';
import '../sdui/sdui_models.dart';
import '../sdui/sdui_renderer.dart';
import '../state/tenant_session_controller.dart';
import '../theme/dynamic_theme.dart';

/// Main shell rendering the active tenant's AppBar (standard / transparent /
/// centered), slim offline banner, AnimatedSwitcher SDUI screen body,
/// navigation (docked / floating / drawer), and optional floating action button.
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

    final activeRoute = currentScreen?.routeKey ?? controller.currentRouteKey;
    final selectedTabIndex = tabs.indexWhere((t) => t.routeKey == activeRoute);

    final actionHandler = SduiActionHandler(
      onNavigate: controller.navigateToRoute,
    );

    final payload = SduiScreenPayload.fromJson(currentScreen?.publishedJson);

    final isCenteredHeader = tokens.headerStyle == QalibHeaderStyle.centered;
    final isDrawerNav = tokens.navStyle == QalibNavStyle.drawer;
    final isFloatingNav = tokens.navStyle == QalibNavStyle.floating;
    final isTopTabsNav = tokens.navStyle == QalibNavStyle.topTabs;
    final showTopTabs = isTopTabsNav && tabs.length >= 2;
    final showBottomNav = !isDrawerNav && !isTopTabsNav && tabs.length >= 2;

    final drawerItems = tabs.isNotEmpty
        ? tabs
        : bundle.screens
            .map(
              (s) => TenantNavTab(
                routeKey: s.routeKey,
                label: s.title,
                icon: 'home_rounded',
              ),
            )
            .toList();

    final isLocked = controller.isSingleTenantLocked;
    final displayTitle = controller.effectiveAppTitle;

    return Scaffold(
      drawer: isDrawerNav
          ? _TenantNavDrawer(
              appTitle: displayTitle,
              logoUrl: config.logoUrl,
              items: drawerItems,
              activeRoute: activeRoute,
              onSelect: (routeKey) {
                Navigator.of(context).pop();
                controller.navigateToRoute(routeKey);
              },
              onSwitchTenant: isLocked
                  ? null
                  : () {
                      Navigator.of(context).pop();
                      controller.openTenantSelector();
                    },
            )
          : null,
      appBar: AppBar(
        centerTitle: isCenteredHeader,
        title: Row(
          mainAxisSize: isCenteredHeader ? MainAxisSize.min : MainAxisSize.max,
          children: <Widget>[
            _TenantLogo(logoUrl: config.logoUrl, title: displayTitle),
            const SizedBox(width: 10),
            Flexible(
              child: Column(
                crossAxisAlignment: isCenteredHeader
                    ? CrossAxisAlignment.center
                    : CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  Text(
                    displayTitle,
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
              padding: const EdgeInsets.symmetric(horizontal: 10),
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
          if (!isLocked)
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
          if (showTopTabs)
            _TopTabsBar(
              tabs: tabs,
              selectedIndex: selectedTabIndex >= 0 ? selectedTabIndex : 0,
              onSelected: (index) {
                controller.navigateToRoute(tabs[index].routeKey);
              },
            ),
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
      floatingActionButton: tokens.floatingAction.isEnabled
          ? _TenantFloatingActionButton(
              config: tokens.floatingAction,
              actionHandler: actionHandler,
            )
          : null,
      bottomNavigationBar: showBottomNav
          ? (isFloatingNav
              ? _FloatingBottomBar(
                  tabs: tabs,
                  selectedIndex: selectedTabIndex >= 0 ? selectedTabIndex : 0,
                  onSelected: (index) {
                    controller.navigateToRoute(tabs[index].routeKey);
                  },
                )
              : _MinimalBottomBar(
                  tabs: tabs,
                  selectedIndex: selectedTabIndex >= 0 ? selectedTabIndex : 0,
                  onSelected: (index) {
                    controller.navigateToRoute(tabs[index].routeKey);
                  },
                ))
          : null,
    );
  }
}

class _TenantFloatingActionButton extends StatelessWidget {
  const _TenantFloatingActionButton({
    required this.config,
    required this.actionHandler,
  });

  final QalibFloatingActionConfig config;
  final SduiActionHandler actionHandler;

  void _trigger(BuildContext context) {
    final target = config.target ?? '';
    final action = switch (config.type) {
      QalibFloatingActionType.whatsapp => 'whatsapp:$target',
      QalibFloatingActionType.call => 'tel:$target',
      QalibFloatingActionType.navigate =>
        target.startsWith('navigate:') ? target : 'navigate:$target',
      QalibFloatingActionType.none => '',
    };
    if (action.isNotEmpty) {
      actionHandler.handle(context, action);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);
    final bgColor = config.type == QalibFloatingActionType.whatsapp
        ? const Color(0xFF15803D)
        : theme.colorScheme.primary;
    final icon = switch (config.type) {
      QalibFloatingActionType.whatsapp => Icons.chat_outlined,
      QalibFloatingActionType.call => Icons.call_outlined,
      QalibFloatingActionType.navigate => Icons.explore_outlined,
      QalibFloatingActionType.none => Icons.add,
    };
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(tokens.radius.clamp(8.0, 22.0)),
    );

    if (config.label != null && config.label!.isNotEmpty) {
      return FloatingActionButton.extended(
        onPressed: () => _trigger(context),
        backgroundColor: bgColor,
        foregroundColor: Colors.white,
        elevation: 2,
        shape: shape,
        icon: Icon(icon, size: 18),
        label: Text(
          config.label!,
          style: theme.textTheme.labelMedium?.copyWith(
            color: Colors.white,
            fontWeight: FontWeight.w600,
          ),
        ),
      );
    }

    return FloatingActionButton(
      onPressed: () => _trigger(context),
      backgroundColor: bgColor,
      foregroundColor: Colors.white,
      elevation: 2,
      shape: shape,
      child: Icon(icon, size: 22),
    );
  }
}

class _TopTabsBar extends StatelessWidget {
  const _TopTabsBar({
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
      width: double.infinity,
      decoration: BoxDecoration(
        color: tokens.headerStyle == QalibHeaderStyle.transparent
            ? Colors.transparent
            : theme.colorScheme.surface,
        border: Border(bottom: BorderSide(color: tokens.border, width: 1)),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Row(
          children: List<Widget>.generate(tabs.length, (index) {
            final tab = tabs[index];
            final active = index == selectedIndex;
            return InkWell(
              onTap: () => onSelected(index),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                decoration: BoxDecoration(
                  border: Border(
                    bottom: BorderSide(
                      color: active
                          ? theme.colorScheme.primary
                          : Colors.transparent,
                      width: 2,
                    ),
                  ),
                ),
                child: Text(
                  tab.label.isNotEmpty ? tab.label : tab.routeKey,
                  style: theme.textTheme.labelMedium?.copyWith(
                    color: active
                        ? theme.colorScheme.primary
                        : tokens.textSecondary,
                    fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                  ),
                ),
              ),
            );
          }),
        ),
      ),
    );
  }
}

class _FloatingBottomBar extends StatelessWidget {
  const _FloatingBottomBar({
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
    final isDark = tokens.colorMode == QalibColorMode.dark;

    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 14),
        child: Container(
          height: 62,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          decoration: BoxDecoration(
            color: theme.colorScheme.surface.withValues(alpha: 0.96),
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: tokens.border, width: 1),
            boxShadow: <BoxShadow>[
              BoxShadow(
                color: Colors.black.withValues(alpha: isDark ? 0.48 : 0.14),
                blurRadius: 22,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Row(
            children: List<Widget>.generate(tabs.length, (index) {
              final tab = tabs[index];
              final isSelected = index == selectedIndex;
              final activeColor = theme.colorScheme.primary;
              final inactiveColor = tokens.textSecondary;

              return Expanded(
                child: InkWell(
                  borderRadius: BorderRadius.circular(999),
                  onTap: () => onSelected(index),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    decoration: BoxDecoration(
                      color: isSelected ? activeColor : Colors.transparent,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        Icon(
                          mapSduiIcon(tab.icon),
                          size: 19,
                          color: isSelected ? Colors.white : inactiveColor,
                        ),
                        const SizedBox(height: 2),
                        Text(
                          tab.label.isNotEmpty ? tab.label : tab.routeKey,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.labelSmall?.copyWith(
                            fontSize: 10,
                            color: isSelected ? Colors.white : inactiveColor,
                            fontWeight:
                                isSelected ? FontWeight.w700 : FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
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

class _TenantNavDrawer extends StatelessWidget {
  const _TenantNavDrawer({
    required this.appTitle,
    required this.logoUrl,
    required this.items,
    required this.activeRoute,
    required this.onSelect,
    this.onSwitchTenant,
  });

  final String appTitle;
  final String? logoUrl;
  final List<TenantNavTab> items;
  final String activeRoute;
  final ValueChanged<String> onSelect;
  final VoidCallback? onSwitchTenant;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    return Drawer(
      backgroundColor: theme.colorScheme.surface,
      shape: const RoundedRectangleBorder(),
      child: SafeArea(
        child: Column(
          children: <Widget>[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(color: tokens.border, width: 1),
                ),
              ),
              child: Row(
                children: <Widget>[
                  _TenantLogo(logoUrl: logoUrl, title: appTitle),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      appTitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.titleMedium,
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: ListView.separated(
                padding: const EdgeInsets.all(12),
                itemCount: items.length,
                separatorBuilder: (_, _) => const SizedBox(height: 4),
                itemBuilder: (context, index) {
                  final tab = items[index];
                  final isSelected = tab.routeKey == activeRoute;
                  return ListTile(
                    dense: true,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(
                        tokens.radius.clamp(6.0, 12.0),
                      ),
                    ),
                    selected: isSelected,
                    selectedTileColor:
                        theme.colorScheme.primary.withValues(alpha: 0.12),
                    leading: Icon(
                      mapSduiIcon(tab.icon),
                      size: 20,
                      color: isSelected
                          ? theme.colorScheme.primary
                          : tokens.textSecondary,
                    ),
                    title: Text(
                      tab.label.isNotEmpty ? tab.label : tab.routeKey,
                      style: theme.textTheme.titleSmall?.copyWith(
                        color: isSelected
                            ? theme.colorScheme.primary
                            : tokens.textPrimary,
                      ),
                    ),
                    onTap: () => onSelect(tab.routeKey),
                  );
                },
              ),
            ),
            if (onSwitchTenant != null)
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  border: Border(
                    top: BorderSide(color: tokens.border, width: 1),
                  ),
                ),
                child: ListTile(
                  dense: true,
                  leading: Icon(
                    Icons.swap_horiz_outlined,
                    size: 20,
                    color: tokens.textSecondary,
                  ),
                  title: Text(
                    'تبديل التطبيق',
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: tokens.textPrimary,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  onTap: onSwitchTenant,
                ),
              ),
          ],
        ),
      ),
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
