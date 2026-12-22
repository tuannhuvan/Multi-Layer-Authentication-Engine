# Kiểm chứng bản signing/mobile riêng

Áp dụng tại thư mục chính `D:\Project\Multi-Layer-Authentication-Engine`. Kết quả kiểm thử tích hợp hiện hành nằm trong [báo cáo](../../SIGNING-MOBILE-RESULT.vi.md).

Môi trường signing/mobile dùng backend `127.0.0.1:18096`, MariaDB riêng `127.0.0.1:13326`, một schema nghiệp vụ `authshield_staging`, cookie `AUTHSHIELD_SM_USER_SESSION` và `AUTHSHIELD_SM_ADMIN_SESSION`. Secret và private release nằm ngoài Git trong `%LOCALAPPDATA%\AuthShield-Signing-Mobile-Staging`. Không thay các bản đang phục vụ tại 18081/13306, 18086/13316 hoặc dịch vụ XAMPP 3306. Không in `database.json`, `secrets.json`, `signing.json`, private key hoặc cookie ra log.

## Candidate đã vá Tomcat và kiểm chứng lại

Candidate có SHA256 `6e63267afd93f6192a0c611c180f585819c2db016ef7fc2a924737f5b363f286` chứa cả ba `tomcat-embed-*` phiên bản `11.0.30`. Maven đã thực thi 87 test, 0 failure/error/skip và package thành công; log ở `reports/signing-mobile/maven-tomcat-11.0.30-verify.log`. `final-web-assets-6e6326.json` xác nhận tám file static trong JAR khớp source/build.

Lượt `signed-acceptance-6e6326-run3.json` chạy trên private artifact đúng hash này: 11/11 nhóm PASS, bốn chữ ký thật thuộc ba action được backend và OpenSSL xác minh, bốn session đã logout. Qwen3 được gọi qua backend bằng student fixture đã đăng nhập và trả `2 + 2 = 4.`, model `qwen3:0.6b`. Audit mới 631/632 ghi REQUEST/COMPLETE đúng actor fixture; báo cáo lưu actual reply và RAM/commit khả dụng trước yêu cầu. Không cần session hoặc mã TOTP bổ sung cho AI. Helper hiện có 13 test đã PASS, gồm kiểm audit đúng actor/mới, reply không rỗng và chờ RAM/commit.

Scan artifact ở `reports/signing-mobile/security-6e6326/summary.json` gắn đúng private SHA6e6326, nhận diện 61 package backend, không có HIGH/CRITICAL tại thời điểm scan. Sáu scope đã thực thi thành công trong lượt đó. Các thay đổi tooling sau thời điểm scan phải được scan lại nếu báo cáo phát hành muốn bao phủ byte source cuối; không suy rộng kết quả scan thành bảo đảm không có lỗi bảo mật.

Lượt chức năng `signed-acceptance-28b017-run2.json` trước đó cũng PASS và logout đủ bốn session, nhưng scan đã phát hiện CRITICAL trong Tomcat `11.0.27`. Hash28b017 không phải candidate cuối. Giữ toàn bộ evidence cũ để thể hiện quá trình phát hiện và thay dependency; không gán kết quả sạch của6e6326 cho28b017 hoặc e030.

Sau ba lượt ký, chín actor `sign_teacher_*`, `sign_board_*`, `sign_student_*` đã được vô hiệu hóa qua admin API, từ version0/enabledtrue thành version1/enabledfalse. Roles, lớp, liên kết học sinh và LMS assignments giữ nguyên. `signed-fixture-account-cleanup.json` chứng minh chúng không có trong baseline, được tạo trong chính các lượt kiểm tra, không còn session hoạt động trước khi xử lý, và admin cleanup đã logout. Không vô hiệu hóa tài khoản mặc định hoặc tài khoản Native/Flutter. Hash các dòng điểm, phúc khảo, timetable, 12 chữ ký và 18 challenge fixture trước/sau bằng nhau; guard 794 hàng baseline và identity binding PASS. Tool riêng `disable_signed_fixtures.py` chỉ nhận đúng ba report cố định, không có tùy chọn username tổng quát và không thực hiện SQL write.

## Evidence đã thực hiện

