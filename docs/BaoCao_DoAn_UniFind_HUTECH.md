# BÁO CÁO ĐỒ ÁN CHUYÊN NGÀNH CÔNG NGHỆ PHẦN MỀM
*(Biên soạn theo đúng chuẩn trình bày Khoa Công nghệ Thông tin – Trường Đại học Công nghệ TP.HCM)*

---

## TRANG PHỤ BÌA (MẪU)

> **TRƯỜNG ĐẠI HỌC CÔNG NGHỆ TP.HCM**  
> **KHOA CÔNG NGHỆ THÔNG TIN**  
>
> **ĐỒ ÁN CHUYÊN NGÀNH**  
> **WEBSITE UNIFIND – HỆ THỐNG TÌM KIẾM VÀ QUẢN LÝ ĐỒ VẬT THẤT LẠC TRONG TRƯỜNG HỌC**  
>
> **Ngành:** Công nghệ thông tin  
> **Chuyên ngành:** Công nghệ phần mềm  
> **Giảng viên hướng dẫn:** ThS. Võ Minh Quân  
> **Sinh viên thực hiện:** Chu Nguyễn Gia Bảo – **MSSV:** 2380600118 – **Lớp:** 23DTHA3  
>
> *TP. Hồ Chí Minh, tháng 12 năm 2026*

---

## LỜI CAM ĐOAN

Tôi xin cam đoan đây là công trình nghiên cứu và thực hiện của riêng tôi dưới sự hướng dẫn của **ThS. Võ Minh Quân**. Các số liệu, mã nguồn chương trình và kết quả thực nghiệm trình bày trong đồ án là trung thực, chưa từng được công bố trong bất kỳ công trình nào khác. Mọi tài liệu tham khảo đều được trích dẫn đầy đủ theo đúng quy định.

---

## MỤC LỤC (CHUẨN HUTECH)

- **Trang phụ bìa**
- **Lời cam đoan**
- **Mục lục**
- **Danh mục các ký hiệu, các chữ viết tắt**
- **Danh mục các bảng**
- **Danh mục các hình vẽ, đồ thị**
- **Chương 1. TỔNG QUAN**
  - 1.1 Giới thiệu đề tài
    - 1.1.1 Thực trạng quản lý đồ thất lạc tại trường đại học
    - 1.1.2 Các hệ thống liên quan và hạn chế hiện tại
  - 1.2 Nhiệm vụ đồ án
    - 1.2.1 Tính cấp thiết và lý do hình thành đề tài
    - 1.2.2 Mục tiêu, đối tượng và phạm vi nghiên cứu
  - 1.3 Cấu trúc đồ án
- **Chương 2. CƠ SỞ LÝ THUYẾT**
  - 2.1 Kiến trúc phần mềm và công nghệ phát triển Web
    - 2.1.1 Kiến trúc phân tầng (3-Tier / Clean Layered Architecture)
    - 2.1.2 Công nghệ Backend ASP.NET Core 8 Web API và Entity Framework Core
    - 2.1.3 Công nghệ Frontend ReactJS, TypeScript và Tailwind CSS
    - 2.1.4 Hệ quản trị cơ sở dữ liệu Microsoft SQL Server
  - 2.2 Bảo mật, giao thức thời gian thực và tự động hóa
    - 2.2.1 Xác thực và phân quyền với JWT và BCrypt
    - 2.2.2 Giao tiếp thời gian thực với SignalR Core
    - 2.2.3 Giao thức gửi thư điện tử tự động SMTP
  - 2.3 Trí tuệ nhân tạo và thuật toán đối chiếu dữ liệu
    - 2.3.1 Mô hình ngôn ngữ lớn (Gemini API) trong hỗ trợ tìm kiếm
    - 2.3.2 Trích xuất màu sắc chủ đạo và phân tích thuộc tính đồ vật
