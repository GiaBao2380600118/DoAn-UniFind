# PHẦN BỔ SUNG CHƯƠNG 3 CHUẨN MẪU HUTECH – ĐỒ ÁN UNIFIND
*(Copy nội dung này dán vào Chương 3 trong file Word để đạt chuẩn 40–45 trang như báo cáo mẫu)*

---

## 3.1.2. Đặc tả Use Case người dùng

### a) Use Case Đăng nhập / Đăng ký
- **Mục đích:** Giúp sinh viên, giảng viên, nhân viên đăng nhập hoặc tạo tài khoản mới trên hệ thống UniFind.
- **Tác nhân:** Người dùng (Sinh viên / Giảng viên / Staff / Admin) và Hệ thống.
- **Điều kiện bắt đầu:** Người dùng truy cập trang `/login` hoặc `/register`.
- **Điều kiện kết thúc:** Nếu hợp lệ, hệ thống cấp JWT Token và chuyển về Trang chủ; nếu sai mật khẩu/email, hệ thống thông báo lỗi.

| Hành động | Kết quả |
| :--- | :--- |
| Bước 1: Chọn "Đăng ký" nếu chưa có tài khoản | Bước 2: Chuyển sang giao diện Đăng ký (`/register`) |
| Bước 3: Nhập Họ tên, MSSV, SĐT, Email, Mật khẩu | Bước 4: Hệ thống lưu User mới vào SQL Server và tự động đăng nhập |
| Bước 5: Nếu đã có tài khoản, nhập Email & Mật khẩu tại `/login` | Bước 6: Hệ thống xác thực BCrypt + cấp JWT Token và vào Trang chủ |

---

### b) Use Case Đăng tin Báo mất (`Lost`) / Nhặt được (`Found`)
- **Mục đích:** Cho phép người dùng đăng tải thông tin đồ vật bị mất hoặc nhặt được kèm hình ảnh và phân tích AI.
- **Tác nhân:** Người dùng đã đăng nhập và Hệ thống.
- **Điều kiện bắt đầu:** Người dùng đã đăng nhập và chọn nút **"Đăng tin mới"** (`/create`).
- **Điều kiện kết thúc:** Bài đăng được lưu vào bảng `Items` và `ItemImages`, tự động quét AI Match để gửi thông báo nếu có bài khớp.

| Hành động | Kết quả |
| :--- | :--- |
| Bước 1: Chọn loại bài đăng (`Lost` hoặc `Found`) | Bước 2: Giao diện hiển thị đúng mẫu form tương ứng (`Found` hiện thêm ô `PrivateDescription` và hình thức lưu giữ) |
| Bước 3: Tải ảnh đồ vật từ máy tính | Bước 4: Vision AI tự động quét màu sắc, loại đồ và điền sẵn Tiêu đề, Mô tả, Danh mục |
| Bước 5: Nhập khu vực, thời gian (và mô tả bí mật nếu là `Found`) | Bước 6: Hệ thống lưu bài đăng và chuyển sang trang Chi tiết (`/items/:id`) |

---

### c) Use Case Tìm kiếm & Hỏi Trợ lý AI (Gemini)
- **Mục đích:** Giúp người dùng tìm nhanh đồ vật theo từ khóa, danh mục, bản đồ khuôn viên hoặc hỏi trực tiếp Trợ lý AI.
- **Tác nhân:** Khách / Người dùng và Hệ thống.
- **Điều kiện bắt đầu:** Người dùng truy cập Trang chủ (`/`) hoặc mở khung **Hỗ trợ tìm đồ**.
- **Điều kiện kết thúc:** Hệ thống trả về danh sách đồ vật phù hợp kèm tỷ lệ `% Match`.

| Hành động | Kết quả |
| :--- | :--- |
| Bước 1: Nhập từ khóa hoặc bấm chọn tòa nhà trên Bản đồ khuôn viên | Bước 2: Hệ thống lọc và hiển thị các bài đăng khớp trong khu vực |
| Bước 3: Hoặc mở **Hỗ trợ tìm đồ (Gemini)** và nhập câu hỏi tự nhiên | Bước 4: Gemini phân tích câu hỏi, đối chiếu CSDL và trả về danh sách kèm `% Match` + thông tin liên hệ |

---

### d) Use Case Gửi yêu cầu nhận đồ (`Claim`) & ChatBox 11
- **Mục đích:** Cho phép người mất đồ gửi bằng chứng chứng minh quyền sở hữu và nhắn tin 1-1 bảo mật SĐT với người giữ đồ.
- **Tác nhân:** Người mất đồ, Người nhặt được và Hệ thống (SignalR Hub).
- **Điều kiện bắt đầu:** Người dùng đã đăng nhập và mở trang Chi tiết bài đăng (`/items/:id`).
- **Điều kiện kết thúc:** Tạo bản ghi `Claims` (`Pending`), đẩy thông báo Realtime qua SignalR.

