using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniFind.API.DTOs.Items;
using UniFind.API.Services.Interfaces;

namespace UniFind.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ItemsController : ControllerBase
    {
        private readonly IItemService _itemService;

        public ItemsController(IItemService itemService)
        {
            _itemService = itemService;
        }

        private (int? userId, string? role) GetCurrentUserContext()
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int? userId = int.TryParse(userIdStr, out var id) ? id : null;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;
            return (userId, role);
        }

        /// <summary>
        /// Lấy danh sách đồ vật theo bộ lọc và phân trang
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetItems([FromQuery] ItemFilterDto filter)
        {
            var result = await _itemService.GetItemsAsync(filter);
            return Ok(result);
        }

        /// <summary>
        /// Xem chi tiết một bài đăng đồ vật (áp dụng bảo mật với PrivateDescription)
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetItemById(int id)
        {
            var (userId, role) = GetCurrentUserContext();
            var item = await _itemService.GetItemByIdAsync(id, userId, role);
            if (item == null)
            {
                return NotFound(new { message = "Không tìm thấy đồ vật." });
            }
            return Ok(item);
        }

        /// <summary>
        /// Đăng tin mới (Mất đồ hoặc Nhặt được)
        /// </summary>
        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateItem([FromBody] CreateItemDto dto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var (userId, _) = GetCurrentUserContext();
            if (!userId.HasValue)
            {
                return Unauthorized();
            }

            var result = await _itemService.CreateItemAsync(dto, userId.Value);
            return CreatedAtAction(nameof(GetItemById), new { id = result.ItemID }, result);
        }

        /// <summary>
        /// Lấy danh sách bài đăng của chính người dùng hiện tại
        /// </summary>
        [HttpGet("my-items")]
        [Authorize]
        public async Task<IActionResult> GetMyItems()
        {
            var (userId, _) = GetCurrentUserContext();
            if (!userId.HasValue) return Unauthorized();

            var items = await _itemService.GetMyItemsAsync(userId.Value);
            return Ok(items);
        }

        /// <summary>
        /// Cập nhật trạng thái bài đăng (duyệt, ẩn, hoàn tất...)
        /// </summary>
        [HttpPut("{id}/status")]
        [Authorize]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusDto dto)
        {
            var (userId, _) = GetCurrentUserContext();
            if (!userId.HasValue) return Unauthorized();

            var success = await _itemService.UpdateItemStatusAsync(id, dto.Status, userId.Value, dto.Reason);
            if (!success)
            {
                return BadRequest(new { message = "Không thể cập nhật trạng thái đồ vật." });
            }

            return Ok(new { message = "Cập nhật trạng thái thành công." });
        }

        /// <summary>
        /// AI LLM phân tích mô tả đồ vật -> trích xuất thuộc tính (màu sắc, thương hiệu, danh mục, từ khóa)
        /// </summary>
        [HttpPost("analyze")]
        [AllowAnonymous]
        public async Task<IActionResult> AnalyzeItem([FromBody] AnalyzeItemRequestDto dto)
        {
            var result = await _itemService.AnalyzeItemWithAiAsync(dto);
            return Ok(result);
        }

        /// <summary>
        /// ChatBox AI tìm kiếm đồ vật, trả lời hỏi đáp và gợi ý % Match
        /// </summary>
        [HttpPost("ai-chat")]
        [AllowAnonymous]
        public async Task<IActionResult> AiChat([FromBody] AiChatRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Message))
            {
                return BadRequest(new { message = "Vui lòng nhập nội dung câu hỏi." });
            }
            var result = await _itemService.AiChatAsync(dto);
            return Ok(result);
        }

        /// <summary>
        /// Gợi ý các bài đăng khớp nhau (AI / Smart Match giữa đồ mất và đồ nhặt được)
        /// </summary>
        [HttpGet("{id}/matches")]
        public async Task<IActionResult> GetSmartMatches(int id)
        {
            var matches = await _itemService.GetSmartMatchesAsync(id);
            return Ok(matches);
        }

        /// <summary>
        /// Báo cáo bài đăng vi phạm / tin giả
        /// </summary>
        [HttpPost("{id}/report")]
        [Authorize]
        public async Task<IActionResult> ReportItem(int id, [FromBody] ReportItemDto dto, [FromServices] UniFind.API.Data.UniFindDbContext context)
        {
            var (userId, _) = GetCurrentUserContext();
            if (!userId.HasValue) return Unauthorized();
            if (string.IsNullOrWhiteSpace(dto.Reason)) return BadRequest(new { message = "Vui lòng nhập lý do báo cáo." });

            context.Reports.Add(new UniFind.API.Models.Entities.Report
            {
                ReporterID = userId.Value,
                ItemID = id,
                Reason = dto.Reason.Trim(),
                Status = "Pending",
                CreatedAt = DateTime.UtcNow
            });
            await context.SaveChangesAsync();
            return Ok(new { message = "Đã gửi báo cáo vi phạm tới Quản trị viên." });
        }

        /// <summary>
        /// Bảng xếp hạng Người Tốt Việc Tốt (Top người nhặt được đồ)
        /// </summary>
        [HttpGet("heroes")]
        public async Task<IActionResult> GetCampusHeroes([FromServices] UniFind.API.Data.UniFindDbContext context)
        {
            var heroes = await context.Items
                .Where(i => i.ItemType == "Found" && i.User != null)
                .GroupBy(i => new { i.UserID, i.User!.FullName, i.User.StudentStaffId })
                .Select(g => new
                {
                    g.Key.UserID,
                    g.Key.FullName,
                    g.Key.StudentStaffId,
                    FoundCount = g.Count(),
                    ReturnedCount = g.Count(x => x.Status == "Returned_HandedOver")
                })
                .OrderByDescending(x => x.ReturnedCount)
                .ThenByDescending(x => x.FoundCount)
                .Take(5)
                .ToListAsync();

            return Ok(heroes);
        }

        /// <summary>
        /// Lấy toàn bộ danh mục đồ vật
        /// </summary>
        [HttpGet("categories")]
        public async Task<IActionResult> GetCategories()
        {
            var categories = await _itemService.GetCategoriesAsync();
            return Ok(categories);
        }

        /// <summary>
        /// Lấy toàn bộ danh sách địa điểm trong trường
        /// </summary>
        [HttpGet("locations")]
        public async Task<IActionResult> GetLocations()
        {
            var locations = await _itemService.GetLocationsAsync();
            return Ok(locations);
        }
    }

    public class UpdateStatusDto
    {
        public string Status { get; set; } = string.Empty;
        public string? Reason { get; set; }
    }

    public class ReportItemDto
    {
        public string Reason { get; set; } = string.Empty;
    }
}