- **Chương 3. KẾT QUẢ THỰC NGHIỆM**
  - 3.1 Phân tích và thiết kế hệ thống theo mô hình UML
    - 3.1.1 Sơ đồ Use Case tổng quát và đặc tả tác nhân
    - 3.1.2 Sơ đồ hoạt động (Activity Diagram) quy trình bàn giao tài sản
    - 3.1.3 Sơ đồ tuần tự (Sequence Diagram) và sơ đồ lớp (Class Diagram)
  - 3.2 Thiết kế cơ sở dữ liệu quan hệ
    - 3.2.1 Mô hình thực thể kết hợp (ERD) và 14 bảng dữ liệu
    - 3.2.2 Ràng buộc toàn vẹn, Triggers, Stored Procedure và Views
  - 3.3 Cài đặt giao diện và các chức năng chính
    - 3.3.1 Phân hệ Người dùng (Trang chủ, Bản đồ khuôn viên, Đăng tin Lost/Found)
    - 3.3.2 Phân hệ Xác minh, ChatBox 11 và Thông báo Realtime
    - 3.3.3 Phân hệ Quản trị Admin/Staff (Thống kê, Duyệt Claim, In biên bản A4)
  - 3.4 Kiểm thử và đánh giá sản phẩm
- **Chương 4. KẾT LUẬN VÀ KIẾN NGHỊ**
  - 4.1 Kết luận các kết quả đạt được
  - 4.2 Kiến nghị và hướng phát triển
- **TÀI LIỆU THAM KHẢO**
- **PHỤ LỤC**

---

## DANH MỤC CÁC KÝ HIỆU, CÁC CHỮ VIẾT TẮT

| Từ viết tắt | Nghĩa đầy đủ |
| :--- | :--- |
| **API** | Application Programming Interface (Giao diện lập trình ứng dụng) |
| **CSDL** | Cơ sở dữ liệu |
| **CTSV** | Công tác Sinh viên |
| **DTO** | Data Transfer Object (Đối tượng truyền tải dữ liệu) |
| **ERD** | Entity Relationship Diagram (Sơ đồ thực thể kết hợp) |
| **JWT** | JSON Web Token |
| **ORM** | Object-Relational Mapping |
| **RBAC** | Role-Based Access Control (Kiểm soát truy cập theo vai trò) |
| **REST** | Representational State Transfer |
| **SMTP** | Simple Mail Transfer Protocol |
| **SPA** | Single Page Application |
| **SRS** | Software Requirements Specification (Đặc tả yêu cầu phần mềm) |
| **UML** | Unified Modeling Language (Ngôn ngữ mô hình hóa thống nhất) |

---

## DANH MỤC CÁC BẢNG *(Mẫu đánh số theo chương)*

- Bảng 1.1: So sánh các nền tảng tìm đồ thất lạc hiện có
- Bảng 3.1: Danh sách các tác nhân (Actors) của hệ thống UniFind
- Bảng 3.2: Chi tiết 14 bảng cơ sở dữ liệu trong `UniFindDB`
- Bảng 3.3: Danh sách các API cốt lõi của `UniFind.API`
- Bảng 3.4: Kết quả kiểm thử chức năng (13 Test Cases)

---

## DANH MỤC CÁC HÌNH VẼ, ĐỒ THỊ *(Mẫu đánh số theo chương)*

- Hình 3.1: Sơ đồ Use Case tổng quát hệ thống UniFind
- Hình 3.2: Sơ đồ hoạt động (Activity Diagram) quy trình bàn giao tài sản
- Hình 3.3: Sơ đồ tuần tự (Sequence Diagram) quy trình xác minh và nhận lại đồ
- Hình 3.4: Sơ đồ lớp (Class Diagram) các thực thể chính
- Hình 3.5: Giao diện Trang chủ và Bản đồ Khuôn viên Trường
- Hình 3.6: Giao diện Đăng tin tách biệt luồng Báo mất và Nhặt được
- Hình 3.7: Giao diện Trợ lý tìm đồ (Gemini) và ChatBox 11 Realtime
- Hình 3.8: Giao diện Cổng Quản trị Admin/Staff và In Biên bản A4

---

## CHƯƠNG 1. TỔNG QUAN

### 1.1 Giới thiệu đề tài
#### 1.1.1 Thực trạng quản lý đồ thất lạc tại trường đại học
Hằng ngày tại khuôn viên các trường đại học lớn, tình trạng sinh viên và giảng viên làm rơi hoặc để quên tài sản (ví tiền, thẻ sinh viên, căn cước công dân, máy tính cầm tay, tai nghe, laptop...) diễn ra thường xuyên. Hiện nay, việc tìm kiếm chủ yếu dựa vào đăng bài rải rác trên các hội nhóm mạng xã hội (Facebook, Zalo) hoặc hỏi truyền miệng, dẫn đến thông tin nhanh chóng bị trôi, khó tra cứu theo khu vực/danh mục và tiềm ẩn nguy cơ bị kẻ gian nhận vơ tài sản.

