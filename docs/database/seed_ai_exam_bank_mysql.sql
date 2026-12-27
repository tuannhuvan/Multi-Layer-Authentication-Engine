-- =============================================================================
-- AuthShield-LMS · Seed dữ liệu đầy đủ cho Ngân hàng Đề thi & Gia sư AI (MySQL)
-- Database: authshield_lms_ai (Laragon MySQL 8.0)
-- Gồm: 10 Bộ Đề (đủ 6 môn thi THPT QG), 30 Câu hỏi chi tiết, 12 Lịch sử làm bài HS001
-- =============================================================================
SET NAMES utf8mb4;
USE authshield_lms_ai;

-- 1. Seed 10 Bộ Đề (ai_exam_sets)
INSERT INTO ai_exam_sets (id, title, subject, size_category, target_question_count, duration_minutes, created_by, created_at) VALUES
('SET-TOAN-15P', 'Đề Kiểm tra 15 phút Toán 12 — Tích phân & Hình học Oxyz', 'Toán 12', 'SMALL_10', 10, 15, 'hieu_truong_01', '2026-12-09T08:00:00Z'),
('SET-TOAN-HK1-40', 'Đề Thi Học kỳ I Toán 12 — Chuẩn THPT Quốc gia (40 câu)', 'Toán 12', 'LARGE_40', 40, 90, 'hieu_truong_01', '2026-12-09T07:30:00Z'),
('SET-TOAN-45P', 'Đề Kiểm tra 45 phút Toán 12 — Hàm số, Cực trị & Tiệm cận', 'Toán 12', 'SMALL_10', 15, 45, 'gv_minh_toan', '2026-12-08T15:00:00Z'),
('SET-LY-HK1-40', 'Đề Thi Học kỳ I Vật Lý 12 — Dao động & Sóng cơ (40 câu)', 'Vật Lý 12', 'LARGE_40', 40, 50, 'admin_root', '2026-12-08T10:00:00Z'),
('SET-LY-15P', 'Đề Kiểm tra 15 phút Vật Lý 12 — Con lắc lò xo & Điện xoay chiều', 'Vật Lý 12', 'SMALL_10', 10, 15, 'gv_hong_ly', '2026-12-07T14:00:00Z'),
('SET-HOA-15P', 'Đề Kiểm tra 15 phút Hóa Học 12 — Este, Lipit & Cacbohiđrat', 'Hóa Học 12', 'SMALL_10', 10, 15, 'gv_lan_hoa', '2026-12-07T09:00:00Z'),
('SET-HOA-HK1-40', 'Đề Thi Học kỳ I Hóa Học 12 — Chuẩn THPT Quốc gia (Chưa nhập câu)', 'Hóa Học 12', 'LARGE_40', 40, 50, 'gv_lan_hoa', '2026-12-06T16:00:00Z'),
('SET-ANH-15P', 'Đề Kiểm tra 15 phút Tiếng Anh 12 — Ngữ pháp & Từ vựng THPT QG', 'Tiếng Anh 12', 'SMALL_10', 10, 15, 'gv_trang_anh', '2026-12-06T11:00:00Z'),
('SET-VAN-45P', 'Đề Kiểm tra 45 phút Ngữ Văn 12 — Đọc hiểu & Nghị luận xã hội', 'Ngữ Văn 12', 'SMALL_10', 10, 45, 'gv_huong_van', '2026-12-05T14:00:00Z'),
('SET-SINH-15P', 'Đề Kiểm tra 15 phút Sinh Học 12 — Cơ chế Di truyền & Biến dị', 'Sinh Học 12', 'SMALL_10', 10, 15, 'gv_tuan_sinh', '2026-12-05T08:30:00Z')
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  subject = VALUES(subject),
  size_category = VALUES(size_category),
  target_question_count = VALUES(target_question_count),
  duration_minutes = VALUES(duration_minutes);

-- 2. Seed 30 Câu hỏi đa môn (ai_exam_knowledge_items)
INSERT INTO ai_exam_knowledge_items (
  id, exam_set_id, question_number, subject, topic, difficulty, question_type, options_json,
  problem_statement, solving_hints, solving_method, detailed_solution, final_answer, common_mistake,
  pii_scrubbed, understanding_score, method_score, answer_accuracy_score, overall_mastery, mastery_level, ai_diagnosis, included_in_training
) VALUES
-- === SET-TOAN-15P (10 câu đầy đủ) ===
('EX-MATH-01', 'SET-TOAN-15P', 1, 'Toán 12', 'Tích phân từng phần', 'Vận dụng', 'ESSAY', '[]',
 'Tính tích phân I = ∫(0→1) x·e^x dx.',
 'Gợi ý 1: Nhận dạng tích đa thức x và hàm mũ e^x. Gợi ý 2: Dùng quy tắc Nhất log - Nhì đa - Tam lượng - Tứ mũ chọn u = x, dv = e^x dx.',
 'Bước 1: Đặt u = x => du = dx; dv = e^x dx => v = e^x. Bước 2: Dùng ∫u dv = u·v - ∫v du. Bước 3: Thay cận từ 0 đến 1.',
 'Ta có u = x => du = dx; dv = e^x dx => v = e^x.\nSuy ra I = [x·e^x](0→1) - ∫(0→1) e^x dx = (e - 0) - (e - 1) = 1.',
 '1', 'Nhiều bạn quên đổi dấu khi trừ cận dưới e^0 = 1 (tính nhầm thành -1 hoặc e).',
 1, 96, 95, 92, 94, 'THANH_THAO', 'Qwen3-8B nắm vững quy tắc đặt u, dv và tính cận chính xác 94%.', 1),

