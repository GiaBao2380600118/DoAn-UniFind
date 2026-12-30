# BÁO CÁO TIẾN ĐỘ TUẦN 10 – ĐỒ ÁN CHUYÊN NGÀNH CÔNG NGHỆ PHẦN MỀM
> **Tên đề tài:** Website UniFind – Hệ Thống Tìm Kiếm Và Quản Lý Đồ Vật Thất Lạc Trong Trường Học  
> **Sinh viên thực hiện:** Chu Nguyễn Gia Bảo – **MSSV:** `2380600118` – **Lớp:** `23DTHA3`  
> **Giảng viên hướng dẫn:** ThS. Võ Minh Quân  
> **Thời gian:** Tuần 10 (20/12/2026 – 30/12/2026)  

---

## 1. Mục tiêu của Tuần 10
- Kiểm thử toàn diện các chức năng nghiệp vụ, phân quyền và bảo mật trên cả Backend và Frontend.
- Tối ưu giao diện theo chuẩn cổng thông tin đại học (font **Times New Roman**, dễ sử dụng, tự nhiên).
- Hoàn thiện tích hợp **Gemini API (`gemini-3.5-flash-lite`)** cho Trợ lý tìm đồ và **Vision AI** tự động phân tích khi tải ảnh lên.
- Hoàn thiện bộ hồ sơ tài liệu đồ án chuẩn HUTECH và đồng bộ toàn bộ mã nguồn lên GitHub.

---

## 2. Các công việc đã thực hiện trong Tuần 10

| STT | Hạng mục công việc | Chi tiết thực hiện | Kết quả |
| :---: | :--- | :--- | :---: |
| **1** | **Kiểm thử hệ thống (13 Test Cases)** | Kiểm thử đăng ký/đăng nhập JWT, đăng tin `Lost`/`Found`, bảo mật `PrivateDescription`, gửi & duyệt `Claim`, lập biên bản bàn giao và Trigger đóng bài tự động. | **PASS 100%** |
| **2** | **Tối ưu giao diện & Trải nghiệm người dùng** | Chuẩn hóa font **Times New Roman**, phân tách rõ form `Lost`/`Found` (ẩn `PrivateDescription` trên tin `Lost`), hoàn thiện **ChatBox 11** riêng tư 1-1 dạng bong bóng bên phải màn hình kèm thông báo Realtime. | **Hoàn thành** |
| **3** | **Tích hợp Gemini AI & Vision AI** | Kết nối trực tiếp **Gemini API (`gemini-3.5-flash-lite`)** cho Trợ lý tìm đồ (hỗ trợ hỏi đáp & liệt kê danh sách đồ vật kèm `% Match`); tự động chạy Vision AI + AI Phân tích thuộc tính ngay khi upload ảnh. | **Hoàn thành** |
| **4** | **Hoàn thiện Tài liệu & Báo cáo HUTECH** | Soạn thảo khung báo cáo chuẩn HUTECH (`docs/BaoCao_DoAn_UniFind_HUTECH.md`), bộ sơ đồ UML & ERD (`docs/UML_Diagrams.md`), kịch bản Demo 7–10 phút (`docs/Demo_Script.md`). | **Hoàn thành** |
| **5** | **Đồng bộ mã nguồn lên GitHub** | Kiểm tra build không lỗi (`UniFind.API` & `unifind-frontend`), cấu hình `.gitignore` bảo vệ API Key và push toàn bộ lên `https://github.com/GiaBao2380600118/DoAn-UniFind`. | **Hoàn thành** |

---

## 3. Kết luận Tuần 10
- Toàn bộ đồ án đã hoàn thiện **100%**, các dịch vụ Backend (`http://localhost:5031`), Frontend (`http://localhost:3000`) và CSDL SQL Server (`UniFindDB`) hoạt động ổn định, sẵn sàng cho buổi bảo vệ đồ án trước hội đồng.
