import 'dart:convert';
import 'package:integration_test/integration_test_driver.dart';

Future<void> main() => integrationDriver(
      writeResponseOnFailure: true,
      responseDataCallback: (data) async {
        // The device report contains only booleans, fixture ID and pinned origin.
        // ignore: avoid_print
        print('AUTHSHIELD_DEVICE_RESULT:${jsonEncode(data)}');
      },
    );
