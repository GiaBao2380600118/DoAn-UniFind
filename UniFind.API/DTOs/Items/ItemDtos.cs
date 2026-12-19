using System.ComponentModel.DataAnnotations;

namespace UniFind.API.DTOs.Items
{
    public class ItemDto
    {
        public int ItemID { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string ItemType { get; set; } = string.Empty;
        public DateTime LostFoundDate { get; set; }
        public string Status { get; set; } = string.Empty;
        public string CustodyType { get; set; } = string.Empty;
        public string? CurrentStorageLocation { get; set; }
        public DateTime CreatedAt { get; set; }

        public int UserID { get; set; }
        public string UserFullName { get; set; } = string.Empty;

        public int CategoryID { get; set; }
        public string CategoryName { get; set; } = string.Empty;

        public int LocationID { get; set; }
        public string LocationName { get; set; } = string.Empty;

        public List<string> ImageUrls { get; set; } = new List<string>();
    }

    public class ItemDetailDto : ItemDto
    {
        // Chỉ trả về nếu người xem là chủ sở hữu hoặc Staff/Admin
        public string? PrivateDescription { get; set; }
    }

    public class CreateItemDto
    {
        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        // Đặc điểm nhận dạng riêng tư (bảo mật)
        public string? PrivateDescription { get; set; }

        [Required]
        [RegularExpression("^(Lost|Found)$", ErrorMessage = "ItemType chỉ có thể là 'Lost' hoặc 'Found'")]
        public string ItemType { get; set; } = "Lost";

        public DateTime LostFoundDate { get; set; } = DateTime.UtcNow;

        [Required]
        public int CategoryID { get; set; }

        [Required]
        public int LocationID { get; set; }

        public string CustodyType { get; set; } = "SelfRetained";
        public string? CurrentStorageLocation { get; set; }

        public List<string>? ImageUrls { get; set; }
    }

    public class ItemFilterDto
    {
        public string? Keyword { get; set; }
        public int? CategoryID { get; set; }
        public int? LocationID { get; set; }
        public string? ItemType { get; set; } // Lost hoặc Found
        public string? Status { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
        public int PageNumber { get; set; } = 1;
        public int PageSize { get; set; } = 12;
    }

    public class PagedResult<T>
    {
        public List<T> Items { get; set; } = new List<T>();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
    }

    public class MatchedItemDto
    {
        public ItemDto Item { get; set; } = new ItemDto();
        public int MatchScore { get; set; } // 0 - 100
        public List<string> MatchReasons { get; set; } = new List<string>();
    }

    public class AnalyzeItemRequestDto
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string ItemType { get; set; } = "Lost"; // 'Lost' hoặc 'Found'
    }

    public class ItemAnalysisResultDto
    {
        public int? SuggestedCategoryID { get; set; }
        public string SuggestedCategoryName { get; set; } = string.Empty;
        public string Color { get; set; } = string.Empty;
        public string Brand { get; set; } = string.Empty;
        public string Material { get; set; } = string.Empty;
        public List<string> Keywords { get; set; } = new List<string>();
        public string Summary { get; set; } = string.Empty;
        public string SecurityTip { get; set; } = string.Empty;
    }

    public class AiChatRequestDto
    {
        public string Message { get; set; } = string.Empty;
    }

    public class AiChatMatchDto
    {
        public int ItemID { get; set; }
        public string Title { get; set; } = string.Empty;
        public string ItemType { get; set; } = string.Empty;
        public string LocationName { get; set; } = string.Empty;
        public string CategoryName { get; set; } = string.Empty;
        public string AuthorName { get; set; } = string.Empty;
        public string? ContactInfo { get; set; }
        public int MatchScore { get; set; }
        public List<string> MatchReasons { get; set; } = new List<string>();
    }

    public class AiChatResponseDto
    {
        public string Reply { get; set; } = string.Empty;
        public List<AiChatMatchDto> Matches { get; set; } = new List<AiChatMatchDto>();
    }

    public class AnalyzeImageRequestDto
    {
        public string FileName { get; set; } = string.Empty;
        public string DominantColor { get; set; } = "Chưa xác định";
        public string ItemType { get; set; } = "Lost";
    }

    public class AnalyzeImageResultDto
    {
        public string SuggestedTitle { get; set; } = string.Empty;
        public string SuggestedDescription { get; set; } = string.Empty;
        public int? SuggestedCategoryID { get; set; }
        public string SuggestedCategoryName { get; set; } = string.Empty;
        public string DetectedColor { get; set; } = string.Empty;
    }
}

