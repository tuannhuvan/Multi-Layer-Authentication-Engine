# Kịch bản quay video quản trị AuthShield LMS staging

Đây là kịch bản và storyboard cho video quay từ ứng dụng thật sau khi backend/DB được kiểm chứng. File này không phải video, không chứng minh đã hoàn thành thao tác và không cho phép thay phiên bản đang chạy. Không dùng dữ liệu hay giao dịch production.

## Chuẩn bị bản quay

1. Root xác nhận ứng dụng LMS mới đang chạy trên bản thử riêng; backend 18086, frontend 18087 hoặc giao diện được đóng gói cùng backend. Không dùng các app đang chạy trước đây trên 18081/18082/18085. Chuẩn bị tài khoản demo do DB staging đã seed và mật khẩu cố định được cấp riêng; không đưa mật khẩu vào phụ đề.
2. Chỉ dùng schema LMS staging mới. Chuẩn bị các bản ghi năm học, lớp, môn và tài khoản có tiền tố `VIDEO-DEMO-` trong fixture riêng hoặc tạo qua UI thật. Không đổi điểm/dữ liệu cũ chỉ để quay đẹp.
3. Trước khi ghi màn hình, mở `/admin/login?recording=1`. Chế độ ghi hình không đưa mã TOTP thật vào DOM; sau khi cấp mã chỉ hiện “Đã cấp — mã ẩn khi ghi hình”. Request cấp mã và audit vẫn chạy thật. Có thể che bổ sung `[data-sensitive]`/mật khẩu bằng class `video-privacy` ở phần tử `html`. Kiểm tra ảnh thử trước khi bấm ghi; mã OTP thật không được xuất hiện trong bất kỳ khung hình nào, kể cả khi chuyển tab hoặc mở danh sách admin.
4. Phần quay đăng nhập chỉ ghi form trống và trạng thái sau đăng nhập. Tạm dừng ghi khi nhập mật khẩu/OTP; không dựa hoàn toàn vào dấu chấm của trình duyệt. Không quay DevTools/Network/Cookies hoặc file secrets.
5. Mỗi cảnh chỉ được giữ khi UI đã nhận kết quả thực từ backend. Nếu backend từ chối, giữ cảnh thông báo lỗi thật và giải thích; không thay bằng frame giả có chữ “thành công”. Quay phụ đề tiếng Việt; không đọc mã OTP hoặc mật khẩu ra tiếng.

## Storyboard đề xuất, 120–150 giây

| Cảnh | Hình ảnh và thao tác thật | Phụ đề tiếng Việt |
| --- | --- | --- |
| 00–12s | Mở `/admin/login`, thấy tiêu đề cổng admin riêng. Ghi form trống; dừng ghi để đăng nhập bằng tài khoản demo, tiếp tục khi dashboard đã hiện. | “Admin đăng nhập ở cổng riêng. Phiên quản trị và phiên người dùng được tách biệt.” |
| 12–25s | Dashboard hiện số lượng danh mục lấy từ backend. Di chuyển qua các nhóm Học vụ, Quản trị riêng và Nhật ký. | “Một cơ sở dữ liệu tổng quản lý học vụ, tài khoản, điểm, phiên và nhật ký theo phạm vi.” |
| 25–40s | Mở Tài khoản & trạng thái. Tạo tài khoản demo mới nếu cần, mật khẩu luôn được che và dừng ghi trong lúc nhập. Chỉ thay trạng thái tài khoản demo đã được cho phép. | “Mật khẩu do quản trị đặt cố định. Không tự sinh mật khẩu khác khi đăng nhập hay khởi động lại.” |
| 40–55s | Mở Tài khoản & TOTP. Nhấn lấy mã cho tài khoản demo; `.totp-value` đã bị che hoàn toàn, chỉ để lộ thời gian còn lại. | “Mã TOTP do admin cấp theo chu kỳ 60 giây. Mỗi mã dùng một lần và mỗi lần cấp đều được ghi nhật ký.” |
| 55–80s | Mở Năm học, Học kỳ, Môn học và Lớp học; chọn bản ghi demo. Thêm một môn/lớp demo bằng form rồi chờ hàng dữ liệu thật xuất hiện. | “Danh mục học vụ được lưu bền vững. Mọi cập nhật kiểm tra quyền và phiên bản tại server.” |
| 80–100s | Mở Xếp lớp học sinh và Phân công giảng dạy. Chọn lớp, học kỳ, môn và giáo viên demo qua dropdown lấy từ backend. | “Phân công gắn giáo viên với đúng lớp, môn và học kỳ. Client không tự cấp phạm vi bằng header.” |
| 100–115s | Mở Nhật ký truy cập; làm mới để thấy các thao tác vừa thực hiện. Không quay token, code hoặc dữ liệu nhạy cảm trong log. | “Nhật ký thể hiện ai đã thao tác và đối tượng liên quan. Mật khẩu và mã TOTP không được ghi vào nhật ký.” |
| 115–130s | Trên tab người dùng riêng đã đăng nhập ngoài lúc ghi, mở không gian giáo viên. Admin không có menu sửa điểm. Không quay OTP khi chuyển tab. | “Admin tách khỏi nghiệp vụ điểm. Giáo viên chỉ thao tác lớp được phân công; học sinh và phụ huynh chỉ xem dữ liệu được liên kết.” |
| 130–145s | Mở phpMyAdmin tại địa chỉ root đã kiểm chứng; chỉ chọn schema LMS staging mới, tab cấu trúc hoặc truy vấn đếm bản ghi. Không mở accounts.password_hash, mfa_credentials, session attributes hoặc bảng secret. | “Dữ liệu đã lưu trong schema staging mới. Các cơ sở dữ liệu và ứng dụng cũ vẫn được giữ nguyên.” |
| 145–150s | Trở lại dashboard, hiện nhãn staging. Nếu nhắc ký số, hiện đúng cảnh báo mức bảo đảm provider. | “Đây là bản staging. Chứng thư phần mềm tự ký không được trình bày như chữ ký hợp pháp hoặc bảo đảm S3.” |

## Bằng chứng và xuất bản

Lưu video thật và ảnh bìa cùng manifest ghi thời gian, phiên bản build, schema thử và các cảnh thực tế đã quay. Nếu một cảnh chưa chạy được, ghi rõ cảnh đó chưa quay. Không ghép các frame thành bằng chứng cho thao tác chưa thực hiện. Chỉ quay màn hình, không cần thu âm hệ thống; không đổi âm lượng người dùng. Không tự gửi hoặc xuất bản video ra ngoài khi chưa được yêu cầu.
