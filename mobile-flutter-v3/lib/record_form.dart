import 'package:material_ui/material_ui.dart';
import 'api.dart';
import 'lms_forms.dart';

class RecordFormPage extends StatefulWidget {
  final LmsApi api;
  final String resource;
  final Map<String, dynamic> catalog, session;
  final Map<String, dynamic>? row;
  const RecordFormPage(
      {super.key,
      required this.api,
      required this.resource,
      required this.catalog,
      required this.session,
      this.row});
  @override
  State<RecordFormPage> createState() => _RecordFormPageState();
}

class _RecordFormPageState extends State<RecordFormPage> {
  final form = GlobalKey<FormState>();
  final controllers = <String, TextEditingController>{};
  final values = <String, dynamic>{};
  String? error;
  bool busy = false;
  late final fields = formFields(widget.resource, editing: widget.row != null);
  @override
  void initState() {
    super.initState();
    for (final field in fields) {
      final name = field['name'] as String;
      final aliases = {
        'assignedClasses': 'assigned_classes',
        'studentCodes': 'student_codes'
      };
      final initial = widget.row?[name] ?? widget.row?[aliases[name]];
      if (['roles', 'csv'].contains(field['type']))
        values[name] = List<String>.from(initial is List
            ? initial.map((value) => value.toString())
            : <String>[]);
      else if (field['type'] == 'boolean')
        values[name] = initial == true;
      else {
        values[name] = initial?.toString() ?? '';
        controllers[name] = TextEditingController(
            text: field['type'] == 'password' ? '' : initial?.toString() ?? '');
      }
    }
  }

  @override
  void dispose() {
    for (final controller in controllers.values) {
      controller.clear();
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> save() async {
    if (busy || !(form.currentState?.validate() ?? false)) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      for (final entry in controllers.entries) {
        values[entry.key] = entry.value.text;
      }
      final body = buildRecordBody(widget.resource, values, row: widget.row);
      final spec = resourceDefinition(widget.resource);
      final selectedRow = widget.row;
      final id = selectedRow == null
          ? null
          : selectedRow[spec['account'] == true ? 'username' : 'id'];
      await widget.api.send(
          widget.row == null
              ? 'POST'
              : spec['account'] == true
                  ? 'PATCH'
                  : 'PUT',
          resourcePath(widget.resource) +
              (widget.row == null
                  ? ''
                  : '/${Uri.encodeComponent(id.toString())}'),
          body);
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted && e is ApiFailure && e.status == 401) {
        Navigator.pop(context, e);
      } else if (mounted) {
        setState(() {
          error = e is FormatException ? e.message.toString() : e.toString();
        });
      }
    } finally {
      if (mounted)
        setState(() {
          busy = false;
        });
    }
  }

  Future<void> pickDate(Map<String, dynamic> field) async {
    final name = field['name'] as String;
    final existing =
        DateTime.tryParse(controllers[name]!.text)?.toLocal() ?? DateTime.now();
    final selected = await showDatePicker(
        context: context,
        initialDate: existing,
        firstDate: DateTime(2000),
        lastDate: DateTime(2100));
    if (selected == null || !mounted) return;
    if (field['type'] == 'datetime-local') {
      final clock = await showTimePicker(
          context: context, initialTime: TimeOfDay.fromDateTime(existing));
      if (clock == null || !mounted) return;
      controllers[name]!.text = DateTime(selected.year, selected.month,
              selected.day, clock.hour, clock.minute)
          .toUtc()
          .toIso8601String();
    } else {
      controllers[name]!.text =
          '${selected.year.toString().padLeft(4, '0')}-${selected.month.toString().padLeft(2, '0')}-${selected.day.toString().padLeft(2, '0')}';
    }
    setState(() {});
  }

