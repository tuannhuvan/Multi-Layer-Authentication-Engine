import 'package:flutter/material.dart';
import '../../services/mocker_api_service.dart';

/// Màn hình Đăng nhập 2 hướng trên Flutter Mobile khớp mẫu:
/// [ Staff & Student ] (nút cam #F26722 chữ trắng) | [ Parents ] (nút trắng viền xám chữ đen)
class MobileLoginScreen extends StatefulWidget {
  final AuthShieldMockerService api;
  final VoidCallback onLoginSuccess;

  const MobileLoginScreen({
    super.key,
    required this.api,
    required this.onLoginSuccess,
  });

  @override
  State<MobileLoginScreen> createState() => _MobileLoginScreenState();
}

class _MobileLoginScreenState extends State<MobileLoginScreen> {
  String _portal = 'STAFF_STUDENT'; // 'STAFF_STUDENT' | 'PARENTS'
  final TextEditingController _userController =
      TextEditingController(text: 'gv_kiem_pho_ht_01');
  final TextEditingController _passController =
      TextEditingController(text: 'AuthShield@2026');
  final TextEditingController _phoneController =
      TextEditingController(text: '0912345678');
  final TextEditingController _otpController =
      TextEditingController(text: '886622');

  void _submit() {
    if (_portal == 'PARENTS') {
      widget.api.loginAs('ph_nguyen_van_hai');
    } else {
      final raw = _userController.text.trim();
      widget.api.loginAs(raw.isEmpty ? 'gv_kiem_pho_ht_01' : raw);
    }
    widget.onLoginSuccess();
  }

  @override
  Widget build(BuildContext context) {
    final isStaffStudent = _portal == 'STAFF_STUDENT';
    return Scaffold(
      backgroundColor: const Color(0xFFF3F4FF),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF4D44B5).withOpacity(0.08),
                    blurRadius: 24,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: const Color(0xFFF26722),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        alignment: Alignment.center,
                        child: const Text(
                          'A',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      const Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Akademi',
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF303972),
                            ),
                          ),
                          Text(
                            'AuthShield-LMS Mobile',
                            style: TextStyle(
                              fontSize: 11,
                              color: Color(0xFFA098AE),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // 2-DIRECTION TOGGLE MATCHING SCREENSHOT 1:1
                  Row(
                    children: [
                      Expanded(
                        child: GestureDetector(
                          onTap: () => setState(() => _portal = 'STAFF_STUDENT'),
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            decoration: BoxDecoration(
                              color: isStaffStudent
                                  ? const Color(0xFFF26722)
                                  : Colors.white,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: isStaffStudent
                                    ? const Color(0xFFF26722)
                                    : const Color(0xFFE2E8F0),
                              ),
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              'Staff & Student',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: isStaffStudent
                                    ? Colors.white
                                    : const Color(0xFF111827),
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: GestureDetector(
                          onTap: () => setState(() => _portal = 'PARENTS'),
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            decoration: BoxDecoration(
                              color: !isStaffStudent
                                  ? const Color(0xFFF26722)
                                  : Colors.white,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: !isStaffStudent
                                    ? const Color(0xFFF26722)
                                    : const Color(0xFFE2E8F0),
                              ),
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              'Parents',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: !isStaffStudent
                                    ? Colors.white
                                    : const Color(0xFF111827),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),

                  if (isStaffStudent) ...[
                    TextField(
                      controller: _userController,
                      decoration: InputDecoration(
                        labelText: 'Tên đăng nhập (SSO)',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _passController,
                      obscureText: true,
                      decoration: InputDecoration(
                        labelText: 'Mật khẩu',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    const Text(
                      'Chọn nhanh tài khoản để kiểm tra phân quyền menu:',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFFA098AE),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        _quickChip('gv_kiem_pho_ht_01', 'Phó HT + GV'),
                        _quickChip('hieu_truong_01', 'Hiệu Trưởng'),
                        _quickChip('gv_thinh_giang_01', 'GV Bộ môn'),
                        _quickChip('hs_nguyen_an_12a1', 'Học sinh'),
                        _quickChip('admin_root', 'Admin'),
                      ],
                    ),
                  ] else ...[
                    TextField(
                      controller: _phoneController,
                      keyboardType: TextInputType.phone,
                      decoration: InputDecoration(
                        labelText: 'Số điện thoại Phụ huynh',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _otpController,
                      keyboardType: TextInputType.number,
                      decoration: InputDecoration(
                        labelText: 'Mã xác thực OTP 6 số',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ],

                  const SizedBox(height: 20),
                  ElevatedButton(
                    onPressed: _submit,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFFF26722),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 15),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: Text(
                      isStaffStudent
                          ? 'Đăng nhập Staff & Student'
                          : 'Đăng nhập Cổng Phụ huynh',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 14,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _quickChip(String userKey, String label) {
    final selected = _userController.text == userKey;
    return ActionChip(
      label: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.bold,
          color: selected ? Colors.white : const Color(0xFF303972),
        ),
      ),
      backgroundColor:
          selected ? const Color(0xFF4D44B5) : const Color(0xFFF3F4FF),
      onPressed: () {
        setState(() {
          _userController.text = userKey;
        });
      },
    );
  }
}
