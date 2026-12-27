# Flutter LMS — staging chữ ký và Android riêng

Client tại `D:\Project\Multi-Layer-Authentication-Engine\mobile-flutter-v3` được sao chép sang worktree mới trước khi sửa. Không thay source, runtime `18086`, dữ liệu hoặc APK của bản LMS cũ. Backend mới là `18096`; emulator fixture riêng truy cập `http://10.0.2.2:18096`. Application ID `com.example.authshield_lms_v3.signing_mobile` và nhãn `AuthShield SM Staging` phân biệt bản thử này.

Đăng nhập người dùng dùng mật khẩu cố định và TOTP do admin cấp. Admin có cổng riêng. Chỉ giữ session cookie và CSRF trong RAM; namespace mới `AUTHSHIELD_SM_USER_SESSION` / `AUTHSHIELD_SM_ADMIN_SESSION` tách khỏi bản cũ. Không preset đăng nhập, không thành công giả, không lưu mật khẩu vào thiết bị. AI và 22 nhóm tài nguyên LMS dùng API thật và quyền do backend quyết định. Form có nhãn tiếng Việt, danh mục server, validation và version; không bắt nhập JSON.

## Toolchain và kiểm tra host

Toolchain riêng tại `D:\AuthShield-Staging-Tools`: Flutter 3.50.4, Dart 3.14.4, JDK 21; dependency được ghim trong lockfile. Chỉ đặt environment cho process. Gradle heap 512 MB, một worker, không daemon thường trú; chạy build tuần tự để tránh thiếu RAM. Native agent sở hữu cài SDK/API 35/36, build tools, NDK 28.2.13676358 và AVD fixture riêng; không chạy SDK manager hoặc nhận license lần nữa tại đây.

```powershell
$env:JAVA_HOME='C:\Program Files\Microsoft\jdk-21.0.12.8-hotspot'
$env:ANDROID_HOME='D:\AuthShield-Staging-Tools\android-sdk'
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
$env:ANDROID_USER_HOME='D:\AuthShield-Staging-Tools\android-user-v4'
$env:PUB_CACHE='D:\AuthShield-Staging-Tools\pub-cache'
$env:GRADLE_USER_HOME='D:\AuthShield-Staging-Tools\gradle-cache-v4'
[Environment]::SetEnvironmentVariable('ORG_GRADLE_PROJECT_kotlin.compiler.execution.strategy','in-process','Process')
[Environment]::SetEnvironmentVariable('ORG_GRADLE_PROJECT_kotlin.daemon.jvmargs','-Xmx256m -XX:MaxMetaspaceSize=256m -XX:ReservedCodeCacheSize=128m','Process')
$flutter='D:\AuthShield-Staging-Tools\flutter-3.50.4\flutter\bin\flutter.bat'
& $flutter --suppress-analytics pub get --offline
& $flutter --suppress-analytics analyze
& $flutter --suppress-analytics test --concurrency=1 --reporter expanded
```

Các host test kiểm tra transport HTTP thật với TCP fixture, tách cookie/CSRF admin và người dùng, lỗi mạng/redirect/401/403, form vai trò và version, thu hồi phiên, tài liệu ký hiển thị như text và proof bị từ chối. Kết quả host không chứng minh APK hoặc emulator. Log riêng của worktree này ở `reports/signing-mobile-*.log`.

## Build Android staging

Chỉ build sau khi Native agent bàn giao SDK và build slot. Không dùng thiết bị, game hoặc emulator đang chạy cho người dùng. Không thay PATH toàn máy hoặc khởi động lại dịch vụ.

```powershell
& $flutter --suppress-analytics build apk --debug --dart-define=API_BASE_URL=http://10.0.2.2:18096
& $flutter --suppress-analytics build apk --release --target-platform android-arm64 --dart-define=API_BASE_URL=http://10.0.2.2:18096
& .\android\gradlew.bat -p android lintDebug lintRelease --no-daemon --max-workers=1
```

Debug build bao gồm ARM, ARM64 và x86_64; staging release chỉ gồm `arm64-v8a` để hạn chế RAM khi AOT. Chạy build theo từng lượt. Không dùng `--no-pub` khi chuyển debug/release: Flutter cần sinh lại plugin registrant theo mode, loại `integration_test` khỏi release. Lượt bỏ qua bước này đã thất bại và log được giữ lại. Android lint cũng yêu cầu khai báo rõ `includeSubdomains="false"` cho ba địa chỉ loopback; bản mới đã sửa trực tiếp XML, không dùng lint baseline hoặc tắt kiểm tra.

Bản `--release` vẫn dùng debug signing của template, chỉ phục vụ staging; đây không phải khóa phát hành. Backend PKCS12 ký tài liệu nghiệp vụ độc lập với khóa ký APK. Chỉ ghi nhận APK thành công sau khi lệnh build trả thành công, APK được kiểm tra và SHA-256 được lưu. Chưa được suy kết quả analyze/host test thành APK hoặc thiết bị đã chạy. Manifest trạng thái mới: `reports/flutter-signing-mobile-validation.json`.

## Ký và kiểm tra API thật

Ứng dụng hiển thị nguyên canonical document từ challenge trước khi xác nhận; mật khẩu và TOTP mới được gửi tới API thật. Mã dùng đăng nhập không được dùng lại; lấy mã ở chu kỳ kế tiếp. Tài liệu gắn actor được xác thực với chứng thư server/provider cấu hình, không phải chứng thư qualified riêng từng người dùng. Không tự nâng ACR hoặc tuyên bố S3 pháp lý; không có TSA nếu provider không cung cấp.

