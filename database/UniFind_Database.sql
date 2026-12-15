-- =========================================================================
-- ĐỒ ÁN CHUYÊN NGÀNH CÔNG NGHỆ PHẦN MỀM - PHIÊN BẢN ENTERPRISE / PREMIUM
-- ĐỀ TÀI: UNIFIND - HỆ THỐNG TÌM KIẾM VÀ QUẢN LÝ ĐỒ THẤT LẠC TRONG TRƯỜNG ĐẠI HỌC
-- DATABASE ENGINE: MICROSOFT SQL SERVER 2019+
-- BAO GỒM: DDL, CONSTRAINTS, INDEXES, TRIGGERS, STORED PROCEDURES, VIEWS & SEED DATA
-- =========================================================================

USE master;
GO

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'UniFindDB')
BEGIN
    CREATE DATABASE UniFindDB;
END
GO

USE UniFindDB;
GO

-- =========================================================================
-- PHẦN 1: DỌN DẸP BẢNG CŨ THEO THỨ TỰ KHÓA NGOẠI (AN TOÀN KHI CHẠY LẠI)
-- =========================================================================
IF OBJECT_ID('dbo.vw_SystemDashboardStats', 'V') IS NOT NULL DROP VIEW dbo.vw_SystemDashboardStats;
IF OBJECT_ID('dbo.vw_ItemDetails', 'V') IS NOT NULL DROP VIEW dbo.vw_ItemDetails;
IF OBJECT_ID('dbo.sp_AutoMatchItems', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_AutoMatchItems;

IF OBJECT_ID('dbo.AuditLogs', 'U') IS NOT NULL DROP TABLE dbo.AuditLogs;
IF OBJECT_ID('dbo.ItemStatusHistory', 'U') IS NOT NULL DROP TABLE dbo.ItemStatusHistory;
IF OBJECT_ID('dbo.Reports', 'U') IS NOT NULL DROP TABLE dbo.Reports;
IF OBJECT_ID('dbo.Notifications', 'U') IS NOT NULL DROP TABLE dbo.Notifications;
IF OBJECT_ID('dbo.HandoverRecords', 'U') IS NOT NULL DROP TABLE dbo.HandoverRecords;
IF OBJECT_ID('dbo.ClaimProofImages', 'U') IS NOT NULL DROP TABLE dbo.ClaimProofImages;
IF OBJECT_ID('dbo.Claims', 'U') IS NOT NULL DROP TABLE dbo.Claims;
IF OBJECT_ID('dbo.ItemMatches', 'U') IS NOT NULL DROP TABLE dbo.ItemMatches;
IF OBJECT_ID('dbo.ItemImages', 'U') IS NOT NULL DROP TABLE dbo.ItemImages;
IF OBJECT_ID('dbo.Items', 'U') IS NOT NULL DROP TABLE dbo.Items;
IF OBJECT_ID('dbo.Locations', 'U') IS NOT NULL DROP TABLE dbo.Locations;
IF OBJECT_ID('dbo.Categories', 'U') IS NOT NULL DROP TABLE dbo.Categories;
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL DROP TABLE dbo.Users;
IF OBJECT_ID('dbo.Roles', 'U') IS NOT NULL DROP TABLE dbo.Roles;
GO

-- =========================================================================
-- PHẦN 2: KHỞI TẠO CẤU TRÚC BẢNG & RÀNG BUỘC TOÀN VẸN (DDL)
-- =========================================================================

-- 1. BẢNG ROLES (Vai trò người dùng)
CREATE TABLE dbo.Roles (
    RoleID INT IDENTITY(1,1) PRIMARY KEY,
    RoleName NVARCHAR(50) NOT NULL UNIQUE,
    Description NVARCHAR(255) NULL
);
GO

-- 2. BẢNG USERS (Tài khoản người dùng)
CREATE TABLE dbo.Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    RoleID INT NOT NULL,
    Phone VARCHAR(15) NULL,
    StudentStaffId VARCHAR(50) NULL, -- MSSV hoặc Mã cán bộ/nhân viên
    Department NVARCHAR(150) NULL,   -- Khoa / Phòng ban (VD: Khoa CNTT, Phòng CTSV)
    AvatarUrl NVARCHAR(500) NULL,
    ReputationScore INT NOT NULL DEFAULT 100, -- Điểm uy tín (tăng khi trả đồ, giảm nếu vi phạm)
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL,
    CONSTRAINT FK_Users_Roles FOREIGN KEY (RoleID) REFERENCES dbo.Roles(RoleID),
    CONSTRAINT CK_Users_Reputation CHECK (ReputationScore >= 0)
);
GO

-- 3. BẢNG CATEGORIES (Danh mục đồ vật)
CREATE TABLE dbo.Categories (
    CategoryID INT IDENTITY(1,1) PRIMARY KEY,
    CategoryName NVARCHAR(100) NOT NULL UNIQUE,
    Icon NVARCHAR(100) NULL,
    RequirePrivateProof BIT NOT NULL DEFAULT 1, -- Danh mục giá trị cao bắt buộc nhập đặc điểm bí mật
    Description NVARCHAR(255) NULL,
    IsActive BIT NOT NULL DEFAULT 1
);
GO

-- 4. BẢNG LOCATIONS (Địa điểm trong khuôn viên trường)
CREATE TABLE dbo.Locations (
    LocationID INT IDENTITY(1,1) PRIMARY KEY,
    Campus NVARCHAR(100) NOT NULL DEFAULT N'Cơ sở chính',
    Building NVARCHAR(100) NOT NULL,
    AreaName NVARCHAR(150) NOT NULL,
    Description NVARCHAR(255) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CONSTRAINT UQ_Locations_Full UNIQUE (Campus, Building, AreaName)
);
GO

