import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:authshield_lms_v3/api.dart';
import 'package:authshield_lms_v3/main.dart';

const deviceOrigin = String.fromEnvironment('API_BASE_URL',
    defaultValue: 'http://10.0.2.2:18096');

bool runtimeBootstrapDeleted = false;

Future<Map<String, dynamic>> runtimeBootstrapInput() async {
  final input = File(
      '/data/user/0/com.example.authshield_lms_v3.signing_mobile/cache/authshield-device-bootstrap.json');
  final deadline = DateTime.now().add(const Duration(seconds: 30));
  while (!await input.exists() && DateTime.now().isBefore(deadline)) {
    await Future<void>.delayed(const Duration(milliseconds: 200));
  }
  try {
    if (!await input.exists() || await input.length() > 8192)
      throw StateError('Runtime bootstrap input missing.');
    final value = jsonDecode(await input.readAsString());
    if (value is! Map<String, dynamic>)
      throw StateError('Invalid runtime bootstrap.');
    return value;
  } catch (_) {
    throw StateError(
        'Runtime bootstrap input was rejected; details suppressed.');
  } finally {
    if (await input.exists()) await input.delete();
    runtimeBootstrapDeleted = !await input.exists();
  }
}

/// The one-use capability arrives in a private cache file after installation.
/// It is removed before requesting credentials; no secret is compiled.
Future<Map<String, dynamic>> deviceBootstrap() async {
  final config = await runtimeBootstrapInput();
  final uri = Uri.tryParse(config['url']?.toString() ?? '');
  final token = config['token'];
  if (deviceOrigin != 'http://10.0.2.2:18096' ||
      uri == null ||
      uri.scheme != 'http' ||
      uri.host != '10.0.2.2' ||
      uri.port == 18096 ||
      uri.path != '/bootstrap' ||
      uri.hasQuery ||
      uri.hasFragment ||
      uri.userInfo.isNotEmpty ||
      token is! String ||
      token.length < 32 ||
      !runtimeBootstrapDeleted) {
    throw StateError('An isolated one-use device fixture bridge is required.');
  }
  final http = HttpClient()..connectionTimeout = const Duration(seconds: 5);
  try {
    final request = await http.getUrl(uri);
    request.followRedirects = false;
    request.headers.set('X-Device-Probe-Token', token);
    final response = await request.close().timeout(const Duration(seconds: 10));
    if (response.statusCode != 200)
      throw StateError('Device bootstrap rejected.');
    final bytes = await response.fold<List<int>>([], (all, part) {
      if (all.length + part.length > 8192)
        throw StateError('Invalid bootstrap.');
      return all..addAll(part);
    });
    final value = jsonDecode(utf8.decode(bytes));
    if (value is! Map<String, dynamic> || value['origin'] != deviceOrigin) {
      throw StateError('Invalid device fixture origin.');
    }
    for (final key in [
      'adminUsername',
      'adminPassword',
      'userPassword',
      'runId'
    ]) {
      if (value[key] is! String || (value[key] as String).isEmpty) {
        throw StateError('Incomplete device bootstrap.');
      }
    }
    return value;
  } catch (_) {
    throw StateError('Device credential bootstrap failed; details suppressed.');
  } finally {
    config.clear();
    http.close(force: true);
  }
}

