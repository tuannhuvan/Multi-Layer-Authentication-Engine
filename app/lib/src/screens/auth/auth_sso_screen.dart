import 'package:flutter/material.dart';
import '../../services/mocker_api_service.dart';

class AuthSsoScreen extends StatelessWidget {
  final AuthShieldMockerService api;
  final VoidCallback onStateChanged;
  final void Function(String title, String detail, {bool isError}) onNotify;

  const AuthSsoScreen({
    super.key,
    required this.api,
    required this.onStateChanged,
    required this.onNotify,
  });

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: const Color(0xFF4D44B5),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'PH1 · AKADEMI SSO-MFA & WORKSPACE SWITCHER',
                style: TextStyle(
                  color: Colors.white70,
                  fontSize: 11,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                api.fullName,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                    decoration: BoxDecoration(
                      color: Colors.white24,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      'Scope: ${api.activeScope}',
                      style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFB7D5B),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      'ACR: ${api.currentAcr}',
                      style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF4D44B5).withOpacity(0.06),
                blurRadius: 18,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'UC-04 · Chuyển Đổi Góc Làm Việc (Workspace Switcher)',
                style: TextStyle(
                  color: Color(0xFF303972),
                  fontWeight: FontWeight.w800,
                  fontSize: 14,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Tài khoản kiêm nhiệm sở hữu đồng thời ROLE_BOARD và ROLE_TEACHER (Không nhân bản Role rác).',
                style: TextStyle(color: Color(0xFFA098AE), fontSize: 12),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: ['TEACHER', 'BOARD', 'STUDENT', 'ADMIN'].map((scope) {
                  final isCurrent = api.activeScope == scope;
                  return ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: isCurrent
                          ? const Color(0xFF4D44B5)
                          : const Color(0xFFF3F4FF),
                      foregroundColor: isCurrent
                          ? Colors.white
                          : const Color(0xFF303972),
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(30),
                      ),
                    ),
                    onPressed: () async {
                      final res = await api.switchWorkspace(scope);
                      onStateChanged();
                      if (res['ok'] == true) {
                        onNotify('UC-04 Workspace Switcher', res['message']);
                      } else {
                        onNotify(
                          'HTTP 403 ${res['title']}',
                          '${res['detail']} (traceId: ${res['traceId']})',
                          isError: true,
                        );
                      }
                    },
                    child: Text('Góc $scope'),
                  );
                }).toList(),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF4D44B5).withOpacity(0.06),
                blurRadius: 18,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'UC-02 · Sinh Trắc Học FIDO2 / Soft-HSM Step-Up (ACR = S3)',
                style: TextStyle(
                  color: Color(0xFF303972),
                  fontWeight: FontWeight.w800,
                  fontSize: 14,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Nâng cấp phiên xác thực từ S2 lên S3 để ký khóa bảng điểm hoặc phê duyệt mở khóa sửa điểm Maker-Checker.',
                style: TextStyle(color: Color(0xFFA098AE), fontSize: 12),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFFB7D5B),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(30),
                        ),
                      ),
                      onPressed: () async {
                        final res = await api.stepUpAcrS3('FIDO2_BIOMETRIC', '888888');
                        onStateChanged();
                        onNotify('UC-02 Step-Up S3', res['message']);
                      },
                      icon: const Icon(Icons.fingerprint),
                      label: const Text('Ký Số FIDO2 (S3)'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFFFF4550),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(30),
                      ),
                    ),
                    onPressed: () {
                      onNotify(
                        'HTTP 423 Account Locked (UC-01)',
                        'Tài khoản bị khóa lũy tiến 15 phút do nhập sai mật khẩu quá 5 lần.',
                        isError: true,
                      );
                    },
                    child: const Text('Test 423'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
