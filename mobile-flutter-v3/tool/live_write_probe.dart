import 'dart:convert';
import 'dart:io';
import '../lib/api.dart';
import '../lib/lms_forms.dart';

/// Explicit owner-coordinated desktop probe. Creates only new V3 fixture rows;
/// never changes legacy grades, roles of existing users, or another runtime.
Future<void> main() async {
  final base = Platform.environment['AUTHSHIELD_V3_LIVE_API'];
  if (base != 'http://127.0.0.1:18096')
    throw StateError('Only the exact isolated V3 loopback fixture is allowed.');
  final adminPassword = Platform.environment['AUTHSHIELD_TEST_ADMIN_PASSWORD'],
      fixedPassword = Platform.environment['AUTHSHIELD_TEST_USER_PASSWORD'];
  if (adminPassword == null || fixedPassword == null)
    throw StateError(
        'Fixture credentials must be provided through process environment.');
  final clients = [
    LmsApi(base!),
    LmsApi(base),
    LmsApi(base),
    LmsApi(base),
    LmsApi(base)
  ];
  final admin = clients[0],
      teacher = clients[1],
      board = clients[2],
      student = clients[3],
      parent = clients[4];
  final checks = <String, bool>{};
  final nonce = DateTime.now().toUtc().microsecondsSinceEpoch.toString();
  final teacherName = 'fl_${nonce}_t',
      boardName = 'fl_${nonce}_b',
      studentName = 'fl_${nonce}_s',
      parentName = 'fl_${nonce}_p';
  final classId = 'FL$nonce', studentCode = 'FS$nonce';
  final now = DateTime.now().toUtc();
  String date(DateTime value) => value.toIso8601String().substring(0, 10);
  Future<Map<String, dynamic>> create(
      LmsApi client, String resource, Map<String, dynamic> values) async {
    final result = await client.send(
        'POST', resourcePath(resource), buildRecordBody(resource, values));
    return Map<String, dynamic>.from(result['item'] as Map);
  }

  Future<Map<String, dynamic>> update(LmsApi client, String resource,
      Map<String, dynamic> row, Map<String, dynamic> values) async {
    final result = await client.send(
        'PUT',
        '${resourcePath(resource)}/${Uri.encodeComponent(row['id'] as String)}',
        buildRecordBody(resource, values, row: row));
    return Map<String, dynamic>.from(result['item'] as Map);
  }

  Future<void> account(String username, String role, List<String> classes,
      List<String> children) async {
    await admin.send(
        'POST',
        '/api/v3/admin/accounts',
        buildRecordBody('users', {
          'username': username,
          'fullName': 'Flutter probe $role',
          'password': fixedPassword,
          'roles': [role],
          'assignedClasses': classes,
          'studentCodes': children
        }));
  }

  Future<void> login(LmsApi client, String username) async {
    var code = await admin.send(
        'POST', '/api/v2/admin/totp/${Uri.encodeComponent(username)}');
    final expiry = DateTime.parse(code['validUntil'] as String);
    if (expiry.difference(DateTime.now().toUtc()).inSeconds < 5) {
      while (DateTime.now().toUtc().isBefore(expiry)) {
        final left = expiry.difference(DateTime.now().toUtc()).inMilliseconds;
        await Future<void>.delayed(
            Duration(milliseconds: left.clamp(1, 10000)));
      }
      code = await admin.send(
          'POST', '/api/v2/admin/totp/${Uri.encodeComponent(username)}');
    }
    await client.login(username, fixedPassword, code['code'] as String, false);
  }

  void check(String name, bool passed) {
    checks[name] = passed;
    if (!passed) throw StateError('A fixture assertion failed.');
    stdout.writeln(jsonEncode({'case': name, 'passed': true}));
  }

  var failed = false;
  try {
    final health = await admin.send('GET', '/api/v2/health');
    check('exact_secure_staging_health', health['mode'] == 'secure-staging');
    await admin.login('admin_root', adminPassword, '', true);
    check('admin_real_login', true);
    final year = await create(admin, 'years', {
      'name': 'Flutter fixture $nonce',
      'start_date': '${now.year}-01-01',
      'end_date': '${now.year + 1}-12-31'
    });
    final term = await create(admin, 'semesters', {
      'year_id': year['id'],
      'name': 'Flutter kỳ thử',
      'start_date': '${now.year}-01-01',
      'end_date': '${now.year + 1}-01-31',
      'status': 'OPEN'
    });
    final subject = await create(
        admin, 'subjects', {'code': 'FP$nonce', 'name': 'Môn Flutter fixture'});
    await create(admin, 'classes',
        {'id': classId, 'year_id': year['id'], 'name': 'Lớp Flutter fixture'});
    await create(admin, 'students', {
      'student_code': studentCode,
      'full_name': 'Học sinh fixture Flutter',
      'class_id': classId
    });
    await account(teacherName, 'ROLE_TEACHER', [classId], []);
    await account(boardName, 'ROLE_BOARD', [], []);
    await account(studentName, 'ROLE_STUDENT', [], [studentCode]);
    await account(parentName, 'ROLE_PARENT', [], [studentCode]);
    await create(admin, 'enrolments', {
      'class_id': classId,
      'semester_id': term['id'],
      'student_code': studentCode
    });
    await create(admin, 'teacher-assignments', {
      'class_id': classId,
      'semester_id': term['id'],
      'subject_id': subject['id'],
      'username': teacherName
    });
    check('admin_academic_account_enrolment_assignment_writes', true);
    await login(teacher, teacherName);
    await login(board, boardName);
    await login(student, studentName);
    await login(parent, parentName);
    check('all_role_sessions_use_real_mfa', true);
    final scope = {
      'class_id': classId,
      'semester_id': term['id'],
      'subject_id': subject['id']
    };
    final sheet = await create(teacher, 'grade-sheets',
        {...scope, 'title': 'Flutter sổ điểm fixture'});
    var grade = await create(teacher, 'grades', {
      'sheet_id': sheet['id'],
      'student_code': studentCode,
      'tx1': '8',
      'tx2': '8',
      'midterm': '8',
      'final_exam': '8',
      'exempt_tx2': false
    });
    grade = await update(teacher, 'grades', grade, {
      'tx1': '9.25',
      'tx2': '8',
      'midterm': '8',
      'final_exam': '9',
      'exempt_tx2': false
    });
    check('teacher_decimal_grade_write_and_version',
        grade['version'] == 1 && grade['tx1'] == 9.25);
    check(
        'draft_grades_not_published_to_student',
        ((await student.send('GET', '/api/v3/lms/grades'))['items'] as List)
            .isEmpty);
    await create(teacher, 'attendance', {
      'class_id': classId,
      'semester_id': term['id'],
      'student_code': studentCode,
      'attendance_date': date(now),
      'period': '1',
      'status': 'PRESENT'
    });
    check(
        'teacher_attendance_write_student_scoped_read',
        ((await student.send('GET', '/api/v3/lms/attendance'))['items'] as List)
            .any((row) => row['student_code'] == studentCode));
    await create(teacher, 'materials', {
      ...scope,
      'title': 'Học liệu fixture',
      'content': 'Bài học fixture thật',
      'resource_url': 'https://example.org/fixture'
    });
    final assignment = await create(teacher, 'assignments', {
      ...scope,
      'title': 'Bài tập fixture',
      'description': 'Nộp nội dung',
      'due_at': now.add(const Duration(days: 1)).toIso8601String(),
      'max_attempts': '2',
      'late_penalty_percent': '10'
    });
    var submission = await create(student, 'submissions', {
      'assignment_id': assignment['id'],
      'student_code': studentCode,
      'content': 'Lời giải fixture từ Dart client'
    });
    submission =
        await update(teacher, 'submissions', submission, {'score': '9'});
    check('student_homework_submission_teacher_grading',
        submission['effective_score'] == 9 && submission['status'] == 'GRADED');
    var leave = await create(parent, 'leaves', {
      'class_id': classId,
      'semester_id': term['id'],
      'student_code': studentCode,
      'from_date': date(now),
      'to_date': date(now.add(const Duration(days: 1))),
      'reason': 'Đơn fixture'
    });
    leave = await update(teacher, 'leaves', leave, {'status': 'APPROVED'});
    check('parent_leave_teacher_checker', leave['status'] == 'APPROVED');
    var exemption = await create(teacher, 'exemptions', {
      'sheet_id': sheet['id'],
      'student_code': studentCode,
      'reason': 'Miễn trừ fixture'
    });
    exemption =
        await update(board, 'exemptions', exemption, {'status': 'APPROVED'});
    check('teacher_exemption_board_checker', exemption['status'] == 'APPROVED');
    final invoice = await create(board, 'invoices', {
      'class_id': classId,
      'semester_id': term['id'],
      'student_code': studentCode,
      'title': 'Khoản thu nội bộ fixture',
      'amount': '100000.50'
    });
    var intent =
        await create(parent, 'payment-intents', {'invoice_id': invoice['id']});
    intent =
        await update(board, 'payment-intents', intent, {'status': 'CONFIRMED'});
    check(
        'internal_payment_intent_board_receipt_without_gateway',
        intent['status'] == 'CONFIRMED' &&
            intent['receipt_code'].toString().startsWith('INT-'));
    await create(teacher, 'notices', {
      'class_id': classId,
      'title': 'Thông báo fixture',
      'content': 'Nội dung fixture'
    });
    check(
        'teacher_notice_scoped_student_read',
        ((await student.send('GET', '/api/v3/lms/notices'))['items'] as List)
            .any((row) => row['class_id'] == classId));
    var message = await create(student, 'messages', {
      'recipient_username': teacherName,
      'subject': 'Tin fixture',
      'content': 'Trao đổi học tập'
    });
    message = await update(teacher, 'messages', message, {'read': true});
    check('private_message_recipient_read_mark', message['read_at'] != null);
    check(
        'parent_cannot_read_child_private_conversation',
        !((await parent.send('GET', '/api/v3/lms/messages'))['items'] as List)
            .any((row) => row['id'] == message['id']));
    await create(board, 'timetable', {
      ...scope,
      'teacher_username': teacherName,
      'weekday': '1',
      'start_period': '1',
      'end_period': '2',
      'room': 'FL$nonce'
    });
    check(
        'draft_timetable_not_published_without_signature',
        ((await student.send('GET', '/api/v3/lms/timetable'))['items'] as List)
            .isEmpty);
    try {
      await create(teacher, 'appeals', {
        'sheet_id': sheet['id'],
        'student_code': studentCode,
        'reason': 'Không được phúc khảo sổ chưa khóa'
      });
      throw StateError('Draft appeal unexpectedly accepted.');
    } on ApiFailure catch (error) {
      check('appeal_requires_locked_sheet', error.status == 409);
    }
    final provider = await admin.send('GET', '/api/v3/admin/signing/status');
    if (provider['configured'] == false) {
      try {
        await teacher.send('POST', '/api/v3/signatures/challenges',
            {'action': 'GRADE_SHEET_LOCK', 'targetId': sheet['id']});
        throw StateError('Missing provider unexpectedly succeeded.');
      } on ApiFailure catch (error) {
        check(
            'unconfigured_signing_provider_fails_closed', error.status == 503);
      }
    }
    check('admin_session_independent_after_role_writes',
        (await admin.send('GET', '/api/v2/admin/me'))['is_admin'] == true);
  } catch (_) {
    failed = true;
    stdout.writeln(jsonEncode({
      'status': 'FAILED',
      'detail':
          'A V3 desktop fixture operation failed; sensitive error values suppressed.'
    }));
  } finally {
    var cleanup = true;
    for (final client in clients) {
      try {
        await client.logout();
      } on ApiFailure catch (error) {
        if (error.status != 401) cleanup = false;
      } catch (_) {
        cleanup = false;
      }
      client.close();
    }
    checks['owned_sessions_logout'] = cleanup;
    if (!cleanup) failed = true;
    stdout.writeln(
        jsonEncode({'case': 'owned_sessions_logout', 'passed': cleanup}));
  }
  stdout.writeln(jsonEncode({
    'client': 'Flutter/Dart write model + real LmsApi',
    'passed': !failed,
    'checks': checks,
    'scope':
        'New V3 fixture records only; no old application data or legacy grade writes; no APK/device claim.',
    'signature_full_provider_flow':
        'Pending configured provider and separate approved fixture.'
  }));
  if (failed) exitCode = 1;
}
