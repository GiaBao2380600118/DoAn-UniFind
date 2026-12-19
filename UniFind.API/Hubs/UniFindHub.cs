using System.Collections.Concurrent;
using Microsoft.AspNetCore.SignalR;

namespace UniFind.API.Hubs
{
    public class InAppChatMessage
    {
        public int ItemID { get; set; }
        public int SenderID { get; set; }
        public string SenderName { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public DateTime SentAt { get; set; } = DateTime.UtcNow;
    }

    public class UniFindHub : Hub
    {
        // Lưu trữ tin nhắn chat 1-1 theo từng bài đăng
        public static readonly ConcurrentDictionary<int, List<InAppChatMessage>> ChatHistory = new();

        public async Task JoinUserGroup(int userId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user_{userId}");
        }

        public async Task JoinItemChat(int itemId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"item_chat_{itemId}");
            if (ChatHistory.TryGetValue(itemId, out var history))
            {
                await Clients.Caller.SendAsync("LoadChatHistory", history);
            }
        }

        public async Task SendItemMessage(int itemId, int senderId, string senderName, string message)
        {
            if (string.IsNullOrWhiteSpace(message)) return;

            var chatMsg = new InAppChatMessage
            {
                ItemID = itemId,
                SenderID = senderId,
                SenderName = senderName,
                Message = message.Trim(),
                SentAt = DateTime.UtcNow
            };

            var list = ChatHistory.GetOrAdd(itemId, _ => new List<InAppChatMessage>());
            lock (list)
            {
                list.Add(chatMsg);
            }

            await Clients.Group($"item_chat_{itemId}").SendAsync("ReceiveItemMessage", chatMsg);
        }
    }
}
