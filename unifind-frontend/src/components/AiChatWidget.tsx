import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bot, X, Send, Sparkles, MapPin, Phone, ArrowRight, Loader2, MessageSquare } from 'lucide-react';
import api from '../services/api';

interface MatchResult {
  itemID: number;
  title: string;
  itemType: string;
  locationName: string;
  categoryName: string;
  authorName: string;
  contactInfo?: string;
  matchScore: number;
  matchReasons: string[];
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  matches?: MatchResult[];
}

export const AiChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Xin chào! Tôi là **Trợ lý AI UniFind** 🤖. Bạn hãy mô tả món đồ bị mất hoặc nhặt được (kèm địa điểm), tôi sẽ tìm và tính **% Match** giúp bạn liên hệ ngay!',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/items/ai-chat', { message: trimmed });
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: res.data.reply,
        matches: res.data.matches || [],
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: 'Xin lỗi, hệ thống AI đang bận. Bạn vui lòng thử lại sau giây lát hoặc gọi Hotline **0905377495** nhé!',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const quickPrompts = [
    'Tôi bị mất ví da màu nâu ở thư viện',
    'Tôi nhặt được tai nghe ở Canteen',
    'Quy trình nhận lại đồ như thế nào?',
  ];

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group flex items-center gap-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white px-4 py-3.5 rounded-full shadow-2xl shadow-indigo-500/30 transition transform hover:scale-105"
        >
          <Bot className="w-6 h-6 animate-bounce" />
          <span className="text-xs font-bold pr-1">ChatBox AI Match</span>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="w-[350px] sm:w-[400px] h-[520px] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold flex items-center gap-1">
                  Trợ lý AI UniFind
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </div>
                <div className="text-[10px] text-indigo-100">Tìm đồ & Gợi ý % Match tức thì</div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-white/20 rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.sender === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm'
                  }`}
                >
                  {m.text}
                </div>

                {/* Match Cards */}
                {m.matches && m.matches.length > 0 && (
                  <div className="w-full space-y-2 mt-2">
                    {m.matches.map((item) => (
                      <Link
                        key={item.itemID}
                        to={`/items/${item.itemID}`}
                        onClick={() => setIsOpen(false)}
                        className="block bg-white border border-violet-200 rounded-2xl p-3 hover:shadow-md transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              item.itemType === 'Found'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {item.itemType === 'Found' ? 'Đồ nhặt được' : 'Đồ bị mất'}
                          </span>
                          <span className="text-[11px] font-extrabold text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full">
                            {item.matchScore}% Match
                          </span>
                        </div>

                        <div className="font-bold text-xs text-slate-900 line-clamp-1">
                          {item.title}
                        </div>

                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-blue-500 shrink-0" />
                          <span className="truncate">{item.locationName}</span>
                        </div>

                        {item.contactInfo && (
                          <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.contactInfo}</span>
                          </div>
                        )}

                        <div className="pt-1 flex items-center justify-between text-[10px] text-indigo-600 font-bold">
                          <span>Bấm để xem & liên hệ ngay</span>
                          <ArrowRight className="w-3 h-3" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                <span>AI đang quét dữ liệu & tính % Match...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto scrollbar-none">
            {quickPrompts.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[10px] font-medium bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 px-2.5 py-1 rounded-full shrink-0 transition flex items-center gap-1"
              >
                <MessageSquare className="w-2.5 h-2.5" />
                {q}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập đồ bị mất/nhặt hoặc câu hỏi..."
              className="flex-1 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
