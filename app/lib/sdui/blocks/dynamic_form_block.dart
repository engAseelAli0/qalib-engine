import 'package:material_ui/material_ui.dart';

import '../../theme/dynamic_theme.dart';
import '../sdui_models.dart';
import '../sdui_renderer.dart';

/// Renders the `form` / `dynamic_form` SDUI block supporting 3 variants:
/// - `outlined` (default): crisp bordered inputs.
/// - `filled`: soft tinted input fill without heavy borders.
/// - `compact`: tighter vertical spacing & padding.
class DynamicFormBlock extends StatefulWidget {
  const DynamicFormBlock({
    super.key,
    required this.block,
    required this.onSubmit,
  });

  final SduiBlock block;
  final SduiFormSubmitCallback onSubmit;

  @override
  State<DynamicFormBlock> createState() => _DynamicFormBlockState();
}

class _DynamicFormBlockState extends State<DynamicFormBlock> {
  final GlobalKey<FormState> _formKey = GlobalKey<FormState>();
  final Map<String, TextEditingController> _controllers =
      <String, TextEditingController>{};
  final Map<String, String?> _selectValues = <String, String?>{};
  final Map<String, bool> _checkboxValues = <String, bool>{};

  late List<SduiFormField> _fields;
  bool _submitting = false;
  String? _successMessage;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _initFields();
  }

  @override
  void didUpdateWidget(covariant DynamicFormBlock oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.block != widget.block) {
      _disposeControllers();
      _selectValues.clear();
      _checkboxValues.clear();
      _initFields();
    }
  }

  void _initFields() {
    final rawFields = widget.block.mapListProp('fields');
    _fields = List<SduiFormField>.generate(
      rawFields.length,
      (i) => SduiFormField.fromJson(rawFields[i], index: i),
      growable: false,
    );

    for (final field in _fields) {
      if (field.type == 'select') {
        _selectValues[field.name] = null;
      } else if (field.type == 'checkbox') {
        _checkboxValues[field.name] = false;
      } else {
        _controllers[field.name] = TextEditingController();
      }
    }
  }

  void _disposeControllers() {
    for (final controller in _controllers.values) {
      controller.dispose();
    }
    _controllers.clear();
  }

  @override
  void dispose() {
    _disposeControllers();
    super.dispose();
  }

  Future<void> _pickDate(SduiFormField field) async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: now,
      firstDate: DateTime(now.year - 1),
      lastDate: DateTime(now.year + 3),
    );
    if (picked == null || !mounted) return;
    final formatted =
        '${picked.year.toString().padLeft(4, '0')}-'
        '${picked.month.toString().padLeft(2, '0')}-'
        '${picked.day.toString().padLeft(2, '0')}';
    _controllers[field.name]?.text = formatted;
  }

  Future<void> _handleSubmit() async {
    if (_submitting) return;
    setState(() {
      _errorMessage = null;
      _successMessage = null;
    });

    final valid = _formKey.currentState?.validate() ?? false;
    if (!valid) return;

    final formId =
        widget.block.stringProp('form_id', fallback: widget.block.id);
    final payload = <String, dynamic>{
      'form_id': formId,
    };

    for (final field in _fields) {
      if (field.type == 'select') {
        payload[field.name] = _selectValues[field.name];
      } else if (field.type == 'checkbox') {
        payload[field.name] = _checkboxValues[field.name] ?? false;
      } else {
        payload[field.name] = _controllers[field.name]?.text.trim() ?? '';
      }
    }

    setState(() => _submitting = true);

    try {
      await widget.onSubmit(formId, payload);
      if (!mounted) return;

      for (final controller in _controllers.values) {
        controller.clear();
      }
      setState(() {
        for (final key in _selectValues.keys) {
          _selectValues[key] = null;
        }
        for (final key in _checkboxValues.keys) {
          _checkboxValues[key] = false;
        }
        _successMessage = widget.block.stringProp(
          'success_message',
          fallback: 'تم إرسال النموذج بنجاح.',
        );
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _errorMessage = 'تعذر إرسال النموذج. يرجى المحاولة مرة أخرى.';
      });
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);

    final variant = widget.block
        .stringProp('variant', fallback: 'outlined')
        .trim()
        .toLowerCase();
    final isCompact = variant == 'compact';
    final isFilled = variant == 'filled';

    final title = widget.block.stringProp('title').trim();
    final submitLabel = widget.block.stringProp(
      'submit_label',
      fallback: 'إرسال',
    );

    if (_fields.isEmpty) return const SizedBox.shrink();

    return Container(
      decoration: tokens.cardDecoration(context),
      child: Padding(
        padding: EdgeInsets.all(isCompact ? 12 : 16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              if (title.isNotEmpty) ...[
                Text(
                  title,
                  style: theme.textTheme.titleMedium?.copyWith(
                    color: tokens.textPrimary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                SizedBox(height: isCompact ? 10 : 16),
              ],
              for (var i = 0; i < _fields.length; i++) ...[
                _buildField(
                  context,
                  _fields[i],
                  isFilled: isFilled,
                  isCompact: isCompact,
                ),
                if (i < _fields.length - 1)
                  SizedBox(height: isCompact ? 9 : 14),
              ],
              AnimatedSize(
                duration: const Duration(milliseconds: 180),
                curve: Curves.easeOut,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    if (_errorMessage != null) ...[
                      const SizedBox(height: 14),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                        decoration: BoxDecoration(
                          color: theme.colorScheme.error.withValues(alpha: 0.06),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color:
                                theme.colorScheme.error.withValues(alpha: 0.25),
                          ),
                        ),
                        child: Row(
                          children: <Widget>[
                            Icon(
                              Icons.error_outline,
                              size: 16,
                              color: theme.colorScheme.error,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _errorMessage!,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: theme.colorScheme.error,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    if (_successMessage != null) ...[
                      const SizedBox(height: 14),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                        decoration: BoxDecoration(
                          color: tokens.success.withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: tokens.success.withValues(alpha: 0.25),
                          ),
                        ),
                        child: Row(
                          children: <Widget>[
                            Icon(
                              Icons.check_circle_outline,
                              size: 16,
                              color: tokens.success,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _successMessage!,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: tokens.success,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              SizedBox(height: isCompact ? 12 : 18),
              ElevatedButton(
                onPressed: _submitting ? null : _handleSubmit,
                child: _submitting
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : Text(submitLabel),
              ),
            ],
          ),
        ),
      ),
    );
  }

  InputDecoration _fieldDecoration(
    BuildContext context, {
    String? hintText,
    Widget? suffixIcon,
    required bool isFilled,
    required bool isCompact,
  }) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);
    final isDark = tokens.colorMode == QalibColorMode.dark;
    final radius = BorderRadius.circular(tokens.radius.clamp(4.0, 16.0));
    final contentPadding = isCompact
        ? const EdgeInsets.symmetric(horizontal: 10, vertical: 9)
        : const EdgeInsets.symmetric(horizontal: 12, vertical: 13);

    if (isFilled) {
      final fillColor = isDark
          ? Colors.white.withValues(alpha: 0.06)
          : const Color(0xFF09090B).withValues(alpha: 0.045);
      return InputDecoration(
        hintText: hintText,
        suffixIcon: suffixIcon,
        filled: true,
        fillColor: fillColor,
        isDense: true,
        contentPadding: contentPadding,
        border: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide.none,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide.none,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: theme.colorScheme.primary, width: 1.5),
        ),
      );
    }

    return InputDecoration(
      hintText: hintText,
      suffixIcon: suffixIcon,
      isDense: true,
      contentPadding: contentPadding,
    );
  }

  Widget _buildField(
    BuildContext context,
    SduiFormField field, {
    required bool isFilled,
    required bool isCompact,
  }) {
    final theme = Theme.of(context);
    final tokens = QalibThemeTokens.of(context);
    final labelText = field.required ? '${field.label} *' : field.label;

    if (field.type == 'checkbox') {
      return CheckboxListTile(
        contentPadding: EdgeInsets.zero,
        dense: isCompact,
        controlAffinity: ListTileControlAffinity.leading,
        title: Text(
          labelText,
          style: theme.textTheme.bodyMedium?.copyWith(
            color: tokens.textPrimary,
          ),
        ),
        value: _checkboxValues[field.name] ?? false,
        onChanged: _submitting
            ? null
            : (value) => setState(
                  () => _checkboxValues[field.name] = value ?? false,
                ),
      );
    }

    Widget input;
    if (field.type == 'select') {
      input = DropdownButtonFormField<String>(
        key: ValueKey<String>(
          'select_${field.name}_${_selectValues[field.name]}',
        ),
        initialValue: _selectValues[field.name],
        decoration: _fieldDecoration(
          context,
          hintText: field.placeholder.isNotEmpty ? field.placeholder : 'اختر...',
          isFilled: isFilled,
          isCompact: isCompact,
        ),
        items: field.options
            .map(
              (opt) => DropdownMenuItem<String>(
                value: opt.value,
                child: Text(opt.label),
              ),
            )
            .toList(growable: false),
        onChanged: _submitting
            ? null
            : (value) => setState(() => _selectValues[field.name] = value),
        validator: (value) {
          if (field.required && (value == null || value.trim().isEmpty)) {
            return 'يرجى اختيار ${field.label}';
          }
          return null;
        },
      );
    } else {
      final controller = _controllers[field.name]!;
      final isDate = field.type == 'date';
      final isTextarea = field.type == 'textarea';

      final keyboardType = switch (field.type) {
        'phone' => TextInputType.phone,
        'email' => TextInputType.emailAddress,
        'number' => TextInputType.number,
        'textarea' => TextInputType.multiline,
        _ => TextInputType.text,
      };

      input = TextFormField(
        controller: controller,
        enabled: !_submitting,
        readOnly: isDate,
        onTap: isDate ? () => _pickDate(field) : null,
        keyboardType: keyboardType,
        maxLines: isTextarea ? (isCompact ? 2 : 3) : 1,
        decoration: _fieldDecoration(
          context,
          hintText: field.placeholder.isNotEmpty ? field.placeholder : null,
          suffixIcon: isDate
              ? Icon(
                  Icons.calendar_today_outlined,
                  size: 18,
                  color: tokens.textSecondary,
                )
              : null,
          isFilled: isFilled,
          isCompact: isCompact,
        ),
        validator: (value) {
          final text = value?.trim() ?? '';
          if (field.required && text.isEmpty) {
            return 'يرجى إدخال ${field.label}';
          }
          if (text.isNotEmpty && field.type == 'email') {
            final emailRegex = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');
            if (!emailRegex.hasMatch(text)) {
              return 'يرجى إدخال بريد إلكتروني صحيح';
            }
          }
          return null;
        },
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Text(
          labelText,
          style: theme.textTheme.labelMedium?.copyWith(
            color: tokens.textPrimary,
            fontWeight: FontWeight.w500,
          ),
        ),
        SizedBox(height: isCompact ? 4 : 6),
        input,
      ],
    );
  }
}