void registerDeviceAuthTests() {
  var controlsChecked = false;
  testWidgets('device landing separates user and administrator controls',
      (tester) async {
    expect(deviceOrigin == 'http://10.0.2.2:18096', isTrue);
    await tester.pumpWidget(const LmsMobile());
    for (final key in ['username', 'password', 'totp', 'login']) {
      expect(find.byKey(Key(key)), findsOneWidget);
    }
    await tester.tap(find.byType(SwitchListTile));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('username')), findsOneWidget);
    expect(find.byKey(const Key('password')), findsOneWidget);
    expect(find.byKey(const Key('totp')), findsNothing);
    controlsChecked = true;
    await tester.pumpWidget(const SizedBox.shrink());
  });
  testWidgets(
      'device real MFA, independent portals and scoped LMS authorization',
      (tester) async {
    final fixture = await deviceBootstrap();
    final portal = LmsApi(deviceOrigin),
        teacher = LmsApi(deviceOrigin),
        parent = LmsApi(deviceOrigin),
        replay = LmsApi(deviceOrigin);
    final clients = [portal, teacher, parent, replay];
    final checks = <String, bool>{}, created = <String>[];
    final runId = fixture['runId'] as String;
    if (!RegExp(r'^[a-f0-9]{12}$').hasMatch(runId))
      throw StateError('Invalid fixture ID.');
    final classId = 'FD$runId',
        otherClass = 'FO$runId',
        learnerA = 'FDA${runId.toUpperCase()}',
        learnerB = 'FDB${runId.toUpperCase()}',
        teacherName = 'fd_${runId}_teacher',
        studentName = 'fd_${runId}_student',
        parentName = 'fd_${runId}_parent';
    var passed = false;
    void check(String name, bool ok) {
      checks[name] = ok;
      if (!ok) throw StateError('A device acceptance assertion failed.');
    }

    Future<void> denied(LmsApi client, String method, String path, int status,
        [Map<String, dynamic>? body]) async {
      try {
        await client.send(method, path, body);
      } on ApiFailure catch (error) {
        if (error.status == status) return;
      }
      throw StateError(
          'An expected device authorization denial was not observed.');
    }

    Future<Map<String, dynamic>> create(
            String resource, Map<String, dynamic> body) async =>
        Map<String, dynamic>.from((await portal.send(
            'POST', '/api/v3/lms/admin/$resource', body))['item'] as Map);
    Future<void> account(String username, String role, List<String> classes,
        List<String> children) async {
      await portal.send('POST', '/api/v3/admin/accounts', {
        'username': username,
        'fullName': 'Device fixture $role',
        'password': fixture['userPassword'],
        'admin': false,
        'roles': [role],
        'assignedClasses': classes,
        'studentCodes': children
      });
      created.add(username);
    }

    Future<String> codeFor(String username) async {
      for (var attempt = 0; attempt < 3; attempt++) {
        final issued =
            await portal.send('POST', '/api/v2/admin/totp/$username');
        final code = issued['code'], until = issued['validUntil'];
        final valid = code is String && RegExp(r'^\d{6}$').hasMatch(code);
        if (issued['periodSeconds'] != 60 || !valid || until is! String) {
          throw StateError('Administrator did not issue a 60-second code.');
        }
        final expiry = DateTime.parse(until).toUtc();
        final remaining = expiry.difference(DateTime.now().toUtc());
        if (remaining.inSeconds > 60 || remaining.isNegative)
          throw StateError('Invalid MFA deadline.');
        if (remaining.inSeconds >= 8) return code;
        while (DateTime.now().toUtc().isBefore(expiry)) {
          final ms = expiry.difference(DateTime.now().toUtc()).inMilliseconds;
          await Future<void>.delayed(
              Duration(milliseconds: ms.clamp(1, 10000)));
        }
        await Future<void>.delayed(const Duration(milliseconds: 200));
      }
      throw StateError('A fresh MFA period was not available.');
    }

    try {
      check('device_login_widgets', controlsChecked);
      check('runtime_bootstrap_file_deleted', runtimeBootstrapDeleted);
      check(
          'isolated_device_backend',
          (await portal.send('GET', '/api/v2/health'))['mode'] ==
              'secure-staging');
      await denied(teacher, 'GET', '/api/v3/lms/catalog', 401);
      check('anonymous_denied', true);
      await portal.login(fixture['adminUsername'] as String,
          fixture['adminPassword'] as String, '', true);
      check('actual_admin_login',
          (await portal.send('GET', '/api/v2/admin/me'))['is_admin'] == true);
      await denied(portal, 'GET', '/api/v2/student/portal', 401);
      check('admin_cookie_cannot_enter_user_portal', true);
      final today = DateTime.now().toUtc(), year = DateTime.now().toUtc().year;
      final academicYear = await create('years', {
        'name': 'Device fixture $runId',
        'start_date': '$year-01-01',
        'end_date': '$year-12-31'
      });
      final term = await create('semesters', {
        'year_id': academicYear['id'],
        'name': 'Học kỳ fixture thiết bị',
        'start_date': '$year-01-01',
        'end_date': '$year-12-31',
        'status': 'OPEN'
      });
      final subject = await create(
          'subjects', {'code': 'FD$runId', 'name': 'Môn fixture thiết bị'});
      for (final id in [classId, otherClass]) {
        await create('classes', {
          'id': id,
          'year_id': academicYear['id'],
          'name': 'Lớp fixture $id'
        });
      }
      for (final learner in [learnerA, learnerB]) {
        await create('students', {
          'student_code': learner,
          'full_name': 'Học sinh fixture thiết bị',
          'class_id': classId
        });
        await create('enrolments', {
          'class_id': classId,
          'semester_id': term['id'],
          'student_code': learner
        });
      }
      await account(teacherName, 'ROLE_TEACHER', [classId], []);
      await account(studentName, 'ROLE_STUDENT', [], [learnerA]);
      await account(parentName, 'ROLE_PARENT', [], [learnerA]);
      await create('teacher-assignments', {
        'class_id': classId,
        'semester_id': term['id'],
        'subject_id': subject['id'],
        'username': teacherName
      });
      check('fresh_append_only_v3_fixture', true);
      await teacher.login(teacherName, fixture['userPassword'] as String,
          await codeFor(teacherName), false);
      final date = today.toIso8601String().substring(0, 10);
      for (final learner in [learnerA, learnerB]) {
        await teacher.send('POST', '/api/v3/lms/attendance', {
          'class_id': classId,
          'semester_id': term['id'],
          'student_code': learner,
          'attendance_date': date,
          'period': 1,
          'status': 'PRESENT'
        });
      }
      await denied(teacher, 'POST', '/api/v3/lms/attendance', 403, {
        'class_id': otherClass,
        'semester_id': term['id'],
        'student_code': learnerA,
        'attendance_date': date,
        'period': 2,
        'status': 'PRESENT'
      });
      check('teacher_assigned_class_only', true);
      await denied(teacher, 'GET', '/api/v3/admin/accounts', 401);
      check('normal_teacher_has_no_admin_cookie', true);
      await denied(portal, 'POST', '/api/v2/auth/login', 401, {
        'username': studentName,
        'password': 'IncorrectFixturePassword!',
        'totp': '000000'
      });
      check('incorrect_password_rejected', true);
      final studentCode = await codeFor(studentName);
      await portal.login(
          studentName, fixture['userPassword'] as String, studentCode, false);
      check(
          'actual_student_login_with_totp60',
          (await portal.send('GET', '/api/v2/auth/me'))['username'] ==
              studentName);
      check('same_client_admin_cookie_remains_separate',
          (await portal.send('GET', '/api/v2/admin/me'))['is_admin'] == true);
      await denied(replay, 'POST', '/api/v2/auth/login', 401, {
        'username': studentName,
        'password': fixture['userPassword'],
        'totp': studentCode
      });
      check('consumed_totp_cannot_be_replayed', true);
      final own = (await portal.send('GET',
              '/api/v3/lms/attendance?student_code=$learnerB&class_id=$otherClass'))[
          'items'] as List;
      check(
          'student_scope_resists_forged_query',
          own.length == 1 &&
              own.every((row) => row['student_code'] == learnerA));
      await denied(portal, 'POST', '/api/v3/lms/attendance', 403, {
        'class_id': classId,
        'semester_id': term['id'],
        'student_code': learnerA,
        'attendance_date': date,
        'period': 3,
        'status': 'PRESENT'
      });
      check('student_cannot_write_attendance', true);
      await parent.login(parentName, fixture['userPassword'] as String,
          await codeFor(parentName), false);
      final linked = (await parent.send(
              'GET', '/api/v3/lms/attendance?student_code=$learnerB'))['items']
          as List;
      check(
          'parent_reads_linked_child_only',
          linked.length == 1 &&
              linked.every((row) => row['student_code'] == learnerA));
      await denied(parent, 'POST', '/api/v2/admin/totp/$studentName', 401);
      check('parent_cannot_issue_admin_totp', true);
      await portal.send('POST', '/api/v2/admin/logout');
      await denied(portal, 'GET', '/api/v2/admin/me', 401);
      check(
          'admin_logout_preserves_user_session',
          (await portal.send('GET', '/api/v2/auth/me'))['username'] ==
              studentName);
      await portal.logout();
      await denied(portal, 'GET', '/api/v2/auth/me', 401);
      check('user_logout_revokes_session', true);
      passed = true;
    } catch (_) {
      passed = false;
    } finally {
      var logoutOk = true;
      for (final client in clients) {
        for (final path in ['/api/v2/auth/logout', '/api/v2/admin/logout']) {
          try {
            await client.send('POST', path);
          } on ApiFailure catch (error) {
            if (error.status != 401) logoutOk = false;
          } catch (_) {
            logoutOk = false;
          }
        }
        client.close();
      }
      var retired = true;
      if (created.isNotEmpty) {
        final cleanup = LmsApi(deviceOrigin);
        try {
          await cleanup.login(fixture['adminUsername'] as String,
              fixture['adminPassword'] as String, '', true);
          final rows = (await cleanup.send(
              'GET', '/api/v3/admin/accounts'))['accounts'] as List;
          for (final name in created) {
            if (!name.startsWith('fd_${runId}_'))
              throw StateError('Invalid cleanup scope.');
            final row = rows.singleWhere((entry) => entry['username'] == name);
            await cleanup.send('PATCH', '/api/v3/admin/accounts/$name', {
              'enabled': false,
              'version': row['version'],
              'roles': row['roles'],
              'assignedClasses': row['assignedClasses'],
              'studentCodes': row['studentCodes']
            });
          }
        } catch (_) {
          retired = false;
        } finally {
          try {
            await cleanup.logout();
          } catch (_) {
            logoutOk = false;
          }
          cleanup.close();
        }
      }
      checks['owned_sessions_logout'] = logoutOk;
      checks['new_fixture_accounts_disabled'] = retired;
      passed = passed && logoutOk && retired;
      fixture.clear();
      IntegrationTestWidgetsFlutterBinding.instance.reportData = {
        'passed': passed,
        'checks': checks,
        'origin': deviceOrigin,
        'runId': runId,
        'deviceExecution': true,
        'oldBusinessWrites': false,
        'fullProviderSigningFlow': false
      };
      // No API bodies, passwords, MFA values, cookies or matcher values are logged.
      // ignore: avoid_print
      print('AUTHSHIELD_DEVICE_RESULT:${jsonEncode({
            'passed': passed,
            'checks': checks,
            'origin': deviceOrigin,
            'runId': runId,
            'deviceExecution': true,
            'oldBusinessWrites': false,
            'fullProviderSigningFlow': false
          })}');
    }
    expect(passed, isTrue,
        reason: 'Real device acceptance failed; sensitive details omitted.');
  }, timeout: const Timeout(Duration(minutes: 8)));
}
