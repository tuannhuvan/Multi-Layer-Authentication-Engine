# Kiểm chứng chữ ký thực qua HTTP trên fixture riêng

Chỉ dùng worktree `Multi-Layer-Authentication-Engine`, backend `http://127.0.0.1:18096`, cookie prefix `AUTHSHIELD_SM`, DB clone riêng cổng 13326. Script từ chối URL API tuyệt đối và không theo redirect. Không dùng các bản 18081/18086, MySQL 3306/13306/13316 hoặc sửa runtime đã có.

## Chạy sau khi root báo server sẵn sàng

```powershell
python tools/signing-mobile/live_signed_acceptance.py --output reports/signing-mobile/signed-acceptance-<run>.json --backend-artifact-sha256 <SHA256-da-kiem-tra-cua-private-JAR>
```

Khi đã dành đủ RAM cho model, thêm `--check-qwen` để kiểm kết nối AI thật bằng chính student fixture đã đăng nhập. Script gửi duy nhất câu toán cố định `Tính 2 + 2; trả lời ngắn gọn bằng tiếng Việt.`, kiểm model `qwen3:0.6b`, reply không rỗng và cặp audit mới `AI_CHAT_REQUEST`/`AI_CHAT_COMPLETE` đúng actor/target. Không đăng nhập thêm, không gửi dữ liệu học sinh, password hoặc TOTP cho AI. Evidence lưu actual reply của câu toán và audit metadata; không ghi nội dung chat vào DB.

Trước yêu cầu AI, script đọc RAM vật lý và commit khả dụng. Chỉ gửi khi còn tối thiểu 800 MiB RAM vật lý và 2 GiB commit. Nếu chưa đủ, chờ 20 giây mỗi lượt, tối đa mười phút; không đủ sau hạn sẽ ghi thất bại và logout. Phải điều phối với build Android/Flutter và emulator; không dừng hoặc thay đổi process khác để giải phóng bộ nhớ. Khi bật flag, acceptance phải có thêm nhóm kiểm tra AI, tổng mười một nhóm.

Cần certificate PKCS12 tự ký phát triển đã được người dùng chấp thuận và cấu hình thật ở backend. Script không tạo, đọc hoặc xuất private key; không tự cấu hình provider. OpenSSL dùng binary đã cài tại `D:\xampp\apache\bin\openssl.exe`, chỉ chạy thao tác xác minh public artifact, không sửa cấu hình hoặc dịch vụ XAMPP.

Mỗi lần chạy phải dùng output mới; giữ lại evidence thất bại trước đó. Các năm học, học kỳ, lớp, môn, phân công, bảng điểm, phúc khảo và timetable đều là fixture V3 mới, có namespace ngẫu nhiên. Học sinh và các tài khoản Maker/Checker/Learner đều được tạo mới với prefix fixture và mật khẩu cố định staging. Điểm V2 cũ chỉ được đọc/đối chiếu. Probe legacy dùng khóa fixture mới không có trong grades V1, không gửi yêu cầu ghi tới khóa của dòng được bảo vệ; không cập nhật điểm cũ, seed grade sheet hoặc record cũ. Các session do script mở được logout trong finally.

## Các bước và điều kiện PASS

1. Xác minh provider đã cấu hình, assurance DEVELOPMENT_SELF_SIGNED, không tuyên bố giá trị pháp lý; kiểm cookie admin/user riêng và login alias trả danh tính chuẩn.
2. Xác minh legacy V2 grade write bị chặn và dữ liệu đọc trước/sau giống nhau.
3. Tạo fixture V3 hoàn toàn mới, kiểm ngày DATE đúng ISO và roster hai học sinh.
4. Tạo challenge stale và challenge hết hạn; đổi một dòng điểm fixture. Confirm stale với mật khẩu/TOTP thật phải bị chặn; tài liệu không được công bố. Tài khoản khác không được confirm challenge của Maker.
5. Ký khóa bảng điểm thật. Student chỉ thấy dòng của mình và không được đọc toàn bộ tài liệu lớp. Ghi sau khóa và replay confirm phải bị chặn.
6. Maker không tự duyệt được phúc khảo dù kiêm BOARD. BOARD khác Maker ký duyệt thật; chỉ Maker và đúng học sinh được sửa trong cửa sổ 24 giờ. Sau sửa, bảng vẫn UNLOCKED, chữ ký hiện hành bị gỡ, student chưa nhận điểm chưa ký.
7. Maker ký khóa lại. Chữ ký mới phải khác chữ ký trước; lịch sử chữ ký vẫn verify được. Metadata cửa sổ được xóa khi khóa lại.
8. Ký duyệt timetable thật, kiểm collision, trạng thái APPROVED và cấm sửa lịch đã ký.
9. Chờ challenge ban đầu hết hạn tự nhiên 120 giây rồi confirm phải trả 410; không sửa DB, clock hoặc counter MFA để làm test nhanh.
10. Xuất đúng bốn tài liệu, chữ ký, certificate công khai và record. Với mỗi artifact: hash tài liệu/fingerprint khớp, backend verify true, OpenSSL SHA256withRSA verify độc lập thành công; thêm whitespace vào tài liệu phải bị từ chối.

Script tôn trọng TOTP 60 giây dùng một lần, chờ period mới thay vì reset MFA. Vì login và stale-confirm đều tiêu thụ mã thật, một lượt thường mất vài phút. Progress không in mật khẩu, TOTP, cookie hoặc private key.

Evidence public gồm `document.json` nguyên byte UTF-8 đã ký, `signature.bin`, `certificate.der`, `public-key.pem`, `record.json`, `verification.json`. Không pretty-print hoặc thêm newline vào tài liệu đã ký. Verification của chứng thư phát triển tự ký không phải chứng nhận CA/pháp lý, USB token, HSM hoặc dấu thời gian đủ điều kiện. SHA backend do operator truyền phải được đối chiếu riêng với process/release path; HTTP health không tự chứng minh hash executable.

`test_signed_acceptance.py` chỉ kiểm các helper và không thay cho lượt chạy thật. Chỉ báo PASS toàn acceptance khi đủ bốn artifact và tất cả bước HTTP/xác minh thực tế thành công.
