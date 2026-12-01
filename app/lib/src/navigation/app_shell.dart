import 'package:flutter/material.dart';
import '../screens/auth/auth_sso_screen.dart';
import '../screens/auth/login_screen.dart';
import '../screens/attendance/attendance_screen.dart';
import '../screens/grades/grades_screen.dart';
import '../screens/payment/payment_screen.dart';
import '../services/mocker_api_service.dart';

class _RoleTabItem {
  final Widget page;
  final BottomNavigationBarItem navItem;
  const _RoleTabItem({required this.page, required this.navItem});
}

/// Khung giao diện Mobile Akademi có Cổng Đăng nhập 2 hướng (Staff & Student | Parents)
/// và lọc BottomNavigationBar nghiêm ngặt theo đúng tài khoản đang đăng nhập.
class AuthShieldMobileShell extends StatefulWidget {
  const AuthShieldMobileShell({super.key});

  @override
  State<AuthShieldMobileShell> createState() => _AuthShieldMobileShellState();
}

class _AuthShieldMobileShellState extends State<AuthShieldMobileShell> {
  final AuthShieldMockerService _api = AuthShieldMockerService();
  int _currentIndex = 0;

  void _showNotification(String title, String detail, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).clearSnackBars();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor:
            isError ? const Color(0xFFFF4550) : const Color(0xFF4D44B5),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: const TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 13,
                color: Colors.white,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              detail,
              style: const TextStyle(fontSize: 12, color: Colors.white),
            ),
          ],
        ),
      ),
    );
  }

  List<_RoleTabItem> _buildRoleTabs() {
    final ssoTab = _RoleTabItem(
      page: AuthSsoScreen(
        api: _api,
        onStateChanged: () => setState(() => _currentIndex = 0),
        onNotify: _showNotification,
      ),
      navItem: const BottomNavigationBarItem(
        icon: Icon(Icons.verified_user_rounded),
        label: 'Tài khoản & S3',
      ),
    );

    if (_api.isParent) {
      // Phụ huynh chỉ thấy Học phí VNPAY, Bảng điểm con và Điểm danh con
      return [
        _RoleTabItem(
          page: PaymentAndLmsScreen(api: _api, onNotify: _showNotification),
          navItem: const BottomNavigationBarItem(
            icon: Icon(Icons.account_balance_wallet_rounded),
            label: 'Học phí con',
          ),
        ),
        _RoleTabItem(
          page: GradesScreen(api: _api, onNotify: _showNotification),
          navItem: const BottomNavigationBarItem(
            icon: Icon(Icons.school_rounded),
            label: 'Điểm của con',
          ),
        ),
        _RoleTabItem(
          page: AttendanceScreen(api: _api, onNotify: _showNotification),
          navItem: const BottomNavigationBarItem(
            icon: Icon(Icons.calendar_month_rounded),
            label: 'Điểm danh',
          ),
        ),
      ];
    }

    switch (_api.activeScope) {
      case 'ADMIN':
        return [
          ssoTab,
          _RoleTabItem(
            page: PaymentAndLmsScreen(api: _api, onNotify: _showNotification),
            navItem: const BottomNavigationBarItem(
              icon: Icon(Icons.pie_chart_rounded),
              label: 'Tổng quan',
            ),
          ),
        ];
      case 'BOARD':
        return [
          _RoleTabItem(
            page: PaymentAndLmsScreen(api: _api, onNotify: _showNotification),
            navItem: const BottomNavigationBarItem(
              icon: Icon(Icons.pie_chart_rounded),
              label: 'Finance & KPI',
            ),
          ),
          _RoleTabItem(
            page: GradesScreen(api: _api, onNotify: _showNotification),
            navItem: const BottomNavigationBarItem(
              icon: Icon(Icons.approval_rounded),
              label: 'Duyệt Điểm S3',
            ),
          ),
          ssoTab,
        ];
      case 'TEACHER':
        return [
          _RoleTabItem(
            page: GradesScreen(api: _api, onNotify: _showNotification),
            navItem: const BottomNavigationBarItem(
              icon: Icon(Icons.edit_note_rounded),
              label: 'Sổ điểm & S3',
            ),
          ),
          _RoleTabItem(
            page: AttendanceScreen(api: _api, onNotify: _showNotification),
            navItem: const BottomNavigationBarItem(
              icon: Icon(Icons.calendar_month_rounded),
              label: 'Điểm Danh',
            ),
          ),
          ssoTab,
        ];
      default:
        // STUDENT
        return [
          _RoleTabItem(
            page: PaymentAndLmsScreen(api: _api, onNotify: _showNotification),
            navItem: const BottomNavigationBarItem(
              icon: Icon(Icons.pie_chart_rounded),
              label: 'Học phí & LMS',
            ),
          ),
          _RoleTabItem(
            page: GradesScreen(api: _api, onNotify: _showNotification),
            navItem: const BottomNavigationBarItem(
              icon: Icon(Icons.school_rounded),
              label: 'Bảng điểm',
            ),
          ),
          _RoleTabItem(
            page: AttendanceScreen(api: _api, onNotify: _showNotification),
            navItem: const BottomNavigationBarItem(
              icon: Icon(Icons.calendar_month_rounded),
              label: 'Điểm danh',
            ),
          ),
        ];
    }
  }

  Widget _buildTopCircleIcon(IconData icon, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(20),
      child: Container(
        width: 36,
        height: 36,
        decoration: BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF4D44B5).withOpacity(0.06),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Icon(icon, size: 18, color: const Color(0xFFA098AE)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (!_api.isAuthenticated) {
      return MobileLoginScreen(
        api: _api,
        onLoginSuccess: () => setState(() => _currentIndex = 0),
      );
    }

    final tabs = _buildRoleTabs();
    final safeIndex = _currentIndex >= tabs.length ? 0 : _currentIndex;

    return Scaffold(
      backgroundColor: const Color(0xFFF3F4FF),
      body: SafeArea(
        child: Column(
          children: [
            // AKADEMI MOBILE TOP HEADER BAR
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: const Color(0xFFFB7D5B),
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFFFB7D5B).withOpacity(0.35),
                              blurRadius: 8,
                              offset: const Offset(0, 3),
                            ),
                          ],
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
                      const SizedBox(width: 10),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _api.isParent ? 'Parents' : _api.activeScope,
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF303972),
                            ),
                          ),
                          Text(
                            'ACR: ${_api.currentAcr}',
                            style: const TextStyle(
                              fontSize: 10,
                              color: Color(0xFFA098AE),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      _buildTopCircleIcon(Icons.notifications_none_rounded, () {
                        _showNotification(
                          'Thông báo Học vụ',
                          'Đang đăng nhập: ${_api.fullName}',
                        );
                      }),
                      const SizedBox(width: 8),
                      _buildTopCircleIcon(Icons.logout_rounded, () {
                        setState(() {
                          _api.logout();
                          _currentIndex = 0;
                        });
                      }),
                      const SizedBox(width: 8),
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: const Color(0xFF4D44B5),
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          _api.fullName.substring(0, 2).toUpperCase(),
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            Expanded(child: tabs[safeIndex].page),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF4D44B5).withOpacity(0.08),
              blurRadius: 20,
              offset: const Offset(0, -4),
            ),
          ],
        ),
        child: BottomNavigationBar(
          currentIndex: safeIndex,
          onTap: (idx) => setState(() => _currentIndex = idx),
          type: BottomNavigationBarType.fixed,
          backgroundColor: Colors.white,
          elevation: 0,
          selectedItemColor: const Color(0xFF4D44B5),
          unselectedItemColor: const Color(0xFFA098AE),
          selectedLabelStyle:
              const TextStyle(fontWeight: FontWeight.bold, fontSize: 11),
          unselectedLabelStyle:
              const TextStyle(fontWeight: FontWeight.w500, fontSize: 11),
          items: tabs.map((t) => t.navItem).toList(),
        ),
      ),
    );
  }
}
