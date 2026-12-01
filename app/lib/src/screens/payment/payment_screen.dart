import 'package:flutter/material.dart';
import '../../services/mocker_api_service.dart';

/// Màn hình Mobile Akademi FINANCE & LMS khớp 1:1 với ảnh mẫu thứ 5:
/// 1. Card 1: Vòng tròn tím (#4D44B5) — Total Students: 932 (+10% than last month)
/// 2. Card 2: Vòng tròn cam (#FB7D5B) — Total Teachers: 754 (+10% than last month)
/// 3. Card 3: Vòng tròn vàng (#FCC43E) — School Balance: $123,456 (+10% than last month) + Biểu đồ sóng xanh ngọc (#4CBC9A)
/// 4. Card 4: Balance Analytics với trục tung 560k..240k và biểu đồ sóng đôi Cam (#FB7D5B) & Tím (#4D44B5)
/// 5. Card 5: Tác vụ Nộp bài tập phạt muộn (-10%) & Thanh toán Học phí VNPAY/MoMo (ACR=S2)
class PaymentAndLmsScreen extends StatefulWidget {
  final AuthShieldMockerService api;
  final void Function(String title, String detail, {bool isError}) onNotify;

  const PaymentAndLmsScreen({
    super.key,
    required this.api,
    required this.onNotify,
  });

  @override
  State<PaymentAndLmsScreen> createState() => _PaymentAndLmsScreenState();
}

class _PaymentAndLmsScreenState extends State<PaymentAndLmsScreen> {
  int _attempts = 1;
  final int _maxAttempts = 3;
  bool _tuitionPaid = false;

