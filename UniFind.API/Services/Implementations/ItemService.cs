using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using UniFind.API.Data;
using UniFind.API.DTOs.Items;
using UniFind.API.Hubs;
using UniFind.API.Models.Entities;
using UniFind.API.Services.Interfaces;

namespace UniFind.API.Services.Implementations
{
    public class ItemService : IItemService
    {
        private readonly UniFindDbContext _context;
        private readonly IEmailService _emailService;
        private readonly IHubContext<UniFindHub> _hubContext;
        private readonly IConfiguration _configuration;
        private static readonly HttpClient _httpClient = new HttpClient();

        public ItemService(UniFindDbContext context, IEmailService emailService, IHubContext<UniFindHub> hubContext, IConfiguration configuration)
        {
            _context = context;
            _emailService = emailService;
            _hubContext = hubContext;
            _configuration = configuration;
        }

        public async Task<PagedResult<ItemDto>> GetItemsAsync(ItemFilterDto filter)
        {
            var query = _context.Items
                .Include(i => i.User)
                .Include(i => i.Category)
                .Include(i => i.Location)
                .Include(i => i.Images)
                .AsQueryable();

            // Nếu không truyền status cụ thể, chỉ hiển thị bài đã duyệt
            if (string.IsNullOrWhiteSpace(filter.Status))
            {
                query = query.Where(i => i.Status == "Approved_Searching" || i.Status == "VerifyingClaim");
            }
            else
            {
                query = query.Where(i => i.Status == filter.Status);
            }

            if (!string.IsNullOrWhiteSpace(filter.ItemType))
            {
                query = query.Where(i => i.ItemType.ToLower() == filter.ItemType.ToLower());
            }

            if (filter.CategoryID.HasValue && filter.CategoryID.Value > 0)
            {
                query = query.Where(i => i.CategoryID == filter.CategoryID.Value);
            }

            if (filter.LocationID.HasValue && filter.LocationID.Value > 0)
            {
                query = query.Where(i => i.LocationID == filter.LocationID.Value);
            }

            if (!string.IsNullOrWhiteSpace(filter.Keyword))
            {
                var kw = filter.Keyword.Trim().ToLower();
                query = query.Where(i => i.Title.ToLower().Contains(kw) || i.Description.ToLower().Contains(kw));
            }

            if (filter.FromDate.HasValue)
            {
                query = query.Where(i => i.LostFoundDate >= filter.FromDate.Value);
            }

            if (filter.ToDate.HasValue)
            {
                query = query.Where(i => i.LostFoundDate <= filter.ToDate.Value);
            }

            var totalCount = await query.CountAsync();

            var items = await query
                .OrderByDescending(i => i.CreatedAt)
                .Skip((filter.PageNumber - 1) * filter.PageSize)
                .Take(filter.PageSize)
                .Select(i => new ItemDto
                {
                    ItemID = i.ItemID,
                    Title = i.Title,
                    Description = i.Description,
                    ItemType = i.ItemType,
                    LostFoundDate = i.LostFoundDate,
                    Status = i.Status,
                    CustodyType = i.CustodyType,
                    CurrentStorageLocation = i.CurrentStorageLocation,
                    CreatedAt = i.CreatedAt,
                    UserID = i.UserID,
                    UserFullName = i.User != null ? i.User.FullName : string.Empty,
                    CategoryID = i.CategoryID,
                    CategoryName = i.Category != null ? i.Category.CategoryName : string.Empty,
                    LocationID = i.LocationID,
                    LocationName = i.Location != null ? $"{i.Location.Building} - {i.Location.AreaName}" : string.Empty,
                    ImageUrls = i.Images.Select(img => img.ImageUrl).ToList()
                })
                .ToListAsync();

            return new PagedResult<ItemDto>
            {
                Items = items,
                TotalCount = totalCount,
                PageNumber = filter.PageNumber,
                PageSize = filter.PageSize
            };
        }