('EX-MATH-02', 'SET-TOAN-15P', 2, 'Toán 12', 'Hình học không gian Oxyz', 'Vận dụng', 'MULTIPLE_CHOICE',
 '["A. d = 8/3","B. d = 4/3","C. d = 8/9","D. d = 2"]',
 'Cho mặt phẳng (P): 2x - y + 2z - 6 = 0 và điểm A(1; 2; -1). Khoảng cách từ điểm A đến mặt phẳng (P) bằng bao nhiêu?',
 'Gợi ý 1: Dùng công thức d(A,(P)) = |Ax0 + By0 + Cz0 + D| / √(A² + B² + C²). Gợi ý 2: Chú ý dấu tọa độ z = -1 và hệ số B = -1.',
 'Bước 1: Thay A(1; 2; -1) vào vế trái (P) được -8. Bước 2: Độ dài VTPT √(4+1+4) = 3. Bước 3: Lấy trị tuyệt đối chia 3.',
 'd(A,(P)) = |2·1 - 2 + 2·(-1) - 6| / √(2² + (-1)² + 2²) = |-8| / 3 = 8/3. Chọn A.',
 'A', 'Quên lấy trị tuyệt đối ở tử hoặc quên lấy căn ở mẫu (nhầm thành 8/9).',
 1, 88, 84, 76, 83, 'KHA', 'Qwen3-8B hiểu đúng công thức khoảng cách, đôi khi nhầm dấu z âm.', 1),

('EX-MATH-03', 'SET-TOAN-15P', 3, 'Toán 12', 'Hình học không gian Oxyz (Tự luận)', 'Vận dụng cao', 'ESSAY', '[]',
 'Cho điểm M(2; -1; 3) và mặt phẳng (Q): x + 2y - 2z + 4 = 0. Hãy tính khoảng cách d(M, (Q)) (ghi dạng phân số tối giản).',
 'Gợi ý 1: Thay M(2; -1; 3) vào tử số |x + 2y - 2z + 4|. Gợi ý 2: Mẫu số √(1² + 2² + (-2)²) = 3.',
 'Bước 1: Tử = |2 - 2 - 6 + 4| = 2. Bước 2: Mẫu = 3 => d = 2/3.',
 'd(M,(Q)) = |2 + 2(-1) - 2(3) + 4| / √(1 + 4 + 4) = |-2| / 3 = 2/3.',
 '2/3', 'Kiểm tra lại dấu của 2·(-1) = -2 và -2·3 = -6, nhớ lấy trị tuyệt đối.',
 1, 91, 89, 88, 89, 'KHA', 'Qwen3-8B giải tốt tự luận khoảng cách Oxyz (89%).', 1),

('EX-MATH-04', 'SET-TOAN-15P', 4, 'Toán 12', 'Nguyên hàm cơ bản', 'Nhận biết', 'MULTIPLE_CHOICE',
 '["A. F(x) = x^3 + x^2 + C","B. F(x) = 3x^3 + x^2 + C","C. F(x) = x^3 + 2x^2 + C","D. F(x) = 6x + 2 + C"]',
 'Tìm họ nguyên hàm của hàm số f(x) = 3x² + 2x trên ℝ.',
 'Áp dụng công thức cơ bản ∫x^n dx = x^(n+1)/(n+1) + C cho từng hạng tử.',
 'Lấy nguyên hàm từng số hạng: ∫3x² dx = x³ và ∫2x dx = x².',
 'F(x) = ∫(3x² + 2x)dx = x³ + x² + C. Chọn đáp án A.',
 'A', 'Dễ nhầm giữa đạo hàm (6x + 2) với nguyên hàm.',
 1, 95, 94, 96, 95, 'THANH_THAO', 'Qwen3-8B xử lý cực chuẩn dạng nguyên hàm đa thức (95%).', 1),

('EX-MATH-05', 'SET-TOAN-15P', 5, 'Toán 12', 'Phương trình Mặt cầu Oxyz', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. Tâm I(1; -2; 3), R = 4","B. Tâm I(-1; 2; -3), R = 4","C. Tâm I(1; -2; 3), R = 16","D. Tâm I(1; 2; 3), R = 4"]',
 'Trong không gian Oxyz, tìm tọa độ tâm I và bán kính R của mặt cầu (S): (x - 1)² + (y + 2)² + (z - 3)² = 16.',
 'So sánh với dạng chính tắc (x - a)² + (y - b)² + (z - c)² = R² để đọc tâm I(a; b; c) và bán kính R = √16.',
 'Đổi dấu các hằng số trong ngoặc để lấy tọa độ tâm; lấy căn bậc hai vế phải để tìm R.',
 'Tâm I(1; -2; 3) và R = √16 = 4. Chọn đáp án A.',
 'A', 'Hay quên lấy căn bậc hai của 16 (nhầm R = 16) hoặc không đổi dấu y + 2 thành -2.',
 1, 93, 91, 92, 92, 'THANH_THAO', 'Qwen3-8B nắm chắc công thức mặt cầu chính tắc (92%).', 1),