`reports/signing-mobile/signed-acceptance-e030-run1.json` ghi kết quả HTTP thật: 10/10 nhóm kiểm tra và bốn artifact thuộc ba action `GRADE_SHEET_LOCK`, `APPEAL_APPROVE`, `TIMETABLE_APPROVE`. Mỗi artifact đều được backend và OpenSSL xác minh độc lập; tài liệu thay đổi bị từ chối. Stale challenge, replay, hết hạn tự nhiên, Maker/Checker, cửa sổ sửa đúng học sinh, phạm vi student và collision timetable đều đã kiểm tra. Bốn session do script mở đã logout. Artifact công khai nằm trong `signed-acceptance-e030-run1-artifacts/`; không có private key.

JAR thực sự phục vụ lượt HTTP đó là private release có SHA256:

```text
e030cd7559dcb50c3c8aeaac205cee2dbe9fb580e5e7f477133a89fe8ad326b1
```

Root đã đối chiếu PID32080 với đường dẫn private release, cấu hình URL/cổng và cookie prefix trước lượt chạy. `lightweight-e030-run1/summary.json` đối chiếu lại checksum file private JAR. Hash truyền vào CLI không tự chứng minh executable đang phục vụ; phải kiểm chứng process/release riêng. Lượt HTTP này không được gán cho artifact mới được build sau đó nếu chưa kiểm tra lại.

Provider là PKCS12 RSA3072 tự ký phát triển được người dùng chấp thuận, assurance `DEVELOPMENT_SELF_SIGNED`; `legalValidityAsserted=false`, `qualifiedTimestamp=false`. Kết quả xác minh không phải chứng nhận pháp lý, CA, USB token hoặc HSM.

`reports/signing-mobile/lightweight-e030-run1/summary.json` và các log ghi kết quả:

- Python: 37/37 test, gồm signing helper 7, preservation helper 7 và legacy 23 (grade 5, negative gate 10, bot 8).
- Contract legacy: năm golden case hợp lệ. Các test legacy có khả năng ghi dữ liệu chạy trong TEMP export mới từ baseline `326122dfd6acf039516d050f0f45ea6c76928af2`, không chạy trong checkout được bảo vệ.
- Web: 47/47 test, syntax và build thành công. `web-assets.json` xác nhận tám file source browser, build và static source giống nhau; không cần chép lại static.
- Lượt nhẹ không chạy JVM, Maven, signing HTTP, DB hoặc điều khiển service. RAM khả dụng trước/sau lượt nhẹ được lưu bằng byte trong báo cáo; đây là snapshot, không phải ngân sách RAM bảo đảm cho lượt build sau.

Chạy lại kiểm tra nhẹ bằng output mới:

```powershell
cd D:\Project\Multi-Layer-Authentication-Engine-signing-mobile-staging
python tools/signing-mobile/verify_lightweight.py --output-directory reports/signing-mobile/lightweight-<run-moi>
```

Runner dùng Python và Node tuần tự, giới hạn Node heap 128 MiB, tạo fixture TEMP riêng. Nó đối chiếu provenance của private artifact e030 kể trên; không dùng kết quả này thay cho kiểm thử JAR mới.

## Danh sách test Java của source mới

Inventory nguồn hiện có 87 `@Test` trong mười class; không tính `@TestConfiguration`. Đây là số test trong source, không phải kết quả Maven. File và SHA256 của từng class có trong `javaSourceInventory` của báo cáo nhẹ.

| Class | Test |
| --- | ---: |
| `SecurityIntegrationTest` | 28 |
| `LmsIntegrationTest` | 23 |
| `SigningAndAccountsIntegrationTest` | 12 |
| `CanonicalIdentityIntegrationTest` | 8 |
| `LegacyGradesReadOnlyIntegrationTest` | 6 |
| `QwenGatewayTest` | 5 |
| `GradeCalculationGoldenTest` | 2 |
| `CanonicalIdentityUnitTest` | 1 |
| `ManualJsonUtf8Test` | 1 |
| `SqlDateJsonTest` | 1 |

Các integration test dùng H2 fixture riêng; không dùng URL/credential của MariaDB đang phục vụ. Test ký tạo PKCS12 tạm bằng JDK và thực hiện chữ ký JCA thật. Chỉ chạy Maven khi Flutter/Gradle đã nhường tài nguyên; không stop process người dùng để giải phóng RAM.

Ví dụ một vòng lifecycle duy nhất vừa test vừa package (chưa phải thao tác deploy):

