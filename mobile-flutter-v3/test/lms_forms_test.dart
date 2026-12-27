import 'package:flutter_test/flutter_test.dart';
import 'package:authshield_lms_v3/lms_forms.dart';

void main() {
  final teacher = <String, dynamic>{
    'username': 'teacher',
    'roles': ['ROLE_TEACHER']
  };
  final board = <String, dynamic>{
    'username': 'board',
    'roles': ['ROLE_BOARD']
  };
  final student = <String, dynamic>{
    'username': 'student',
    'roles': ['ROLE_STUDENT']
  };
  final parent = <String, dynamic>{
    'username': 'parent',
    'roles': ['ROLE_PARENT']
  };
  final admin = <String, dynamic>{
    'username': 'admin_root',
    'roles': ['ROLE_ADMIN']
  };
  test(
      'admin academic/account menus never include grade or finance write workflows',
      () {
    final names = visibleResources(admin);
    expect(
        names,
        containsAll([
          'years',
          'semesters',
          'subjects',
          'classes',
          'students',
          'enrolments',
          'teacher-assignments',
          'users'
        ]));
    expect(names, isNot(contains('grades')));
    expect(names, isNot(contains('invoices')));
    expect(resourcePath('users'), '/api/v3/admin/accounts');
    expect(resourcePath('classes'), '/api/v3/lms/admin/classes');
  });
  test('teacher writes own workflows; parent cannot submit homework or grade',
      () {
    expect(canCreateResource('grades', teacher), isTrue);
    expect(canCreateResource('attendance', teacher), isTrue);
    expect(canCreateResource('submissions', student), isTrue);
    expect(canCreateResource('submissions', parent), isFalse);
    expect(canEditRecord('grades', {'sheet_status': 'DRAFT'}, board), isFalse);
    expect(canCreateResource('payment-intents', parent), isTrue);
  });
  test(
      'mutable payload retains exact string IDs and optimistic version without identity injection',
      () {
    final enrolled = buildRecordBody('enrolments', {
      'class_id': '12A1',
      'semester_id': 'TERM-2026-HK1',
      'student_code': 'HS001'
    });
    expect(enrolled['semester_id'], 'TERM-2026-HK1');
    final updated = buildRecordBody('grades', {
      'tx1': '9.25',
      'tx2': '8',
      'exempt_tx2': false,
      'midterm': '8',
      'final_exam': '9',
      'sheet_id': 'other',
      'student_code': 'other'
    }, row: {
      'version': 3
    });
    expect(updated['tx1'], 9.25);
    expect(updated['version'], 3);
    expect(updated.containsKey('sheet_id'), isFalse);
    expect(updated.containsKey('student_code'), isFalse);
  });
  test(
      'form rejects score range, missing version, unsafe URL and admin role injection',
      () {
    expect(
        () => buildRecordBody('grades',
            {'tx1': '11', 'tx2': '8', 'midterm': '8', 'final_exam': '9'},
            row: {'version': 1}),
        throwsFormatException);
    expect(() => buildRecordBody('classes', {'name': 'Lớp mới'}, row: {}),
        throwsFormatException);
    expect(
        () => buildRecordBody('materials', {
              'title': 'Bài học',
              'content': 'Nội dung',
              'resource_url': 'javascript:alert(1)'
            }, row: {
              'version': 1
            }),
        throwsFormatException);
    expect(
        () => buildRecordBody('users', {
              'username': 'demo',
              'fullName': 'Demo',
              'password': 'FixedPassword@2026',
              'roles': ['ROLE_ADMIN'],
              'assignedClasses': [],
              'studentCodes': []
            }),
        throwsFormatException);
  });
  test('fixed chosen password stays unchanged and roles/scopes remain explicit',
      () {
    final body = buildRecordBody('users', {
      'username': 'demo',
      'fullName': 'Demo',
      'password': ' FixedPassword@2026 ',
      'roles': ['ROLE_TEACHER'],
      'assignedClasses': ['12A1'],
      'studentCodes': []
    });
    expect(body['password'], ' FixedPassword@2026 ');
    expect(body['admin'], false);
    expect(body['assignedClasses'], ['12A1']);
  });
  test(
      'signed correction and re-lock only belong to original maker before expiry',
      () {
    final now = DateTime.utc(2026, 12, 22, 10);
    final row = <String, dynamic>{
      'sheet_status': 'UNLOCKED',
      'status': 'UNLOCKED',
      'student_code': 'HS001',
      'unlocked_student_code': 'HS001',
      'unlock_maker_username': 'teacher',
      'unlock_until': '2026-12-22T11:00:00Z'
    };
    expect(canEditRecord('grades', row, teacher, now: now), isTrue);
    expect(
        canEditRecord('grades', {...row, 'student_code': 'HS002'}, teacher,
            now: now),
        isFalse);
    expect(
        canEditRecord('grades', row, teacher,
            now: now.add(const Duration(hours: 1))),
        isFalse);
    expect(canSignRecord('grade-sheets', row, teacher, now: now), isTrue);
    expect(canSignRecord('grade-sheets', row, board, now: now), isFalse);
    expect(
        canSignRecord(
            'appeals', {'status': 'PENDING', 'maker_username': 'board'}, board),
        isFalse);
  });
  test(
      'signing cannot proceed without exact server document or with expired challenge',
      () {
    expect(
        () => requireSigningChallenge({
              'challengeId': 'id',
              'payloadHash': 'hash',
              'expiresAt': '2099-01-01T00:00:00Z'
            }),
        throwsFormatException);
    expect(
        () => requireSigningChallenge({
              'challengeId': 'id',
              'payloadHash': 'hash',
              'document': 'payload',
              'expiresAt': '2020-01-01T00:00:00Z'
            }),
        throwsFormatException);
    expect(
        () => requireSigningChallenge({
              'challengeId': 'id',
              'payloadHash': 'hash',
              'document': '<script>text</script>',
              'expiresAt': '2099-01-01T00:00:00Z'
            }),
        returnsNormally);
  });
  test(
      'reference labels use received scoped catalog and preserve opaque identifiers',
      () {
    final choices = referenceChoices('gradeSheets', {
      'gradeSheets': [
        {'id': 'SHEET-12A1-MATH', 'title': 'Toán học kỳ 1'}
      ]
    });
    expect(
        choices.single, {'value': 'SHEET-12A1-MATH', 'label': 'Toán học kỳ 1'});
  });
}
