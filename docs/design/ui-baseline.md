# UI Baseline & Đặc Tả 28 Màn Hình Web Portal (`UI-002` — §12.1)

- **UI Baseline ID**: `UI-002`
- **Tài liệu nguồn**: [TÀI LIỆU THIẾT KẾ GIAO DIỆN WEB CHI TIẾT & KIẾN TRÚC THÔNG TIN (28 Màn hình)](https://docs.google.com/document/d/19c2eGeG20XEbDMoAwFJjQGXw2pgdQf5Ci-bvLX_S-as/edit?tab=t.0#heading=h.pr0w3mby38za)
- **Viewports kiểm chứng bắt buộc**: `1440px` (Desktop), `768px` (Tablet), `390px` (Mobile)

## 1. Kiến trúc Khung Giao diện Chung (`Global App Shell`)
1. **Thanh Header Trên cùng (`Top Bar` — 4 Component Bảo mật Đặc trưng)**:
   - `Global Academic Context Selector`: Chọn `Năm học: 2026 - 2027` | `Học kỳ I (Đang mở sổ — Khóa sổ sau 14 ngày)`.
   - `Workspace Switcher (UC-04)`: Chỉ hiển thị cho **Người kiêm nhiệm** (`>= 2 roles`). Đổi tông màu Header: **🟣 Góc Quản Lý (`BOARD` - Xanh Navy/Tím)** ↔ **🟢 Góc Giảng Dạy (`TEACHER` - Xanh Ngọc)**.
   - `ACR Security Level Badge`: `⚪ ACR: S1` | `🔵 ACR: S2` | `🟡 ACR: S3 (Ký số HSM/FIDO2 Active - Đếm ngược)`.
   - `Global Step-Up S2/S3 Modal (UC-02)`: Hỗ trợ cả chế độ `Step-Up S2 (TOTP/SMS)` và `Step-Up S3 (Payload SHA-256 Digest + Soft-HSM PIN / FIDO2 Token)`.
2. **Thanh Điều hướng Bên trái (`Dynamic Left Sidebar`)**: Tự động nạp các trang thuộc Phân khu hiện tại (`Z0: 4 trang AUTH`, `Z1: 6 trang ADMIN`, `Z2: 6 trang BOARD`, `Z3: 6 trang TEACHER`, `Z4: 6 trang STUDENT` — Tổng cộng **28 màn hình**).

## 2. Bảng trạng thái tối thiểu cho mọi màn hình (§12.1)
| Trạng thái | Yêu cầu bắt buộc |
| :--- | :--- |
| **Đang tải (Loading)** | Hiển thị Skeleton cố định kích thước, không nhảy bố cục (CLS = 0) |
| **Rỗng (Empty)** | Thông điệp rõ ràng + nút/hành động tiếp theo |
| **Lỗi (Error)** | Thông điệp dễ hiểu, hiển thị mã tra cứu (`traceId`), có nút Thử lại |
| **Hết phiên (Session Expired / Step-Up)** | Giữ nguyên dữ liệu đang nhập trên form, mở modal xác thực lại/nâng cấp S2/S3 rồi quay về đúng chỗ |
| **Thiếu quyền (Forbidden)** | Ẩn/khóa thao tác theo role & workspace (`SoD-01`, `SoD-02`, `Anti-IDOR`); thông báo `403` rõ ràng |
| **Validation** | Báo lỗi theo từng trường (inline), không xóa mất dữ liệu người dùng đã nhập |