-- 5. BẢNG ITEMS (Thông tin đồ thất lạc / đồ nhặt được - Phân hóa nghiệp vụ Lost & Found)
CREATE TABLE dbo.Items (
    ItemID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NOT NULL,
    CategoryID INT NOT NULL,
    LocationID INT NOT NULL,
    MatchedItemID INT NULL,                         -- Liên kết cặp tin Lost <-> Found đã khớp thành công
    Title NVARCHAR(200) NOT NULL,
    Description NVARCHAR(MAX) NOT NULL,             -- Mô tả công khai
    PrivateDescription NVARCHAR(MAX) NULL,          -- Đặc điểm nhận dạng bí mật (Bắt buộc với Found giá trị cao)
    ItemType VARCHAR(20) NOT NULL,                  -- 'Lost' | 'Found'
    LostFoundDate DATETIME2 NOT NULL,
    Status VARCHAR(30) NOT NULL DEFAULT 'PendingApproval',
    CustodyType VARCHAR(30) NOT NULL DEFAULT 'NotApplicable',
    CurrentStorageLocation NVARCHAR(255) NULL,      -- Vị trí lưu kho nếu HandedToOffice
    ContactPreference VARCHAR(30) NOT NULL DEFAULT 'InAppAndPhone', -- 'InAppOnly', 'InAppAndPhone', 'OfficeOnly'
    ViewCount INT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL,

    CONSTRAINT FK_Items_Users FOREIGN KEY (UserID) REFERENCES dbo.Users(UserID),
    CONSTRAINT FK_Items_Categories FOREIGN KEY (CategoryID) REFERENCES dbo.Categories(CategoryID),
    CONSTRAINT FK_Items_Locations FOREIGN KEY (LocationID) REFERENCES dbo.Locations(LocationID),
    CONSTRAINT FK_Items_MatchedItem FOREIGN KEY (MatchedItemID) REFERENCES dbo.Items(ItemID),

    CONSTRAINT CK_Items_ItemType CHECK (ItemType IN ('Lost', 'Found')),
    CONSTRAINT CK_Items_Status CHECK (Status IN (
        'PendingApproval', 'Approved_Searching', 'VerifyingClaim', 
        'Returned_HandedOver', 'Rejected', 'Hidden', 'Cancelled'
    )),
    CONSTRAINT CK_Items_CustodyType CHECK (CustodyType IN ('NotApplicable', 'SelfRetained', 'HandedToOffice')),
    -- Ràng buộc logic phân hóa Lost vs Found:
    CONSTRAINT CK_Items_LostFound_CustodyLogic CHECK (
        (ItemType = 'Lost' AND CustodyType = 'NotApplicable' AND CurrentStorageLocation IS NULL)
        OR
        (ItemType = 'Found' AND CustodyType IN ('SelfRetained', 'HandedToOffice'))
    ),
    CONSTRAINT CK_Items_OfficeStorageLogic CHECK (
        (CustodyType = 'HandedToOffice' AND CurrentStorageLocation IS NOT NULL AND LEN(TRIM(CurrentStorageLocation)) > 0)
        OR
        (CustodyType <> 'HandedToOffice')
    )
);
GO

-- 6. BẢNG ITEMIMAGES (Hình ảnh đồ vật)
CREATE TABLE dbo.ItemImages (
    ImageID INT IDENTITY(1,1) PRIMARY KEY,
    ItemID INT NOT NULL,
    ImageUrl NVARCHAR(500) NOT NULL,
    IsBlurredSensitive BIT NOT NULL DEFAULT 0,      -- Đánh dấu ảnh đã che thông tin nhạy cảm (CCCD/Thẻ)
    IsThumbnail BIT NOT NULL DEFAULT 0,
    UploadedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_ItemImages_Items FOREIGN KEY (ItemID) REFERENCES dbo.Items(ItemID) ON DELETE CASCADE
);
GO

-- 7. BẢNG ITEMMATCHES (Hệ thống gợi ý ghép cặp tự động giữa tin Lost và Found)
CREATE TABLE dbo.ItemMatches (
    MatchID INT IDENTITY(1,1) PRIMARY KEY,
    LostItemID INT NOT NULL,
    FoundItemID INT NOT NULL,
    MatchScore DECIMAL(5,2) NOT NULL,               -- Điểm tương đồng (0.00 - 100.00)
    MatchReason NVARCHAR(500) NULL,                 -- VD: "Cùng danh mục Ví tiền, cùng khu vực Thư viện, lệch 1.5 giờ"
    Status VARCHAR(30) NOT NULL DEFAULT 'Suggested', -- 'Suggested', 'Confirmed', 'Dismissed'
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL,
    CONSTRAINT FK_ItemMatches_Lost FOREIGN KEY (LostItemID) REFERENCES dbo.Items(ItemID),
    CONSTRAINT FK_ItemMatches_Found FOREIGN KEY (FoundItemID) REFERENCES dbo.Items(ItemID),
    CONSTRAINT UQ_ItemMatches_Pair UNIQUE (LostItemID, FoundItemID),
    CONSTRAINT CK_ItemMatches_DifferentItems CHECK (LostItemID <> FoundItemID),
    CONSTRAINT CK_ItemMatches_Score CHECK (MatchScore >= 0 AND MatchScore <= 100),
    CONSTRAINT CK_ItemMatches_Status CHECK (Status IN ('Suggested', 'Confirmed', 'Dismissed'))
);
GO

