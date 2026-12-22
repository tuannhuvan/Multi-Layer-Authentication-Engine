# Bảo toàn staging ký số và mobile

Giữ nguyên tệp nguồn gốc, dữ liệu cũ và các manifest đã chốt. Các phiên bản cũ được lưu riêng để có thể phục hồi.

1. Chỉ sửa `D:\Project\Multi-Layer-Authentication-Engine`. Giữ nguyên source, dữ liệu và service ở các bản lưu trữ, bao gồm file process có thể đọc về sau. Không force-kill để lấy RAM hoặc chiếm port.
2. Chỉ ghi DB mới `127.0.0.1:13326/authshield_staging`, một schema tổng cho tài khoản, quyền, LMS, MFA, audit và chữ ký. Xác minh datadir riêng dưới `%LOCALAPPDATA%\AuthShield-Signing-Mobile-Staging` trước mọi thao tác ghi.
3. Không thay hoặc xóa business row được sao chép. `verify_preservation.py` bảo vệ 794 hàng ban đầu trong 35 bảng theo khóa chính/hash; chỉ thêm fixture rồi thay đổi chính fixture đó. Không chạy lại `--capture` để hợp thức hóa thay đổi. Phiên/rate và counter xác thực là trạng thái runtime; mật khẩu, secret TOTP và cấu hình tài khoản cũ vẫn được bảo vệ.
4. Chỉ fixture do vòng thử này tạo mới được dừng graceful sau xác minh PID/parent/SHA/console và không còn phiên đăng nhập. Không dùng helper cho service người dùng. Private release theo SHA chỉ được `CreateNew`; không ghi đè JAR đang chạy.
5. Android/Flutter dùng applicationId, SDK/cache/AVD riêng. ADB phải chỉ rõ server `15037` và serial `emulator-5580`; không đụng server mặc định, điện thoại, game hoặc BlueStacks. Serialize build/AVD theo RAM/commit; không đổi driver hoặc thiết lập Windows để ép chạy.
6. PKCS#12 tự ký được chấp thuận chỉ cho staging. Giữ khóa/password ngoài Git, log và command line. Kiểm chứng chữ ký thật; ghi rõ `DEVELOPMENT_SELF_SIGNED`, không có CA cá nhân, HSM, TSA hoặc bảo đảm pháp lý độc lập. Không đổi đồng hồ/counter để vượt TOTP hoặc challenge.
7. Mật khẩu demo cố định theo cấu hình đã chấp thuận; không reset tài khoản cũ khi khởi động. Admin issuer riêng, TOTP 60 giây và audit bắt buộc. Không nhúng credentials test vào release APK.
8. Kết quả gắn đúng source/artifact SHA. Phân biệt host unit, API, device instrumentation, UI, scan và video; không đếm hai lượt cùng test thành hai test độc lập. Scan zero package hoặc không hỗ trợ engine không phải chứng nhận an toàn.
9. Video quay thao tác thật từ cửa sổ staging riêng. Không quay mật khẩu, OTP, cookie, secret hoặc dữ liệu cũ. Kiểm `?recording=1` trước khi ghi. Windows yêu cầu PIN thì chờ người dùng nhập trực tiếp; không đổi chính sách khóa màn hình. Storyboard không thay MP4 thật.
10. Không tự deploy, commit/push hoặc chuyển staging sang bản đang phục vụ. Chỉ áp dụng khi người dùng yêu cầu rõ ràng, sau backup và kiểm chứng restore.
