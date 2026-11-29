import 'package:flutter/material.dart';
import '../../services/mocker_api_service.dart';

class GradesScreen extends StatelessWidget {
  final AuthShieldMockerService api;
  final void Function(String title, String detail, {bool isError}) onNotify;

  const GradesScreen({
    super.key,
    required this.api,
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
                'PH4 · Bảng Điểm BR-031 & Chốt Chặn Anti-IDOR',
                style: TextStyle(
                  color: Color(0xFF303972),
                  fontWeight: FontWeight.w800,
                  fontSize: 15,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Kiểm tra thực tế chốt chặn Anti-IDOR (Hình 7): Giáo viên được phân công dạy 12A1 (200 OK), thử truy cập 12A2 sẽ bị chặn 403 Forbidden.',
                style: TextStyle(color: Color(0xFFA098AE), fontSize: 12),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4CBC9A),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(30),
                        ),
                      ),
                      onPressed: () async {
                        final res = await api.checkTeacherClassScope('12A1');
                        onNotify(
                          '200 OK · Lớp 12A1 (Hợp lệ Data Scope)',
                          'ĐTBm chuẩn BR-031 HALF_UP: ${res['average_score']} · Xếp loại: ${res['academic_rank']}',
                        );
                      },
                      child: const Text('Lớp 12A1 (200 OK)'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFFF4550),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(30),
                        ),
                      ),
                      onPressed: () async {
                        final res = await api.checkTeacherClassScope('12A2');
                        onNotify(
                          'HTTP ${res['status']} ${res['title']}',
                          '${res['detail']} (traceId: ${res['traceId']})',
                          isError: true,
                        );
                      },
                      child: const Text('Thử 12A2 (Chặn 403)'),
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
                'UC-18 & UC-11 · Phúc Khảo Maker-Checker (GA-2026-089)',
                style: TextStyle(
                  color: Color(0xFF303972),
                  fontWeight: FontWeight.w800,
                  fontSize: 15,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'HS002 Trần Minh Châu · Điểm thi HK: 6.5 -> 8.0 · Ràng buộc SoD-02: CHECK (maker_id != checker_id) & Mở khóa đúng 24 giờ.',
                style: TextStyle(color: Color(0xFFA098AE), fontSize: 12),
              ),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF4D44B5),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(30),
                    ),
                  ),
                  onPressed: () {
                    if (api.currentAcr != 'S3') {
                      onNotify(
                        'HTTP 403 STEP_UP_S3_REQUIRED',
                        'Vui lòng sang tab SSO & Switcher để xác thực FIDO2/Soft-HSM nâng cấp lên ACR=S3 trước khi ký duyệt!',
                        isError: true,
                      );
                      return;
                    }
                    onNotify(
                      'UC-BRD-06 · Đã Ký Duyệt Mở Khóa Sửa Điểm 24 Giờ',
                      'Đã lưu chữ ký kép (Maker Sig + Checker Sig S3) vào kho nhật ký bất biến WORM Audit.',
                    );
                  },
                  icon: const Icon(Icons.verified_user_rounded),
                  label: const Text('Duyệt Mở Khóa 24h (Yêu cầu ACR=S3)'),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
