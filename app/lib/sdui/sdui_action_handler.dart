import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import 'sdui_models.dart';

/// Function signature for launching external URIs (injectable for tests).
typedef ExternalUriLauncher = Future<bool> Function(Uri uri);

/// Handles SDUI actions safely:
/// - `navigate:/route_key` -> invokes [onNavigate]
/// - `tel:...` -> strictly validated phone URI via [url_launcher]
/// - `https://...` -> strictly validated HTTPS URI via [url_launcher]
class SduiActionHandler {
  SduiActionHandler({
    required this.onNavigate,
    ExternalUriLauncher? uriLauncher,
  }) : _uriLauncher = uriLauncher ?? _defaultLauncher;

  final void Function(String routeKey) onNavigate;
  final ExternalUriLauncher _uriLauncher;

  static Future<bool> _defaultLauncher(Uri uri) {
    return launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  /// Parses and executes [rawAction]. Shows a clean message via [SnackBar]
  /// when an action is invalid or fails to open.
  Future<bool> handle(BuildContext context, dynamic rawAction) async {
    final action = SduiAction.parse(rawAction);
    if (action == null) return false;

    if (!action.isValid) {
      _showFeedback(
        context,
        action.errorReason ?? 'لا يمكن تنفيذ هذا الإجراء.',
        isError: true,
      );
      return false;
    }

    switch (action.type) {
      case SduiActionType.navigate:
        onNavigate(action.value);
        return true;

      case SduiActionType.tel:
        final telUri = Uri(scheme: 'tel', path: action.value);
        final launched = await _safeLaunch(telUri);
        if (!launched && context.mounted) {
          _showFeedback(
            context,
            'تعذر فتح تطبيق الاتصال للرقم ${action.value}',
            isError: true,
          );
        }
        return launched;

      case SduiActionType.whatsapp:
        final waUri = Uri.parse('https://wa.me/${action.value}');
        final launched = await _safeLaunch(waUri);
        if (!launched && context.mounted) {
          _showFeedback(
            context,
            'تعذر فتح واتساب للرقم ${action.value}',
            isError: true,
          );
        }
        return launched;

      case SduiActionType.externalUrl:
        final uri = Uri.tryParse(action.value);
        if (uri == null || uri.scheme.toLowerCase() != 'https') {
          if (context.mounted) {
            _showFeedback(context, 'الرابط غير صالح.', isError: true);
          }
          return false;
        }
        final launched = await _safeLaunch(uri);
        if (!launched && context.mounted) {
          _showFeedback(context, 'تعذر فتح الرابط الخارجي.', isError: true);
        }
        return launched;

      case SduiActionType.invalid:
        return false;
    }
  }

  Future<bool> _safeLaunch(Uri uri) async {
    try {
      return await _uriLauncher(uri);
    } catch (_) {
      return false;
    }
  }

  void _showFeedback(
    BuildContext context,
    String message, {
    bool isError = false,
  }) {
    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message),
          backgroundColor: isError ? Theme.of(context).colorScheme.error : null,
          behavior: SnackBarBehavior.floating,
        ),
      );
  }
}
