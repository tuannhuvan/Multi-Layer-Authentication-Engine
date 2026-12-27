# Android signing-mobile staging — thông tin hiện hành

Directory này thuộc worktree mới `Multi-Layer-Authentication-Engine`; bản LMS lịch sử `18086` và source cũ giữ nguyên. API mặc định của APK mới là `http://10.0.2.2:18096`, cookie `AUTHSHIELD_SM_USER_SESSION`/`AUTHSHIELD_SM_ADMIN_SESSION`, applicationId riêng `vn.edu.authshield.mobilev3.signingstaging`. Chỉ cài/test trên AVD fixture đã xác minh; không chọn điện thoại, BlueStacks hoặc emulator của người dùng.

Đã chạy Android compiler Debug/Release, **24/24 Android Gradle host unit test PASS**, và cùng 24 test trên standalone JVM **24/24 PASS**. Đây là 24 test duy nhất chạy bằng hai runner, không cộng thành 48 test khác nhau. Test TCP dùng MockWebServer 4.12.1; toàn bộ kiểm tra cookie/CSRF/UTF-8/PATCH/concurrency/lifecycle cùng typed forms vẫn chạy.

`lintDebug` và `lintRelease`: **0 lỗi, 21 warning** mỗi variant: 16 chuỗi tiếng Việt chưa tách resource, thiếu icon, target API35, hai bản test runner mới hơn và khuyến nghị `dataExtractionRules`. `allowBackup=false`; client không lưu password/cookie/TOTP xuống file hoặc preferences. Không tạo lint baseline, không tắt kiểm tra lỗi. SDK XML4/AGP8.9.1 có warning tương thích metadata; compilation/test/package thực đã thành công, không sửa SDK XML.

APK đã build và `apksigner verify` PASS: `app/build/outputs/apk/debug/app-debug.apk`, `app/build/outputs/apk/release/app-release.apk`, `app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk`. Cả ba cùng chứng thư APK staging tự ký RSA3072, SHA256 `5f5447034c60457af250b2c3e8fa62c62323c6ca776ebd26ed69f8dc96afbc3b`. Release này dành cho staging, không phải bản phát hành production; khóa APK tách biệt PKCS#12 ký tài liệu trên backend.

Trivy thực quét **7 JAR runtime của app, 0 HIGH/CRITICAL**; Android framework/SDK và dependency chỉ dùng test nằm ngoài phạm vi scan này. SHA APK, source, lockfile, log và kết quả thật ở `reports/signing-mobile/native-build.json`, `runtime-jar-manifest.json`, `native-runtime-scan.json`. Không suy diễn scan JAR thành chứng nhận Android OS hoặc toàn bộ thiết bị.

SDK đã được người dùng đồng ý và cài bằng công cụ chính thức trên D:. API35/36, build-tools35/36, NDK28.2.13676358, platform-tools37.0.3, emulator37.3.10. Gradle8.11.1 wrapper ghim checksum distribution và wrapper JAR. Dùng JDK21, Java source17, minSdk26/targetSdk35. Environment chỉ trong process: `ANDROID_USER_HOME=D:\AuthShield-Staging-Tools\android-user-v4`, `GRADLE_USER_HOME=D:\AuthShield-Staging-Tools\gradle-cache-v4`.

Từ root worktree mới, tạo khóa staging một lần rồi build:

```powershell
.\mobile-android-v3\tool\New-StagingSigningKey.ps1
.\mobile-android-v3\tool\Build-Staging.ps1
```

Khóa và settings giữ ngoài Git tại `D:\AuthShield-Staging-Tools\native-signing-v4`; password được DPAPI CurrentUser bảo vệ. Script không thay khóa/password đã có, không truyền password bằng command-line và khôi phục environment sau build. DPAPI cần cùng Windows profile; đây không phải phương án khôi phục ngoài máy.

