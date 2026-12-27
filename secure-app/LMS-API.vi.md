# API học vụ V3 và dữ liệu độc lập

Ứng dụng ở worktree LMS mới dùng một schema nghiệp vụ `authshield_staging` trong instance clone riêng port 13316. Migration V2 chỉ thêm bảng; không sửa migration V1 hoặc ghi lại các bản ghi điểm cũ trong `grades`. Backend và UI thử nghiệm dùng port riêng 18086/18087. Không dùng các công cụ này để thay phiên đang chạy ở worktree staging trước.

## Quy ước API

Giữ API xác thực V2, cookie/CSRF riêng của V3. Mọi request ghi phải gửi token từ `/api/v2/auth/csrf` hoặc `/api/v2/admin/csrf` đúng cổng. Giáo vụ admin dùng `/api/v3/lms/admin/...`; người dùng học vụ dùng `/api/v3/lms/...`. Quyền lấy từ tài khoản, vai trò, phân công môn–lớp–học kỳ và liên kết học sinh trong DB, không lấy từ header/body tự khai.

- `GET /api/v3/lms/catalog`: `{years,semesters,subjects,classes,students,teachers,users}`; mỗi danh sách được lọc theo quyền. Admin có `/api/v3/lms/admin/catalog`.
- `GET /api/v3/lms/{resource}`: `{items:[...]}`. Mỗi dòng có `id`, trường snake_case và `version`.
- `POST /api/v3/lms/{resource}`: tạo thực vào DB, trả `{item:{...}}`.
- `PUT /api/v3/lms/{resource}/{id}`: bắt buộc `version` hiện tại; stale version trả 409. Không có API DELETE hoặc xóa dữ liệu lịch sử.
- Academic resources dùng cùng mẫu dưới `/api/v3/lms/admin/`; tài khoản admin không có quyền sửa điểm học sinh.

ID là chuỗi, gồm UUID hoặc mã seed, không ép sang số. Lỗi có `status`, `error_code`, `detail`; xung đột/khóa trả 409, sai phạm vi trả 403, input sai trả 400. Dữ liệu ghi và audit nằm cùng transaction.

## Academic resources, chỉ admin ghi

| Resource | POST | PUT |
|---|---|---|
| `years` | name,start_date,end_date | name,start_date,end_date,version |
| `semesters` | year_id,name,start_date,end_date,status OPEN/CLOSED | name,start_date,end_date,status,version |
| `subjects` | code,name | name,version |
| `classes` | id (mã lớp),year_id,name | name,version |
| `students` | student_code,full_name,class_id | Không cập nhật hồ sơ gốc qua endpoint này |
| `enrolments` | class_id,semester_id,student_code | status ACTIVE/INACTIVE,version |
| `teacher-assignments` | class_id,semester_id,subject_id,username | status ACTIVE/INACTIVE,version |

Học kỳ phải nằm trong năm học; lớp/học kỳ phải cùng năm. Hồ sơ học sinh trả `class_id` theo enrolment đang ACTIVE, `legacy_class_id` giữ nguyên lớp cũ. Giáo viên thấy học sinh từ phân công và enrolment hiện hành; học sinh/phụ huynh thấy hồ sơ do liên kết DB quản lý. Việc chuyển lớp không ghi đè `students.class_id` cũ. Quản trị tài khoản, role và khóa tài khoản nằm ở `/api/v3/admin/accounts`, độc lập với phân quyền nhập điểm.

## Học vụ, tài chính nội bộ và trao đổi

| Resource | Tạo và cập nhật |
|---|---|
| `grade-sheets` | TEACHER tạo class_id,semester_id,subject_id,title; chỉ đúng môn/lớp/học kỳ được phân công |
| `grades` | TEACHER tạo sheet_id,student_code,tx1,tx2,exempt_tx2,midterm,final_exam; sửa các điểm + version. Điểm 0..10, tối đa hai chữ số thập phân; tính HALF_UP ở server |
| `exemptions` | TEACHER đề nghị sheet_id,student_code,reason; BOARD khác Maker duyệt APPROVED/REJECTED + version. Muốn bật exempt_tx2 phải có phê duyệt |
| `attendance` | TEACHER ghi class_id,semester_id,student_code,attendance_date,period 1..12,status PRESENT/ABSENT/LATE; sửa status + version |
| `leaves` | Học sinh/phụ huynh tạo đúng học sinh liên kết: class_id,semester_id,student_code,from_date,to_date,reason; giáo viên có phân công duyệt APPROVED/REJECTED + version |
| `materials` | TEACHER tạo class_id,semester_id,subject_id,title,content,resource_url tùy chọn HTTPS; sửa title/content/resource_url + version |
| `assignments` | TEACHER tạo class_id,semester_id,subject_id,title,description,due_at ISO UTC,max_attempts 1..10,late_penalty_percent 0..100; sửa cùng chính sách + version trước khi có bài nộp |
| `submissions` | STUDENT nộp assignment_id,student_code,content. Parent không nộp thay. Server đếm lượt và thời gian; TEACHER đúng môn chấm score 0..10 + version; effective_score áp dụng phần trăm phạt muộn |
| `timetable` | BOARD lập class_id,semester_id,subject_id,teacher_username,weekday 1..7,start_period,end_period 1..12,room; sửa lịch DRAFT + version. Chặn trùng giáo viên/lớp/phòng. Lịch chính thức cần chữ ký |
| `invoices` | BOARD tạo class_id,semester_id,student_code,title,amount dương; chỉ sửa title/amount + version trước khi có payment intent |
| `payment-intents` | Học sinh/phụ huynh tạo invoice_id cho mình; BOARD khác Maker xác nhận status CONFIRMED + version. Server sinh receipt_code INT-..., hóa đơn thành PAID_INTERNAL; chống xác nhận lại |
| `notices` | BOARD phát toàn trường/lớp; TEACHER chỉ phát lớp được phân công. Trường class_id tùy chọn,title,content. Sửa title/content + version phải còn đúng quyền hiện tại |
| `messages` | Người dùng gửi recipient_username,subject,content; chỉ người gửi/nhận đọc, chỉ người nhận đánh dấu read:true + version |
| `appeals` | TEACHER đề nghị sheet_id,student_code,reason cho bảng đã khóa hoặc cửa sổ cũ hết hạn. BOARD khác Maker có thể REJECTED + version; APPROVED phải qua chữ ký thật |

