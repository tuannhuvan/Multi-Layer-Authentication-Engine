import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:authshield_lms_mobile/main.dart';
import 'package:authshield_lms_mobile/src/screens/auth/login_screen.dart';

// This additive suite checks the real legacy mobile entrypoint without changing
// the preserved widget_test.dart or treating the mobile mock as secure login.
void main() {
  testWidgets('Real application entrypoint opens the mobile login screen',
      (WidgetTester tester) async {
    await tester.pumpWidget(const AuthShieldMobileApp());
    await tester.pumpAndSettle();

    expect(find.byType(MaterialApp), findsOneWidget);
    expect(find.byType(MobileLoginScreen), findsOneWidget);
    expect(find.text('AuthShield-LMS Mobile'), findsOneWidget);
    expect(find.text('Staff & Student'), findsOneWidget);
    expect(find.text('Parents'), findsOneWidget);
    expect(find.text('Đăng nhập Staff & Student'), findsOneWidget);
    expect(find.text('Tên đăng nhập (SSO)'), findsOneWidget);
    expect(find.text('Mật khẩu'), findsOneWidget);
    expect(find.byType(BottomNavigationBar), findsNothing);
  });

  testWidgets('Parent portal displays its own phone and OTP fields',
      (WidgetTester tester) async {
    await tester.pumpWidget(const AuthShieldMobileApp());
    await tester.pumpAndSettle();
    await tester.tap(find.text('Parents'));
    await tester.pumpAndSettle();

    expect(find.byType(MobileLoginScreen), findsOneWidget);
    expect(find.text('Số điện thoại Phụ huynh'), findsOneWidget);
    expect(find.text('Mã xác thực OTP 6 số'), findsOneWidget);
    expect(find.text('Đăng nhập Cổng Phụ huynh'), findsOneWidget);
    expect(find.text('Tên đăng nhập (SSO)'), findsNothing);
    expect(find.byType(BottomNavigationBar), findsNothing);
  });
}
