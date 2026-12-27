import 'dart:convert';
import 'dart:io';
import '../lib/api.dart';

/// Explicitly invoked against the NEW v3 fixture, never part of offline widget tests.
Future<void> main() async {
  final base = Platform.environment['AUTHSHIELD_V3_LIVE_API'] ?? '';
  if (base != 'http://127.0.0.1:18096') throw StateError('Only the exact isolated signing-mobile loopback fixture is allowed.');
  final adminPassword = Platform.environment['AUTHSHIELD_TEST_ADMIN_PASSWORD'];
  final userPassword = Platform.environment['AUTHSHIELD_TEST_USER_PASSWORD'];
  if (adminPassword == null || userPassword == null) throw StateError('Provide test credentials in process environment, never source or command arguments.');
  final administrator = LmsApi(base), user = LmsApi(base);
  final checks = <String, bool>{};
  try {
    checks['health'] = (await user.send('GET', '/api/v2/health'))['status'] == 'UP';
    try { await user.send('GET', '/api/v3/lms/grades'); throw StateError('Anonymous access unexpectedly succeeded'); }
    on ApiFailure catch (e) { checks['anonymous_denied'] = e.status == 401; }
    final logged = await administrator.login('admin_root', adminPassword, '', true);
    checks['actual_admin_login'] = logged['is_admin'] == true;
    var issued = await administrator.send('POST', '/api/v2/admin/totp/gv_kiem_pho_ht_01');
    try {
      await user.login('gv_kiem_pho_ht_01', userPassword, issued['code'] as String, false);
    } on ApiFailure catch (e) {
      if (e.status != 401) rethrow;
      final end = DateTime.parse(issued['validUntil'] as String);
      final wait = end.difference(DateTime.now().toUtc()).inMilliseconds + 1100;
      if (wait < 0 || wait > 62000) rethrow;
      stdout.writeln('Waiting for a fresh TOTP period; no counters or credentials are reset.');
      await Future<void>.delayed(Duration(milliseconds: wait));
      issued = await administrator.send('POST', '/api/v2/admin/totp/gv_kiem_pho_ht_01');
      await user.login('gv_kiem_pho_ht_01', userPassword, issued['code'] as String, false);
    }
    checks['actual_user_login'] = (await user.send('GET', '/api/v2/auth/me'))['username'] == 'gv_kiem_pho_ht_01';
    final catalog = await user.send('GET', '/api/v3/lms/catalog');
    checks['catalog_strings'] = catalog['classes'] is List;
    for (final resource in ['grades', 'attendance', 'assignments']) {
      checks['read_$resource'] = (await user.send('GET', '/api/v3/lms/$resource'))['items'] is List;
    }
    await user.logout();
    try { await user.send('GET','/api/v2/auth/me'); throw StateError('Logged-out user unexpectedly authenticated'); }
    on ApiFailure catch (e) { checks['logout_revokes_session'] = e.status == 401; }
    checks['admin_session_independent'] = (await administrator.send('GET','/api/v2/admin/me'))['is_admin'] == true;
    await administrator.logout();
    if (checks.values.any((value) => !value)) throw StateError('A live mobile client check failed');
    stdout.writeln(jsonEncode({'client':'Flutter/Dart LmsApi','base':base,'checks':checks,'passed':true}));
  } finally {
    try { await user.logout(); } catch (_) {}
    try { await administrator.logout(); } catch (_) {}
    user.close(); administrator.close();
  }
}