Mọi ngày điểm danh/nghỉ và deadline bài tập phải nằm trong học kỳ. Học kỳ CLOSED từ chối các thay đổi điểm, điểm danh, nộp/chấm bài. Người đọc thông thường chỉ nhận dữ liệu trong phạm vi server; học sinh/phụ huynh chỉ thấy điểm của mình khi bảng đã LOCKED, không thấy DRAFT của người khác. Giáo viên chỉ đọc học liệu/điểm đúng môn được phân công.

Thanh toán ở đây là ghi nhận đối soát nội bộ được người có quyền xác nhận. Không gọi hoặc giả lập giao dịch VNPAY/MoMo, ngân hàng hoặc biên lai thanh toán bên ngoài. Học liệu và bài nộp lưu nội dung text và URL HTTPS; không tự tải tài liệu hoặc chạy nội dung người dùng.

## Ký, phúc khảo và cửa sổ sửa

Ký dùng các endpoint `/api/v3/signatures/challenges`, `/api/v3/signatures/confirm`, `/api/v3/signatures/{id}/verify`. Ba action: `GRADE_SHEET_LOCK`, `APPEAL_APPROVE`, `TIMETABLE_APPROVE`. Adapter PKCS12 và mức đảm bảo do cấu hình signing quyết định; chứng thư phát triển tự ký không phải chứng thư pháp lý hoặc phần cứng HSM.

`LmsService` cung cấp snapshot có action/target/version, record và toàn bộ các dòng điểm lưu trên bảng, kể cả enrolment đã INACTIVE. `active_roster` được ghi riêng, theo thứ tự ổn định, để thay đổi danh sách làm challenge cũ mất hiệu lực. Muốn khóa cần đủ điểm cho tất cả enrolment ACTIVE. Việc re-activate một enrolment không làm lộ điểm nằm ngoài nội dung đã ký. Service ký giữ khóa DB, so sánh snapshot/hash mới và chỉ hoàn tất hành động khi chữ ký đã kiểm chứng.

Phúc khảo phải có Maker khác Checker. BOARD ký duyệt tạo cửa sổ 24 giờ chỉ cho đúng giáo viên Maker và đúng học sinh. Sửa điểm không biến cả bảng thành DRAFT: trạng thái UNLOCKED và phạm vi hẹp được giữ, chữ ký cũ không còn gắn với dữ liệu đã sửa. Maker còn quyền và còn cửa sổ có thể ký khóa lại. Sau khi hết hạn, mọi sửa/ký lại theo cửa sổ cũ bị chặn; cần lập đề nghị mới và BOARD khác Maker ký lại, không tự kéo dài. Lịch sử chữ ký và phê duyệt cũ được giữ.

## Seed và kiểm chứng

Seed chạy một lần khi ApplicationReady, chỉ khi `authshield.seed.enabled=true` và chưa có `YR-2026`. Các ID: `YR-2026`, `TERM-2026-HK1`, `SUB-MATH`, `SUB-PHYS`, `SHEET-12A1-MATH`, `MAT-12A1-01`, `ASSIGN-12A1-01`, `INV-12A1-HS001`, `NOTICE-01`. Điểm demo được sao chép sang bảng LMS độc lập; grade sheet mới là DRAFT, không gắn chữ ký giả. Miễn trừ demo cũ được giữ với ghi chú bảo tồn fixture, không được coi là bằng chứng phê duyệt production.

`LmsIntegrationTest` chạy migration thật trên H2 riêng và HTTP MockMvc, bao gồm năm học/semester, phân công, gradebook môn–học kỳ, scope đọc/ghi, enrolment transfer, điểm danh/nghỉ, deadline/lượt/phạt, timetable collisions, payment intent/receipt nội bộ, message privacy, exemptions, signed snapshot coverage, cửa sổ sửa hẹp/hết hạn, role revocation và seed không ghi đè. Kiểm thử signing và quản trị tài khoản nằm ở suite riêng. Chưa có kết quả runtime MariaDB/mobile thì không thay bằng PASS.
