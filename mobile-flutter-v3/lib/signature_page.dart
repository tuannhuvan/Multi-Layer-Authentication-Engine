import 'package:material_ui/material_ui.dart';
import 'api.dart';
import 'lms_forms.dart';

class SignatureReview extends StatefulWidget {
  final LmsApi api;
  final Map<String, dynamic> challenge;
  const SignatureReview(
      {super.key, required this.api, required this.challenge});
  @override
  State<SignatureReview> createState() => _SignatureReviewState();
}

class _SignatureReviewState extends State<SignatureReview> {
  final password = TextEditingController(), totp = TextEditingController();
  final form = GlobalKey<FormState>();
  String? error;
  bool busy = false;
  Map<String, dynamic>? proof;
  @override
  void dispose() {
    password.clear();
    totp.clear();
    password.dispose();
    totp.dispose();
    super.dispose();
  }

  Future<void> confirm() async {
    if (busy || !(form.currentState?.validate() ?? false)) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      requireSigningChallenge(widget.challenge);
      final signed =
          await widget.api.send('POST', '/api/v3/signatures/confirm', {
        'challengeId': widget.challenge['challengeId'],
        'password': password.text,
        'totp': totp.text.trim()
      });
      if (signed['verificationValid'] != true ||
          signed['signatureId'] is! String)
        throw const FormatException(
            'Server chưa xác nhận chữ ký hợp lệ. Không ghi nhận thành công.');
      final checked = await widget.api.send('GET',
          '/api/v3/signatures/${Uri.encodeComponent(signed['signatureId'] as String)}/verify');
      if (checked['verificationValid'] != true)
        throw const FormatException(
            'Chữ ký đã lưu chưa qua kiểm tra lại. Cần kiểm tra tại server.');
      if (mounted) setState(() => proof = {...signed, ...checked});
    } catch (e) {
      if (mounted && e is ApiFailure && e.status == 401) {
        Navigator.pop(context, e);
      } else if (mounted) {
        setState(() =>
            error = e is FormatException ? e.message.toString() : e.toString());
      }
    } finally {
      password.clear();
      totp.clear();
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
      appBar: AppBar(title: const Text('Xem và xác thực nội dung ký')),
      body: SafeArea(
          child: Form(
              key: form,
              child: ListView(padding: const EdgeInsets.all(20), children: [
                const Card(
                    child: Padding(
                        padding: EdgeInsets.all(16),
                        child: Text(
                            'Chứng thư phần mềm/PKCS#12 trong staging không được tự coi là chữ ký hợp pháp, qualified S3 hoặc dấu thời gian TSA. Mức bảo đảm do provider cấu hình.'))),
                Text(
                    'Mức bảo đảm: ${widget.challenge['providerAssurance'] ?? 'Chưa xác nhận'}'),
                Text('Thao tác: ${widget.challenge['action']}'),
                Text('Đối tượng: ${widget.challenge['targetId']}'),
                Text('Hết hạn: ${widget.challenge['expiresAt']}'),
                const SizedBox(height: 12),
                const Text('SHA-256 nội dung'),
                SelectableText(
                    widget.challenge['payloadHash']?.toString() ?? ''),
                ExpansionTile(
                    title: const Text('Xem toàn bộ nội dung ký'),
                    initiallyExpanded: true,
                    children: [
                      Padding(
                          padding: const EdgeInsets.all(12),
                          child: SelectableText(
                              widget.challenge['document']?.toString() ?? '',
                              key: const Key('signing-document')))
                    ]),
                if (error != null)
                  Text(error!,
                      style: const TextStyle(color: Color(0xff981b1b)),
                      semanticsLabel: 'Lỗi: $error'),
                if (proof == null) ...[
                  const Text(
                      'Dùng mật khẩu hiện tại và TOTP mới do admin cấp. Mã đã dùng đăng nhập không thể dùng lại; cần chu kỳ 60 giây tiếp theo.'),
                  TextFormField(
                      key: const Key('sign-password'),
                      controller: password,
                      obscureText: true,
                      autocorrect: false,
                      enableSuggestions: false,
                      decoration:
                          const InputDecoration(labelText: 'Mật khẩu hiện tại'),
                      validator: (value) => value == null || value.isEmpty
                          ? 'Cần nhập mật khẩu.'
                          : null),
                  TextFormField(
                      key: const Key('sign-totp'),
                      controller: totp,
                      keyboardType: TextInputType.number,
                      maxLength: 6,
                      decoration:
                          const InputDecoration(labelText: 'TOTP mới 60 giây'),
                      validator: (value) =>
                          RegExp(r'^\d{6}$').hasMatch(value ?? '')
                              ? null
                              : 'Cần mã TOTP 6 số.'),
                  if (busy) const LinearProgressIndicator(),
                  FilledButton(
                      key: const Key('confirm-signature'),
                      onPressed: busy ? null : confirm,
                      child: const Text('Xác thực và ký nội dung'))
                ] else ...[
                  const Text('Server đã lưu và kiểm tra lại chữ ký thành công.',
                      style: TextStyle(fontWeight: FontWeight.bold)),
                  SelectableText('Mã chữ ký: ${proof!['signatureId']}'),
                  Text('Thuật toán: ${proof!['algorithm'] ?? 'SHA256withRSA'}'),
                  SelectableText(
                      'Fingerprint chứng thư: ${proof!['certificateFingerprint']}'),
                  Text('Mức bảo đảm: ${proof!['providerAssurance']}'),
                  const Text('Không xác nhận giá trị pháp lý; không có TSA.'),
                  FilledButton(
                      onPressed: () => Navigator.pop(context, true),
                      child: const Text('Đóng và tải lại nghiệp vụ'))
                ]
              ]))));
}
