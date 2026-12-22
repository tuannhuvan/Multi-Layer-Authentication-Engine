# XAMPP và phpMyAdmin trên staging riêng

Chỉ chạy sau khi người dùng xác nhận trình cài XAMPP đã hoàn thành. File xuất hiện trong `D:\xampp` chưa chứng minh cài đặt xong. Bộ công cụ không sửa data, cấu hình, Apache hoặc service của XAMPP gốc.

Một schema ứng dụng duy nhất: `authshield_staging`. Các schema hệ thống MariaDB bắt buộc như `mysql` và `information_schema` không phải database nghiệp vụ khác. Data mới, cấu hình, session PHP và secret ở `%LOCALAPPDATA%\AuthShield-Staging`, hạn chế quyền cho tài khoản Windows hiện tại. Không đưa `database.json`, `root-client.ini` hoặc `secrets.json` lên Git.

## Thứ tự chạy

1. Chạy `Initialize-XamppStaging.ps1 -XamppRoot D:\xampp`. Script dùng `mariadb-install-db.exe --datadir=... --port=13306`, không cài service hoặc khởi tạo đè thư mục đã có. [Tài liệu MariaDB Windows](https://mariadb.com/docs/server/server-management/install-and-upgrade-mariadb/installing-mariadb/installing-system-tables-mariadb-install-db/mariadb-install-db-exe) mô tả các tùy chọn này.
2. Chạy `Start-DatabaseStaging.ps1` trong tiến trình PowerShell riêng, ẩn bằng `Start-Process -WindowStyle Hidden`. Server chỉ bind `127.0.0.1:13306`, đọc file riêng qua `--defaults-file`. Không restart MySQL/Apache bằng XAMPP Control Panel.
3. Chạy ngay `Provision-StagingDatabase.ps1` trước PHP hoặc backend. Instance mới chưa có root password; script xác minh datadir/port rồi đặt mật khẩu root staging qua stdin SQL. Không đưa mật khẩu lên command line hoặc in log. Sau đó tạo schema và hai tài khoản cục bộ. Tài khoản ứng dụng chưa có quyền rộng.
4. Build JAR mới rồi chạy `Migrate-StagingDatabase.ps1`. `vn.edu.authshield.secure.DatabaseMigrator` chỉ chạy Flyway bằng tài khoản migration, không bật HTTP hoặc seed. Script từ chối khi backend port 18081 đang có listener.
5. Chạy `Grant-StagingRuntime.ps1`. Quyền theo bảng; `audit_events` chỉ SELECT/INSERT. Tài khoản ứng dụng không có DDL hoặc GRANT OPTION. Tài khoản migration chỉ có quyền trong schema staging.
6. Tạo khóa MFA một lần bằng `Initialize-StagingSecrets.ps1`, giữ file qua các lần chạy. Nạp các trường tương ứng trong `database.json` vào `AUTHSHIELD_DB_URL`, `AUTHSHIELD_DB_USER`, `AUTHSHIELD_DB_PASSWORD` mà không in object. `Start-SecureStaging.ps1` tắt Flyway cho runtime và loại credential migration khỏi môi trường JVM.
7. Chạy `Start-PhpMyAdminStaging.ps1` trong tiến trình riêng được ẩn. URL `http://127.0.0.1:18083`. Bản copy phpMyAdmin dùng cookie-auth, từ chối root, mật khẩu rỗng và server tùy chọn; chỉ hiển thị schema staging. Dùng tài khoản migration để xem schema hoặc app để kiểm quyền runtime. Thông tin đăng nhập nằm trong file private ngoài Git.
8. Khi backend/DB/Qwen sẵn sàng, chạy `python tools/staging/live_smoke.py --with-ai --output reports/staging/live-smoke.json`.

## Bảo toàn

Không tự dừng hoặc thay ứng dụng đang chạy. Chạy lại initializer chỉ kiểm tra cấu hình đã có, không reset data/mật khẩu. Provision dùng tạo có điều kiện và không sửa mật khẩu tài khoản đã tồn tại. Flyway giữ lịch sử migration. Phải duyệt migration mới và bổ sung quyền đúng bảng trước khi áp dụng lần sau.

Khi người dùng yêu cầu dừng instance thử nghiệm, `Stop-DatabaseStaging.ps1` kiểm tra đúng datadir/port rồi yêu cầu shutdown nhẹ nhàng qua tiện ích quản trị MariaDB. Không cưỡng bức dừng PID hoặc đụng Windows service. Phối hợp dừng backend trước, không cắt DB của phiên người dùng đang hoạt động.

PHP built-in server chỉ dùng kiểm tra local. Session PHP và temp phpMyAdmin nằm ngoài document root; không sửa `php.ini` của XAMPP.
