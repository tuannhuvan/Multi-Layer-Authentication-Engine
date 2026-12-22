# AuthShield LMS v3 — frontend bổ sung

Source thuộc `D:\Project\Multi-Layer-Authentication-Engine\lms-frontend`, tách khỏi toàn bộ frontend/runtimes cũ. Không thay ứng dụng staging trước đây hoặc dữ liệu cũ. Không có dependency ngoài Node.js 22+.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm run check
npm test
npm run build
# Chỉ khởi động khi root xác nhận cửa sổ thử riêng:
npm run dev
```

Dev server chỉ bind loopback 18097, proxy backend loopback 18096. Lệnh build không khởi động server. Khi đóng gói, chỉ copy `dist/index.html` và `dist/assets/*` sang static của secure-app trong chính worktree LMS mới. Không copy vào app cũ hoặc private JAR đang chạy.

Portal giữ luồng mật khẩu cố định + TOTP 60 giây, admin riêng, CSRF/cookie server, audit, bảng điểm cũ và Qwen. Các phân hệ mới dùng `/api/v3/lms/`; học vụ admin dùng `/api/v3/lms/admin/`; quản lý tài khoản dùng `/api/v3/admin/accounts`. Không có mock hoặc fallback thành công.

Phân hệ: năm học/học kỳ/môn/lớp/xếp lớp/phân công; điểm theo môn-học kỳ và hồ sơ miễn điểm; điểm danh/đơn nghỉ; học liệu/bài tập/nộp bài/chấm; thời khóa biểu; khoản thu/đối soát nội bộ; thông báo/tin nhắn; phúc khảo. Cập nhật chỉ gửi trường mutable và version; lỗi 403/409 được hiển thị thật. Quyền vẫn do server kiểm tra.

Ký xác thực dùng challenge thật và confirm mật khẩu + TOTP mới, có kiểm tra chữ ký và mở artifact JSON từ backend. Chứng thư tự ký phần mềm staging không được coi là pháp lý/S3. Không giả lập VNPAY/MoMo hoặc chuyển tiền ngân hàng.

Quay video bằng `/admin/login?recording=1`: mã TOTP thật không được render vào DOM, chỉ hiện nhãn đã cấp mã ẩn; request và audit vẫn thật. Chế độ này được giữ khi đổi route và liên kết nội bộ. Không quay lúc nhập mật khẩu; xem `SCRIPT.vi.md`. Đây chỉ là kịch bản; video do root quay thật sau khi ứng dụng chạy.

Test Node kiểm tra HTTP/CSRF từng cổng, chặn URL ngoài origin, role/resource visibility, mutable/version, self-service, escape nội dung, keyboard/table/dialog, điểm thập phân và không giả lập chữ ký. Chưa thay thế E2E với MariaDB thật hoặc kiểm định pháp lý chữ ký; root cần kiểm thử bản đóng gói mới.