```powershell
cd D:\Project\Multi-Layer-Authentication-Engine-signing-mobile-staging
$previousJavaHome = $env:JAVA_HOME
$previousMavenOptions = $env:MAVEN_OPTS
try {
    $env:JAVA_HOME = 'C:\Users\huyke\.vscode\extensions\redhat.java-1.60.2026121008-win32-x64\jre\25.0.5.1-win32-x86_64'
    $env:MAVEN_OPTS = '-Xms32m -Xmx192m -XX:MaxMetaspaceSize=192m'
    & mvn.cmd '-f' 'secure-app/pom.xml' '-B' '-ntp' '-DargLine=-Xms32m -Xmx320m' '-DforkCount=1' '-DreuseForks=true' 'verify'
    if ($LASTEXITCODE -ne 0) { throw 'Maven verification failed.' }
} finally {
    $env:JAVA_HOME = $previousJavaHome
    $env:MAVEN_OPTS = $previousMavenOptions
}
Get-FileHash -LiteralPath secure-app/target/authshield-secure-1.0.0.jar -Algorithm SHA256
python tools/lms/verify_assets.py
```

Nếu root đã chạy `mvn test` trên đúng source và static không đổi sau đó, có thể chạy riêng `mvn -f secure-app/pom.xml -B -ntp -DskipTests package` với cùng JDK/heap để đóng gói. Giữ log test và hash artifact riêng; không tuyên bố đã chạy test mới trong lượt `-DskipTests`.

Build tạo file `target/`, không ghi đè private release đang dùng. Launcher tạo release theo SHA bằng `CreateNew`; migration từ chối khi 18096 có listener. Việc kiểm tra source hoặc package không cấp quyền restart/replace runtime đang hoạt động.

## Scan artifact mới

Sau khi có JAR và RAM phù hợp, dùng runner riêng của signing/mobile. Trivy phải đúng phiên bản đã xác minh `0.77.0`, có database vulnerability hoạt động và nhận diện được package trong JAR; thiếu database, lỗi scan hoặc zero package đều không phải CLEAN.

```powershell
powershell -NoProfile -File tools/signing-mobile/Scan-LmsStaging.ps1 `
  -ExpectedTrivyVersion 0.77.0 `
  -TrivyPath "$env:LOCALAPPDATA\AuthShield-Staging\trivy\0.77.0\bin\trivy.exe" `
  -ArtifactPath "D:\Project\Multi-Layer-Authentication-Engine-signing-mobile-staging\secure-app\target\authshield-secure-1.0.0.jar" `
  -OutputDirectory "D:\Project\Multi-Layer-Authentication-Engine-signing-mobile-staging\reports\signing-mobile\scan-<run-moi>"
```

Scan ghi hash artifact trước/sau, package count, log và JSON từng scope. Chọn output mới để giữ evidence lần trước. Kết quả scan phải gắn đúng hash mới, tách khỏi lượt HTTP e030. Khi root cho phép chạy acceptance trên candidate mới, dùng quy trình [SIGNING-ACCEPTANCE.vi.md](SIGNING-ACCEPTANCE.vi.md), actor fixture mới và output mới; không sửa timestamp, counter MFA hoặc dữ liệu cũ để bỏ qua thời gian chờ.

## Advisory các package Dart production

`reports/signing-mobile/flutter-pub-advisories/summary.json` xác nhận actual pub-generated dependency graph khớp toàn bộ 38 version trong `pubspec.lock`. Production closure có 14 package: 11 hosted, gồm `material_ui 1.14.0`, và ba SDK placeholder. Hai mươi bốn package chỉ thuộc development/test được tách riêng, không đưa vào kết luận production.

Mỗi hosted runtime package đã được truy vấn qua [Pub advisory API](https://github.com/dart-lang/pub/blob/master/doc/repository-spec-v2.md#list-security-advisories-for-a-package) và [OSV query API](https://google.github.io/osv.dev/post-v1-query/) với ecosystem `Pub` và version locked. Đủ 22 HTTP200, không lỗi hoặc pagination còn dang dở; không trả advisory ảnh hưởng các version được hỏi tại thời điểm ghi nhận. Raw response và tên/version từng package được giữ trong cùng thư mục. Hash input trước/sau không đổi; không chạy resolver, Dart, Gradle hoặc tự nâng dependency.

Kết quả là `NO_KNOWN_ADVISORIES_RETURNED_FOR_QUERIED_RUNTIME_PACKAGES`, không phải chứng nhận toàn bộ Flutter hoặc “zero package CLEAN”. `flutter`, `flutter_localizations`, `sky_engine` dùng version placeholder `0.0.0`; engine Flutter/Dart, native binary và Android OS nằm ngoài lookup này. Test/dev package cũng không được gắn kết quả sạch. Tool tái lập là `audit_flutter_advisories.py`; phải chọn output directory mới khi chạy lại.