        public async Task<ItemDetailDto?> GetItemByIdAsync(int id, int? currentUserId, string? currentUserRole)
        {
            var item = await _context.Items
                .Include(i => i.User)
                .Include(i => i.Category)
                .Include(i => i.Location)
                .Include(i => i.Images)
                .FirstOrDefaultAsync(i => i.ItemID == id);

            if (item == null) return null;

            var dto = new ItemDetailDto
            {
                ItemID = item.ItemID,
                Title = item.Title,
                Description = item.Description,
                ItemType = item.ItemType,
                LostFoundDate = item.LostFoundDate,
                Status = item.Status,
                CustodyType = item.CustodyType,
                CurrentStorageLocation = item.CurrentStorageLocation,
                CreatedAt = item.CreatedAt,
                UserID = item.UserID,
                UserFullName = item.User?.FullName ?? string.Empty,
                CategoryID = item.CategoryID,
                CategoryName = item.Category?.CategoryName ?? string.Empty,
                LocationID = item.LocationID,
                LocationName = item.Location != null ? $"{item.Location.Building} - {item.Location.AreaName}" : string.Empty,
                ImageUrls = item.Images.Select(img => img.ImageUrl).ToList()
            };

            // QUY TẮC BẢO MẬT: Chỉ trả PrivateDescription nếu là người tạo hoặc Staff/Admin
            bool canViewPrivate = (currentUserId.HasValue && currentUserId.Value == item.UserID)
                                  || currentUserRole == "Admin"
                                  || currentUserRole == "Staff";

            if (canViewPrivate)
            {
                dto.PrivateDescription = item.PrivateDescription;
            }

            return dto;
        }

        public async Task<ItemDto> CreateItemAsync(CreateItemDto dto, int userId)
        {
            var item = new Item
            {
                UserID = userId,
                CategoryID = dto.CategoryID,
                LocationID = dto.LocationID,
                Title = dto.Title.Trim(),
                Description = dto.Description.Trim(),
                PrivateDescription = dto.PrivateDescription?.Trim(),
                ItemType = dto.ItemType,
                LostFoundDate = dto.LostFoundDate,
                Status = "Approved_Searching", // Mặc định tự động duyệt trong bản MVP (hoặc "PendingApproval" nếu cần duyệt)
                CustodyType = dto.CustodyType,
                CurrentStorageLocation = dto.CurrentStorageLocation,
                CreatedAt = DateTime.UtcNow
            };

            if (dto.ImageUrls != null && dto.ImageUrls.Count > 0)
            {
                bool isThumb = true;
                foreach (var url in dto.ImageUrls)
                {
                    item.Images.Add(new ItemImage
                    {
                        ImageUrl = url,
                        IsThumbnail = isThumb,
                        UploadedAt = DateTime.UtcNow
                    });
                    isThumb = false;
                }
            }

            _context.Items.Add(item);
            await _context.SaveChangesAsync();

            // Tự động quét AI Match và gửi thông báo + Email nếu có bài khớp >= 50%
            var matches = await GetSmartMatchesAsync(item.ItemID);
            foreach (var m in matches.Where(x => x.MatchScore >= 50).Take(3))
            {
                var matchNoti = new Notification
                {
                    UserID = m.Item.UserID,
                    Title = "Tìm thấy đồ khớp với bài đăng của bạn!",
                    Message = $"Hệ thống phát hiện bài đăng '{item.Title}' khớp {m.MatchScore}% với bài '{m.Item.Title}'.",
                    LinkUrl = $"/items/{item.ItemID}",
                    Type = "MatchSuggestion",
                    CreatedAt = DateTime.UtcNow
                };
                _context.Notifications.Add(matchNoti);

                await _hubContext.Clients.Group($"user_{m.Item.UserID}").SendAsync("ReceiveNotification", new
                {
                    matchNoti.NotificationID,
                    matchNoti.Title,
                    matchNoti.Message,
                    matchNoti.LinkUrl,
                    matchNoti.IsRead,
                    matchNoti.Type,
                    matchNoti.CreatedAt
                });

                var targetUser = await _context.Users.FindAsync(m.Item.UserID);
                if (!string.IsNullOrWhiteSpace(targetUser?.Email))
                {
                    await _emailService.SendEmailAsync(
                        targetUser.Email,
                        $"[UniFind] Phát hiện đồ khớp {m.MatchScore}%: {item.Title}",
                        $"<h3>Xin chào {targetUser.FullName},</h3><p>Hệ thống UniFind vừa phát hiện bài đăng mới <b>{item.Title}</b> khớp <b>{m.MatchScore}%</b> với bài đăng của bạn.</p><p>Vui lòng truy cập hệ thống để kiểm tra và xác nhận.</p>"
                    );
                }
            }
            if (matches.Any(x => x.MatchScore >= 50))
            {
                await _context.SaveChangesAsync();
            }

            // Lấy lại kèm thông tin liên quan
            return (await GetItemByIdAsync(item.ItemID, userId, null))!;
        }

