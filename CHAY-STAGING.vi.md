# Chạy riêng Admin, FE và BE của AuthShield

Nhấp đúp [Chay-Tat-Ca.bat](Chay-Tat-Ca.bat) để chạy DB, AI, BE, Admin và FE. [Tat-Tat-Ca.bat](Tat-Tat-Ca.bat) chỉ tắt dịch vụ do file bật của thư mục này mở. Để chạy từng phần riêng, mở PowerShell trong thư mục sau. Mỗi dịch vụ chiếm một cửa sổ. Giữ cửa sổ mở khi dùng.

```powershell
cd D:\Project\Multi-Layer-Authentication-Engine
.\Chay.cmd status
```

Nếu cổng hiện True, kiểm tra dịch vụ ở địa chỉ tương ứng trước khi chạy. Lệnh không tắt tiến trình chiếm cổng.

| Thứ tự | Lệnh, mỗi lệnh chạy ở cửa sổ riêng | Địa chỉ |
|---|---|---|
| 1 | `.\Chay.cmd db` | MariaDB 127.0.0.1 cổng 13326, schema authshield_staging |
| 2 | `.\Chay.cmd ai` | [Ollama](http://127.0.0.1:11434/api/tags), model qwen3:0.6b |
| 3 | `.\Chay.cmd be` | [Trạng thái Spring Boot](http://127.0.0.1:18096/api/v2/health) |
| 4 | `.\Chay.cmd admin` | [Admin](http://127.0.0.1:18099/admin/login) |
| 5 | `.\Chay.cmd fe` | [Người dùng](http://127.0.0.1:18097/login) |

Đợi DB sẵn sàng trước BE. Đợi BE trả về UP trước khi đăng nhập. Dùng đúng tên máy 127.0.0.1 trong hai liên kết. Cổng phpMyAdmin riêng 18098 là tùy chọn, chạy bằng `.\Chay.cmd pma`. Nút đăng nhập web hoạt động độc lập với tài khoản phpMyAdmin.

Hai tiến trình Node đọc cùng bản giao diện đã build trong lms-frontend/dist. Mỗi tiến trình chỉ chuyển tiếp các API và cookie của cổng tương ứng. Nút đổi cổng trên form đăng nhập chuyển sang cổng kia. BE vẫn phục vụ giao diện nhúng cũ trên 18096. Phiên ở giao diện nhúng và hai cổng mới được tách riêng.

Dùng tài khoản quản trị tại 18099, chọn **Tài khoản & TOTP** rồi cấp mã cho tài khoản cần thử. Mở 18097, đăng nhập bằng tài khoản đó, mật khẩu và mã còn hiệu lực. Chọn **Trợ lý Qwen3** để gửi câu hỏi. Chu kỳ mã là 60 giây. Mỗi mã chỉ dùng một lần.

Kiểm tra định tuyến bằng `node --test tools/signing-mobile/portal.test.mjs`. Xem [kết quả thử giao diện, tách phiên và AI](reports/signing-mobile/portals-e2e-2243.json).
