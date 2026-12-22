# AuthShield secure backend (staging)

Đây là ứng dụng mới, độc lập với ứng dụng demo cũ. Chỉ bổ sung file; không tải hoặc sửa source cũ, không tự khởi động lại bản người dùng đang chạy.

## Yêu cầu và chạy

- Java 25, Maven; một database MariaDB mới `authshield_staging` (XAMPP), UTF-8 `utf8mb4`.
- Các biến môi trường: `AUTHSHIELD_DB_URL`, `AUTHSHIELD_DB_USER`, `AUTHSHIELD_DB_PASSWORD`; tài khoản migration riêng qua `AUTHSHIELD_MIGRATION_USER`, `AUTHSHIELD_MIGRATION_PASSWORD`.
- `AUTHSHIELD_TOTP_KEY`: khóa AES 256-bit mã hóa Base64. Tạo một lần và bảo quản ngoài git; dùng lại cùng khóa sau restart. Không thay khóa khi đã có MFA credential nếu chưa xây quy trình luân chuyển.
- `mvn -f secure-app/pom.xml test package` rồi `java -jar secure-app/target/authshield-secure-1.0.0.jar`. Mặc định chỉ lắng nghe `127.0.0.1:18081`; không chiếm cổng demo 8080.
- Build UI `secure-frontend`, chép output vào `secure-app/src/main/resources/static/` trước khi package. Script staging cấp dự án thực hiện bước này.

## Một database

Flyway `V1__single_database.sql` chỉ tạo bảng mới, không có DROP hoặc TRUNCATE. `clean-disabled=true`, không tự baseline database đang có. Các bảng tài khoản, vai trò, phân công lớp, học sinh, liên kết phụ huynh, MFA, điểm, phúc khảo, audit, cấp TOTP, giới hạn đăng nhập và session đều nằm trong một schema. Khóa ngoại ràng buộc lớp–học sinh–điểm; điểm có CHECK 0..10 và version chống ghi đè đồng thời. Không đặt dữ liệu thực tế vào fixture H2.

Tài khoản runtime cần quyền CRUD đúng bảng, riêng `audit_events` chỉ SELECT/INSERT; tài khoản migration giữ DDL riêng. Snapshot/backup database trước mọi migration sau này. Không chạy ứng dụng này trỏ vào database cũ chưa được duyệt.

Seed tạo sáu tài khoản demo một lần. Mật khẩu người dùng cố định `AuthShield@2026`; admin cố định `AdminShield@2026`, hoặc giá trị được cấu hình rõ qua `AUTHSHIELD_DEMO_PASSWORD`/`AUTHSHIELD_ADMIN_PASSWORD`. Chỉ hash BCrypt lưu DB. Rerun không đổi hash, mật khẩu, vai trò, MFA secret hoặc điểm đã tồn tại. `AUTHSHIELD_SEED_ENABLED=false` tắt seed khi đã có dữ liệu. Không có tài khoản Spring mật khẩu ngẫu nhiên.

## Xác thực và quyền

- User: `POST /api/v2/auth/login` với username/password/totp. Admin: `POST /api/v2/admin/login` riêng. Tài khoản admin không đăng nhập cổng người dùng.
- Hai cookie `AUTHSHIELD_USER_SESSION` và `AUTHSHIELD_ADMIN_SESSION` độc lập, HttpOnly, SameSite=Strict. Session lưu JDBC trong cùng DB, đổi ID sau đăng nhập; bật `AUTHSHIELD_COOKIE_SECURE=true` khi dùng HTTPS. Local staging HTTP chỉ bind loopback.
- CSRF bắt buộc cho POST/PUT/DELETE. Lấy token qua `GET /api/v2/auth/csrf` hoặc `/api/v2/admin/csrf`, gửi header được response chỉ định và giữ cookie tương ứng.
- Admin riêng cấp mã qua `POST /api/v2/admin/totp/{username}`. Không có endpoint xuất secret. TOTP RFC 6238 dùng thư viện java-otp, period 60 giây; chỉ chấp nhận cửa sổ hiện tại, mã đã dùng không dùng lại. `validUntil` là ranh giới phút kế tiếp, không phải 60 giây kể từ lúc admin bấm lấy mã. Audit ghi ai cấp mã cho ai, không ghi mã hoặc secret. Tối đa 10 lượt cấp/admin/phút.
- Năm lần sai khóa tài khoản 15 phút; thêm giới hạn 30 lượt đăng nhập/network peer/phút. Không tin `X-Forwarded-For` hoặc header quyền từ client. Triển khai sau reverse proxy phải đánh giá lại giới hạn theo topology.
- Quyền lấy lại từ DB trên từng request; vô hiệu tài khoản thu hồi ngay quyền session. Admin bị tách khỏi điểm. Giáo viên chỉ sửa đúng lớp phân công và bảng điểm chưa khóa; học sinh/phụ huynh chỉ thấy mã học sinh do liên kết DB quản lý.
- TOTP xác thực S2. Các thao tác yêu cầu chữ ký số S3 trả `503 S3_PROVIDER_UNAVAILABLE` đến khi có provider thực; không tạo chữ ký giả hoặc tự mở khóa điểm.
- Mọi endpoint mock/demo cũ bị từ chối trong ứng dụng mới. Code cũ giữ nguyên chỉ để bảo tồn, không phải tuyến runtime an toàn.

## Qwen3

`POST /api/v2/ai/chat` dành cho người dùng đã đăng nhập, không dành cho admin. Backend gọi Ollama qua `AUTHSHIELD_QWEN_BASE_URL` (mặc định localhost:11434), model `AUTHSHIELD_QWEN_MODEL` mặc định `qwen3:0.6b`. Không tự tạo câu trả lời khi mất kết nối và không ghi nội dung chat vào DB. Timeout, giới hạn độ dài input/output và audit metadata do adapter áp dụng. Model không quyết định quyền hoặc sửa điểm.

## Kiểm thử

`SecurityIntegrationTest` dùng schema H2 mới, migration thật và HTTP MockMvc; kiểm CSRF, mật khẩu/TOTP, chu kỳ 60 giây, replay, khóa tài khoản, phân tách admin, rate limit cấp mã, header giả, phạm vi dữ liệu, optimistic version, seed không ghi đè, FK và session cookie/JDBC. H2 pin 2.3.232 theo phiên bản Flyway đã xác minh; runtime dùng MariaDB thật, cần chạy thêm smoke test với XAMPP. AI adapter có test riêng. Các bộ test cũ không bị sửa.

## Phạm vi dữ liệu hiện tại

Schema hiện bảo vệ và lưu bền vững các tài khoản, MFA, vai trò, lớp và bảng điểm có sẵn trong demo. Mỗi bản ghi điểm đang ứng với một học sinh/lớp; chưa mô hình hóa nhiều môn, năm học và học kỳ. Chưa có nghiệp vụ học phí, thanh toán, bài tập, thời khóa biểu hoặc đầy đủ LMS thực tế. Các nội dung đó không được coi là đã triển khai chỉ vì migration có bảng core. Cần mở rộng bằng migration bổ sung và contract có môn/học kỳ được duyệt, không sửa/xóa dữ liệu hoặc code cũ.
