# KỊCH BẢN DEMO & THUYẾT TRÌNH BẢO VỆ ĐỒ ÁN UNIFIND (7–10 PHÚT)

## 1. Mở đầu (1 phút)
- **Vấn đề thực tế:** Sinh viên mất đồ thường đăng rải rác trên các nhóm Facebook/Zalo, khó tìm lại và dễ bị nhận nhầm.
- **Giải pháp UniFind:** Nền tảng tập trung tích hợp **AI Phân tích thuộc tính**, **AI Smart Match**, **Bảo mật đặc điểm riêng tư (Private Description)**, **Mã QR bàn giao** và **Quản trị/Thống kê**.

## 2. Demo Phân hệ Sinh viên (3 phút)
1. Vào `http://localhost:3000/login` ➔ Bấm nút **Sinh viên (Chu Nguyễn Gia Bảo)**.
2. Vào **Đăng tin mới (`/create`)**:
   - Nhập tiêu đề & mô tả (ví dụ: *"Rơi ví da nam màu nâu ở Thư viện"*).
   - Bấm **"AI Phân tích thuộc tính"** ➔ Hệ thống tự động trích xuất danh mục, màu sắc, chất liệu, từ khóa.
   - Nhập **Đặc điểm nhận dạng riêng tư (Private Description)** (ví dụ: *"Bên trong có 250k và thẻ ATM đuôi 4821"*).
3. Mở trang **Chi tiết đồ vật (`/items/:id`)**:
   - Chỉ ra phần **Mã QR Tra cứu & Bàn giao nhanh**.
   - Chỉ ra phần **AI Smart Match** tự động gợi ý các bài đăng nhặt được tương đồng kèm `% Khớp`.

## 3. Demo Xác minh & Bàn giao (3 phút)
1. Đăng xuất ➔ Đăng nhập nhanh bằng tài khoản **Giảng viên (Thầy Võ Minh Quân)** hoặc **Sinh viên khác** để gửi yêu cầu nhận lại đồ (**Claim**).
2. Đăng nhập lại bằng tài khoản **Quản trị viên (Admin)** hoặc chủ bài đăng:
   - Vào **Cổng Quản trị (`/admin`)** hoặc trực tiếp trên bài đăng:
   - Bấm **Xác nhận (Chấp thuận)** yêu cầu nhận đồ.
   - Tại `/admin`, bấm **Lập biên bản bàn giao đồ** ➔ Trạng thái đồ chuyển sang **Đã trao trả thành công**.

## 4. Demo Thống kê & Xuất báo cáo (1 phút)
- Tại `/admin` tab **Thống kê tổng quan**:
  - Trình bày các chỉ số: Tổng bài đăng, Tỷ lệ tìm lại thành công (%), Top danh mục & Top khu vực hay rơi đồ.
  - Bấm **Xuất báo cáo Excel (CSV)** để tải file báo cáo về máy.
