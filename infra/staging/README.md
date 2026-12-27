# Kiểm chứng CI cho staging

Không thay `.gitlab-ci.yml` cũ theo yêu cầu bảo toàn source. Pipeline mới nằm ở `infra/staging/gitlab-ci.yml`, không include hay gọi pipeline mô phỏng cũ. Để kích hoạt sau khi push nhánh staging được cho phép, chủ project cần đặt GitLab **Settings > CI/CD > General pipelines > CI/CD configuration file** thành `infra/staging/gitlab-ci.yml`. Chưa thay setting remote hoặc push bằng bộ công cụ này.

Runner Windows cần tag `windows-staging`, shell PowerShell, JDK 25, Maven, Python, Node.js >=22, npm và Trivy được cấp qua quản trị runner. Đặt protected CI variables `JDK25_HOME` và `TRIVY_EXPECTED_VERSION`; thiếu hoặc sai version scanner làm job thất bại, không bỏ qua. Cấu hình Git `core.autocrlf=true` chỉ qua environment của job để khớp checksum byte Windows, không đổi Git global.

Job verify thực thi:

```powershell
powershell -ExecutionPolicy Bypass -File tools/staging/Verify-Staging.ps1 -JavaHome $env:JDK25_HOME
```

Lưu artifact `reports/staging/**`, `secure-app/target/surefire-reports/**` và build static của `secure-frontend/dist/**`. Dùng exit code thực để chặn job lỗi. Cài JDK 25, Maven, Python, Node.js >=22 và npm qua image/runner đáng tin cậy; không dùng shell download không ghim phiên bản trong job.

Job security chạy `Scan-Staging.ps1`, gọi Trivy thực để scan dependency trong JAR đã build, source backend/frontend và công cụ staging. Kết quả HIGH/CRITICAL hoặc lỗi scanner/database làm exit khác 0. Log, version và JSON thật được lưu thành artifact. Chưa chạy scanner local thì phải ghi rõ chưa kiểm chứng, dù đã có job CI.

Không bật các lệnh giả lập scan/review/deploy trong `infra/ci-policy/policy_cli.py` cho release bản mới. Scanner phải được chạy thực, model review không được tự ký cho người duyệt, approval release phải do người có quyền thực hiện. Pipeline mới chỉ xuất kết quả build/test/scan; chưa cấp quyền triển khai, chưa tạo release manifest và chưa giả lập image digest. Không có job deploy/release.

Gitlink lồng đã có mapping `.gitmodules` bổ sung được kiểm chứng với kho origin và commit gốc. GitLab checkout submodule một cấp (`GIT_SUBMODULE_STRATEGY=normal`), không tải đệ quy từ mapping chưa kiểm chứng. Công cụ bảo toàn yêu cầu checkout đúng pointer gốc và không bị sửa; nếu checkout chưa có thì báo chưa giải quyết thay vì khẳng định đã clone đủ. Toolchain mobile và live Qwen3/XAMPP phải được hiển thị là giới hạn riêng nếu chưa xác minh. Không thay trạng thái chưa xác minh bằng PASS.
