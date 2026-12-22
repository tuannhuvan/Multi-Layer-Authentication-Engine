import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:authshield_lms_v3/api.dart';
import 'package:authshield_lms_v3/record_form.dart';
import 'package:authshield_lms_v3/signature_page.dart';

class FormApiFixture extends LmsApi {
  String? method, path;
  Map<String, dynamic>? body;
  int? reject;
  bool badSignature = false;
  FormApiFixture() : super('http://127.0.0.1:1');
  @override
  Future<Map<String, dynamic>> send(String method, String path,
      [Map<String, dynamic>? body]) async {
    this.method = method;
    this.path = path;
    this.body = body;
    if (reject != null)
      throw ApiFailure(reject!, 'Server từ chối phạm vi hoặc dữ liệu.');
    if (path.endsWith('/confirm'))
      return {
        'signatureId': 'signature-fixture',
        'verificationValid': !badSignature,
        'providerAssurance': 'DEVELOPMENT_SELF_SIGNED'
      };
    if (path.endsWith('/verify'))
      return {
        'verificationValid': true,
        'documentHashValid': true,
        'providerAssurance': 'DEVELOPMENT_SELF_SIGNED'
      };
    return {
      'item': {'id': 'new-fixture'}
    };
  }
}

void main() {
  testWidgets(
      'teacher score form uses Vietnamese labels and sends component fields/version only',
      (tester) async {
    final api = FormApiFixture();
    await tester.pumpWidget(MaterialApp(
        home: RecordFormPage(
            api: api,
            resource: 'grades',
            catalog: const {},
            session: const {
          'roles': ['ROLE_TEACHER']
        },
            row: const {
          'id': 'grade-fixture',
          'version': 5,
          'tx1': 8,
          'tx2': 8,
          'midterm': 8,
          'final_exam': 8,
          'exempt_tx2': false
        })));
    expect(find.textContaining('TX1'), findsWidgets);
    expect(find.byKey(const Key('field-tx1')), findsOneWidget);
    await tester.enterText(find.byKey(const Key('field-tx1')), '9.25');
    await tester.ensureVisible(find.byKey(const Key('save-record')));
    await tester.tap(find.byKey(const Key('save-record')));
    await tester.pumpAndSettle();
    expect(api.method, 'PUT');
    expect(api.path, '/api/v3/lms/grades/grade-fixture');
    expect(api.body!['version'], 5);
    expect(api.body!['tx1'], 9.25);
    expect(api.body!.containsKey('sheet_id'), false);
    api.close();
  });
  testWidgets('backend rejection stays visible and never becomes save success',
      (tester) async {
    final api = FormApiFixture()..reject = 403;
    await tester.pumpWidget(MaterialApp(
        home: RecordFormPage(
            api: api,
            resource: 'classes',
            catalog: const {},
            session: const {
          'roles': ['ROLE_ADMIN']
        },
            row: const {
          'id': '12A1',
          'name': 'Lớp 12A1',
          'version': 1
        })));
    await tester.tap(find.byKey(const Key('save-record')));
    await tester.pumpAndSettle();
    expect(find.text('Server từ chối phạm vi hoặc dữ liệu.'), findsOneWidget);
    expect(find.byKey(const Key('save-record')), findsOneWidget);
    api.close();
  });
  testWidgets(
      'signing review renders hostile document as inert text and requires fresh TOTP',
      (tester) async {
    final api = FormApiFixture();
    final challenge = {
      'challengeId': 'c',
      'payloadHash': 'hash',
      'document': '<script>not executable</script>',
      'action': 'GRADE_SHEET_LOCK',
      'targetId': 'SHEET',
      'expiresAt': '2099-01-01T00:00:00Z',
      'providerAssurance': 'DEVELOPMENT_SELF_SIGNED'
    };
    await tester.pumpWidget(
        MaterialApp(home: SignatureReview(api: api, challenge: challenge)));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('signing-document')), findsOneWidget);
    expect(find.text('<script>not executable</script>'), findsOneWidget);
    expect(find.textContaining('Mã đã dùng đăng nhập không thể dùng lại'),
        findsOneWidget);
    await tester.scrollUntilVisible(
        find.byKey(const Key('confirm-signature')), 250,
        scrollable: find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('confirm-signature')));
    await tester.pumpAndSettle();
    expect(api.method, isNull);
    expect(find.text('Cần nhập mật khẩu.'), findsOneWidget);
    api.close();
  });
  testWidgets(
      'invalid proof from backend cannot display a successful signature',
      (tester) async {
    final api = FormApiFixture()..badSignature = true;
    final challenge = {
      'challengeId': 'c',
      'payloadHash': 'hash',
      'document': 'Nội dung thật',
      'expiresAt': '2099-01-01T00:00:00Z'
    };
    await tester.pumpWidget(
        MaterialApp(home: SignatureReview(api: api, challenge: challenge)));
    await tester.enterText(
        find.byKey(const Key('sign-password')), 'FixedPassword@2026');
    await tester.enterText(find.byKey(const Key('sign-totp')), '123456');
    await tester.scrollUntilVisible(
        find.byKey(const Key('confirm-signature')), 250,
        scrollable: find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('confirm-signature')));
    await tester.pumpAndSettle();
    expect(find.textContaining('Server chưa xác nhận chữ ký hợp lệ'),
        findsOneWidget);
    expect(find.text('Server đã lưu và kiểm tra lại chữ ký thành công.'),
        findsNothing);
    expect(
        (tester
                .widget<TextFormField>(find.byKey(const Key('sign-password')))
                .controller!)
            .text,
        isEmpty);
    api.close();
  });
}
