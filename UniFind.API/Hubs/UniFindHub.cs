using System.Collections.Concurrent;
using Microsoft.AspNetCore.SignalR;
using UniFind.API.Data;

namespace UniFind.API.Hubs
{
    public class InAppChatMessage
    {
        public int ItemID { get; set; }
        public int ParticipantID { get; set; } // ID của người đang tìm / người nhắn tới chủ bài đăng
        public int SenderID { get; set; }
        public string SenderName { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public DateTime SentAt { get; set; } = DateTime.UtcNow;
    }

    public class ChatThreadSummary
    {
        public int ParticipantID { get; set; }
        public string ParticipantName { get; set; } = string.Empty;
        public string LastMessage { get; set; } = string.Empty;
    }

    public class UniFindHub : Hub
    {
        private readonly UniFindDbContext _context;

        public UniFindHub(UniFindDbContext context)
        {
            _context = context;
        }

        // Key: "{itemId}_{participantId}" -> Danh sách tin nhắn riêng tư 1-1 giữa Chủ bài đăng và Participant
        public static readonly ConcurrentDictionary<string, List<InAppChatMessage>> PrivateChats = new();

        public async Task JoinUserGroup(int userId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user_{userId}");
        }

        public async Task JoinPrivateItemChat(int itemId, int participantId)
        {
            string roomKey = $"{itemId}_{participantId}";
            await Groups.AddToGroupAsync(Context.ConnectionId, $"item_chat_{roomKey}");
            if (PrivateChats.TryGetValue(roomKey, out var history))
            {
                await Clients.Caller.SendAsync("LoadChatHistory", history);
            }
            else
            {
                await Clients.Caller.SendAsync("LoadChatHistory", new List<InAppChatMessage>());
            }
        }

        public async Task GetItemChatThreads(int itemId)
        {
            string prefix = $"{itemId}_";
            var threads = PrivateChats
                .Where(kv => kv.Key.StartsWith(prefix) && kv.Value.Count > 0)
                .Select(kv =>
                {
                    var lastMsg = kv.Value.Last();
                    var firstOtherMsg = kv.Value.FirstOrDefault(m => m.SenderID == m.ParticipantID) ?? lastMsg;
                    return new ChatThreadSummary
                    {
                        ParticipantID = lastMsg.ParticipantID,
                        ParticipantName = firstOtherMsg.SenderName,
                        LastMessage = lastMsg.Message
                    };
                })
                .ToList();

            await Clients.Caller.SendAsync("LoadChatThreads", threads);
        }

        public async Task SendPrivateItemMessage(int itemId, int participantId, int senderId, string senderName, string message)
        {
            if (string.IsNullOrWhiteSpace(message)) return;

            string roomKey = $"{itemId}_{participantId}";
            var chatMsg = new InAppChatMessage
            {
                ItemID = itemId,
                ParticipantID = participantId,
                SenderID = senderId,
                SenderName = senderName,
                Message = message.Trim(),
                SentAt = DateTime.UtcNow
            };

            var list = PrivateChats.GetOrAdd(roomKey, _ => new List<InAppChatMessage>());
            lock (list)
            {
                list.Add(chatMsg);
            }

            await Clients.Group($"item_chat_{roomKey}").SendAsync("ReceiveItemMessage", chatMsg);

            // Đẩy thông báo Realtime tới người nhận (dù họ đang ở bất kỳ trang nào)
            var item = await _context.Items.FindAsync(itemId);
            if (item != null)
            {
                int recipientId = (senderId == participantId) ? item.UserID : participantId;
                if (recipientId != senderId)
                {
                    await Clients.Group($"user_{recipientId}").SendAsync("ReceiveNotification", new
                    {
                        NotificationID = (int)(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() % int.MaxValue),
                        Title = $"💬 Tin nhắn mới từ {senderName}",
                        Message = chatMsg.Message,
                        LinkUrl = $"/items/{itemId}",
                        IsRead = false,
                        Type = "ChatMessage",
                        CreatedAt = DateTime.UtcNow
                    });
                }
            }
        }
    }
}
