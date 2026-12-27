import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:authshield_lms_v3/main.dart';
import 'package:authshield_lms_v3/api.dart';

class WidgetApiFixture extends LmsApi {
  bool revoked = false;
  WidgetApiFixture() : super('http://127.0.0.1:1');
  @override
  Future<Map<String, dynamic>> login(String username, String password,
          String totp, bool administrator) async =>
      {
        'username': 'student_fixture',
        'full_name': 'Học sinh test',
        'roles': ['ROLE_STUDENT'],
        'student_code': 'HS-FIXTURE'
      };
  @override
  Future<Map<String, dynamic>> send(String method, String path,
      [Map<String, dynamic>? body]) async {
    if (revoked) throw ApiFailure(401, 'Phiên đã bị thu hồi.');
    return {'classes': <dynamic>[]};
  }
}

void main() {
  testWidgets(
      'user needs password and TOTP; separate admin form removes user TOTP',
      (tester) async {
    await tester.pumpWidget(const LmsMobile());
    expect(find.byKey(const Key('username')), findsOneWidget);
    expect(find.byKey(const Key('password')), findsOneWidget);
    expect(find.byKey(const Key('totp')), findsOneWidget);
    expect(find.text('Đăng nhập'), findsOneWidget);
    await tester.tap(find.byType(SwitchListTile));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('totp')), findsNothing);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('server 401 clears authenticated UI and previously loaded data',
      (tester) async {
    final api = WidgetApiFixture();
    await tester.pumpWidget(LmsMobile(api: api));
    await tester.enterText(
        find.byKey(const Key('username')), 'student_fixture');
    await tester.enterText(
        find.byKey(const Key('password')), 'FixedPassword@2026');
    await tester.enterText(find.byKey(const Key('totp')), '123456');
    await tester.tap(find.byKey(const Key('login')));
    await tester.pumpAndSettle();
    expect(find.textContaining('LMS · Học sinh test'), findsOneWidget);
    api.revoked = true;
    await tester.tap(find.text('Tải lại từ server'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('username')), findsOneWidget);
    expect(find.textContaining('LMS · Học sinh test'), findsNothing);
    expect(find.text('Phiên đã bị thu hồi.'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
}