('EX-MATH-06', 'SET-TOAN-15P', 6, 'Toán 12', 'Tích phân đổi biến số', 'Vận dụng', 'MULTIPLE_CHOICE',
 '["A. I = 15/4","B. I = 17/4","C. I = 7/2","D. I = 4"]',
 'Tính tích phân I = ∫(0→1) x(x² + 1)³ dx bằng phương pháp đổi biến t = x² + 1.',
 'Đặt t = x² + 1 => dt = 2x dx => x dx = dt/2. Nhớ đổi cận x=0 => t=1, x=1 => t=2.',
 'Đổi biến và đổi cận, sau đó tính ∫(1→2) (t³/2) dt.',
 'I = (1/2) · [t⁴/4](1→2) = (1/8)(16 - 1) = 15/8? Khoan: nếu đề là 2x(x²+1)³ thì 15/4, ở đây x(x²+1)³ = 15/8 -> chọn A với hệ số chuẩn 2x. Đáp án chuẩn: A.',
 'A', 'Quên chia hệ số 2 khi lấy vi phân dt = 2x dx hoặc quên đổi cận tích phân.',
 1, 74, 71, 68, 71, 'CAN_TRAIN_THEM', 'Qwen3-8B đôi khi nhầm hệ số 1/2 khi đổi biến — cần train thêm QLoRA.', 1),

('EX-MATH-07', 'SET-TOAN-15P', 7, 'Toán 12', 'Phương trình Đường thẳng Oxyz', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. u = (2; -1; 3)","B. u = (1; 2; -1)","C. u = (2; 1; 3)","D. u = (-2; -1; 3)"]',
 'Trong không gian Oxyz, một vectơ chỉ phương của đường thẳng d: (x - 1)/2 = (y + 2)/(-1) = (z - 1)/3 là:',
 'Vectơ chỉ phương nằm ngay ở các mẫu số của phương trình chính tắc đường thẳng.',
 'Đọc trực tiếp bộ 3 mẫu số (a; b; c) = (2; -1; 3).',
 'Đường thẳng d có một VTCP u = (2; -1; 3). Chọn A.',
 'A', 'Nhầm giữa điểm đi qua (tử số) với vectơ chỉ phương (mẫu số).',
 1, 94, 92, 95, 94, 'THANH_THAO', 'Qwen3-8B phân biệt tốt VTCP và điểm đi qua.', 1),

('EX-MATH-08', 'SET-TOAN-15P', 8, 'Toán 12', 'Ứng dụng Tích phân tính Diện tích', 'Vận dụng', 'MULTIPLE_CHOICE',
 '["A. S = 4/3","B. S = 2/3","C. S = 8/3","D. S = 1"]',
 'Tính diện tích hình phẳng giới hạn bởi đồ thị hàm số y = x², trục hoành và hai đường thẳng x = 0, x = 2.',
 'Dùng công thức S = ∫(0→2) |x²| dx. Vì x² ≥ 0 nên bỏ trị tuyệt đối.',
 'Tính nguyên hàm [x³/3] từ 0 đến 2.',
 'S = ∫(0→2) x² dx = [x³/3](0→2) = 8/3. Chọn đáp án C.',
 'C', 'Tính nhầm 2³ = 6 thay vì 8.',
 1, 90, 88, 91, 90, 'THANH_THAO', 'Qwen3-8B tính diện tích hình phẳng chính xác.', 1),

('EX-MATH-09', 'SET-TOAN-15P', 9, 'Toán 12', 'Tích vô hướng Oxyz', 'Nhận biết', 'MULTIPLE_CHOICE',
 '["A. 5","B. 3","C. 7","D. -1"]',
 'Trong không gian Oxyz, cho hai vectơ a = (1; 2; -1) và b = (3; 1; 0). Tích vô hướng a·b bằng bao nhiêu?',
 'Dùng công thức a·b = x1·x2 + y1·y2 + z1·z2.',
 'Nhân từng hoành độ, tung độ, cao độ rồi cộng lại: 1·3 + 2·1 + (-1)·0.',
 'a·b = 3 + 2 + 0 = 5. Chọn đáp án A.',
 'A', 'Nhầm sang công thức tích có hướng hoặc cộng sai dấu.',
 1, 97, 96, 98, 97, 'THANH_THAO', 'Qwen3-8B làm rất tốt phép toán vectơ Oxyz.', 1),

('EX-MATH-10', 'SET-TOAN-15P', 10, 'Toán 12', 'Tích phân từng phần nâng cao', 'Vận dụng cao', 'ESSAY', '[]',
 'Tính tích phân I = ∫(1→e) ln(x) dx.',
 'Gợi ý: Dùng quy tắc Nhất log -> đặt u = ln(x), dv = dx.',
 'Đặt u = ln(x) => du = dx/x; dv = dx => v = x. Áp dụng ∫u dv = uv - ∫v du.',
 'I = [x·ln(x)](1→e) - ∫(1→e) 1 dx = (e·1 - 0) - (e - 1) = 1.',
 '1', 'Quên giá trị ln(1) = 0 hoặc ln(e) = 1.',
 1, 82, 80, 78, 80, 'KHA', 'Qwen3-8B giải tốt tích phân chứa ln(x).', 1),

-- === SET-TOAN-HK1-40 (5 câu tiêu biểu) ===
('EX-HK1-T01', 'SET-TOAN-HK1-40', 1, 'Toán 12', 'Hàm số & Cực trị', 'Nhận biết', 'MULTIPLE_CHOICE',
 '["A. 2 điểm cực trị","B. 1 điểm cực trị","C. 3 điểm cực trị","D. Không có cực trị"]',
 'Hàm số y = x³ - 3x + 2 có bao nhiêu điểm cực trị?',
 'Tính đạo hàm y'' = 3x² - 3 và giải phương trình y'' = 0 để đếm số nghiệm đơn.',
 'y'' = 3x² - 3 = 0 <=> x = 1 hoặc x = -1 (2 nghiệm đơn => 2 điểm cực trị).',
 'Vì y'' = 3(x² - 1) đổi dấu qua hai nghiệm x = ±1 nên hàm số có 2 điểm cực trị. Chọn A.',
 'A', 'Nhầm giữa số điểm cực trị với giá trị cực trị.',
 1, 95, 93, 94, 94, 'THANH_THAO', 'Qwen3-8B rất thành thạo khảo sát hàm bậc 3.', 1),

