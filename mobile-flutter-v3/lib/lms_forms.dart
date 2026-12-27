import 'lms_definitions.dart';

Map<String, dynamic> resourceDefinition(String resource) =>
    Map<String, dynamic>.from(lmsDefinitions['resources'][resource] as Map);
List<String> sessionRoles(Map<String, dynamic> session) =>
    (session['roles'] as List? ?? []).map((value) => value.toString()).toList();
bool hasAnyRole(Map<String, dynamic> session, dynamic allowed) =>
    (allowed as List? ?? [])
        .any((role) => sessionRoles(session).contains(role));
List<String> visibleResources(Map<String, dynamic> session) =>
    (lmsDefinitions['resources'] as Map)
        .entries
        .where((entry) => hasAnyRole(session, (entry.value as Map)['read']))
        .map((entry) => entry.key.toString())
        .toList();
String resourcePath(String resource) {
  final spec = resourceDefinition(resource);
  return spec['account'] == true
      ? '/api/v3/admin/accounts'
      : '/api/v3/lms/${spec['admin'] == true ? 'admin/' : ''}$resource';
}

bool canCreateResource(String resource, Map<String, dynamic> session) =>
    hasAnyRole(session, resourceDefinition(resource)['create']);
bool canEditRecord(
    String resource, Map<String, dynamic> row, Map<String, dynamic> session,
    {DateTime? now}) {
  if (!hasAnyRole(session, resourceDefinition(resource)['edit'])) return false;
  if (resource == 'users' &&
      (row['is_admin'] == true ||
          row['admin'] == true ||
          row['username'] == session['username'])) return false;
  if (resource == 'grades') {
    final state = row['sheet_status'] ?? row['status'];
    return state == 'DRAFT' ||
        state == 'UNLOCKED' &&
            row['unlock_maker_username'] == session['username'] &&
            row['unlocked_student_code'] == row['student_code'] &&
            isFuture(row['unlock_until'], now);
  }
  if (resource == 'timetable') return row['status'] == 'DRAFT';
  if (resource == 'messages')
    return row['recipient_username'] == session['username'] &&
        row['read_at'] == null;
  if (resource == 'notices')
    return sessionRoles(session).contains('ROLE_BOARD') ||
        row['created_by'] == session['username'];
  if (['appeals', 'exemptions', 'leaves'].contains(resource))
    return ['PENDING', 'PENDING_APPROVAL', 'SUBMITTED']
            .contains(row['status']) &&
        row['maker_username'] != session['username'];
  if (resource == 'payment-intents')
    return !['CONFIRMED', 'PAID'].contains(row['status']);
  if (resource == 'invoices')
    return !['PAID_INTERNAL', 'PAID'].contains(row['status']);
  return true;
}

bool isFuture(dynamic value, DateTime? now) =>
    DateTime.tryParse(value?.toString() ?? '')
        ?.isAfter(now ?? DateTime.now()) ??
    false;
bool canSignRecord(
    String resource, Map<String, dynamic> row, Map<String, dynamic> session,
    {DateTime? now}) {
  if (resourceDefinition(resource)['sign'] == null) return false;
  final roles = sessionRoles(session);
  if (resource == 'grade-sheets')
    return roles.contains('ROLE_TEACHER') &&
        (row['status'] == 'DRAFT' ||
            row['status'] == 'UNLOCKED' &&
                row['unlock_maker_username'] == session['username'] &&
                isFuture(row['unlock_until'], now));
  if (resource == 'appeals')
    return roles.contains('ROLE_BOARD') &&
        ['PENDING', 'PENDING_APPROVAL'].contains(row['status']) &&
        row['maker_username'] != session['username'];
  return roles.contains('ROLE_BOARD') && row['status'] == 'DRAFT';
}

List<Map<String, dynamic>> formFields(String resource, {bool editing = false}) {
  final spec = resourceDefinition(resource);
  return ((editing ? spec['editFields'] ?? spec['fields'] : spec['fields'])
          as List)
      .map((value) => Map<String, dynamic>.from(value as Map))
      .toList();
}

String fieldLabel(String name) =>
    const {
      'actor': 'Tài khoản',
      'action': 'Hành động',
      'target': 'Đối tượng',
      'occurred_at': 'Thời điểm',
      'attempt_no': 'Lần nộp',
      'is_late': 'Nộp muộn',
      'effective_score': 'Điểm sau phạt muộn'
    }[name] ??
    lmsDefinitions['labels'][name]?.toString() ??
    name;
