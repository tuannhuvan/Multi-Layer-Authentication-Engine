import 'dart:io';
import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:authshield_lms_v3/api.dart';

void main() {
  late HttpServer server;
  late LmsApi api;
  setUp(() async {
    server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    api = LmsApi('http://127.0.0.1:${server.port}');
  });
  tearDown(() async {
    api.close();
    await server.close(force: true);
  });
  test(
      'actual HTTP sends session cookie and CSRF; rejected password stays rejected',
      () async {
    final observed = <String>[];
    server.listen((request) async {
      request.response.headers.contentType = ContentType.json;
      if (request.uri.path.endsWith('/csrf')) {
        request.response.cookies.add(
            Cookie('AUTHSHIELD_SM_USER_SESSION', 'test-session')
              ..httpOnly = true);
        request.response.write(jsonEncode({'token': 'csrf-bound'}));
      } else {
        observed.add(request.cookies.single.value);
        observed.add(request.headers.value('X-CSRF-TOKEN')!);
        request.response.statusCode = 401;
        request.response
            .write(jsonEncode({'detail': 'Thông tin không hợp lệ.'}));
      }
      await request.response.close();
    });
    await expectLater(api.login('teacher', 'wrong', '123456', false),
        throwsA(isA<ApiFailure>().having((e) => e.status, 'status', 401)));
    expect(observed, ['test-session', 'csrf-bound']);
  });
  test('admin cookies never cross to user API', () async {
    server.listen((request) async {
      if (request.uri.path.startsWith('/api/v2/admin/')) {
        request.response.cookies
            .add(Cookie('AUTHSHIELD_SM_ADMIN_SESSION', 'admin-session'));
      } else {
        expect(request.cookies, isEmpty);
      }
      request.response.write('{}');
      await request.response.close();
    });
    await api.send('GET', '/api/v2/admin/accounts');
    await api.send('GET', '/api/v2/auth/me');
  });
  test('invalid JSON and network failure never return simulated success',
      () async {
    server.listen((request) async {
      request.response.write('<html>broken</html>');
      await request.response.close();
    });
    await expectLater(
        api.send('GET', '/api/v3/lms/grades'), throwsA(isA<ApiFailure>()));
    await server.close(force: true);
    await expectLater(
        api.send('GET', '/api/v3/lms/grades'), throwsA(isA<ApiFailure>()));
  });
  test('clear drops cookies; legacy endpoints and remote cleartext rejected',
      () async {
    expect(() => LmsApi('http://example.invalid'), throwsArgumentError);
    await expectLater(api.send('GET', '/api/auth/login'), throwsArgumentError);
    api.clearSession();
  });
  test('redirects never forward a session to another endpoint', () async {
    var followed = false;
    server.listen((request) async {
      if (request.uri.path.endsWith('redirect-target')) {
        followed = true;
        request.response.write('{}');
      } else {
        request.response.statusCode = 302;
        request.response.headers.set('Location', '/api/v3/redirect-target');
        request.response.write('{"detail":"Redirect rejected"}');
      }
      await request.response.close();
    });
    await expectLater(api.send('GET', '/api/v3/lms/grades'),
        throwsA(isA<ApiFailure>().having((e) => e.status, 'status', 302)));
    expect(followed, isFalse);
  });
  test('successful login rotates CSRF and session before a mutation', () async {
    var count = 0;
    var observed = '';
    server.listen((request) async {
      if (request.uri.path.endsWith('/csrf')) {
        count++;
        if (count == 1)
          request.response.cookies
              .add(Cookie('AUTHSHIELD_SM_USER_SESSION', 'before'));
        request.response.write(jsonEncode({'token': 'csrf-$count'}));
      } else if (request.uri.path.endsWith('/login')) {
        request.response.cookies
            .add(Cookie('AUTHSHIELD_SM_USER_SESSION', 'after'));
        request.response.write('{"username":"teacher"}');
      } else {
        observed =
            '${request.cookies.single.value}|${request.headers.value('X-CSRF-TOKEN')}';
        request.response.write('{}');
      }
      await request.response.close();
    });
    await api.login('teacher', 'password', '123456', false);
    await api.send('POST', '/api/v3/lms/messages', {'content': 'test'});
    expect(observed, 'after|csrf-2');
  });
  test('v3 admin academic and account writes use admin cookie/CSRF only',
      () async {
    final observed = <String>[];
    server.listen((request) async {
      final adminPath = request.uri.path.startsWith('/api/v2/admin/') ||
          request.uri.path.startsWith('/api/v3/admin/') ||
          request.uri.path.startsWith('/api/v3/lms/admin/');
      if (request.uri.path.endsWith('/csrf')) {
        request.response.cookies.add(Cookie(
            adminPath
                ? 'AUTHSHIELD_SM_ADMIN_SESSION'
                : 'AUTHSHIELD_SM_USER_SESSION',
            adminPath ? 'fixture-admin' : 'fixture-user'));
        request.response.write(
            jsonEncode({'token': adminPath ? 'admin-csrf' : 'user-csrf'}));
      } else {
        observed.add(
            '${request.cookies.single.name}|${request.headers.value('X-CSRF-TOKEN')}');
        request.response.write('{}');
      }
      await request.response.close();
    });
    await api.send('POST', '/api/v3/admin/accounts', {});
    await api.send('PUT', '/api/v3/lms/admin/classes/fixture', {});
    await api.send('POST', '/api/v3/lms/messages', {});
    await api.send('POST', '/api/v3/signatures/challenges', {});
    expect(observed, [
      'AUTHSHIELD_SM_ADMIN_SESSION|admin-csrf',
      'AUTHSHIELD_SM_ADMIN_SESSION|admin-csrf',
      'AUTHSHIELD_SM_USER_SESSION|user-csrf',
      'AUTHSHIELD_SM_USER_SESSION|user-csrf'
    ]);
  });
  test(
      '403 invalidates cached CSRF so the next deliberate retry fetches a new token',
      () async {
    var tokens = 0, attempts = 0;
    server.listen((request) async {
      if (request.uri.path.endsWith('/csrf')) {
        tokens++;
        request.response.write(jsonEncode({'token': 'token-$tokens'}));
      } else {
        attempts++;
        request.response.statusCode = attempts == 1 ? 403 : 200;
        request.response
            .write(attempts == 1 ? '{"detail":"CSRF bị từ chối."}' : '{}');
      }
      await request.response.close();
    });
    await expectLater(
        api.send('POST', '/api/v3/lms/messages', {}),
        throwsA(
            isA<ApiFailure>().having((value) => value.status, 'status', 403)));
    await api.send('POST', '/api/v3/lms/messages', {});
    expect(tokens, 2);
    expect(attempts, 2);
  });
}