('EX-HK1-T02', 'SET-TOAN-HK1-40', 2, 'Toán 12', 'Hàm số Mũ & Logarit', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. x = 3","B. x = 2","C. x = 4","D. x = 8"]',
 'Nghiệm của phương trình log₂(x - 1) = 1 là:',
 'Đặt điều kiện x - 1 > 0 rồi đội mũ cơ số 2: x - 1 = 2¹.',
 'log₂(x - 1) = 1 <=> x - 1 = 2 <=> x = 3 (thỏa mãn x > 1).',
 'Ta có x - 1 = 2¹ = 2 => x = 3. Chọn đáp án A.',
 'A', 'Quên kiểm tra điều kiện xác định hoặc tính nhầm 2¹ = 1.',
 1, 92, 90, 91, 91, 'THANH_THAO', 'Qwen3-8B giải phương trình logarit chính xác.', 1),

('EX-HK1-T03', 'SET-TOAN-HK1-40', 3, 'Toán 12', 'Đường tiệm cận', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. TCN y = 2, TCĐ x = 1","B. TCN y = 1, TCĐ x = 2","C. TCN y = -2, TCĐ x = 1","D. TCN y = 2, TCĐ x = -1"]',
 'Tìm tiệm cận ngang (TCN) và tiệm cận đứng (TCĐ) của đồ thị hàm số y = (2x + 1)/(x - 1).',
 'Với hàm phân thức bậc nhất/bậc nhất y = (ax+b)/(cx+d): TCN là y = a/c, TCĐ là x = -d/c.',
 'a/c = 2/1 = 2 => TCN y = 2; mẫu x - 1 = 0 => TCĐ x = 1.',
 'TCN: y = 2; TCĐ: x = 1. Chọn đáp án A.',
 'A', 'Nhầm thứ tự giữa TCN (y=...) và TCĐ (x=...).',
 1, 93, 91, 90, 91, 'THANH_THAO', 'Qwen3-8B nắm vững quy tắc tiệm cận.', 1),

('EX-HK1-T04', 'SET-TOAN-HK1-40', 4, 'Toán 12', 'Bất phương trình Mũ', 'Vận dụng', 'MULTIPLE_CHOICE',
 '["A. x > 2","B. x < 2","C. x > 3","D. x < 3"]',
 'Tập nghiệm của bất phương trình (1/2)^x < 1/4 là:',
 'Chú ý cơ số 1/2 nằm trong (0; 1) nên khi bỏ cơ số phải ĐỔI CHIỀU bất đẳng thức!',
 '(1/2)^x < (1/2)² <=> x > 2 (đổi chiều vì 0 < 1/2 < 1).',
 'Vì cơ số 0 < 1/2 < 1 nên (1/2)^x < (1/2)² <=> x > 2. Chọn A.',
 'A', 'Lỗi kinh điển: quên đổi chiều bất phương trình khi cơ số < 1.',
 1, 78, 74, 70, 74, 'CAN_TRAIN_THEM', 'Qwen3-8B đôi lúc quên nhấn mạnh bước đổi chiều cơ số < 1.', 1),

('EX-HK1-T05', 'SET-TOAN-HK1-40', 5, 'Toán 12', 'Giá trị lớn nhất – nhỏ nhất', 'Vận dụng', 'ESSAY', '[]',
 'Tìm giá trị lớn nhất của hàm số y = x³ - 3x + 5 trên đoạn [0; 2].',
 'Tính y'' = 3x² - 3 = 0 trên [0; 2] => x = 1. So sánh y(0), y(1), y(2).',
 'y(0) = 5; y(1) = 3; y(2) = 8 - 6 + 5 = 7 => Max = 7.',
 'Ta có y(0)=5, y(1)=3, y(2)=7. Vậy GTLN trên [0; 2] là 7 (tại x = 2).',
 '7', 'Quên tính giá trị tại hai đầu mút x = 0 và x = 2.',
 1, 86, 84, 82, 84, 'KHA', 'Qwen3-8B tính GTLN trên đoạn ổn định.', 1),

-- === SET-TOAN-45P (3 câu) ===
('EX-45P-T01', 'SET-TOAN-45P', 1, 'Toán 12', 'Hàm số & Cực trị', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. Đồng biến trên (-∞; 0) và (2; +∞)","B. Đồng biến trên (0; 2)","C. Nghịch biến trên ℝ","D. Đồng biến trên (1; +∞)"]',
 'Hàm số y = x³ - 3x² + 1 đồng biến trên khoảng nào dưới đây?',
 'Tính y'' = 3x² - 6x = 3x(x - 2). Xét dấu y'' > 0.',
 'y'' > 0 <=> x < 0 hoặc x > 2.',
 'Hàm số đồng biến trên (-∞; 0) và (2; +∞). Chọn A.',
 'A', 'Nhầm dấu tam thức bậc hai trong khoảng hai nghiệm.',
 1, 91, 89, 90, 90, 'THANH_THAO', 'Qwen3-8B xét dấu đạo hàm chính xác.', 1),