AOSP API30 x86_64 fixture `AuthShield_SM_API30_1024` đã tạo riêng, RAM1024MB/CPU2/480x800, WHPX có sẵn và kiểm tra usable. **Đã chạy thật trên own AVD API30: 2/2 instrumentation test, 24/24 kiểm tra API/UI PASS**. Bao gồm password sai, TOTP admin cấp/hết hạn 60 giây/replay, hai portal cùng client, class-scope và invoices403, login/logout bằng nút UI thật. Fresh fixture có đủ year/class/semester/subject/teacher-assignment; account đã disabled, user/admin session logout. Root xác minh SQL authenticated sessions=0 lúc 2026-12-22T14:34:06Z trước bàn giao Flutter. Chứng cứ `reports/signing-mobile/native-device.json`. Chỉ boot khi tất cả Maven/Gradle dừng và commit còn dư. ADB riêng dự kiến15037, serial cố định `emulator-5580`; không dùng server5037 hay tự chọn thiết bị. Không cài driver/bật Windows feature.

Test controller `tool/device_security_probe.py` dùng bridge localhost RAM-only một lần. URL/nonce đi qua stdin vào đúng cache private của app fixture với umask077/noclobber, xóa trước fetch và trong host finally; password không vào argv/APK/file/log. Sau khi kiểm tra đúng AVD/serial, controller mới cài APK đã pin SHA; main APK đang chạy không bị thay. Test APK chỉ được update khi inactive và old SHA/cert khớp artifact đã chứng minh của vòng test.

Đã launch actual `LmsActivity` và kiểm tra hierarchy login. ADB screenshot đã thử nhưng không nhận PNG; không tắt FLAG_SECURE hoặc tạo ảnh thay thế. Kiểm tra UI dựa trên Android View actions và hierarchy thật, không suy từ API thành UI. SDK37 tạo console token MỚI theo mặc định tại user profile theo ngoại lệ root đã cho phép; giữ token đó và mọi key/keystore cũ nguyên hash, không đổi HOME hoặc tắt auth.

Sau cả Native và Flutter device flows, root kiểm tra DB13326 có 0 authenticated session lúc `2026-12-22T14:48:29Z`. Own AVD PID22924 và private ADB PID24404 đã dừng bằng lệnh graceful lúc `2026-12-22T14:54:24Z`, không force; cổng5580/5581/15037 đã đóng, userdata giữ nguyên. Hash `adbkey`, `adbkey.pub`, `debug.keystore` cũ và console token mới đều không đổi. Chứng cứ `owned-avd-stopped.json`, `user-android-files-preserved-final.json` trong `reports/signing-mobile`.

Final incremental `Build-Staging.ps1 -LintOnly` chạy sau khi AVD dừng: `lintDebug` và `lintRelease` PASS, 0 lỗi/21 warning mỗi variant, không rebuild main APK. SHA source và cả ba APK khớp chứng cứ đã pin. Lệnh `-InstrumentationOnly` chỉ build test APK; hai chế độ không dùng đồng thời. Chưa có pixel visual review vì không lấy được PNG từ AVD; không suy đoán nguyên nhân.


---

## Tài liệu V3 trước đây — lưu lịch sử

Phần dưới giữ nguyên chứng cứ/tài liệu giai đoạn LMS V3. Các port18086, SDK-license-pending và kết quả live cũ **không mô tả bản signing-mobile hiện tại**; dùng cấu hình/chứng cứ SM ở trên.

# Android Java LMS V3 — client độc lập

Mã mới hoàn toàn trong directory này. Không sửa app Java/Flutter cũ, không nối tới phiên hoặc emulator đang chạy của người dùng. Cổng admin và người dùng gọi server thật với cookie V3 tách riêng, CSRF, không follow redirect. Cookie/token chỉ ở RAM; mật khẩu/TOTP xóa khỏi input sau lần đăng nhập. Không dùng CookieHandler toàn tiến trình hoặc SharedPreferences để giữ credentials.

UI đọc LMS catalog, điểm, điểm danh, bài tập, hóa đơn, học liệu, thông báo, tin nhắn và AI qua backend mới `18086`; học sinh nộp bài và người có liên kết học sinh tạo payment intent. Mã này không tự đánh dấu thanh toán hay tự cấp quyền. TOTP admin chỉ hiển thị đến deadline; screenshot bị chặn bằng Android FLAG_SECURE. Logout luôn xóa phiên cục bộ, kể cả khi server không liên lạc được, và báo rõ chưa xác nhận thu hồi server trong trường hợp đó.

