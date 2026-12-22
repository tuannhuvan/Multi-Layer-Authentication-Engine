import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:authshield_lms_v3/api.dart';
import 'device_auth_probe.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('real staged backend health and anonymous scope denial',
      (tester) async {
    final api = LmsApi(const String.fromEnvironment('API_BASE_URL',
        defaultValue: 'http://10.0.2.2:18096'));
    try {
      expect((await api.send('GET', '/api/v2/health'))['status'], 'UP');
      await expectLater(api.send('GET', '/api/v3/lms/grades'),
          throwsA(isA<ApiFailure>().having((e) => e.status, 'status', 401)));
    } finally {
      api.close();
    }
  });
  registerDeviceAuthTests();
}