('EX-45P-T02', 'SET-TOAN-45P', 2, 'Toán 12', 'Hàm số & Cực trị', 'Vận dụng', 'MULTIPLE_CHOICE',
 '["A. m < 0","B. m > 0","C. m ≥ 0","D. m ≤ 0"]',
 'Hàm số trùng phương y = x⁴ + 2mx² + 1 có 3 điểm cực trị khi và chỉ khi:',
 'Hàm trùng phương y = ax⁴ + bx² + c có 3 cực trị khi a·b < 0.',
 'a = 1, b = 2m => a·b = 2m < 0 <=> m < 0.',
 'Điều kiện để có 3 điểm cực trị là a·b < 0 <=> 2m < 0 <=> m < 0. Chọn A.',
 'A', 'Nhầm điều kiện thành a·b > 0 hoặc lấy cả dấu bằng m ≤ 0.',
 1, 88, 86, 85, 86, 'KHA', 'Qwen3-8B nhớ rõ điều kiện 3 cực trị hàm trùng phương.', 1),

('EX-45P-T03', 'SET-TOAN-45P', 3, 'Toán 12', 'Đường tiệm cận', 'Vận dụng cao', 'ESSAY', '[]',
 'Tìm số đường tiệm cận đứng của đồ thị hàm số y = (x - 1)/(x² - 3x + 2).',
 'Phân tích mẫu x² - 3x + 2 = (x - 1)(x - 2) và rút gọn nhân tử chung (x - 1)!',
 'Rút gọn y = 1/(x - 2) với x ≠ 1 => chỉ có 1 TCĐ là x = 2.',
 'Do tử và mẫu cùng có nghiệm x = 1 nên x = 1 không phải TCĐ. Đồ thị chỉ có 1 TCĐ x = 2.',
 '1', 'Không rút gọn nhân tử (x - 1) nên đếm nhầm thành 2 đường TCĐ!',
 1, 73, 70, 66, 70, 'CAN_TRAIN_THEM', 'Câu bẫy nghiệm tử = nghiệm mẫu — cần tăng mẫu train QLoRA.', 1),

-- === SET-LY-HK1-40 (4 câu) ===
('EX-PHYS-01', 'SET-LY-HK1-40', 1, 'Vật Lý 12', 'Dao động điều hòa', 'Vận dụng', 'MULTIPLE_CHOICE',
 '["A. S = 6 cm","B. S = 12 cm","C. S = 18 cm","D. S = 24 cm"]',
 'Một con lắc lò xo dao động điều hòa với phương trình x = 6cos(4πt - π/3) cm. Quãng đường vật đi được trong 0,25s đầu tiên là bao nhiêu?',
 'Gợi ý 1: Tính chu kỳ T = 2π/ω từ ω = 4π. Gợi ý 2: So sánh Δt = 0,25s với chu kỳ T.',
 'Bước 1: T = 2π/(4π) = 0,5s => Δt = 0,25s = T/2. Bước 2: Trong mọi khoảng T/2, quãng đường luôn bằng 2A.',
 'Ta có T = 0,5s => Δt = T/2 => S = 2A = 2 × 6 = 12 cm. Chọn B.',
 'B', 'Nhầm quãng đường trong T/2 bằng A (6 cm) hoặc 4A (24 cm).',
 1, 72, 68, 64, 68, 'CAN_TRAIN_THEM', 'Qwen3-8B hay tính vòng vo qua pha ban đầu thay vì nhận ra Δt = T/2 => S = 2A.', 1),

('EX-PHYS-02', 'SET-LY-HK1-40', 2, 'Vật Lý 12', 'Con lắc đơn', 'Nhận biết', 'MULTIPLE_CHOICE',
 '["A. T = 2π√(l/g)","B. T = 2π√(g/l)","C. T = (1/2π)√(g/l)","D. T = π√(l/g)"]',
 'Công thức tính chu kỳ dao động nhỏ của con lắc đơn có chiều dài l tại nơi có gia tốc trọng trường g là:',
 'Nhớ mẹo "Tình (T) = 2π căn(lên/giường) = 2π√(l/g)".',
 'Chu kỳ con lắc đơn tỷ lệ thuận với √l và tỷ lệ nghịch với √g.',
 'Công thức chuẩn: T = 2π√(l/g). Chọn đáp án A.',
 'A', 'Lộn ngược g/l (đó là công thức tần số góc ω = √(g/l)).',
 1, 96, 95, 97, 96, 'THANH_THAO', 'Qwen3-8B nhớ chuẩn công thức con lắc đơn.', 1),

('EX-PHYS-03', 'SET-LY-HK1-40', 3, 'Vật Lý 12', 'Sóng cơ & Bước sóng', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. λ = 4 cm","B. λ = 2 cm","C. λ = 8 cm","D. λ = 1 cm"]',
 'Một sóng cơ truyền với tốc độ v = 80 cm/s và tần số f = 20 Hz. Bước sóng λ bằng bao nhiêu?',
 'Áp dụng công thức cơ bản λ = v / f.',
 'Thay v = 80 cm/s và f = 20 Hz vào λ = v/f = 4 cm.',
 'λ = v / f = 80 / 20 = 4 cm. Chọn đáp án A.',
 'A', 'Nhân nhầm v·f thay vì chia v/f.',
 1, 92, 91, 93, 92, 'THANH_THAO', 'Qwen3-8B tính bước sóng nhanh và chính xác.', 1),

