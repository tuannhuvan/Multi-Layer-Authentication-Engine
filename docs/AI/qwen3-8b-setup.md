# Hướng dẫn cấu hình & chạy AI Local Qwen3-8B cho AuthShield-LMS

## 1. Cấu hình trong Spring Boot (`application.properties`)
Hệ thống đã cấu hình sẵn kết nối Local LLM **Qwen3-8B** tại `src/main/resources/application.properties`:
```properties
ai.qwen.provider=ollama
ai.qwen.endpoint=http://localhost:11434/api/chat
ai.qwen.model=qwen3:8b
ai.qwen.base-model-id=Qwen/Qwen3-8B
ai.qwen.embedding-model=BAAI/bge-m3
ai.qwen.vision-ocr-model=Qwen2-VL-7B-Instruct
ai.qwen.lora-rank=16
ai.qwen.lora-alpha=32
ai.qwen.lora-epochs=3
```

## 2. Chạy Qwen3-8B thực tế trên máy cục bộ bằng Ollama
```powershell
# Cài đặt Ollama từ https://ollama.com rồi tải model Qwen3-8B:
ollama pull qwen3:8b
ollama serve
```
Ngay khi Ollama chạy ở cổng `11434`, Spring Boot (`AiTrainingService`) sẽ tự động gọi trực tiếp `qwen3:8b` và hiển thị nhãn **`🟢 Ollama Live (qwen3:8b)`** trong Gia sư AI (`SCR-STU-07`) và `AI Copilot Drawer`. Nếu chưa bật Ollama, hệ thống tự động chuyển sang chế độ fallback tất định để không gián đoạn giao diện.

## 3. Quy trình Huấn luyện & Phê duyệt Kép (`SoD-04`)
1. Đăng nhập **Admin (`admin_root`)** → mở menu **`Train AI Qwen3-8B & PII` (`SCR-ADM-07`)**:
   - Đóng gói Dataset & kiểm chứng ẩn danh PII theo Nghị định 13/2023/NĐ-CP.
   - Bấm **Khởi chạy Huấn luyện Qwen3-8B (Unsloth QLoRA 4-bit)** (Admin đóng vai trò **Maker**).
2. Nếu Admin tự bấm **Ký S3 Kích hoạt**, hệ thống sẽ chặn **HTTP 403 `SOD_04_SELF_ACTIVATION_BLOCKED`**.
3. Đăng xuất → đăng nhập **Ban Giám hiệu (`hieu_truong_01`)** → nâng cấp **ACR=S3** → mở **`SCR-ADM-07`** → bấm **Ký S3 Kích hoạt** để duyệt Model lên `ACTIVE_PRODUCTION`.
