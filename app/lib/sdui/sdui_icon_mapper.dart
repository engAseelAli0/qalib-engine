import 'package:material_ui/material_ui.dart';

/// Maps icon names sent in SDUI JSON (`seed.sql` and dashboard) to crisp
/// outline Material icons.
IconData mapSduiIcon(
  String? iconName, {
  IconData fallback = Icons.grid_view_outlined,
}) {
  if (iconName == null || iconName.trim().isEmpty) return fallback;

  switch (iconName.trim().toLowerCase()) {
    case 'home':
    case 'home_rounded':
      return Icons.home_outlined;
    case 'dashboard':
    case 'dashboard_rounded':
      return Icons.grid_view_outlined;
    case 'calendar':
    case 'calendar_month':
    case 'calendar_month_rounded':
      return Icons.calendar_today_outlined;
    case 'event_available':
    case 'event_available_rounded':
      return Icons.event_available_outlined;
    case 'school':
    case 'school_rounded':
      return Icons.school_outlined;
    case 'medical_services':
    case 'medical_services_rounded':
      return Icons.medical_services_outlined;
    case 'child_care':
    case 'child_care_rounded':
      return Icons.child_care_outlined;
    case 'spa':
    case 'spa_rounded':
      return Icons.spa_outlined;
    case 'biotech':
    case 'biotech_rounded':
      return Icons.biotech_outlined;
    case 'schedule':
    case 'schedule_rounded':
      return Icons.schedule_outlined;
    case 'person':
    case 'person_rounded':
      return Icons.person_outline;
    case 'verified_user':
    case 'verified_user_rounded':
      return Icons.verified_user_outlined;
    case 'arrow_forward':
    case 'arrow_forward_rounded':
      return Icons.arrow_forward_outlined;
    case 'arrow_back':
    case 'arrow_back_rounded':
      return Icons.arrow_back_outlined;
    case 'phone':
    case 'call':
    case 'call_rounded':
      return Icons.call_outlined;
    case 'phone_android':
    case 'phone_android_rounded':
      return Icons.smartphone_outlined;
    case 'code':
    case 'code_rounded':
      return Icons.code_outlined;
    case 'psychology':
    case 'psychology_rounded':
      return Icons.psychology_outlined;
    case 'security':
    case 'security_rounded':
      return Icons.shield_outlined;
    case 'workspace_premium':
    case 'workspace_premium_rounded':
      return Icons.workspace_premium_outlined;
    case 'rocket_launch':
    case 'rocket_launch_rounded':
      return Icons.rocket_launch_outlined;
    case 'web':
    case 'web_rounded':
      return Icons.language_outlined;
    case 'how_to_reg':
    case 'how_to_reg_rounded':
      return Icons.how_to_reg_outlined;
    case 'info':
    case 'info_rounded':
      return Icons.info_outline;
    case 'star':
    case 'star_rounded':
      return Icons.star_outline;
    case 'location_on':
    case 'location_on_rounded':
      return Icons.location_on_outlined;
    case 'shopping_bag':
    case 'shopping_bag_rounded':
      return Icons.shopping_bag_outlined;
    case 'restaurant_menu':
    case 'restaurant_menu_rounded':
      return Icons.restaurant_menu_outlined;
    case 'open_in_new':
    case 'open_in_new_rounded':
      return Icons.open_in_new_outlined;
    default:
      return fallback;
  }
}