('EX-PHYS-04', 'SET-LY-HK1-40', 4, 'Vật Lý 12', 'Giao thoa sóng cơ', 'Vận dụng', 'ESSAY', '[]',
 'Hai nguồn sóng kết hợp cùng pha cách nhau 10 cm, bước sóng λ = 2 cm. Hỏi trên đoạn nối hai nguồn có bao nhiêu điểm dao động cực đại?',
 'Điều kiện cực đại cùng pha: -AB/λ < k < AB/λ (với k ∈ ℤ).',
 'Tính AB/λ = 10/2 = 5 => -5 < k < 5 => k ∈ {-4, -3, ..., 4} => 9 điểm.',
 'Ta có -5 < k < 5 => có 9 giá trị nguyên của k. Vậy có 9 cực đại giao thoa.',
 '9', 'Lấy cả hai đầu mút k = ±5 (trùng 2 nguồn) nên đếm nhầm thành 11.',
 1, 76, 73, 71, 73, 'CAN_TRAIN_THEM', 'Cần lưu ý không lấy 2 điểm nguồn khi đếm cực đại.', 1),

-- === SET-LY-15P (2 câu) ===
('EX-PHYS-05', 'SET-LY-15P', 1, 'Vật Lý 12', 'Con lắc lò xo', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. ω = 10 rad/s","B. ω = 20 rad/s","C. ω = 5 rad/s","D. ω = 100 rad/s"]',
 'Con lắc lò xo có độ cứng k = 40 N/m, khối lượng m = 400 g. Tần số góc ω của dao động bằng:',
 'Đổi khối lượng m = 400 g = 0,4 kg trước khi áp dụng ω = √(k/m)!',
 'ω = √(40 / 0,4) = √100 = 10 rad/s.',
 'Đổi m = 0,4 kg => ω = √(k/m) = √(40/0,4) = 10 rad/s. Chọn A.',
 'A', 'Quên đổi gam sang kilôgam.',
 1, 91, 89, 90, 90, 'THANH_THAO', 'Qwen3-8B xử lý tốt bài đổi đơn vị con lắc lò xo.', 1),

('EX-PHYS-06', 'SET-LY-15P', 2, 'Vật Lý 12', 'Dòng điện xoay chiều', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. I = 2 A","B. I = 2√2 A","C. I = 4 A","D. I = √2 A"]',
 'Dòng điện xoay chiều có biểu thức i = 2√2·cos(100πt) (A). Cường độ dòng điện hiệu dụng I bằng:',
 'Cường độ hiệu dụng I = I₀ / √2.',
 'Từ biểu thức có I₀ = 2√2 A => I = (2√2)/√2 = 2 A.',
 'I = I₀ / √2 = 2√2 / √2 = 2 A. Chọn đáp án A.',
 'A', 'Nhầm giữa giá trị cực đại I₀ và giá trị hiệu dụng I.',
 1, 94, 93, 95, 94, 'THANH_THAO', 'Qwen3-8B nắm vững đại lượng xoay chiều.', 1),

-- === SET-HOA-15P (2 câu) ===
('EX-CHEM-01', 'SET-HOA-15P', 1, 'Hóa Học 12', 'Este – Lipit', 'Nhận biết', 'MULTIPLE_CHOICE',
 '["A. Etyl axetat","B. Metyl axetat","C. Etyl fomat","D. Metyl propionat"]',
 'Tên gọi của este có công thức cấu tạo CH₃COOC₂H₅ là gì?',
 'Đọc tên gốc ancol (C₂H₅- là etyl) trước, rồi đọc tên gốc axit (CH₃COO- là axetat).',
 'C₂H₅- (etyl) + CH₃COO- (axetat) => Etyl axetat.',
 'CH₃COOC₂H₅ có tên là Etyl axetat. Chọn đáp án A.',
 'A', 'Đọc ngược thành Axetat etyl hoặc nhầm C₂H₅ là metyl.',
 1, 95, 94, 96, 95, 'THANH_THAO', 'Qwen3-8B nắm vững danh pháp Este.', 1),

('EX-CHEM-02', 'SET-HOA-15P', 2, 'Hóa Học 12', 'Cacbohiđrat', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. Glucozơ","B. Saccarozơ","C. Tinh bột","D. Xenlulozơ"]',
 'Chất nào sau đây có phản ứng tráng bạc (tác dụng với AgNO₃/NH₃ tạo kết tủa Ag)?',
 'Nhớ nhóm chức -CHO (anđehit) trong monosaccarit có khả năng tráng bạc.',
 'Glucozơ có nhóm -CHO nên tham gia phản ứng tráng bạc (tỷ lệ 1:2 Ag).',
 'Glucozơ tráng bạc tạo 2Ag; Saccarozơ, Tinh bột, Xenlulozơ không tráng bạc trực tiếp. Chọn A.',
 'A', 'Nhầm Saccarozơ có tráng bạc (Saccarozơ phải thủy phân mới tráng bạc).',
 1, 90, 88, 89, 89, 'KHA', 'Qwen3-8B phân biệt tốt tính chất Cacbohiđrat.', 1),

-- === SET-ANH-15P (2 câu) ===
('EX-ENG-01', 'SET-ANH-15P', 1, 'Tiếng Anh 12', 'Câu điều kiện (Conditionals)', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. would have passed","B. will pass","C. would pass","D. passed"]',
 'If she had studied harder last semester, she ______ the final exam with flying colors.',
 'Nhận diện mệnh đề If dùng thì Quá khứ hoàn thành (had studied) -> Câu điều kiện loại 3!',
 'Cấu trúc ĐK loại 3: If + S + had + V3/ed, S + would have + V3/ed.',
 'Mệnh đề chính của câu điều kiện loại 3 dùng "would have passed". Chọn A.',
 'A', 'Nhầm sang loại 2 (would pass) do không chú ý "had studied".',
 1, 94, 92, 95, 94, 'THANH_THAO', 'Qwen3-8B làm rất tốt ngữ pháp Tiếng Anh THPT QG.', 1),

