# BÁO CÁO TIẾN ĐỘ THỰC HIỆN ĐỒ ÁN TUẦN (UNIFIND)
> **Đề tài:** UniFind – Hệ thống Tìm kiếm và Quản lý Đồ Thất lạc trong Trường Đại học  
> **Sinh viên thực hiện:** Chu Nguyễn Gia Bảo  
> **Kho lưu trữ GitHub:** https://github.com/GiaBao2380600118/DoAn-UniFind  

---

## 1. Tóm tắt các hạng mục đã hoàn thành trong tuần

### A. Nâng cấp Cơ sở dữ liệu SQL Server (Enterprise Edition)
- Chuẩn hóa toàn bộ script [database/UniFind_Database.sql](file:///e:/ĐACN_ChuNguyenGiaBao/database/UniFind_Database.sql) lên **14 bảng quan hệ** (bổ sung `ItemMatches` và `ClaimProofImages`).
- Sửa toàn bộ dữ liệu mẫu (`Seed Data`) khớp chính xác `UserID`, dọn sạch các bản ghi trùng lặp/lỗi phông chữ tiếng Việt.
- Bổ sung đầy đủ `CHECK CONSTRAINT` phân hóa logic giữa tin **Báo mất (`Lost`)** và **Nhặt được (`Found`)**, cùng `Filtered Unique Index` chống spam Claim/Report.
- Xây dựng **2 Triggers tự động** (`TRG_Items_StatusAudit`, `TRG_Handover_Complete`), **Stored Procedure** (`sp_AutoMatchItems`) và **2 Views thống kê** (`vw_ItemDetails`, `vw_SystemDashboardStats`).
- Hỗ trợ kết nối và thực thi trực tiếp trên SQL Server (`.\SQLEXPRESS` / `SQLEXPRESS01`) qua SSMS và VS Code.

### B. Tích hợp Trí tuệ Nhân tạo (AI & Vision AI)
- **Vision AI (`POST /api/items/analyze-image`):** Quét màu sắc chủ đạo từ ảnh tải lên (HTML5 Canvas), tự động nhận diện loại đồ vật và điền sẵn Tiêu đề, Mô tả, Danh mục.
- **AI Phân tích thuộc tính (`POST /api/items/analyze`):** Trích xuất danh mục, màu sắc, thương hiệu, chất liệu, từ khóa và đưa ra cảnh báo bảo mật riêng cho tin `Found`.
- **AI Smart Match (`GET /api/items/{id}/matches`):** So sánh khớp giữa đồ mất và đồ nhặt được theo danh mục, địa điểm, từ khóa và chiều thời gian hợp lý (`FoundDate >= LostDate`).
- **ChatBox AI Match (`POST /api/items/ai-chat`):** Trợ lý AI nổi ở góc phải màn hình, trả lời hỏi đáp (FAQ) và tìm đồ kèm tỷ lệ **`% Match`** + thông tin liên hệ.

### C. Tính năng Realtime (SignalR Core) & Tự động hóa
- **Thông báo Realtime 0 độ trễ (`UniFindHub`):** Đẩy sự kiện `ReceiveNotification` kèm **Popup Toast** ở góc trên bên phải khi có Claim mới, đồ khớp mới hoặc tin nhắn mới.
- **ChatBox 11 (Nhắn tin 1-1 riêng tư):** Tách biệt hoàn toàn đoạn hội thoại theo từng tài khoản (`{itemId}_{participantId}`), hiển thị thanh *"Đang nhắn tin với..."*, đặt gọn gàng dạng bong bóng bên phải màn hình kèm nút Phóng to / Thu nhỏ.
- **Gửi Email thông báo tự động (`EmailService` - SMTP):** Tự động gửi Email khi phát hiện đồ khớp (`MatchSuggestion`) hoặc khi yêu cầu nhận đồ được duyệt (`ClaimApproved`).

### D. Hoàn thiện Giao diện (UI/UX) & Nghiệp vụ Quản trị
- Chuyển đổi toàn bộ font chữ sang **Times New Roman** chuẩn hành chính Việt Nam.
- Phân tách rõ giao diện và quy tắc giữa Form **Báo mất đồ (`Lost`)** và **Nhặt được đồ (`Found`)** (ẩn `PrivateDescription` trên tin `Lost`, bắt buộc trên tin `Found`).
- Bổ sung **Bản đồ Khuôn viên Trường tương tác** trên Trang chủ, **Mã QR tra cứu nhanh** trên trang chi tiết, nút **Xác nhận / Từ chối** trực tiếp, **Báo cáo vi phạm**, **Bảng vàng Người Tốt Việc Tốt**, **In Biên bản bàn giao A4** và **Xuất báo cáo Excel (CSV)**.
- Hoàn thiện trang **Đăng ký sinh viên (`/register`)**, cập nhật tài khoản Giảng viên **Thầy Võ Minh Quân**, gắn **Hotline `0905377495`** ở Footer và soạn **Kịch bản Demo 7–10 phút** (`docs/Demo_Script.md`).

---

## 2. Kết quả kiểm tra & Đồng bộ
- **Backend (`UniFind.API`):** Biên dịch `0 Warning, 0 Error`, chạy ổn định tại `http://localhost:5031`.
- **Frontend (`unifind-frontend`):** Build Vite thành công, chạy ổn định tại `http://localhost:3000`.
- **GitHub:** Đã commit và push liên tục toàn bộ thay đổi lên nhánh `main`.
