# Kết quả staging AuthShield LMS ngày 22/12/2026

Bản thử ở nhánh `staging/signing-mobile-acceptance`. [Admin riêng](http://127.0.0.1:18096/admin/login?recording=1) · [phpMyAdmin](http://127.0.0.1:18098) · [Hướng dẫn](SIGNING-MOBILE-STAGING.vi.md) · [Quy tắc giữ dữ liệu](signing-mobile-rules.md) · [OpenAPI](api/signing-mobile-openapi.json).

## Kết quả

| Hạng mục | Kết quả đạt |
|---|---|
| [Maven](reports/signing-mobile/maven-tomcat-11.0.30-verify.log) | 87/87, 0 bỏ qua |
| [Kiểm thử bổ sung](reports/signing-mobile/lightweight-final-run2/summary.json) | 48 Python, 47 web, 5 mẫu hợp đồng dữ liệu cũ |
| [API thực](reports/signing-mobile/signed-acceptance-6e6326-run3.json) | 11/11 nhóm. Qwen3 0.6B qua Ollama trả lời “2 + 2 = 4.”, nhật ký 631 và 632 |
| [Android Java](mobile-android-v3/reports/signing-mobile/native-device.json) | 24 unit test, 2 ca trên máy ảo với 24 kiểm tra |
| [Flutter](mobile-flutter-v3/reports/flutter-signing-mobile-validation.json) | 22 host, 9 kiểm tra công cụ, 3 ca trên máy ảo với 21 kiểm tra |

Đã thử đăng nhập đúng và sai, TOTP do admin cấp theo chu kỳ 60 giây, mã hết hạn, dùng lại mã, tách phiên, đăng xuất và giới hạn theo lớp, vai trò. APK debug và release staging xác minh chữ ký v2 thành công. [Android](mobile-android-v3/artifacts/c65ea47248c6b6816ca74cefb2d53c2b9c85d0171c4ede41b4918600033a8875/authshield-sm-native-release.apk) dùng khóa staging riêng. [Flutter ARM64](mobile-flutter-v3/artifacts/authshield-sm-flutter-staging-release-arm64.apk) dùng chứng thư Android Debug. Backend cho giả lập là `http://10.0.2.2:18096`.

Android API 30 giả lập, Flutter dùng Skia. Chưa thử máy thật hoặc kiểm tra ảnh từng màn hình mobile vì không lấy được PNG. Lint mỗi biến thể có 0 lỗi, Android 21 cảnh báo, Flutter 2 cảnh báo.

## Chữ ký và bảo toàn

Backend ký 4 tài liệu JSON bằng SHA256withRSA với PKCS#12 tự ký cho khóa điểm, duyệt phúc khảo, khóa lại điểm và duyệt thời khóa biểu. OpenSSL xác minh cả 4, bác bỏ cả 4 bản bị sửa. Đây là khóa máy chủ thử nghiệm. Chưa có chứng thư cá nhân do CA cấp, dấu thời gian đủ điều kiện hoặc xác nhận giá trị pháp lý S3. Chưa kiểm thử toàn bộ giao diện ký trên điện thoại.

JAR `6e63267afd93f6192a0c611c180f585819c2db016ef7fc2a924737f5b363f286` dùng Tomcat 11.0.30. [8 phạm vi quét](reports/signing-mobile/security-handoff-6e6326/summary.json) đều trả mã 0. [7 JAR Android](mobile-android-v3/reports/signing-mobile/native-runtime-scan.json) và [11 gói Flutter hosted](reports/signing-mobile/flutter-pub-advisories/summary.json) được kiểm tra riêng. Phạm vi này chưa bao gồm hệ điều hành, SDK và engine.

XAMPP MariaDB cổng 13326, một schema nghiệp vụ `authshield_staging`, 38 bảng, 154 ràng buộc, 76 khóa ngoại. [Quyền runtime](reports/signing-mobile/database-runtime-grants.json) tách khỏi migration. [Kiểm tra phpMyAdmin](reports/signing-mobile/xampp-mysqli-config.json) qua HTTP, cấu hình và mysqli. Chưa xác minh đăng nhập giao diện phpMyAdmin. [Khôi phục](reports/signing-mobile/database-restore-final.json) bản sao trước khi quay có SHA-256 `f4f1e500e571502770c0a087e4233b91d07131f18c894edcaa1fcb228bbb8f3e` trên cổng riêng 13327 khớp 38 bảng và ràng buộc. Đã dừng máy chủ phục hồi.

[214 mục gốc và 311 tệp staging](reports/signing-mobile/final-source-preservation.log), [454 tệp LMS và 794 dòng nghiệp vụ cũ](reports/signing-mobile/post-recording-preservation.json) cùng quyền liên kết được bảo toàn. Các lần thử thêm bản ghi mới và nhật ký trong DB riêng. [11 cổng cũ và 2 JAR](reports/signing-mobile/original-running-services.json) giữ nguyên. Chưa áp dụng bản cập nhật lên dịch vụ cũ.

## Video admin

[MP4, 23,2 giây, 1440 × 900](reports/admin-video/Admin-Staging.mp4) ghi trực tiếp cửa sổ nội dung Chromium của bài thử, không âm thanh. Form trống, tổng quan, năm học, học kỳ, môn, lớp, tài khoản, cấp TOTP đã ẩn mã, xem và làm mới nhật ký, đăng xuất. Phần nhập mật khẩu nằm ngoài bản ghi. Đã làm mờ định danh, cắt đoạn trắng mở đầu và kiểm tra [khung hình](reports/admin-video/check-final.jpg). SHA-256 `ec28f2a263ed6bf3b11c2dbcc5116aa9fd2988b829e0fa5829699cd91731cbd0`. [Đối chiếu sau khi quay](reports/signing-mobile/post-video-verified.json) giữ nguyên 794 dòng cũ và quyền liên kết.
