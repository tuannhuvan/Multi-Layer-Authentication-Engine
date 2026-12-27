# Kiểm tra mobile trên bản staging

`test/secure_widget_test.dart` là bộ kiểm tra bổ sung sử dụng entrypoint thật `AuthShieldMobileApp` và thư viện `flutter/material.dart`. Bộ này kiểm tra màn hình khởi động và chuyển cổng phụ huynh; không thao tác đăng nhập giả, không gọi backend đang chạy.

Sau khi có Flutter SDK và dependency:

```powershell
cd D:\Project\Multi-Layer-Authentication-Engine\app
flutter pub get
flutter test test/secure_widget_test.dart
```

Chạy đúng file test mới. `test/widget_test.dart` cũ vẫn giữ nguyên theo yêu cầu không sửa/xóa code trước đây; file cũ còn import `material_ui` không có trong pubspec và gọi `MyApp` không tồn tại. Vì vậy `flutter test` toàn thư mục vẫn có thể thất bại. Không được dùng kết quả test mới để tuyên bố toàn bộ Flutter đã đạt hoặc xác thực mobile cũ đã bảo mật.

Phiên bản mobile cũ vẫn sử dụng `mocker_api_service.dart`, chọn tài khoản và xử lý TOTP mô phỏng. Nó chưa được chuyển sang session/CSRF/TOTP server của `secure-app`, không được dùng với dữ liệu thật. Bản secure web mới là luồng được tích hợp backend và DB staging.

Trong phiên kiểm tra hiện tại, không có `flutter`, `dart` trên PATH nên test mới chưa được thực thi. Cần cài toolchain và chạy chính lệnh trên để xác nhận. Không thay runtime hoặc dependency của ứng dụng mobile đang chạy.
