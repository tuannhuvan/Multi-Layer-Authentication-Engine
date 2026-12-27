# Staging ký số và ứng dụng di động

Thư mục chính sau khi gộp là `D:\Project\Multi-Layer-Authentication-Engine`. Các worktree cũ đã được lưu trữ ngoài D:\Project. Xem [hướng dẫn khởi chạy](CHAY-STAGING.vi.md).

| Thành phần | Địa chỉ hoặc định danh |
| --- | --- |
| Backend và giao diện đóng gói | `http://127.0.0.1:18096` |
| Admin riêng, che mã khi ghi hình | `http://127.0.0.1:18096/admin/login?recording=1` |
| MariaDB XAMPP riêng | `127.0.0.1:13326`, một schema nghiệp vụ `authshield_staging` |
| phpMyAdmin riêng | `http://127.0.0.1:18098` |
| Cookie người dùng / admin | `AUTHSHIELD_SM_USER_SESSION` / `AUTHSHIELD_SM_ADMIN_SESSION` |
| Android applicationId | `vn.edu.authshield.mobilev3.signingstaging` |
| Flutter applicationId | `com.example.authshield_lms_v3.signing_mobile` |
| API mặc định trong AVD | `http://10.0.2.2:18096` |
| Ollama | `http://127.0.0.1:11434`, `qwen3:0.6b` |

Secret, datadir, backup và private release nằm dưới `%LOCALAPPDATA%\AuthShield-Signing-Mobile-Staging`, ngoài Git. Công cụ di động/FFmpeg dùng `D:\AuthShield-Staging-Tools`, không đổi PATH toàn máy hay driver Windows. ApplicationId riêng tránh cài đè ứng dụng trước.

DB mới khôi phục từ backup LMS staging, kiểm SHA256 và datadir trước khi nhập. Phiên được sao chép chỉ xóa trong DB mới. `tools/signing-mobile/verify_preservation.py` bảo vệ 794 hàng ban đầu trong 35 bảng, mật khẩu, secret TOTP và 454 file nguồn checkout LMS trước. `tools/lms/verify_isolation.py` bảo vệ tiếp 311 file staging trước và 214 mục baseline gốc. Fixture chỉ thêm dữ liệu mới.

## Ký số

Provider được chấp thuận dùng PKCS#12 RSA 3072 bit tự ký cho staging, `SHA256withRSA`, nhãn `DEVELOPMENT_SELF_SIGNED`. Fingerprint SHA256 chứng thư:

```text
7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626
```

Khóa server ký tài liệu và xác nhận actor đã xác thực. Đây không phải chứng thư CA cá nhân giáo viên; chưa có HSM hoặc TSA. API trả `legalValidityAsserted=false`, `qualifiedTimestamp=false`; không tuyên bố giá trị pháp lý hoặc chứng nhận tuân thủ S3 độc lập.

Luồng thật gồm khóa điểm, Board khác người lập duyệt phúc khảo và phê duyệt thời khóa biểu. Backend và OpenSSL XAMPP kiểm chứng độc lập byte tài liệu, chữ ký, chứng thư. Thử tài liệu thay đổi, challenge khác chủ, hết hạn, phiên bản cũ và phát lại bằng fixture mới; không chỉnh đồng hồ hoặc counter TOTP để bỏ thời gian chờ.

## Bản vá Tomcat

Scan artifact `28b017b9dc53d4009015114bd2b9cd07cade22629996a7c2afff49929b0ecbff` phát hiện `CVE-2026-118028` trong Tomcat `11.0.27`. Giữ bằng chứng lỗi tại `reports/signing-mobile/security-28b017`; không gọi artifact này là bản cuối an toàn.

Source mới bổ sung `tomcat.version=11.0.30`, đối chiếu [Apache Tomcat security](https://tomcat.apache.org/security-11.html) và Maven Central. Artifact sau 87 test, không lỗi hoặc bỏ qua, và package:

```text
6e63267afd93f6192a0c611c180f585819c2db016ef7fc2a924737f5b363f286
```

Trivy `0.77.0` nhận diện 61 package trong JAR này, không báo HIGH/CRITICAL tại thời điểm scan. Năm scope nguồn khác cũng qua runner. Scan không chứng minh phần mềm không còn lỗi, không bao phủ toàn bộ engine Flutter hoặc hệ điều hành. Private release bất biến theo SHA256; không ghi đè JAR đang phục vụ.

## Chạy và kiểm tra

Xem [VERIFY.vi.md](tools/signing-mobile/VERIFY.vi.md) cho kiểm tra nhẹ, Maven và scan; [contract riêng](api/signing-mobile-openapi.json) có 69 path, endpoint `18096` và cookie `AUTHSHIELD_SM`. Các README, `LMS-RESULT.vi.md`, `LMS-STAGING.vi.md` trước giữ lịch sử; không dùng port/kết quả cũ thay báo cáo hiện tại. Quy tắc bổ sung nằm trong [signing-mobile-rules.md](signing-mobile-rules.md).

Launcher trong `tools/signing-mobile` chỉ nhận DB `13326`. Các script khởi động là `Start-DatabaseStaging.ps1`, `Run-LmsStaging.ps1`, `Start-PhpMyAdminStaging.ps1`; chỉ dùng khi port trống. `Stop-OwnedSigningFixture.ps1` chỉ dành cho fixture của vòng thử hiện tại: bắt buộc PID Java, PID launcher, SHA256 đúng, không phiên đã xác thực, console không chứa process khác; không có force-kill.

AVD dùng userdata mới, serial `emulator-5580`, ADB server riêng `15037`. Không điều khiển điện thoại, BlueStacks, game hoặc ADB server người dùng. Không boot AVD cùng build Maven/Gradle nặng trên máy RAM khoảng 7,4 GB. SDK mặc định tạo mới `C:\Users\huyke\.emulator_console_auth_token` khi file chưa tồn tại; giữ console auth, không thay `HOME` hoặc ghi đè token cũ. Hash của `adbkey` và `debug.keystore` đã có được đối chiếu trước/sau. Flutter release ARM64 ghi rõ ABI; `10.0.2.2` dành cho AVD. Không gọi thử AVD là kiểm thử điện thoại thật hoặc phát hành Google Play.

## Video

Chỉ quay cửa sổ staging riêng, không thu âm hoặc thay âm lượng. Quay form trống và trạng thái sau đăng nhập; dừng ghi khi nhập mật khẩu. `?recording=1` không đưa TOTP thật vào DOM; chỉ hiện nhãn đã che và thời hạn. Không quay DevTools, cookie, private key, hash mật khẩu, MFA hoặc dữ liệu cũ.

Chỉ ghi đã hoàn thành khi có MP4 thật, ffprobe đọc được và ảnh trích xuất đã được xem. Nếu Windows yêu cầu PIN, chờ người dùng nhập trực tiếp; không tự mở khóa hoặc đổi chính sách khóa màn hình. Storyboard không thay video thực tế.