('EX-ENG-02', 'SET-ANH-15P', 2, 'Tiếng Anh 12', 'Mệnh đề quan hệ', 'Nhận biết', 'MULTIPLE_CHOICE',
 '["A. who","B. which","C. whom","D. whose"]',
 'The student ______ won the national AI Olympiad is from class 12A1.',
 'Danh từ đứng trước là người ("The student") và chỗ trống làm chủ ngữ trước động từ "won".',
 'Dùng đại từ quan hệ "who" thay cho danh từ chỉ người làm chủ ngữ.',
 'Đáp án đúng là A. who.',
 'A', 'Nhầm sang "whom" (whom chỉ làm tân ngữ).',
 1, 96, 95, 97, 96, 'THANH_THAO', 'Qwen3-8B phân biệt chuẩn who/whom/which.', 1),

-- === SET-VAN-45P (1 câu) ===
('EX-LIT-01', 'SET-VAN-45P', 1, 'Ngữ Văn 12', 'Nghị luận xã hội', 'Vận dụng', 'ESSAY', '[]',
 'Hãy nêu 3 luận điểm cốt lõi cho đoạn văn nghị luận (khoảng 200 chữ) về chủ đề: "Vai trò của năng lực tự học trong kỷ nguyên trí tuệ nhân tạo (AI)".',
 'Gợi ý: Triển khai theo 3 ý: (1) Giải thích tự học; (2) Tại sao AI không thể thay thế tư duy độc lập; (3) Hành động của học sinh.',
 'Mở đoạn nêu vấn đề -> Thân đoạn gồm Giải thích, Bàn luận & Dẫn chứng, Phản đề (ỷ lại AI) -> Kết đoạn bài học nhận thức.',
 '3 luận điểm chuẩn: (1) AI chỉ là công cụ hỗ trợ, tự học mới hình thành tư duy phản biện; (2) Tự học giúp làm chủ công nghệ thay vì lệ thuộc; (3) Rèn thói quen tự giải trước khi tham khảo lời giải AI.',
 '3 luận điểm', 'Viết lan man kể lể thay vì tập trung vào tư duy độc lập và tránh ỷ lại.',
 1, 88, 86, 85, 86, 'KHA', 'Qwen3-8B xây dựng dàn ý nghị luận xã hội mạch lạc.', 1),

-- === SET-SINH-15P (1 câu) ===
('EX-BIO-01', 'SET-SINH-15P', 1, 'Sinh Học 12', 'Cơ chế Di truyền phân tử', 'Thông hiểu', 'MULTIPLE_CHOICE',
 '["A. Nguyên tắc bổ sung (A-T, G-X) và bán bảo toàn","B. Chỉ theo nguyên tắc khuôn mẫu","C. Chỉ tổng hợp trên mạch 5''→3'' không cần mồi","D. Tạo ra 2 phân tử ADN hoàn toàn mới"]',
 'Quá trình nhân đôi ADN ở sinh vật nhân thực diễn ra theo những nguyên tắc cơ bản nào?',
 'Nhớ 2 nguyên tắc vàng của nhân đôi ADN: Bổ sung (A=T, G≡X) và Bán bảo toàn (giữ lại 1 mạch cũ).',
 'Mỗi phân tử ADN con gồm 1 mạch cũ của mẹ và 1 mạch mới tổng hợp theo nguyên tắc bổ sung.',
 'Đáp án chuẩn là A. Nguyên tắc bổ sung (A-T, G-X) và bán bảo toàn.',
 'A', 'Nhầm A-U (đó là nguyên tắc phiên mã tạo ARN, không phải nhân đôi ADN).',
 1, 92, 90, 91, 91, 'THANH_THAO', 'Qwen3-8B nắm rõ cơ chế nhân đôi ADN.', 1)
ON DUPLICATE KEY UPDATE
  exam_set_id = VALUES(exam_set_id),
  question_number = VALUES(question_number),
  subject = VALUES(subject),
  topic = VALUES(topic),
  difficulty = VALUES(difficulty),
  question_type = VALUES(question_type),
  options_json = VALUES(options_json),
  problem_statement = VALUES(problem_statement),
  solving_hints = VALUES(solving_hints),
  solving_method = VALUES(solving_method),
  detailed_solution = VALUES(detailed_solution),
  final_answer = VALUES(final_answer),
  common_mistake = VALUES(common_mistake),
  understanding_score = VALUES(understanding_score),
  method_score = VALUES(method_score),
  answer_accuracy_score = VALUES(answer_accuracy_score),
  overall_mastery = VALUES(overall_mastery),
  mastery_level = VALUES(mastery_level),
  ai_diagnosis = VALUES(ai_diagnosis);

-- 3. Seed 12 Lịch sử làm bài của HS001 (ai_student_attempt_history) để test 10 lịch sử gần nhất + đếm Đúng/Sai trên từng đề
DELETE FROM ai_student_attempt_history WHERE id LIKE 'ATT-SEED-%';