Launcher hiện dùng `LmsActivity` với metadata typed-form cho đủ **22 chức năng**, được xuất từ model web đã kiểm chứng. Admin có form học vụ (năm/học kỳ/môn/lớp/hồ sơ/xếp lớp/phân công) và tạo/cập nhật quyền/trạng thái tài khoản học đường. Giáo viên có nhập/chỉnh điểm, điểm danh, học liệu, bài tập, chấm bài, miễn trừ/phúc khảo; học sinh/phụ huynh nộp bài/xin nghỉ/tạo yêu cầu thanh toán; BGH xử lý đơn, miễn trừ, đối soát nội bộ và thời khóa biểu. Thông báo và tin nhắn có form riêng theo vai trò. Form dùng nhãn tiếng Việt, chọn tham chiếu từ catalog, chọn ngày/giờ/vai trò, giữ ID dạng String và gửi version khi sửa, không có JSON editor.

Chữ ký có luồng challenge thật, xem **đúng document canonical** dạng chỉ đọc, đồng ý nội dung, nhập lại password và TOTP mới ở chu kỳ kế tiếp, rồi xác minh chữ ký bằng server. Mã đăng nhập đã dùng không được dùng lại. Hiện provider chưa cấu hình sẽ trả 503 và hiển thị lỗi; không tạo kết quả ký giả. Nhãn nêu rõ đây là chứng thư server gắn actor/nội dung, không chứng minh mỗi giáo viên có chứng thư riêng đủ điều kiện pháp lý/HSM. Kiểm soát hiển thị theo role/maker/checker/khóa sổ là hỗ trợ UX; server vẫn kiểm tra toàn bộ quyền và trạng thái thực.

## Kiểm chứng đã chạy

`SecureApi.java` và `MobileModel.java` được compile bằng JDK 21 và chạy **24/24 JUnit test PASS**: 16 transport test qua TCP fixture (session+CSRF, lỗi mật khẩu/UTF-8, cookie riêng, logout clear, lỗi JSON, chặn redirect, refresh cookie/CSRF, cả hai namespace admin V3 và HTTP PATCH thật), 8 typed-form/permission test (String ID, điểm/precision/version, khóa sổ và cửa sổ sửa đúng actor/học sinh, maker-checker, account scopes, UTC deadline, HTTPS học liệu). Báo cáo `core-tests/build/reports/tests/test/index.html`, log `native-lifecycle-tests.log`. Đây là JVM test của transport/model được app dùng, **không phải** Android UI/device test. Test TCP bổ sung kiểm tra clear/close khi body hoặc CSRF response còn đang chờ, generation ngăn response cũ khôi phục cookie/token, hai portal đồng thời, logout admin giữ phiên/token user, mutation đồng thời dùng chung CSRF, và explicit retry sau 401/403 lấy token mới mà không tự gửi lại POST. Ba phép đo clear/close thực trong lần chạy cuối đều 0 ms (ngưỡng regression <500 ms); không giữ state lock trong khi chờ network. Activity onDestroy đóng client và hủy request không chờ server.  `CheckJavaSyntax.java` còn parse đúng Java 17 syntax cho cả bốn source file; kết quả này không thay Android compiler/linkage/lint.

```powershell
$env:JAVA_HOME='C:\Program Files\Microsoft\jdk-21.0.12.8-hotspot'
$env:GRADLE_USER_HOME='D:\AuthShield-Staging-Tools\gradle-cache'
& 'D:\AuthShield-Staging-Tools\gradle\gradle-8.11.1\bin\gradle.bat' -p core-tests --no-daemon '-Dorg.gradle.jvmargs=-Xmx256m' --max-workers 1 test
```

Gradle Wrapper 8.11.1 được tạo thật, JAR khớp checksum wrapper chính thức `2db75c40782f5e8ba1fc278a5574bab070adccb2d21ca5a6e5ed840888448046`, distribution ghim SHA256. `gradlew`, `gradlew.bat`, JAR và properties sẵn sàng check-in; chỉ force-add wrapper nếu Git ignore, không thêm cache/toolchain. Dependency test JUnit/JSON ghim và có lockfile; application Java dùng JSON của Android framework. Có thể chạy unit test bằng wrapper từ directory này với `gradlew.bat -p core-tests test` và process `JAVA_HOME`/`GRADLE_USER_HOME` như trên.

