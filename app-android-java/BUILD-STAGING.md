# Trạng thái build Android Java trên staging

Source Android Java trước đây được giữ nguyên. `app/build.gradle` khai báo Android Gradle Plugin 8.7.2, Java 17, compileSdk 35; `build.gradle` ở root lại khai báo plugin 8.5.2. Chưa có Gradle Wrapper đã commit. Không có `gradle` trên PATH trong phiên kiểm tra hiện tại. Vì vậy chưa chạy compile, unit test, lint hoặc emulator; không tuyên bố Android đã đạt.

Hai phiên bản plugin root/module lệch nhau là lỗi cấu hình cần xử lý trong build config bổ sung được kiểm chứng hoặc khi được phép sửa source cũ. Không tự thay hai file gốc để giữ nguyên code trước đây. Chưa thể cung cấp wrapper/launcher đã được kiểm chứng khi thiếu Gradle và Android SDK.

Để kiểm tra sau này trên môi trường riêng, cần Android SDK 35, JDK tương thích và Gradle tương thích với Android Gradle Plugin đã khai báo. Xác nhận toolchain trước khi chạy:

```powershell
cd D:\Project\Multi-Layer-Authentication-Engine\app-android-java
gradle --version
gradle tasks
gradle assembleDebug test lint
```

Chỉ chạy khi đã có Gradle tương thích; không tải hoặc thay dependency của app đang chạy. Nếu bổ sung Gradle Wrapper, dùng bản tương thích và checksum phân phối chính thức sau khi kiểm chứng. Không dùng lệnh trên như bằng chứng build đã chạy.

Client Android Java cũ vẫn có đăng nhập cục bộ và fallback thành công. Nó chưa được chuyển sang API session/CSRF/TOTP của `secure-app`, không được nối dữ liệu thật. Chạy secure web mới để kiểm tra luồng xác thực và DB staging.