-- 8. BẢNG CLAIMS (Yêu cầu nhận lại đồ)
CREATE TABLE dbo.Claims (
    ClaimID INT IDENTITY(1,1) PRIMARY KEY,
    ItemID INT NOT NULL,
    UserID INT NOT NULL,                            -- Người gửi yêu cầu nhận đồ
    ProofDescription NVARCHAR(MAX) NOT NULL,        -- Mô tả chứng minh sở hữu
    ContactPhone VARCHAR(15) NULL,
    Status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    ReviewedBy INT NULL,
    ReviewedAt DATETIME2 NULL,
    ReviewNote NVARCHAR(500) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Claims_Items FOREIGN KEY (ItemID) REFERENCES dbo.Items(ItemID),
    CONSTRAINT FK_Claims_Users FOREIGN KEY (UserID) REFERENCES dbo.Users(UserID),
    CONSTRAINT FK_Claims_ReviewedBy FOREIGN KEY (ReviewedBy) REFERENCES dbo.Users(UserID),
    CONSTRAINT CK_Claims_Status CHECK (Status IN ('Pending', 'Approved', 'Rejected', 'Cancelled'))
);
GO

-- 9. BẢNG CLAIMPROOFIMAGES (Ảnh bằng chứng sở hữu đính kèm khi Claim)
CREATE TABLE dbo.ClaimProofImages (
    ProofImageID INT IDENTITY(1,1) PRIMARY KEY,
    ClaimID INT NOT NULL,
    ImageUrl NVARCHAR(500) NOT NULL,
    Caption NVARCHAR(255) NULL,
    UploadedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_ClaimProofImages_Claims FOREIGN KEY (ClaimID) REFERENCES dbo.Claims(ClaimID) ON DELETE CASCADE
);
GO

-- 10. BẢNG HANDOVERRECORDS (Biên bản bàn giao tài sản)
CREATE TABLE dbo.HandoverRecords (
    HandoverID INT IDENTITY(1,1) PRIMARY KEY,
    ClaimID INT NOT NULL UNIQUE,
    StaffID INT NOT NULL,                           -- Cán bộ/Nhân viên (hoặc người giữ đồ) xác nhận
    ReceiverID INT NOT NULL,                        -- Người nhận lại tài sản
    HandoverDate DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    HandoverLocation NVARCHAR(200) NOT NULL,
    VerificationPhotoUrl NVARCHAR(500) NULL,
    ReceiverSignatureHash VARCHAR(255) NULL,        -- Mã xác nhận OTP/Chữ ký điện tử lúc nhận
    Note NVARCHAR(500) NULL,
    Confirmed BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_HandoverRecords_Claims FOREIGN KEY (ClaimID) REFERENCES dbo.Claims(ClaimID),
    CONSTRAINT FK_HandoverRecords_Staff FOREIGN KEY (StaffID) REFERENCES dbo.Users(UserID),
    CONSTRAINT FK_HandoverRecords_Receiver FOREIGN KEY (ReceiverID) REFERENCES dbo.Users(UserID)
);
GO

-- 11. BẢNG NOTIFICATIONS (Thông báo hệ thống và realtime)
CREATE TABLE dbo.Notifications (
    NotificationID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NOT NULL,
    Title NVARCHAR(200) NOT NULL,
    Message NVARCHAR(1000) NOT NULL,
    LinkUrl NVARCHAR(500) NULL,
    IsRead BIT NOT NULL DEFAULT 0,
    Type VARCHAR(50) NOT NULL DEFAULT 'System',
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Notifications_Users FOREIGN KEY (UserID) REFERENCES dbo.Users(UserID),
    CONSTRAINT CK_Notifications_Type CHECK (Type IN (
        'System', 'ItemApproved', 'ItemRejected', 'NewClaim', 
        'ClaimApproved', 'ClaimRejected', 'HandoverComplete', 'MatchSuggestion'
    ))
);
GO

-- 12. BẢNG REPORTS (Báo cáo vi phạm / khiếu nại)
CREATE TABLE dbo.Reports (
    ReportID INT IDENTITY(1,1) PRIMARY KEY,
    ReporterID INT NOT NULL,
    ItemID INT NULL,
    ClaimID INT NULL,
    ReportCategory VARCHAR(50) NOT NULL DEFAULT 'Other', -- 'Spam', 'FakeInfo', 'SensitiveDataLeak', 'FraudClaim', 'Other'
    Reason NVARCHAR(1000) NOT NULL,
    Status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    HandledBy INT NULL,
    ResolutionNote NVARCHAR(500) NULL,
    ResolvedAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Reports_Reporter FOREIGN KEY (ReporterID) REFERENCES dbo.Users(UserID),
    CONSTRAINT FK_Reports_Items FOREIGN KEY (ItemID) REFERENCES dbo.Items(ItemID),
    CONSTRAINT FK_Reports_Claims FOREIGN KEY (ClaimID) REFERENCES dbo.Claims(ClaimID),
    CONSTRAINT FK_Reports_HandledBy FOREIGN KEY (HandledBy) REFERENCES dbo.Users(UserID),
    CONSTRAINT CK_Reports_Status CHECK (Status IN ('Pending', 'Resolved', 'Dismissed')),
    CONSTRAINT CK_Reports_Category CHECK (ReportCategory IN ('Spam', 'FakeInfo', 'SensitiveDataLeak', 'FraudClaim', 'Other')),
    -- Bắt buộc báo cáo nhắm vào đúng 1 đối tượng (Item HOẶC Claim)
    CONSTRAINT CK_Reports_Target CHECK (
        (ItemID IS NOT NULL AND ClaimID IS NULL) OR (ItemID IS NULL AND ClaimID IS NOT NULL)
    )
);
GO