#### 1.1.2 Các hệ thống liên quan và hạn chế hiện tại
Các hệ thống rao vặt hoặc nhóm mạng xã hội truyền thống không có quy trình xác minh quyền sở hữu tập trung, không tách biệt thông tin công khai và đặc điểm nhận dạng bí mật, cũng như thiếu công cụ thống kê, lưu kho cho cán bộ phòng Công tác Sinh viên (CTSV) hoặc Thư viện.

### 1.2 Nhiệm vụ đồ án
#### 1.2.1 Tính cấp thiết và lý do hình thành đề tài
Việc xây dựng một nền tảng web tập trung mang tên **UniFind** giúp số hóa toàn bộ quy trình từ lúc báo mất/nhặt được, đối chiếu xác minh bảo mật cho đến khi lập biên bản bàn giao hoàn tất.

#### 1.2.2 Mục tiêu, đối tượng và phạm vi nghiên cứu
- **Mục tiêu:** Giảm thời gian tìm kiếm và trao trả tài sản; hạn chế tối đa tình trạng nhận nhầm thông qua cơ chế `PrivateDescription`; ứng dụng AI và SignalR Realtime để nâng cao trải nghiệm.
- **Đối tượng sử dụng:** Sinh viên, Giảng viên, Nhân viên quản lý (Staff) và Quản trị viên (Admin).
- **Phạm vi:** Xây dựng ứng dụng Web (`UniFind.API` + `unifind-frontend`) và CSDL SQL Server (`UniFindDB`).

### 1.3 Cấu trúc đồ án
Đồ án gồm 4 chương: Chương 1 trình bày tổng quan và nhiệm vụ đề tài; Chương 2 trình bày cơ sở lý thuyết về các công nghệ sử dụng; Chương 3 trình bày chi tiết phân tích thiết kế UML, CSDL, cài đặt giao diện và kiểm thử; Chương 4 nêu kết luận và hướng phát triển.

---

## CHƯƠNG 4. KẾT LUẬN VÀ KIẾN NGHỊ

### 4.1 Kết luận các kết quả đạt được
Đồ án đã hoàn thành toàn bộ các mục tiêu đề ra: xây dựng thành công CSDL SQL Server 14 bảng có Triggers và Stored Procedure; hoàn thiện Backend ASP.NET Core 8 Web API bảo mật JWT; xây dựng giao diện ReactJS thân thiện, tích hợp bản đồ khuôn viên, mã QR, ChatBox 11 Realtime, Vision AI và Trợ lý Gemini.

### 4.2 Kiến nghị và hướng phát triển
Trong tương lai, hệ thống có thể mở rộng thêm ứng dụng di động đa nền tảng (React Native / Flutter), tích hợp đăng nhập một lần (SSO) bằng tài khoản sinh viên của trường và nhận diện hình ảnh nâng cao bằng mô hình thị giác máy tính chuyên sâu.

---

## TÀI LIỆU THAM KHẢO *(Định dạng chuẩn HUTECH)*

[1] Freeman, A. (2023). *Pro ASP.NET Core 8*. Apress, New York.  
[2] Banks, A. & Porcello, E. (2020). *Learning React: Modern Patterns for Developing React Apps*. O'Reilly Media.  
[3] Microsoft Corporation (2024). *Entity Framework Core Documentation*. https://learn.microsoft.com/en-us/ef/core/  
[4] Microsoft Corporation (2024). *ASP.NET Core SignalR Overview*. https://learn.microsoft.com/en-us/aspnet/core/signalr/introduction  
[5] Google AI for Developers (2026). *Gemini API Documentation*. https://ai.google.dev/gemini-api/docs  

---

## PHỤ LỤC
- **Phụ lục A:** Hướng dẫn cài đặt và khởi chạy hệ thống (`README.md`).
- **Phụ lục B:** Tập lệnh khởi tạo cơ sở dữ liệu SQL Server (`database/UniFind_Database.sql`).
- **Phụ lục C:** Kịch bản kiểm thử (`docs/Test_Cases.md`) và Kịch bản Demo (`docs/Demo_Script.md`).