        public async Task<bool> UpdateItemStatusAsync(int itemId, string newStatus, int changedByUserId, string? reason)
        {
            var item = await _context.Items.FindAsync(itemId);
            if (item == null) return false;

            var oldStatus = item.Status;
            item.Status = newStatus;
            item.UpdatedAt = DateTime.UtcNow;

            _context.ItemStatusHistories.Add(new ItemStatusHistory
            {
                ItemID = itemId,
                ChangedBy = changedByUserId,
                OldStatus = oldStatus,
                NewStatus = newStatus,
                Reason = reason,
                ChangedAt = DateTime.UtcNow
            });

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<ItemDto>> GetMyItemsAsync(int userId)
        {
            return await _context.Items
                .Where(i => i.UserID == userId)
                .Include(i => i.Category)
                .Include(i => i.Location)
                .Include(i => i.Images)
                .OrderByDescending(i => i.CreatedAt)
                .Select(i => new ItemDto
                {
                    ItemID = i.ItemID,
                    Title = i.Title,
                    Description = i.Description,
                    ItemType = i.ItemType,
                    LostFoundDate = i.LostFoundDate,
                    Status = i.Status,
                    CustodyType = i.CustodyType,
                    CurrentStorageLocation = i.CurrentStorageLocation,
                    CreatedAt = i.CreatedAt,
                    UserID = i.UserID,
                    UserFullName = i.User != null ? i.User.FullName : string.Empty,
                    CategoryID = i.CategoryID,
                    CategoryName = i.Category != null ? i.Category.CategoryName : string.Empty,
                    LocationID = i.LocationID,
                    LocationName = i.Location != null ? $"{i.Location.Building} - {i.Location.AreaName}" : string.Empty,
                    ImageUrls = i.Images.Select(img => img.ImageUrl).ToList()
                })
                .ToListAsync();
        }

        public async Task<List<MatchedItemDto>> GetSmartMatchesAsync(int itemId)
        {
            var source = await _context.Items
                .Include(i => i.Category)
                .Include(i => i.Location)
                .FirstOrDefaultAsync(i => i.ItemID == itemId);

            if (source == null) return new List<MatchedItemDto>();

            var targetType = source.ItemType == "Lost" ? "Found" : "Lost";

            var candidates = await _context.Items
                .Include(i => i.User)
                .Include(i => i.Category)
                .Include(i => i.Location)
                .Include(i => i.Images)
                .Where(i => i.ItemID != itemId
                            && i.ItemType == targetType
                            && (i.Status == "Approved_Searching" || i.Status == "VerifyingClaim"))
                .ToListAsync();

            var sourceTokens = ExtractKeywords($"{source.Title} {source.Description}");
            var results = new List<MatchedItemDto>();

            foreach (var c in candidates)
            {
                int score = 0;
                var reasons = new List<string>();

                // 1. Category match (+35)
                if (c.CategoryID == source.CategoryID)
                {
                    score += 35;
                    reasons.Add($"Cùng danh mục: {c.Category?.CategoryName}");
                }

                // 2. Location match (+25 exact, +15 same building)
                if (c.LocationID == source.LocationID)
                {
                    score += 25;
                    reasons.Add($"Cùng khu vực: {c.Location?.AreaName}");
                }
                else if (c.Location != null && source.Location != null && c.Location.Building == source.Location.Building)
                {
                    score += 15;
                    reasons.Add($"Cùng tòa nhà: {c.Location.Building}");
                }

                // 3. Semantic keyword overlap (+up to 30)
                var candidateTokens = ExtractKeywords($"{c.Title} {c.Description}");
                var commonTokens = sourceTokens.Intersect(candidateTokens).ToList();
                if (commonTokens.Count > 0)
                {
                    int kwScore = Math.Min(30, commonTokens.Count * 8);
                    score += kwScore;
                    reasons.Add($"Trùng từ khóa: {string.Join(", ", commonTokens.Take(5))}");
                }

                // 4. Time proximity & directional logic (FoundDate >= LostDate is logical)
                bool isChronologicalValid = source.ItemType == "Lost"
                    ? c.LostFoundDate >= source.LostFoundDate.AddHours(-12)
                    : c.LostFoundDate <= source.LostFoundDate.AddHours(12);

                var daysDiff = Math.Abs((c.LostFoundDate - source.LostFoundDate).TotalDays);
                if (isChronologicalValid && daysDiff <= 2)
                {
                    score += 15;
                    reasons.Add(source.ItemType == "Lost"
                        ? "Nhặt được ngay sau thời điểm bị mất"
                        : "Bị mất ngay trước thời điểm nhặt được");
                }
                else if (isChronologicalValid && daysDiff <= 7)
                {
                    score += 8;
                    reasons.Add("Thời gian hợp lý (trong cùng tuần)");
                }

                if (score >= 25)
                {
                    results.Add(new MatchedItemDto
                    {
                        MatchScore = Math.Min(99, score),
                        MatchReasons = reasons,
                        Item = new ItemDto
                        {
                            ItemID = c.ItemID,
                            Title = c.Title,
                            Description = c.Description,
                            ItemType = c.ItemType,
                            LostFoundDate = c.LostFoundDate,
                            Status = c.Status,
                            CustodyType = c.CustodyType,
                            CurrentStorageLocation = c.CurrentStorageLocation,
                            CreatedAt = c.CreatedAt,
                            UserID = c.UserID,
                            UserFullName = c.User?.FullName ?? string.Empty,
                            CategoryID = c.CategoryID,
                            CategoryName = c.Category?.CategoryName ?? string.Empty,
                            LocationID = c.LocationID,
                            LocationName = c.Location != null ? $"{c.Location.Building} - {c.Location.AreaName}" : string.Empty,
                            ImageUrls = c.Images.Select(img => img.ImageUrl).ToList()
                        }
                    });
                }
            }

            return results.OrderByDescending(r => r.MatchScore).Take(5).ToList();
        }

        public async Task<ItemAnalysisResultDto> AnalyzeItemWithAiAsync(AnalyzeItemRequestDto request)
        {
            var text = $"{request.Title} {request.Description}".ToLower();
            var categories = await _context.Categories.Where(c => c.IsActive).ToListAsync();

            // 1. Detect Category
            int? suggestedCatId = null;
            string suggestedCatName = "Khác";
            var catRules = new Dictionary<string[], string>
            {
                { new[] { "ví", "bóp", "tiền" }, "Ví tiền" },
                { new[] { "thẻ", "cccd", "cmnd", "giấy tờ", "bằng lái", "atm" }, "Giấy tờ" },
                { new[] { "laptop", "điện thoại", "iphone", "samsung", "ipad", "máy tính bảng", "macbook", "dell", "asus" }, "Thiết bị điện tử" },
                { new[] { "tai nghe", "airpods", "sạc", "chuột", "usb", "cáp", "loa" }, "Tai nghe" },
                { new[] { "balo", "túi", "cặp", "túi xách" }, "Balo" },
                { new[] { "chìa khóa", "khóa", "thẻ xe" }, "Chìa khóa" },
                { new[] { "áo", "mũ", "nón", "găng tay", "áo khoác" }, "Áo khoác" },
                { new[] { "sách", "giáo trình", "vở", "casio", "máy tính cầm tay", "bút" }, "Sách" }
            };

            foreach (var rule in catRules)
            {
                if (rule.Key.Any(k => text.Contains(k)))
                {
                    var matchedCat = categories.FirstOrDefault(c => c.CategoryName.ToLower().Contains(rule.Value.ToLower()));
                    if (matchedCat != null)
                    {
                        suggestedCatId = matchedCat.CategoryID;
                        suggestedCatName = matchedCat.CategoryName;
                        break;
                    }
                }
            }

            // 2. Detect Color
            var colors = new[] { "đen", "trắng", "nâu", "xanh dương", "xanh lá", "xanh", "đỏ", "vàng", "hồng", "tím", "xám", "bạc", "cam" };
            var foundColors = colors.Where(c => text.Contains(c)).Distinct().ToList();
            string colorStr = foundColors.Count > 0 ? string.Join(", ", foundColors) : "Chưa xác định";

            // 3. Detect Brand
            var brands = new[] { "apple", "iphone", "airpods", "macbook", "samsung", "sony", "casio", "dell", "asus", "hp", "lenovo", "xiaomi", "oppo", "logitech", "gucci", "lv", "nike", "adidas" };
            var foundBrands = brands.Where(b => text.Contains(b)).Select(b => char.ToUpper(b[0]) + b.Substring(1)).Distinct().ToList();
            string brandStr = foundBrands.Count > 0 ? string.Join(", ", foundBrands) : "Không rõ";

            // 4. Detect Material
            var materials = new[] { "da", "vải", "nhựa", "kim loại", "inox", "nhôm", "kính", "silicon", "gỗ" };
            var foundMaterials = materials.Where(m => text.Contains($" {m}") || text.StartsWith(m)).Distinct().ToList();
            string materialStr = foundMaterials.Count > 0 ? string.Join(", ", foundMaterials) : "Thông thường";

            // 5. Keywords
            var keywords = ExtractKeywords(text).Take(8).ToList();

            string securityTip = request.ItemType == "Found"
                ? "Lưu ý cho người nhặt được: Không nên công khai số tiền, số đuôi thẻ hoặc tên trên giấy tờ ở phần Mô tả công khai. Hãy đưa vào ô 'Đặc điểm nhận dạng riêng tư' để đối chiếu chống nhận vơ!"
                : "Gợi ý cho người mất đồ: Mô tả rõ màu sắc, vị trí rơi và thời gian giúp AI tăng độ chính xác khi ghép đôi với các tin nhặt được.";

            return new ItemAnalysisResultDto
            {
                SuggestedCategoryID = suggestedCatId,
                SuggestedCategoryName = suggestedCatName,
                Color = colorStr,
                Brand = brandStr,
                Material = materialStr,
                Keywords = keywords,
                Summary = $"Đồ vật thuộc nhóm '{suggestedCatName}', màu {colorStr}, thương hiệu {brandStr}, chất liệu {materialStr}.",
                SecurityTip = securityTip
            };
        }

        private static HashSet<string> ExtractKeywords(string input)
        {
            var stopWords = new HashSet<string>
            {
                "tôi", "mình", "em", "có", "bị", "mất", "rơi", "nhặt", "được", "tại", "ở", "trong", "ngoài",
                "của", "và", "là", "một", "chiếc", "cái", "này", "đó", "khi", "lúc", "ngày", "hôm", "qua", "nay",
                "với", "cho", "xin", "lại", "ạ", "nhé", "về", "trên", "dưới", "bên", "khu", "vực", "phòng"
            };

            var separators = new[] { ' ', ',', '.', '!', '?', ';', ':', '-', '(', ')', '/', '\n', '\r', '\t' };
            var tokens = input.ToLower()
                .Split(separators, StringSplitOptions.RemoveEmptyEntries)
                .Where(t => t.Length >= 2 && !stopWords.Contains(t))
                .ToHashSet();

            return tokens;
        }

        public async Task<AiChatResponseDto> AiChatAsync(AiChatRequestDto request)
        {
            var msg = request.Message.Trim();
            var lower = msg.ToLower();

            // 1. FAQ / Quy trình / Hỗ trợ
            if (lower.Contains("hotline") || lower.Contains("liên hệ trường") || lower.Contains("số điện thoại hỗ trợ"))
            {
                return new AiChatResponseDto
                {
                    Reply = "Bạn có thể liên hệ trực tiếp **Hotline hỗ trợ UniFind: 0905377495** hoặc đến trực tiếp **Phòng CTSV (Phòng 102 Tòa Hành Chính)** / **Quầy thủ thư Thư viện Tầng 1** để được hỗ trợ nhé!"
                };
            }

            if (lower.Contains("quy trình") || lower.Contains("nhận lại đồ") || lower.Contains("cách lấy lại") || lower.Contains("làm sao để nhận"))
            {
                return new AiChatResponseDto
                {
                    Reply = "📋 **Quy trình nhận lại đồ tại UniFind gồm 3 bước:**\n1. Tìm bài đăng nhặt được khớp với đồ của bạn.\n2. Bấm **'Đây là đồ của tôi – Gửi yêu cầu nhận lại'** và nhập đặc điểm bí mật để đối chiếu.\n3. Sau khi người giữ đồ hoặc Staff duyệt, bạn mang thẻ sinh viên/CCCD đến nhận và ký biên bản bàn giao!"
                };
            }

            if (lower.Contains("đăng tin") || lower.Contains("báo mất") || lower.Contains("nhặt được thì làm sao"))
            {
                return new AiChatResponseDto
                {
                    Reply = "📝 Bạn chỉ cần bấm nút **'+ Đăng tin mới'** trên thanh menu, chọn **'Tôi bị mất đồ'** hoặc **'Tôi nhặt được đồ'**, nhập mô tả (có thể dùng nút **AI Phân tích thuộc tính** cho nhanh) rồi gửi bài nhé!"
                };
            }

            // 2. Tìm kiếm & Chấm điểm % Match
            string? targetType = null;
            if (lower.Contains("nào bị mất") || lower.Contains("ai mất") || lower.Contains("đang mất") || lower.Contains("nhặt được") || lower.Contains("lượm được"))
            {
                targetType = "Lost"; // Hỏi về đồ đang bị mất hoặc mình nhặt được -> tìm trong tin Lost
            }
            else if (lower.Contains("tôi bị mất") || lower.Contains("mình bị mất") || lower.Contains("em bị mất") || lower.Contains("làm rơi") || lower.Contains("để quên"))
            {
                targetType = "Found"; // Mình bị mất -> tìm trong tin Found
            }

            var analysis = await AnalyzeItemWithAiAsync(new AnalyzeItemRequestDto { Title = msg, Description = msg });
            var queryTokens = ExtractKeywords(msg);

            var candidatesQuery = _context.Items
                .Include(i => i.User)
                .Include(i => i.Category)
                .Include(i => i.Location)
                .Where(i => i.Status == "Approved_Searching" || i.Status == "VerifyingClaim");

            if (targetType != null)
            {
                candidatesQuery = candidatesQuery.Where(i => i.ItemType == targetType);
            }

            var candidates = await candidatesQuery.ToListAsync();
            var matches = new List<AiChatMatchDto>();

            foreach (var c in candidates)
            {
                int score = 0;
                var reasons = new List<string>();

                if (analysis.SuggestedCategoryID.HasValue && c.CategoryID == analysis.SuggestedCategoryID.Value)
                {
                    score += 35;
                    reasons.Add($"Cùng danh mục {c.Category?.CategoryName}");
                }

                if (c.Location != null)
                {
                    var locText = $"{c.Location.Building} {c.Location.AreaName}".ToLower();
                    if (queryTokens.Any(t => locText.Contains(t)))
                    {
                        score += 25;
                        reasons.Add($"Khớp khu vực {c.Location.AreaName}");
                    }
                }

                var itemTokens = ExtractKeywords($"{c.Title} {c.Description}");
                var common = queryTokens.Intersect(itemTokens).ToList();
                if (common.Count > 0)
                {
                    score += Math.Min(35, common.Count * 10);
                    reasons.Add($"Trùng từ khóa: {string.Join(", ", common.Take(4))}");
                }

                if (score >= 20)
                {
                    string contact = c.CustodyType == "HandedToOffice" && !string.IsNullOrWhiteSpace(c.CurrentStorageLocation)
                        ? $"Lưu kho tại: {c.CurrentStorageLocation}"
                        : (!string.IsNullOrWhiteSpace(c.User?.Phone) ? $"SĐT: {c.User.Phone}" : $"Liên hệ qua bài đăng ({c.User?.FullName})");

                    matches.Add(new AiChatMatchDto
                    {
                        ItemID = c.ItemID,
                        Title = c.Title,
                        ItemType = c.ItemType,
                        LocationName = c.Location != null ? $"{c.Location.Building} - {c.Location.AreaName}" : string.Empty,
                        CategoryName = c.Category?.CategoryName ?? string.Empty,
                        AuthorName = c.User?.FullName ?? string.Empty,
                        ContactInfo = contact,
                        MatchScore = Math.Min(99, score),
                        MatchReasons = reasons
                    });
                }
            }

            var topMatches = matches.OrderByDescending(m => m.MatchScore).Take(4).ToList();

            // Nếu đã cấu hình Gemini API Key trong appsettings.json -> Gọi Gemini thật để trả lời tự nhiên
            var geminiKey = _configuration["GeminiSettings:ApiKey"];
            var geminiModel = _configuration["GeminiSettings:Model"] ?? "gemini-2.5-flash";
            if (!string.IsNullOrWhiteSpace(geminiKey))
            {
                try
                {
                    var contextSummary = topMatches.Count > 0
                        ? string.Join("; ", topMatches.Select(m => $"[{m.ItemType}] {m.Title} ({m.MatchScore}% Match, {m.LocationName})"))
                        : "Chưa có bài đăng nào khớp trong CSDL.";

                    var prompt = $"Bạn là Trợ lý UniFind hỗ trợ tìm đồ thất lạc trong trường đại học. Người dùng hỏi: \"{msg}\". Kết quả tìm trong CSDL: {contextSummary}. Hãy trả lời ngắn gọn, thân thiện bằng tiếng Việt (tối đa 3 câu).";
                    var url = $"https://generativelanguage.googleapis.com/v1beta/models/{geminiModel}:generateContent?key={geminiKey}";
                    var payload = new { contents = new[] { new { parts = new[] { new { text = prompt } } } } };

                    var resp = await _httpClient.PostAsJsonAsync(url, payload);
                    if (resp.IsSuccessStatusCode)
                    {
                        var json = await resp.Content.ReadFromJsonAsync<JsonElement>();
                        var aiText = json.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
                        if (!string.IsNullOrWhiteSpace(aiText))
                        {
                            return new AiChatResponseDto { Reply = aiText, Matches = topMatches };
                        }
                    }
                }
                catch { /* Fallback về bộ máy local nếu lỗi mạng/key */ }
            }

            if (topMatches.Count > 0)
            {
                return new AiChatResponseDto
                {
                    Reply = $"🤖 Tôi đã quét toàn bộ hệ thống và tìm thấy **{topMatches.Count} bài đăng phù hợp nhất** với mô tả của bạn! Bạn có thể bấm vào từng thẻ bên dưới để xem chi tiết và liên hệ ngay:",
                    Matches = topMatches
                };
            }

            return new AiChatResponseDto
            {
                Reply = "🤔 Hiện tại tôi chưa tìm thấy bài đăng nào trùng khớp hoàn toàn với mô tả của bạn trong hệ thống. Bạn hãy bấm **'+ Đăng tin mới'** để hệ thống lưu lại và tự động thông báo ngay khi có người đăng tin khớp nhé! (Hoặc gọi Hotline **0905377495** nếu cần hỗ trợ gấp)."
            };
        }

        public async Task<List<Category>> GetCategoriesAsync()
        {
            return await _context.Categories.Where(c => c.IsActive).ToListAsync();
        }

        public async Task<List<Location>> GetLocationsAsync()
        {
            return await _context.Locations.Where(l => l.IsActive).ToListAsync();
        }
    }
}