`tool/live_probe.dart` và `tool/live_write_probe.dart` chỉ nhận đúng `http://127.0.0.1:18096`; credentials lấy từ environment. Chỉ chạy khi root cho cửa sổ kiểm tra riêng. Write probe tạo fixture V3 mới, không sửa grade legacy hoặc dữ liệu runtime cũ. Không tự chạy probe song song với admin cấp TOTP, test bảo mật hoặc quay video. Kết quả ký qua provider phải có bằng chứng của chính backend mới; không suy từ chữ ký giả hoặc missing-provider 503.

Bằng chứng trước đây (22 host tests, read 10 và write 19 trên backend SHA `6b3c81c88558b53bfeef0a11f2316f4fe832ebce2d6f84e3343a6a601e4416df`) thuộc worktree `Multi-Layer-Authentication-Engine-lms-staging` và port `18086`, vẫn giữ nguyên ở đó. Không gắn lại log cũ cho bản Android/chữ ký mới này.


## Bằng chứng của bản Android mới

Main APK debug và staging release ARM64 đã build, kiểm tra `apksigner verify` thành công với APK Signature Scheme v2. App ID là `com.example.authshield_lms_v3.signing_mobile`, minSdk 24, targetSdk 36. Debug có ARMv7, ARM64 và x86_64; release chỉ có ARM64. Cả hai dùng chứng thư Android Debug, chỉ để thử staging. SHA-256 và log manifest/chứng thư nằm trong `reports/flutter-signing-mobile-validation.json`; không gắn chữ ký APK với chứng thư nghiệp vụ PKCS12 của server.

`lintDebug` và `lintRelease` đã PASS, không thêm baseline hoặc tắt kiểm tra. SARIF còn hai cảnh báo: `DataExtractionRules` và `ObsoleteSdkInt` của template. Kiểm tra source bằng Trivy không chứng minh đã quét CVE đầy đủ cho Dart package hoặc Flutter engine; report giữ rõ giới hạn này.

Test thiết bị có target APK riêng. `tool/run_device_probe.py` prebuild trước khi AVD chạy, hoặc nhận `--prebuilt` cùng SHA-256 để tái sử dụng artifact đã kiểm tra. Controller chỉ chấp nhận `AuthShield_SM_API30_1024`, `emulator-5580` và private adb port `15037`. File `.run` mới trong reports chỉ nhận nội dung `RUN` sau khi root bàn giao cửa sổ kiểm tra. Không đặt mật khẩu, TOTP, URL bootstrap hoặc capability token vào compiler arguments, Dart defines hoặc APK. Nonce được tạo sau prebuild, chỉ kích hoạt 600 giây sau gate và dùng được một lần.

Sau khi app test khởi động, controller gửi URL/nonce qua stdin của `adb exec-in run-as` vào hai tên cache dành riêng. File tạm có mode 600, đổi tên nguyên tử trước khi Dart đọc. Dart xóa file trước khi yêu cầu credentials qua bridge; credentials và session chỉ ở RAM. Controller chờ sender dừng hẳn rồi luôn thử dọn hai file, kể cả khi kiểm tra file lỗi. Chín host tests kiểm tra one-use/expiry, không có secret trên argv, phạm vi cleanup và race khi hủy. Đây chưa phải kết quả chạy Android; kết quả thiết bị nằm ở report riêng sau khi probe thực sự chạy.

Sau probe, cần cài lại main debug APK đã lưu riêng, launch màn hình đăng nhập trống và xem screenshot từ đúng AVD. UI smoke này không được mô tả là toàn bộ UI E2E hoặc kiểm tra điện thoại vật lý. Các log thất bại/đợi gate được giữ nguyên để phân biệt với lần chạy cuối.


## Kết quả thiết bị cuối

Ba test có tên trên Android API30 x86_64 đã thành công, gồm 21 kiểm tra auth/UI thực tế qua `LmsApi`. Bằng chứng cuối: `reports/signing-mobile-device-run3.json`. Các kiểm tra xác nhận TOTP60/replay, session admin và người dùng độc lập, quyền giáo viên/học sinh/phụ huynh, scope chống query giả và logout. Ba tài khoản fixture mới đã được vô hiệu hóa; không sửa dữ liệu nghiệp vụ cũ. Root xác nhận authenticated sessions bằng 0 sau probe. Các log thất bại được giữ riêng, không gắn lại thành kết quả PASS.

Lượt device dùng `--no-enable-impeller` để chọn Skia cho fixture GLES2. Main debug APK đã được cài lại và launch MainActivity với `Status: ok`, bằng intent `--ez enable-impeller false`. Pixel visual review chưa thực hiện: `screencap` trả lỗi hoặc không có PNG trên AVD hiện tại, cả khi dùng explicit display và đánh thức thiết bị. Nguyên nhân chưa xác lập; không kết luận riêng do ATD hoặc FLAG_SECURE. Không tạo ảnh thay thế bằng chứng. Widget/auth tests và launch smoke là các phạm vi riêng.

Staging release ARM64 đã build và xác minh chữ ký v2, chưa chạy trên điện thoại ARM64 thật. Không mô tả device auth test là toàn bộ UI E2E, full provider-signature flow trên mobile hoặc chứng thư qualified cá nhân. Video admin thực hiện sau theo lựa chọn của người dùng.