String statusLabel(dynamic value) =>
    lmsDefinitions['statusLabels'][value]?.toString() ??
    value?.toString() ??
    '—';
String roleLabel(String role) =>
    const {
      'ROLE_ADMIN': 'Quản trị',
      'ROLE_BOARD': 'Ban giám hiệu',
      'ROLE_TEACHER': 'Giáo viên',
      'ROLE_STUDENT': 'Học sinh',
      'ROLE_PARENT': 'Phụ huynh'
    }[role] ??
    role;
List<Map<String, String>> referenceChoices(
        String source, Map<String, dynamic> catalog) =>
    ((catalog[source] as List?) ?? []).map((raw) {
      final item = Map<String, dynamic>.from(raw as Map);
      final id = source == 'students'
          ? item['student_code']
          : ['teachers', 'users'].contains(source)
              ? item['username']
              : item['id'];
      return {
        'value': id.toString(),
        'label': (item['name'] ?? item['title'] ?? item['full_name'] ?? id)
            .toString()
      };
    }).toList();

Map<String, dynamic> buildRecordBody(
    String resource, Map<String, dynamic> values,
    {Map<String, dynamic>? row}) {
  final body = <String, dynamic>{};
  final editing = row != null;
  for (final field in formFields(resource, editing: editing)) {
    final name = field['name'] as String, type = field['type'] as String;
    final raw = values[name];
    if (type == 'boolean') {
      body[name] = raw == true;
      continue;
    }
    if (type == 'roles' || type == 'csv') {
      final selected = raw is List
          ? raw.map((item) => item.toString()).toList()
          : raw
                  ?.toString()
                  .split(',')
                  .map((item) => item.trim())
                  .where((item) => item.isNotEmpty)
                  .toList() ??
              <String>[];
      if (type == 'roles' &&
          (selected.isEmpty ||
              selected.any((role) => ![
                    'ROLE_BOARD',
                    'ROLE_TEACHER',
                    'ROLE_STUDENT',
                    'ROLE_PARENT'
                  ].contains(role))))
        throw FormatException('Cần chọn vai trò học đường hợp lệ.');
      body[name] = selected;
      continue;
    }
    final text = type == 'password'
        ? raw?.toString() ?? ''
        : raw?.toString().trim() ?? '';
    if (text.isEmpty) {
      if (field['required'] == true)
        throw FormatException('Cần nhập ${field['label']}.');
      continue;
    }
    if (type == 'integer' || type == 'number') {
      final number = num.tryParse(text);
      if (number == null ||
          !number.isFinite ||
          type == 'integer' && number != number.toInt() ||
          field['min'] != null && number < (field['min'] as num) ||
          field['max'] != null && number > (field['max'] as num))
        throw FormatException('${field['label']} không hợp lệ.');
      body[name] = type == 'integer' ? number.toInt() : number;
      continue;
    }
    if (type == 'url') {
      final uri = Uri.tryParse(text);
      if (uri == null ||
          uri.scheme != 'https' ||
          uri.host.isEmpty ||
          uri.userInfo.isNotEmpty)
        throw const FormatException('Liên kết tài liệu phải là HTTPS hợp lệ.');
    }
    if (type == 'date') {
      if (!RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(text) ||
          DateTime.tryParse(text) == null)
        throw FormatException('${field['label']} không hợp lệ.');
    }
    if (type == 'datetime-local') {
      final date = DateTime.tryParse(text);
      if (date == null)
        throw FormatException('${field['label']} không hợp lệ.');
      body[name] = date.toUtc().toIso8601String();
      continue;
    }
    body[name] = text;
  }
  if (editing) {
    if (row['version'] is! num)
      throw const FormatException(
          'Thiếu phiên bản bản ghi. Cần tải lại dữ liệu.');
    body['version'] = row['version'];
  }
  if (resource == 'users' && !editing) body['admin'] = false;
  return body;
}

void requireSigningChallenge(Map<String, dynamic> challenge) {
  if (challenge['challengeId'] is! String ||
      challenge['payloadHash'] is! String ||
      challenge['document'] is! String ||
      (challenge['document'] as String).trim().isEmpty)
    throw const FormatException(
        'Backend chưa cung cấp nội dung ký đầy đủ. Không thể xác nhận.');
  if (!isFuture(challenge['expiresAt'], null))
    throw const FormatException('Yêu cầu ký đã hết hạn. Tạo yêu cầu mới.');
}