  Widget fieldWidget(Map<String, dynamic> field) {
    final name = field['name'] as String, type = field['type'] as String;
    final label =
        (field['label'] as String).replaceAll(' (phân cách dấu phẩy)', '');
    final required = field['required'] == true ||
        (widget.resource == 'notices' &&
            name == 'class_id' &&
            !sessionRoles(widget.session).contains('ROLE_BOARD'));
    if (type == 'boolean')
      return SwitchListTile(
          title: Text(label),
          value: values[name] == true,
          onChanged:
              busy ? null : (value) => setState(() => values[name] = value));
    if (type == 'roles' || type == 'csv') {
      final options = type == 'roles'
          ? ['ROLE_BOARD', 'ROLE_TEACHER', 'ROLE_STUDENT', 'ROLE_PARENT']
              .map((role) => {'value': role, 'label': roleLabel(role)})
              .toList()
          : referenceChoices(name == 'assignedClasses' ? 'classes' : 'students',
              widget.catalog);
      return Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child:
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(label, style: const TextStyle(fontWeight: FontWeight.w600)),
            if (options.isEmpty)
              const Text(
                  'Chưa có danh mục phù hợp. Cần tạo hồ sơ/phân công trước.'),
            for (final option in options)
              CheckboxListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  title: Text(option['label']!),
                  subtitle: Text(option['value']!),
                  value: (values[name] as List).contains(option['value']),
                  onChanged: busy
                      ? null
                      : (selected) => setState(() {
                            final current =
                                List<String>.from(values[name] as List);
                            if (selected == true) {
                              current.add(option['value']!);
                            } else {
                              current.remove(option['value']);
                            }
                            values[name] = current;
                          }))
          ]));
    }
    if (type == 'reference' || type == 'select') {
      final options = type == 'reference'
          ? referenceChoices(field['source'] as String, widget.catalog)
          : (field['values'] as List)
              .map((value) =>
                  {'value': value.toString(), 'label': statusLabel(value)})
              .toList();
      final current = controllers[name]!.text;
      return Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: DropdownButtonFormField<String>(
              key: Key('field-$name'),
              initialValue: options.any((item) => item['value'] == current)
                  ? current
                  : null,
              isExpanded: true,
              decoration: InputDecoration(
                  labelText: '$label${required ? ' *' : ''}',
                  border: const OutlineInputBorder()),
              items: [
                if (!required)
                  const DropdownMenuItem(
                      value: '', child: Text('Không chỉ định')),
                for (final option in options)
                  DropdownMenuItem(
                      value: option['value'],
                      child: Text('${option['label']} · ${option['value']}',
                          overflow: TextOverflow.ellipsis))
              ],
              onChanged: busy
                  ? null
                  : (value) => controllers[name]!.text = value ?? '',
              validator: (value) => required && (value == null || value.isEmpty)
                  ? 'Cần chọn $label.'
                  : null));
    }
    return Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: TextFormField(
            key: Key('field-$name'),
            controller: controllers[name],
            enabled: !busy,
            readOnly: ['date', 'datetime-local'].contains(type),
            onTap: ['date', 'datetime-local'].contains(type)
                ? () => pickDate(field)
                : null,
            obscureText: type == 'password',
            autocorrect: type != 'password',
            enableSuggestions: type != 'password',
            keyboardType: ['integer', 'number'].contains(type)
                ? const TextInputType.numberWithOptions(
                    decimal: true, signed: false)
                : type == 'url'
                    ? TextInputType.url
                    : type == 'textarea'
                        ? TextInputType.multiline
                        : TextInputType.text,
            maxLines: type == 'textarea' ? 4 : 1,
            maxLength: type == 'password'
                ? 72
                : type == 'textarea'
                    ? 20000
                    : null,
            decoration: InputDecoration(
                labelText: '$label${required ? ' *' : ''}',
                border: const OutlineInputBorder(),
                suffixIcon: ['date', 'datetime-local'].contains(type)
                    ? const Icon(Icons.calendar_today)
                    : null),
            validator: (value) {
              if (required && (value == null || value.trim().isEmpty))
                return 'Cần nhập $label.';
              if (value != null &&
                  value.isNotEmpty &&
                  ['integer', 'number'].contains(type)) {
                final number = num.tryParse(value);
                if (number == null ||
                    !number.isFinite ||
                    field['min'] != null && number < (field['min'] as num) ||
                    field['max'] != null && number > (field['max'] as num) ||
                    type == 'integer' && number != number.toInt())
                  return '$label không hợp lệ.';
              }
              return null;
            }));
  }

  @override
  Widget build(BuildContext context) => Scaffold(
      appBar: AppBar(
          title: Text(
              '${widget.row == null ? 'Thêm' : 'Cập nhật'} ${resourceDefinition(widget.resource)['title']}')),
      body: SafeArea(
          child: Form(
              key: form,
              child: ListView(padding: const EdgeInsets.all(20), children: [
                const Text(
                    'Các trường có * là bắt buộc. Server kiểm tra vai trò, phạm vi và phiên bản trước khi lưu.'),
                if (error != null)
                  Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: Text(error!,
                          style: const TextStyle(color: Color(0xff981b1b)),
                          semanticsLabel: 'Lỗi: $error')),
                for (final field in fields) fieldWidget(field),
                if (busy) const LinearProgressIndicator(),
                const SizedBox(height: 12),
                FilledButton(
                    key: const Key('save-record'),
                    onPressed: busy ? null : save,
                    child: Text(
                        widget.row == null ? 'Tạo bản ghi' : 'Lưu thay đổi'))
              ]))));
}