`LiveClientProbe` sau sửa lifecycle/CSRF đã chạy **12/12 kiểm tra PASS** với backend V3 thật `18086` bằng chính `SecureApi.java`: admin và tài khoản BGH đăng nhập thực, cả hai cổng admin V3 dùng đúng cookie, đọc catalog/điểm/điểm danh/bài tập, anonymous bị chặn, logout thu hồi user và admin độc lập trong **cùng một `SecureApi`**. Backend cuối SHA256 `6b3c81c88558b53bfeef0a11f2316f4fe832ebce2d6f84e3343a6a601e4416df`; log `live-native-lifecycle-final.log`, chứng cứ `reports/mobile-v3/native-live-current-backend.json`. `LiveWriteProbe` cũng được chạy lại sau sửa lifecycle/CSRF trên chính backend cuối, đạt **9/9 kiểm tra PASS** bằng typed model và client thật: tạo/sửa năm học, môn, lớp mới và account fixture; PATCH đổi trạng thái/version thực, đọc lại xác nhận account đã vô hiệu hóa. Chỉ tạo hàng fixture mới trong DB V3; không sửa điểm cũ hoặc dữ liệu người dùng đang chạy. Credentials chỉ ở environment; tất cả phiên test sở hữu được logout. Log write cuối `live-native-write-current-backend.log`, chứng cứ `reports/mobile-v3/native-live-write-current-backend.json`; fixture account mới đã vô hiệu hóa, không xóa. Tổng kiểm tra thật trên tuple source/backend cuối: **21/21 PASS** (12 đọc/session + 9 ghi/PATCH), bên cạnh 24 JVM unit/TCP fixture test. Đây là desktop JVM integration, không phải APK/instrumentation.

HTTP dùng **OkHttp 4.12.1** được ghim và lock dependency, thay cho `HttpURLConnection` để hỗ trợ PATCH thống nhất. Bản vá 4.x hiện hành được đối chiếu [changelog của maintainer](https://github.com/lysine-dev/okhttp/blob/main/docs/changelogs/changelog_4x.md); không dùng 4.12.0 cũ, không tắt kiểm tra TLS/hostname. Trivy 0.77.0 `rootfs` quét đúng **8 JAR package** được copy từ runtime classpath của core-tests: **0 HIGH/CRITICAL**, chứng cứ `reports/mobile-v3/native-runtime-dependencies-scan.json` ở root worktree. Không quét cả Gradle cache và không dùng scan này để tuyên bố Android OS/SDK hoặc app APK chưa build đã được chứng nhận.

## Chưa kiểm chứng

**Android compile/lint/APK/instrumentation chưa chạy** vì SDK license đang chờ đồng ý rõ ràng. Đã tải công cụ command-line SDK 24.0 và kiểm checksum từ repository chính thức vào D:, chưa cài platform/build-tools/emulator và chưa chấp nhận license. Không khẳng định mã Android Activity đã qua Android compiler cho đến khi bước này được thực hiện.

Sau khi được phép: SDK platform 35, JDK 21, AGP 8.9.1, Gradle 8.11.1. Đặt process environment `ANDROID_HOME=D:\AuthShield-Staging-Tools\android-sdk`, `ANDROID_USER_HOME=D:\AuthShield-Staging-Tools\android-user`, `GRADLE_USER_HOME` như trên. Các lệnh sau là kế hoạch, chưa PASS:

```powershell
.\gradlew.bat --no-daemon --max-workers 1 testDebugUnitTest lintDebug assembleDebug --write-locks
.\gradlew.bat --no-daemon --max-workers 1 connectedDebugAndroidTest
```

Instrumentation `LiveApiTest` chỉ kiểm health và từ chối anonymous trên backend thật, chỉ chạy khi đã tạo AVD staging riêng và đủ RAM. Không chọn BlueStacks, emulator/điện thoại cá nhân hoặc adb serial không xác nhận là fixture. API mặc định `10.0.2.2:18086`, có thể ghim khi build bằng `-PapiBaseUrl=...`; remote cleartext bị từ chối. APK release unsigned/debug không được coi là bản ký phát hành.