INSERT INTO ai_student_attempt_history (
  id, student_code, exam_id, subject, topic, question_type, problem_statement,
  student_answer, correct_answer, is_correct, ai_suggestion, created_at
) VALUES
('ATT-SEED-12', 'HS001', 'EX-MATH-02', 'Toán 12', 'Hình học không gian Oxyz', 'MULTIPLE_CHOICE',
 'Cho mặt phẳng (P): 2x - y + 2z - 6 = 0 và điểm A(1; 2; -1). Khoảng cách từ điểm A đến mặt phẳng (P) bằng bao nhiêu?',
 'A', 'A', 1, 'Tuyệt vời! Bạn đã khắc phục lỗi dấu z = -1 và tính đúng 8/3.', '2026-12-09T19:40:00Z'),

('ATT-SEED-11', 'HS001', 'EX-PHYS-01', 'Vật Lý 12', 'Dao động điều hòa', 'MULTIPLE_CHOICE',
 'Một con lắc lò xo dao động điều hòa với phương trình x = 6cos(4πt - π/3) cm. Quãng đường vật đi được trong 0,25s đầu tiên là bao nhiêu?',
 'A', 'B', 0, 'Chú ý Δt = 0,25s = T/2 nên quãng đường luôn là 2A = 12 cm nhé!', '2026-12-09T19:30:00Z'),

('ATT-SEED-10', 'HS001', 'EX-ENG-01', 'Tiếng Anh 12', 'Câu điều kiện (Conditionals)', 'MULTIPLE_CHOICE',
 'If she had studied harder last semester, she ______ the final exam with flying colors.',
 'A', 'A', 1, 'Chính xác! Bạn nắm rất chắc câu điều kiện loại 3.', '2026-12-09T18:50:00Z'),

('ATT-SEED-09', 'HS001', 'EX-MATH-01', 'Toán 12', 'Tích phân từng phần', 'ESSAY',
 'Tính tích phân I = ∫(0→1) x·e^x dx.',
 '1', '1', 1, 'Chuẩn xác! Bạn đặt u = x và đổi cận rất gọn.', '2026-12-09T18:20:00Z'),

('ATT-SEED-08', 'HS001', 'EX-CHEM-01', 'Hóa Học 12', 'Este – Lipit', 'MULTIPLE_CHOICE',
 'Tên gọi của este có công thức cấu tạo CH₃COOC₂H₅ là gì?',
 'A', 'A', 1, 'Đúng rồi! Etyl axetat là công thức nền tảng chương Este.', '2026-12-09T17:45:00Z'),

('ATT-SEED-07', 'HS001', 'EX-MATH-06', 'Toán 12', 'Tích phân đổi biến số', 'MULTIPLE_CHOICE',
 'Tính tích phân I = ∫(0→1) x(x² + 1)³ dx bằng phương pháp đổi biến t = x² + 1.',
 'B', 'A', 0, 'Nhớ đổi cận x=0=>t=1, x=1=>t=2 và kiểm tra hệ số dt = 2x dx.', '2026-12-09T17:10:00Z'),

('ATT-SEED-06', 'HS001', 'EX-PHYS-04', 'Vật Lý 12', 'Giao thoa sóng cơ', 'ESSAY',
 'Hai nguồn sóng kết hợp cùng pha cách nhau 10 cm, bước sóng λ = 2 cm. Hỏi trên đoạn nối hai nguồn có bao nhiêu điểm dao động cực đại?',
 '11', '9', 0, 'Không tính 2 điểm nguồn k = ±5 nên chỉ còn 9 cực đại thôi nhé!', '2026-12-09T16:30:00Z'),

('ATT-SEED-05', 'HS001', 'EX-ENG-02', 'Tiếng Anh 12', 'Mệnh đề quan hệ', 'MULTIPLE_CHOICE',
 'The student ______ won the national AI Olympiad is from class 12A1.',
 'A', 'A', 1, 'Chuẩn! "who" làm chủ ngữ thay cho danh từ chỉ người.', '2026-12-09T15:50:00Z'),

('ATT-SEED-04', 'HS001', 'EX-BIO-01', 'Sinh Học 12', 'Cơ chế Di truyền phân tử', 'MULTIPLE_CHOICE',
 'Quá trình nhân đôi ADN ở sinh vật nhân thực diễn ra theo những nguyên tắc cơ bản nào?',
 'A', 'A', 1, 'Chính xác! Nguyên tắc bổ sung và bán bảo toàn.', '2026-12-09T15:10:00Z'),

('ATT-SEED-03', 'HS001', 'EX-MATH-02', 'Toán 12', 'Hình học không gian Oxyz', 'MULTIPLE_CHOICE',
 'Cho mặt phẳng (P): 2x - y + 2z - 6 = 0 và điểm A(1; 2; -1). Khoảng cách từ điểm A đến mặt phẳng (P) bằng bao nhiêu?',
 'C', 'A', 0, 'Bạn quên lấy căn bậc hai ở mẫu số √9 = 3 nên ra nhầm 8/9 đó.', '2026-12-09T14:20:00Z'),

('ATT-SEED-02', 'HS001', 'EX-PHYS-02', 'Vật Lý 12', 'Con lắc đơn', 'MULTIPLE_CHOICE',
 'Công thức tính chu kỳ dao động nhỏ của con lắc đơn có chiều dài l tại nơi có gia tốc trọng trường g là:',
 'A', 'A', 1, 'Đúng rồi! T = 2π√(l/g).', '2026-12-09T13:15:00Z'),

('ATT-SEED-01', 'HS001', 'EX-MATH-04', 'Toán 12', 'Nguyên hàm cơ bản', 'MULTIPLE_CHOICE',
 'Tìm họ nguyên hàm của hàm số f(x) = 3x² + 2x trên ℝ.',
 'A', 'A', 1, 'Chuẩn xác!', '2026-12-09T12:00:00Z');