| Hành động | Kết quả |
| :--- | :--- |
| Bước 1: Bấm nút **"Đây là đồ của tôi – Gửi yêu cầu nhận lại"** | Bước 2: Mở hộp thoại nhập `ProofDescription` (đặc điểm bí mật) và SĐT |
| Bước 3: Xác nhận gửi yêu cầu | Bước 4: Hệ thống lưu Claim và bắn Popup Toast thông báo tới chủ bài đăng |
| Bước 5: Bấm bong bóng **ChatBox 11** bên phải màn hình | Bước 6: Hai bên nhắn tin riêng tư 1-1 theo thời gian thực qua SignalR |

---

## 3.1.3. Đặc tả Use Case Quản trị (Admin / Staff)

### a) Use Case Xét duyệt Claim & Lập Biên bản bàn giao A4
- **Mục đích:** Cho phép Cán bộ CTSV / Thủ thư đối chiếu đặc điểm bí mật, duyệt yêu cầu nhận đồ và in biên bản bàn giao A4.
- **Tác nhân:** Staff / Admin và Hệ thống.
- **Điều kiện bắt đầu:** Đăng nhập bằng tài khoản quyền `Admin` hoặc `Staff` và vào `/admin`.
- **Điều kiện kết thúc:** Claim đổi sang `Approved`, tạo bản ghi `HandoverRecords`, Trigger tự động đóng cả 2 bài `Lost` & `Found` sang `Returned_HandedOver`.

| Hành động | Kết quả |
| :--- | :--- |
| Bước 1: Chọn tab **Xét duyệt & Bàn giao đồ** | Bước 2: Hiển thị danh sách Claims kèm bằng chứng sinh viên cung cấp |
| Bước 3: Bấm **Xét duyệt yêu cầu** ➔ Chọn `Approved` | Bước 4: Hệ thống cập nhật Claim, gửi thông báo Realtime & Email SMTP cho sinh viên |
| Bước 5: Bấm **Lập biên bản bàn giao đồ** và **In biên bản A4** | Bước 6: Trigger đóng bài đăng sang `Returned_HandedOver` và xuất phiếu A4 có mã QR |

---

## 3.2.2. Chuyển từ mô hình ERD sang Lược đồ quan hệ & Đặc tả Bảng

### 1. Lược đồ quan hệ (14 bảng trong `UniFindDB`)
- **Roles**(`RoleID`, RoleName, Description)
- **Users**(`UserID`, FullName, Email, PasswordHash, *RoleID*, Phone, StudentStaffId, Department, AvatarUrl, ReputationScore, IsActive, CreatedAt)
- **Categories**(`CategoryID`, CategoryName, Icon, RequirePrivateProof, Description, IsActive)
- **Locations**(`LocationID`, Campus, Building, AreaName, Description, IsActive)
- **Items**(`ItemID`, *UserID*, *CategoryID*, *LocationID*, *MatchedItemID*, Title, Description, PrivateDescription, ItemType, LostFoundDate, Status, CustodyType, CurrentStorageLocation, ContactPreference, ViewCount, CreatedAt)
- **ItemImages**(`ImageID`, *ItemID*, ImageUrl, IsBlurredSensitive, IsThumbnail, UploadedAt)
- **ItemMatches**(`MatchID`, *LostItemID*, *FoundItemID*, MatchScore, MatchReason, Status, CreatedAt)
- **Claims**(`ClaimID`, *ItemID*, *UserID*, ProofDescription, ContactPhone, Status, *ReviewedBy*, ReviewedAt, ReviewNote, CreatedAt)
- **ClaimProofImages**(`ProofImageID`, *ClaimID*, ImageUrl, Caption, UploadedAt)
- **HandoverRecords**(`HandoverID`, *ClaimID*, *StaffID*, *ReceiverID*, HandoverDate, HandoverLocation, VerificationPhotoUrl, ReceiverSignatureHash, Note, Confirmed, CreatedAt)
- **Notifications**(`NotificationID`, *UserID*, Title, Message, LinkUrl, IsRead, Type, CreatedAt)
- **Reports**(`ReportID`, *ReporterID*, *ItemID*, *ClaimID*, ReportCategory, Reason, Status, *HandledBy*, ResolutionNote, ResolvedAt, CreatedAt)
- **ItemStatusHistory**(`HistoryID`, *ItemID*, *ChangedBy*, OldStatus, NewStatus, Reason, ChangedAt)
- **AuditLogs**(`LogID`, UserID, Action, TableName, RecordID, IpAddress, OldData, NewData, CreatedAt)