  Widget _buildAkademiStatCard({
    required Color circleColor,
    required IconData icon,
    required String label,
    required String value,
    required String growthText,
    Widget? bottomChart,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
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
          Row(
            children: [
              Container(
                width: 54,
                height: 54,
                decoration: BoxDecoration(
                  color: circleColor,
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, color: Colors.white, size: 26),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: const TextStyle(
                        color: Color(0xFFA098AE),
                        fontSize: 13,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      value,
                      style: const TextStyle(
                        color: Color(0xFF303972),
                        fontSize: 24,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 2),
                    RichText(
                      text: TextSpan(
                        style: const TextStyle(fontSize: 12, color: Color(0xFFA098AE)),
                        children: [
                          const TextSpan(
                            text: '+10% ',
                            style: TextStyle(
                              color: Color(0xFF4CBC9A),
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          TextSpan(text: growthText),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (bottomChart != null) ...[
            const SizedBox(height: 14),
            bottomChart,
          ],
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      children: [
        // 1. Card 1: Total Students 932 (#4D44B5)
        _buildAkademiStatCard(
          circleColor: const Color(0xFF4D44B5),
          icon: Icons.person_outline_rounded,
          label: 'Total Students',
          value: '932',
          growthText: 'than last month',
        ),

        // 2. Card 2: Total Teachers 754 (#FB7D5B)
        _buildAkademiStatCard(
          circleColor: const Color(0xFFFB7D5B),
          icon: Icons.record_voice_over_outlined,
          label: 'Total Teachers',
          value: '754',
          growthText: 'than last month',
        ),

        // 3. Card 3: School Balance $123,456 (#FCC43E) + Green Wave Chart
        _buildAkademiStatCard(
          circleColor: const Color(0xFFFCC43E),
          icon: Icons.monetization_on_outlined,
          label: 'School Balance',
          value: '\$123,456',
          growthText: 'than last month',
          bottomChart: SizedBox(
            height: 68,
            width: double.infinity,
            child: CustomPaint(
              painter: _GreenSparklinePainter(),
            ),
          ),
        ),

        // 4. Card 4: Balance Analytics Dual Wave Chart (560k..240k)
        Container(
          margin: const EdgeInsets.only(bottom: 14),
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
                'Balance Analytics',
                style: TextStyle(
                  color: Color(0xFF303972),
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 16),
              SizedBox(
                height: 170,
                width: double.infinity,
                child: CustomPaint(
                  painter: _DualBalanceWavePainter(),
                ),
              ),
            ],
          ),
        ),

        // 5. Card 5: AuthShield-LMS Student Tuition VNPAY & Homework Late Penalty
        Container(
          margin: const EdgeInsets.only(bottom: 20),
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
                'PH5 · Nộp Bài Tập (Phạt Muộn -10%) & Học Phí VNPAY',
                style: TextStyle(
                  color: Color(0xFF303972),
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Lượt nộp bài tập #45: $_attempts/$_maxAttempts · Hóa đơn INV-2026-HK1-HS001: ${_tuitionPaid ? "ĐÃ THANH TOÁN" : "1,500,000 VNĐ"}',
                style: const TextStyle(color: Color(0xFFA098AE), fontSize: 12),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4D44B5),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(30),
                        ),
                      ),
                      onPressed: () {
                        if (_attempts >= _maxAttempts) {
                          widget.onNotify(
                            'HTTP 400 MAX_ATTEMPTS_EXCEEDED',
                            'Đã hết số lượt nộp bài cho phép (3/3 lượt)!',
                            isError: true,
                          );
                          return;
                        }
                        setState(() => _attempts++);
                        widget.onNotify(
                          '200 OK · Nộp bài lần $_attempts/$_maxAttempts',
                          'Nộp trễ 30 phút (-10% điểm: 9.0 -> 8.1) kèm SHA-256.',
                        );
                      },
                      child: Text('Nộp Bài ($_attempts/$_maxAttempts)'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFFB7D5B),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(30),
                        ),
                      ),
                      onPressed: _tuitionPaid
                          ? null
                          : () {
                              setState(() => _tuitionPaid = true);
                              widget.onNotify(
                                'UC-STU-12 · VNPAY HMAC-SHA256',
                                'Đã thanh toán & xuất biên lai EREC-VNPAY-2026-8812.',
                              );
                            },
                      child: Text(_tuitionPaid ? 'Đã Nộp Phí' : 'Nộp VNPAY'),
                    ),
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

class _GreenSparklinePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(0, size.height * 0.78)
      ..cubicTo(
        size.width * 0.12,
        size.height * 0.15,
        size.width * 0.22,
        size.height * 0.85,
        size.width * 0.35,
        size.height * 0.45,
      )
      ..cubicTo(
        size.width * 0.45,
        size.height * 0.05,
        size.width * 0.55,
        size.height * 0.85,
        size.width * 0.68,
        size.height * 0.45,
      )
      ..cubicTo(
        size.width * 0.80,
        size.height * 0.35,
        size.width * 0.90,
        size.height * 0.75,
        size.width,
        size.height * 0.78,
      );

    final fillPath = Path.from(path)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();

    final fillPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          const Color(0xFF4CBC9A).withOpacity(0.25),
          const Color(0xFF4CBC9A).withOpacity(0.02),
        ],
      ).createShader(Rect.fromLTWH(0, 0, size.width, size.height));

    final strokePaint = Paint()
      ..color = const Color(0xFF4CBC9A)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeCap = StrokeCap.round;

    canvas.drawPath(fillPath, fillPaint);
    canvas.drawPath(path, strokePaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _DualBalanceWavePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final labels = ['560k', '480k', '400k', '320k', '240k'];
    final textPainter = TextPainter(textDirection: TextDirection.ltr);

    for (int i = 0; i < labels.length; i++) {
      final y = (size.height - 20) * (i / (labels.length - 1));
      textPainter.text = TextSpan(
        text: labels[i],
        style: const TextStyle(color: Color(0xFFA098AE), fontSize: 11),
      );
      textPainter.layout();
      textPainter.paint(canvas, Offset(0, y));
    }

    final chartLeft = 40.0;
    final w = size.width - chartLeft;
    final h = size.height - 10;

    final orangePath = Path()
      ..moveTo(chartLeft, h * 0.22)
      ..cubicTo(
        chartLeft + w * 0.18,
        h * 0.25,
        chartLeft + w * 0.20,
        h * 0.75,
        chartLeft + w * 0.36,
        h * 0.55,
      )
      ..cubicTo(
        chartLeft + w * 0.50,
        h * 0.35,
        chartLeft + w * 0.58,
        h * 0.95,
        chartLeft + w * 0.75,
        h * 0.22,
      )
      ..cubicTo(
        chartLeft + w * 0.88,
        h * 0.22,
        chartLeft + w * 0.92,
        h * 0.85,
        chartLeft + w,
        h * 0.95,
      );

    final purplePath = Path()
      ..moveTo(chartLeft, h * 0.95)
      ..cubicTo(
        chartLeft + w * 0.18,
        h * 0.85,
        chartLeft + w * 0.22,
        h * 0.35,
        chartLeft + w * 0.38,
        h * 0.58,
      )
      ..cubicTo(
        chartLeft + w * 0.55,
        h * 0.78,
        chartLeft + w * 0.62,
        h * 0.30,
        chartLeft + w * 0.78,
        h * 0.92,
      )
      ..cubicTo(
        chartLeft + w * 0.90,
        h * 0.92,
        chartLeft + w * 0.94,
        h * 0.45,
        chartLeft + w,
        h * 0.42,
      );

    final orangePaint = Paint()
      ..color = const Color(0xFFFB7D5B)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.8
      ..strokeCap = StrokeCap.round;

    final purplePaint = Paint()
      ..color = const Color(0xFF4D44B5)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.8
      ..strokeCap = StrokeCap.round;

    canvas.drawPath(orangePath, orangePaint);
    canvas.drawPath(purplePath, purplePaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