-- 13. BẢNG ITEMSTATUSHISTORY (Lịch sử chuyển đổi trạng thái đồ vật)
CREATE TABLE dbo.ItemStatusHistory (
    HistoryID INT IDENTITY(1,1) PRIMARY KEY,
    ItemID INT NOT NULL,
    ChangedBy INT NULL,                             -- NULL nếu do Trigger/Hệ thống tự động cập nhật
    OldStatus VARCHAR(30) NULL,
    NewStatus VARCHAR(30) NOT NULL,
    Reason NVARCHAR(500) NULL,
    ChangedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_StatusHistory_Items FOREIGN KEY (ItemID) REFERENCES dbo.Items(ItemID) ON DELETE CASCADE,
    CONSTRAINT FK_StatusHistory_Users FOREIGN KEY (ChangedBy) REFERENCES dbo.Users(UserID)
);
GO

-- 14. BẢNG AUDITLOGS (Nhật ký kiểm toán hệ thống)
CREATE TABLE dbo.AuditLogs (
    LogID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NULL,
    Action VARCHAR(100) NOT NULL,
    TableName VARCHAR(50) NOT NULL,
    RecordID INT NULL,
    IpAddress VARCHAR(50) NULL,
    OldData NVARCHAR(MAX) NULL,
    NewData NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- =========================================================================
-- PHẦN 3: HỆ THỐNG CHỈ MỤC TỐI ƯU HIỆU NĂNG & CHỐNG SPAM (INDEXES)
-- =========================================================================
CREATE INDEX IX_Users_StudentStaffId ON dbo.Users (StudentStaffId) WHERE StudentStaffId IS NOT NULL;
CREATE INDEX IX_Items_Status_Type ON dbo.Items (Status, ItemType) INCLUDE (CategoryID, LocationID, LostFoundDate, Title);
CREATE INDEX IX_Items_CategoryID ON dbo.Items (CategoryID);
CREATE INDEX IX_Items_LocationID ON dbo.Items (LocationID);
CREATE INDEX IX_Items_UserID ON dbo.Items (UserID);
CREATE INDEX IX_Items_LostFoundDate ON dbo.Items (LostFoundDate DESC);
CREATE INDEX IX_ItemImages_ItemID_Thumbnail ON dbo.ItemImages (ItemID, IsThumbnail);
CREATE INDEX IX_Claims_ItemID_Status ON dbo.Claims (ItemID, Status);
CREATE INDEX IX_Notifications_User_Read ON dbo.Notifications (UserID, IsRead, CreatedAt DESC);

-- Filtered Unique Index: Chống 1 người gửi nhiều yêu cầu 'Pending' cho cùng 1 món đồ
CREATE UNIQUE INDEX UX_Claims_OnePendingPerUserItem 
ON dbo.Claims (ItemID, UserID) 
WHERE Status = 'Pending';

-- Filtered Unique Index: Chống 1 người báo cáo vi phạm 1 bài viết nhiều lần khi chưa xử lý
CREATE UNIQUE INDEX UX_Reports_OnePendingPerUserItem 
ON dbo.Reports (ReporterID, ItemID) 
WHERE ItemID IS NOT NULL AND Status = 'Pending';
GO

-- =========================================================================
-- PHẦN 4: TRIGGERS TỰ ĐỘNG HÓA NGHIỆP VỤ
-- =========================================================================

-- Trigger 1: Tự động ghi lịch sử mỗi khi Item thay đổi trạng thái
CREATE TRIGGER TRG_Items_StatusAudit
ON dbo.Items
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- Khi thêm mới bài đăng
    IF NOT EXISTS (SELECT 1 FROM deleted)
    BEGIN
        INSERT INTO dbo.ItemStatusHistory (ItemID, ChangedBy, OldStatus, NewStatus, Reason)
        SELECT i.ItemID, i.UserID, NULL, i.Status, N'Khởi tạo bài đăng mới'
        FROM inserted i;
    END
    -- Khi cập nhật trạng thái
    ELSE IF UPDATE(Status)
    BEGIN
        INSERT INTO dbo.ItemStatusHistory (ItemID, ChangedBy, OldStatus, NewStatus, Reason)
        SELECT i.ItemID, i.UserID, d.Status, i.Status, N'Cập nhật trạng thái hệ thống'
        FROM inserted i
        INNER JOIN deleted d ON i.ItemID = d.ItemID
        WHERE i.Status <> d.Status;
    END
END;
GO

-- Trigger 2: Khi lập Biên bản bàn giao (HandoverRecords) -> Tự động đóng cả bài Found và bài Lost liên kết
CREATE TRIGGER TRG_Handover_Complete
ON dbo.HandoverRecords
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Cập nhật bài đăng Found sang Returned_HandedOver
    UPDATE it
    SET it.Status = 'Returned_HandedOver',
        it.UpdatedAt = SYSUTCDATETIME()
    FROM dbo.Items it
    INNER JOIN dbo.Claims c ON it.ItemID = c.ItemID
    INNER JOIN inserted ins ON c.ClaimID = ins.ClaimID
    WHERE ins.Confirmed = 1;

    -- 2. Nếu bài Found có liên kết với bài Lost (MatchedItemID), tự động đóng luôn bài Lost đó
    UPDATE lostItem
    SET lostItem.Status = 'Returned_HandedOver',
        lostItem.UpdatedAt = SYSUTCDATETIME()
    FROM dbo.Items lostItem
    INNER JOIN dbo.Items foundItem ON lostItem.ItemID = foundItem.MatchedItemID
    INNER JOIN dbo.Claims c ON foundItem.ItemID = c.ItemID
    INNER JOIN inserted ins ON c.ClaimID = ins.ClaimID
    WHERE ins.Confirmed = 1;

    -- 3. Cộng 10 điểm uy tín cho người nhặt được đồ
    UPDATE u
    SET u.ReputationScore = u.ReputationScore + 10,
        u.UpdatedAt = SYSUTCDATETIME()
    FROM dbo.Users u
    INNER JOIN dbo.Items it ON u.UserID = it.UserID
    INNER JOIN dbo.Claims c ON it.ItemID = c.ItemID
    INNER JOIN inserted ins ON c.ClaimID = ins.ClaimID
    WHERE ins.Confirmed = 1 AND it.ItemType = 'Found';
END;
GO

-- =========================================================================
-- PHẦN 5: STORED PROCEDURE GỢI Ý GHÉP CẶP TỰ ĐỘNG (AUTO-MATCHING ENGINE)
-- =========================================================================
CREATE PROCEDURE dbo.sp_AutoMatchItems
    @TargetItemID INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @ItemType VARCHAR(20), @CategoryID INT, @LocationID INT, @LostFoundDate DATETIME2;

    SELECT 
        @ItemType = ItemType,
        @CategoryID = CategoryID,
        @LocationID = LocationID,
        @LostFoundDate = LostFoundDate
    FROM dbo.Items
    WHERE ItemID = @TargetItemID AND Status = 'Approved_Searching';

    IF @ItemType IS NULL RETURN;

    -- Nếu bài mới là Lost -> Tìm các bài Found phù hợp (và ngược lại)
    INSERT INTO dbo.ItemMatches (LostItemID, FoundItemID, MatchScore, MatchReason)
    SELECT 
        CASE WHEN @ItemType = 'Lost' THEN @TargetItemID ELSE candidate.ItemID END AS LostItemID,
        CASE WHEN @ItemType = 'Found' THEN @TargetItemID ELSE candidate.ItemID END AS FoundItemID,
        CAST(
            40.0 -- Khớp cùng danh mục (40 điểm)
            + CASE WHEN candidate.LocationID = @LocationID THEN 35.0 ELSE 10.0 END -- Khớp vị trí (35 điểm)
            + CASE 
                WHEN ABS(DATEDIFF(HOUR, candidate.LostFoundDate, @LostFoundDate)) <= 24 THEN 25.0
                WHEN ABS(DATEDIFF(HOUR, candidate.LostFoundDate, @LostFoundDate)) <= 72 THEN 15.0
                ELSE 5.0 
              END -- Gần thời gian (tối đa 25 điểm)
        AS DECIMAL(5,2)) AS MatchScore,
        CONCAT(
            N'Cùng danh mục; ',
            CASE WHEN candidate.LocationID = @LocationID THEN N'Cùng địa điểm; ' ELSE N'Khác khu vực; ' END,
            N'Chênh lệch thời gian ', ABS(DATEDIFF(HOUR, candidate.LostFoundDate, @LostFoundDate)), N' giờ'
        ) AS MatchReason
    FROM dbo.Items candidate
    WHERE candidate.ItemType = CASE WHEN @ItemType = 'Lost' THEN 'Found' ELSE 'Lost' END
      AND candidate.Status = 'Approved_Searching'
      AND candidate.CategoryID = @CategoryID
      AND ABS(DATEDIFF(DAY, candidate.LostFoundDate, @LostFoundDate)) <= 7
      AND NOT EXISTS (
          SELECT 1 FROM dbo.ItemMatches m 
          WHERE (m.LostItemID = @TargetItemID AND m.FoundItemID = candidate.ItemID)
             OR (m.FoundItemID = @TargetItemID AND m.LostItemID = candidate.ItemID)
      );
END;
GO

-- =========================================================================
-- PHẦN 6: VIEWS PHỤC VỤ API & DASHBOARD THỐNG KÊ
-- =========================================================================

-- View 1: Chi tiết bài đăng kèm thông tin người đăng, danh mục, địa điểm và ảnh đại diện
CREATE VIEW dbo.vw_ItemDetails AS
SELECT 
    i.ItemID,
    i.Title,
    i.Description,
    i.ItemType,
    i.LostFoundDate,
    i.Status,
    i.CustodyType,
    i.CurrentStorageLocation,
    i.ContactPreference,
    i.ViewCount,
    i.MatchedItemID,
    i.CreatedAt,
    u.UserID AS AuthorID,
    u.FullName AS AuthorName,
    u.StudentStaffId AS AuthorCode,
    u.Department AS AuthorDepartment,
    u.ReputationScore AS AuthorReputation,
    r.RoleName AS AuthorRole,
    c.CategoryID,
    c.CategoryName,
    c.Icon AS CategoryIcon,
    l.LocationID,
    l.Campus,
    l.Building,
    l.AreaName,
    (SELECT TOP 1 ImageUrl FROM dbo.ItemImages img WHERE img.ItemID = i.ItemID ORDER BY img.IsThumbnail DESC, img.ImageID ASC) AS ThumbnailUrl,
    (SELECT COUNT(*) FROM dbo.Claims cl WHERE cl.ItemID = i.ItemID AND cl.Status = 'Pending') AS PendingClaimsCount
FROM dbo.Items i
INNER JOIN dbo.Users u ON i.UserID = u.UserID
INNER JOIN dbo.Roles r ON u.RoleID = r.RoleID
INNER JOIN dbo.Categories c ON i.CategoryID = c.CategoryID
INNER JOIN dbo.Locations l ON i.LocationID = l.LocationID;
GO

-- View 2: Thống kê tổng quan cho Dashboard Admin/Staff
CREATE VIEW dbo.vw_SystemDashboardStats AS
SELECT
    (SELECT COUNT(*) FROM dbo.Items WHERE ItemType = 'Lost') AS TotalLostPosts,
    (SELECT COUNT(*) FROM dbo.Items WHERE ItemType = 'Found') AS TotalFoundPosts,
    (SELECT COUNT(*) FROM dbo.Items WHERE Status = 'PendingApproval') AS PendingApprovalItems,
    (SELECT COUNT(*) FROM dbo.Items WHERE Status = 'Approved_Searching') AS ActiveSearchingItems,
    (SELECT COUNT(*) FROM dbo.Items WHERE Status = 'Returned_HandedOver') AS SuccessfullyReturnedItems,
    (SELECT COUNT(*) FROM dbo.Claims WHERE Status = 'Pending') AS PendingClaims,
    (SELECT COUNT(*) FROM dbo.Reports WHERE Status = 'Pending') AS PendingReports,
    (SELECT COUNT(*) FROM dbo.Users WHERE IsActive = 1) AS ActiveUsers;
GO

-- =========================================================================
-- PHẦN 7: DỮ LIỆU MẪU CHUẨN XÁC 100% (SEED DATA CHO TẤT CẢ 14 BẢNG)
-- =========================================================================

-- 1. Roles (ID: 1 -> 4)
INSERT INTO dbo.Roles (RoleName, Description) VALUES
(N'Admin', N'Quản trị viên toàn quyền hệ thống'),
(N'Staff', N'Nhân viên tiếp nhận, quản lý kho và bàn giao đồ thất lạc'),
(N'Lecturer', N'Giảng viên / Cán bộ trường'),
(N'Student', N'Sinh viên trường đại học');
GO

-- 2. Users (ID: 1 -> 7, mật khẩu mẫu 'Password123@')
INSERT INTO dbo.Users (FullName, Email, PasswordHash, RoleID, Phone, StudentStaffId, Department, ReputationScore) VALUES
(N'Quản Trị Viên Hệ Thống', 'admin@unifind.edu.vn', '$2a$11$q6kE71pU2/rL3QpY5T0hOeaq3YV6c8gI4Z7gA0p9C1kP8aZ5y4H4q', 1, '0901000001', 'AD001', N'Trung tâm Công nghệ Thông tin', 100),
(N'Cô Lê Thị Bích', 'bich.lt@unifind.edu.vn', '$2a$11$q6kE71pU2/rL3QpY5T0hOeaq3YV6c8gI4Z7gA0p9C1kP8aZ5y4H4q', 2, '0902000003', 'ST001', N'Phòng Công tác Sinh viên', 100),
(N'Thầy Võ Minh Quân', 'quan.vm@unifind.edu.vn', '$2a$11$q6kE71pU2/rL3QpY5T0hOeaq3YV6c8gI4Z7gA0p9C1kP8aZ5y4H4q', 3, '0903000001', 'GV001', N'Khoa Công nghệ Thông tin', 100),
(N'Chu Nguyễn Gia Bảo', 'bao.cng@unifind.edu.vn', '$2a$11$q6kE71pU2/rL3QpY5T0hOeaq3YV6c8gI4Z7gA0p9C1kP8aZ5y4H4q', 4, '0904000001', '2280600123', N'Khoa Công nghệ Thông tin', 105),
(N'Nguyễn Văn An', 'an.nv@unifind.edu.vn', '$2a$11$q6kE71pU2/rL3QpY5T0hOeaq3YV6c8gI4Z7gA0p9C1kP8aZ5y4H4q', 4, '0904000002', '2280600456', N'Khoa Quản trị Kinh doanh', 100),
(N'Trần Thị Mai', 'mai.tt@unifind.edu.vn', '$2a$11$q6kE71pU2/rL3QpY5T0hOeaq3YV6c8gI4Z7gA0p9C1kP8aZ5y4H4q', 4, '0904000003', '2280600789', N'Khoa Ngôn ngữ Anh', 100),
(N'Lê Hoàng Phúc', 'phuc.lh@unifind.edu.vn', '$2a$11$q6kE71pU2/rL3QpY5T0hOeaq3YV6c8gI4Z7gA0p9C1kP8aZ5y4H4q', 4, '0904000004', '2280600999', N'Khoa Kỹ thuật Ô tô', 100);
GO

-- 3. Categories (ID: 1 -> 8)
INSERT INTO dbo.Categories (CategoryName, Icon, RequirePrivateProof, Description) VALUES
(N'Ví tiền & Bóp cầm tay', 'wallet', 1, N'Ví tiền, bóp tiền các loại'),
(N'Giấy tờ & Thẻ sinh viên', 'id-card', 1, N'CMND/CCCD, thẻ sinh viên, bằng lái xe, thẻ ngân hàng'),
(N'Thiết bị điện tử', 'laptop', 1, N'Laptop, máy tính bảng, điện thoại di động'),
(N'Tai nghe & Phụ kiện công nghệ', 'headphones', 1, N'Tai nghe Bluetooth, sạc dự phòng, chuột, USB'),
(N'Balo, Túi xách & Cặp', 'backpack', 1, N'Balo học sinh, túi chéo, cặp tài liệu'),
(N'Chìa khóa & Thẻ xe', 'key', 0, N'Chìa khóa xe, chìa khóa phòng trọ, móc khóa'),
(N'Áo khoác & Trang phục', 'shirt', 0, N'Áo khoác đồng phục, mũ bảo hiểm, găng tay'),
(N'Sách giáo trình & Dụng cụ học tập', 'book', 0, N'Sách, vở ghi chép, máy tính cầm tay Casio');
GO

-- 4. Locations (ID: 1 -> 10)
INSERT INTO dbo.Locations (Campus, Building, AreaName, Description) VALUES
(N'Cơ sở chính', N'Tòa Nhà Thư Viện', N'Thư viện tầng 2 - Khu bàn tự học', N'Khu tự học yên tĩnh dãy A'),
(N'Cơ sở chính', N'Tòa Nhà Thư Viện', N'Thư viện tầng 1 - Quầy mượn trả sách', N'Gần quầy thủ thư'),
(N'Cơ sở chính', N'Tòa A', N'Hội trường A lớn', N'Hội trường chính tầng 1'),
(N'Cơ sở chính', N'Tòa B', N'Phòng máy tính B302', N'Phòng thực hành CNTT'),
(N'Cơ sở chính', N'Tòa C', N'Phòng học lý thuyết C201', N'Dãy phòng học tầng 2'),
(N'Cơ sở chính', N'Khu Dịch Vụ', N'Canteen trường - Khu bàn ăn trung tâm', N'Khu vực ăn trưa sinh viên'),
(N'Cơ sở chính', N'Khu Thể Thao', N'Sân bóng rổ ngoài trời', N'Bên cạnh khán đài'),
(N'Cơ sở chính', N'Khu Thể Thao', N'Nhà thi đấu đa năng', N'Sàn thi đấu cầu lông'),
(N'Cơ sở chính', N'Bãi Xe', N'Bãi giữ xe sinh viên Cổng 1', N'Dãy để xe số 4'),
(N'Cơ sở chính', N'Tòa Hành Chính', N'Văn phòng một cửa - Phòng CTSV', N'Phòng 102 Tòa Nhà Điều Hành');
GO

-- 5. Items (ID: 1 -> 5) - Đã khớp chính xác UserID (5 = An, 6 = Mai, 7 = Phúc)
-- ItemID = 1: An (UserID = 5) báo mất ví (Lost -> CustodyType = 'NotApplicable')
INSERT INTO dbo.Items (UserID, CategoryID, LocationID, Title, Description, PrivateDescription, ItemType, LostFoundDate, Status, CustodyType, ContactPreference)
VALUES (
    5, 1, 1, 
    N'Làm rơi ví da nam màu nâu tại bàn tự học Thư viện tầng 2',
    N'Tôi ngồi học tại thư viện tầng 2 chiều ngày hôm qua, lúc ra về có để quên chiếc ví da màu nâu sẫm, bên ngoài có logo kim loại nhỏ.',
    N'Bên trong có CCCD tên Nguyễn Văn An, 1 thẻ ATM Vietcombank đuôi 4821 và khoảng 250.000 VNĐ tiền mặt.',
    'Lost', '2026-11-02 15:30:00', 'Approved_Searching', 'NotApplicable', 'InAppAndPhone'
);

-- ItemID = 2: Mai (UserID = 6) nhặt được ví tương tự (Found -> HandedToOffice)
INSERT INTO dbo.Items (UserID, CategoryID, LocationID, MatchedItemID, Title, Description, PrivateDescription, ItemType, LostFoundDate, Status, CustodyType, CurrentStorageLocation, ContactPreference)
VALUES (
    6, 1, 1, 1,
    N'Nhặt được ví da nam màu nâu tại khu tự học Thư viện',
    N'Chiều qua mình nhặt được một chiếc ví da nam màu nâu rơi dưới gầm ghế dãy bàn tự học Thư viện tầng 2. Mình đã mang bàn giao cho bàn Quầy thủ thư tầng 1.',
    N'Bên trong có thẻ sinh viên tên Nguyễn Văn An, CCCD và một thẻ ngân hàng màu xanh.',
    'Found', '2026-11-02 17:00:00', 'VerifyingClaim', 'HandedToOffice', N'Tủ đồ thất lạc Thư viện Tầng 1 - Ngăn A03', 'OfficeOnly'
);

-- Cập nhật liên kết 2 chiều cho ItemID = 1 trỏ sang ItemID = 2
UPDATE dbo.Items SET MatchedItemID = 2 WHERE ItemID = 1;

-- ItemID = 3: Thầy Quân (UserID = 3) quên máy tính Casio (Lost)
INSERT INTO dbo.Items (UserID, CategoryID, LocationID, Title, Description, PrivateDescription, ItemType, LostFoundDate, Status, CustodyType, ContactPreference)
VALUES (
    3, 8, 4,
    N'Quên máy tính Casio fx-580VN X tại bàn giáo viên phòng máy B302',
    N'Sau giờ dạy tiết 7-9 ngày thứ Hai, tôi có để quên một máy tính Casio màu đen trên bàn giáo viên phòng B302.',
    N'Mặt sau máy có dán sticker hình logo trường và viết tắt chữ GV.VMQ.',
    'Lost', '2026-11-01 16:45:00', 'Approved_Searching', 'NotApplicable', 'InAppAndPhone'
);

-- ItemID = 4: Phúc (UserID = 7) nhặt được tai nghe Bluetooth (Found -> SelfRetained)
INSERT INTO dbo.Items (UserID, CategoryID, LocationID, Title, Description, PrivateDescription, ItemType, LostFoundDate, Status, CustodyType, ContactPreference)
VALUES (
    7, 4, 6,
    N'Nhặt được hộp tai nghe Bluetooth màu trắng ở Canteen',
    N'Trưa nay tại bàn canteen số 12 mình có nhặt được 1 hộp tai nghe không dây màu trắng, vỏ có ốp silicon.',
    N'Ốp silicon màu xanh mint có móc khóa hình chú vịt vàng, tai bên trái bị trầy nhẹ ở đuôi.',
    'Found', '2026-11-03 11:45:00', 'Approved_Searching', 'SelfRetained', 'InAppAndPhone'
);

-- ItemID = 5: Bảo (UserID = 4) nhặt được chìa khóa xe tại bãi xe (Found -> PendingApproval để test màn hình duyệt bài của Staff)
INSERT INTO dbo.Items (UserID, CategoryID, LocationID, Title, Description, PrivateDescription, ItemType, LostFoundDate, Status, CustodyType, ContactPreference)
VALUES (
    4, 6, 9,
    N'Nhặt được chùm chìa khóa xe Honda kèm thẻ giữ xe ở Cổng 1',
    N'Lúc lấy xe ra về mình thấy chùm chìa khóa rơi ngay lối đi dãy số 4 bãi xe Cổng 1.',
    N'Chìa khóa Smartkey Honda có bọc da màu đen, kèm móc khóa hình nhân vật One Piece.',
    'Found', '2026-11-04 17:15:00', 'PendingApproval', 'SelfRetained', 'InAppAndPhone'
);
GO

-- 6. ItemImages
INSERT INTO dbo.ItemImages (ItemID, ImageUrl, IsBlurredSensitive, IsThumbnail) VALUES
(1, 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600', 0, 1),
(2, 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600', 1, 1),
(3, 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?w=600', 0, 1),
(4, 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600', 0, 1),
(5, 'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=600', 0, 1);
GO

-- 7. ItemMatches (Cặp ví Lost #1 và Found #2 đã được xác nhận khớp)
INSERT INTO dbo.ItemMatches (LostItemID, FoundItemID, MatchScore, MatchReason, Status)
VALUES (
    1, 2, 100.00, 
    N'Cùng danh mục Ví tiền; Cùng địa điểm Thư viện tầng 2; Chênh lệch thời gian 1.5 giờ', 
    'Confirmed'
);
GO

-- 8. Claims (An - UserID = 5 gửi yêu cầu nhận lại ví ở ItemID = 2)
INSERT INTO dbo.Claims (ItemID, UserID, ProofDescription, ContactPhone, Status, ReviewedBy, ReviewedAt, ReviewNote)
VALUES (
    2, 5,
    N'Tôi là chủ nhân của chiếc ví. Trong ví có CCCD mang tên Nguyễn Văn An, MSSV 2280600456, và 1 thẻ ATM Vietcombank có 4 số cuối là 4821.',
    '0904000002', 'Approved', 2, '2026-11-03 08:00:00', N'Đã đối chiếu thông tin CCCD và số đuôi thẻ ngân hàng trùng khớp 100%.'
);
GO

-- 9. ClaimProofImages (Ảnh bằng chứng An đính kèm)
INSERT INTO dbo.ClaimProofImages (ClaimID, ImageUrl, Caption)
VALUES (1, 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=600', N'Ảnh chụp thẻ sinh viên bản mềm trên app trường');
GO

-- 10. HandoverRecords (Cô Bích - StaffID = 2 bàn giao cho An - ReceiverID = 5)
INSERT INTO dbo.HandoverRecords (ClaimID, StaffID, ReceiverID, HandoverDate, HandoverLocation, ReceiverSignatureHash, Note, Confirmed)
VALUES (
    1, 2, 5, 
    '2026-11-03 08:30:00',
    N'Quầy quản lý bạn đọc Thư viện Tầng 1',
    'OTP-VERIFIED-884920',
    N'Sinh viên Nguyễn Văn An đã ký xác nhận nhận lại đầy đủ tài sản gồm ví, giấy tờ tùy thân và tiền mặt.',
    1
);
GO

-- 11. Notifications (Đúng ID: 5 = An, 6 = Mai, 7 = Phúc)
INSERT INTO dbo.Notifications (UserID, Title, Message, LinkUrl, Type) VALUES
(5, N'Tìm thấy đồ khớp với tin báo mất của bạn!', N'Hệ thống phát hiện 1 chiếc ví da màu nâu được nhặt thấy tại Thư viện tầng 2.', '/items/2', 'MatchSuggestion'),
(5, N'Yêu cầu nhận đồ đã được chấp thuận', N'Yêu cầu nhận lại ví của bạn tại Thư viện đã được nhân viên chấp thuận. Vui lòng đến Quầy thủ thư Tầng 1 để nhận lại đồ.', '/claims/1', 'ClaimApproved'),
(6, N'Đồ bạn nhặt được đã bàn giao thành công', N'Chiếc ví bạn nhặt được tại Thư viện đã được trao trả tận tay cho chủ nhân. Bạn được cộng +10 điểm uy tín!', '/items/2', 'HandoverComplete');
GO

-- 12. Reports (Dữ liệu mẫu báo cáo vi phạm cho màn hình quản trị Staff/Admin)
INSERT INTO dbo.Reports (ReporterID, ItemID, ReportCategory, Reason, Status)
VALUES (
    4, 4, 'SensitiveDataLeak', 
    N'Hình ảnh minh họa hơi mờ, nhờ quản trị viên kiểm tra giúp xem có bị dính thông tin cá nhân trên hóa đơn phía sau không.', 
    'Pending'
);
GO

-- 13. AuditLogs (Nhật ký kiểm toán hệ thống)
INSERT INTO dbo.AuditLogs (UserID, Action, TableName, RecordID, IpAddress, OldData, NewData) VALUES
(2, 'APPROVE_CLAIM', 'Claims', 1, '192.168.1.15', '{"Status":"Pending"}', '{"Status":"Approved","ReviewedBy":2}'),
(2, 'CREATE_HANDOVER', 'HandoverRecords', 1, '192.168.1.15', NULL, '{"ClaimID":1,"ReceiverID":5,"Confirmed":true}');
GO

-- =========================================================================
-- KIỂM TRA NHANH KẾT QUẢ SAU KHI CHẠY SCRIPT
-- =========================================================================
SELECT * FROM dbo.vw_SystemDashboardStats;
SELECT * FROM dbo.vw_ItemDetails;
SELECT * FROM dbo.ItemStatusHistory ORDER BY HistoryID;
GO