---

### 2. Đặc tả chi tiết các bảng chính

#### Bảng 3.1: Quan hệ Người dùng (`Users`)
| STT | Thuộc tính | Kiểu | Độ dài | Ý nghĩa | Ràng buộc |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `UserID` | `int` | | Mã người dùng | PK, Identity |
| 2 | `FullName` | `nvarchar` | 100 | Họ và tên | Not Null |
| 3 | `Email` | `varchar` | 150 | Email đăng nhập | Not Null, Unique |
| 4 | `PasswordHash` | `varchar` | 255 | Mật khẩu đã băm BCrypt | Not Null |
| 5 | `RoleID` | `int` | | Mã vai trò | FK (`Roles`), Not Null |
| 6 | `Phone` | `varchar` | 15 | Số điện thoại | Null |
| 7 | `StudentStaffId` | `varchar` | 50 | MSSV / Mã cán bộ | Null |
| 8 | `ReputationScore` | `int` | | Điểm uy tín | Not Null, Default 100 |
| 9 | `IsActive` | `bit` | | Trạng thái hoạt động | Not Null, Default 1 |

#### Bảng 3.2: Quan hệ Đồ vật (`Items`)
| STT | Thuộc tính | Kiểu | Độ dài | Ý nghĩa | Ràng buộc |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `ItemID` | `int` | | Mã đồ vật | PK, Identity |
| 2 | `UserID` | `int` | | Người đăng bài | FK (`Users`), Not Null |
| 3 | `CategoryID` | `int` | | Danh mục đồ vật | FK (`Categories`), Not Null |
| 4 | `LocationID` | `int` | | Khu vực trong trường | FK (`Locations`), Not Null |
| 5 | `MatchedItemID` | `int` | | Bài đăng đối ứng | FK (`Items`), Null |
| 6 | `Title` | `nvarchar` | 200 | Tiêu đề bài đăng | Not Null |
| 7 | `Description` | `nvarchar` | MAX | Mô tả công khai | Not Null |
| 8 | `PrivateDescription` | `nvarchar` | MAX | Đặc điểm bí mật | Null |
| 9 | `ItemType` | `varchar` | 20 | Loại tin (`Lost`/`Found`) | CHECK, Not Null |
| 10 | `Status` | `varchar` | 30 | Trạng thái xử lý | CHECK, Not Null |
| 11 | `CustodyType` | `varchar` | 30 | Hình thức lưu giữ | CHECK, Not Null |

#### Bảng 3.3: Quan hệ Yêu cầu nhận đồ (`Claims`)
| STT | Thuộc tính | Kiểu | Độ dài | Ý nghĩa | Ràng buộc |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `ClaimID` | `int` | | Mã yêu cầu | PK, Identity |
| 2 | `ItemID` | `int` | | Mã đồ vật | FK (`Items`), Not Null |
| 3 | `UserID` | `int` | | Người gửi yêu cầu | FK (`Users`), Not Null |
| 4 | `ProofDescription` | `nvarchar` | MAX | Bằng chứng sở hữu | Not Null |
| 5 | `ContactPhone` | `varchar` | 15 | SĐT liên hệ | Null |
| 6 | `Status` | `varchar` | 30 | Trạng thái (`Pending`...) | CHECK, Not Null |
| 7 | `ReviewedBy` | `int` | | Người xét duyệt | FK (`Users`), Null |

#### Bảng 3.4: Quan hệ Biên bản bàn giao (`HandoverRecords`)
| STT | Thuộc tính | Kiểu | Độ dài | Ý nghĩa | Ràng buộc |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `HandoverID` | `int` | | Mã biên bản | PK, Identity |
| 2 | `ClaimID` | `int` | | Mã yêu cầu đã duyệt | FK (`Claims`), Unique |
| 3 | `StaffID` | `int` | | Cán bộ bàn giao | FK (`Users`), Not Null |
| 4 | `ReceiverID` | `int` | | Người nhận tài sản | FK (`Users`), Not Null |
| 5 | `HandoverDate` | `datetime2` | | Thời gian bàn giao | Not Null |
| 6 | `HandoverLocation` | `nvarchar` | 200 | Địa điểm bàn giao | Not Null |
| 7 | `Confirmed` | `bit` | | Đã xác nhận | Not Null, Default 1 |
