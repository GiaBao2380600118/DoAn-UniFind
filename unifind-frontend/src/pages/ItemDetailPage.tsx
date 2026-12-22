import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import * as signalR from '@microsoft/signalr';
import { 
  MapPin, Calendar, Tag, ShieldCheck, ArrowLeft, Send, 
  AlertCircle, CheckCircle2, User, Lock, MessageCircle 
} from 'lucide-react';
import api from '../services/api';
import type { Item, Claim } from '../types';
import { useAuth } from '../contexts/AuthContext';

export const ItemDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdminOrStaff } = useAuth();

  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Claim modal state
  const [claimModalOpen, setClaimModalOpen] = useState<boolean>(false);
  const [proofDescription, setProofDescription] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [submittingClaim, setSubmittingClaim] = useState<boolean>(false);
  const [claimSuccessMsg, setClaimSuccessMsg] = useState<string | null>(null);

  // Claims list (if owner or staff)
  const [itemClaims, setItemClaims] = useState<Claim[]>([]);
  const [reviewingClaimId, setReviewingClaimId] = useState<number | null>(null);

  // AI Smart Matches
  const [smartMatches, setSmartMatches] = useState<{
    item: Item;
    matchScore: number;
    matchReasons: string[];
  }[]>([]);

  // In-App 1-1 Chat State
  const [chatMessages, setChatMessages] = useState<{
    senderID: number;
    senderName: string;
    message: string;
    sentAt: string;
  }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatOpen, setChatOpen] = useState(true);
  const [chatExpanded, setChatExpanded] = useState(false);
  const [chatThreads, setChatThreads] = useState<{
    participantID: number;
    participantName: string;
    lastMessage: string;
  }[]>([]);
  const [selectedParticipantId, setSelectedParticipantId] = useState<number | null>(null);
  const hubRef = useRef<signalR.HubConnection | null>(null);

  const isItemOwner = !!(user && item && user.userID === item.userID);
  const activeParticipantId = isItemOwner ? selectedParticipantId : user?.userID ?? null;

  useEffect(() => {
    if (!id || !isAuthenticated || !user || !item) return;
    const conn = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5031/hubs/unifind')
      .withAutomaticReconnect()
      .build();

    conn.start()
      .then(() => {
        if (user.userID === item.userID) {
          conn.invoke('GetItemChatThreads', Number(id));
        } else {
          conn.invoke('JoinPrivateItemChat', Number(id), user.userID);
        }
      })
      .catch(() => { /* ignore */ });

    conn.on('LoadChatThreads', (threads) => {
      setChatThreads(threads || []);
      if (threads && threads.length > 0 && !selectedParticipantId) {
        setSelectedParticipantId(threads[0].participantID);
        conn.invoke('JoinPrivateItemChat', Number(id), threads[0].participantID);
      }
    });
    conn.on('LoadChatHistory', (history) => setChatMessages(history || []));
    conn.on('ReceiveItemMessage', (msg) => {
      setChatMessages((prev) => [...prev, msg]);
    });

    hubRef.current = conn;
    return () => {
      conn.stop().catch(() => { /* ignore */ });
    };
  }, [id, isAuthenticated, user?.userID, item?.userID]);

  const handleSelectThread = async (participantId: number) => {
    setSelectedParticipantId(participantId);
    if (hubRef.current && id) {
      await hubRef.current.invoke('JoinPrivateItemChat', Number(id), participantId);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !hubRef.current || !user || !activeParticipantId) return;
    try {
      await hubRef.current.invoke(
        'SendPrivateItemMessage',
        Number(id),
        activeParticipantId,
        user.userID,
        user.fullName,
        chatInput.trim()
      );
      setChatInput('');
    } catch {
      alert('Không thể gửi tin nhắn lúc này.');
    }
  };

  const handleReviewClaim = async (claimId: number, status: 'Approved' | 'Rejected') => {
    const note = status === 'Approved'
      ? window.prompt('Nhập ghi chú xác nhận (không bắt buộc):', 'Thông tin đối chiếu trùng khớp, đồng ý trao trả.')
      : window.prompt('Nhập lý do từ chối (không bắt buộc):', 'Thông tin đối chiếu chưa chính xác.');

    if (note === null) return; // Người dùng bấm Cancel

    setReviewingClaimId(claimId);
    try {
      await api.put(`/claims/${claimId}/review`, {
        status,
        reviewNote: note.trim() || undefined,
      });
      setItemClaims((prev) =>
        prev.map((c) =>
          c.claimID === claimId
            ? { ...c, status, reviewNote: note.trim() || undefined }
            : c
        )
      );
      alert(status === 'Approved' ? 'Đã xác nhận yêu cầu thành công!' : 'Đã từ chối yêu cầu.');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Có lỗi xảy ra khi xử lý yêu cầu.');
    } finally {
      setReviewingClaimId(null);
    }
  };

  useEffect(() => {
    const fetchItem = async () => {
      setLoading(true);
      try {
        const res = await api.get<Item>(`/items/${id}`);
        setItem(res.data);

        // Nếu là chủ sở hữu hoặc Staff/Admin, lấy danh sách các Claims đã nộp cho món này
        if (isAuthenticated && (res.data.userID === user?.userID || isAdminOrStaff)) {
          const claimsRes = await api.get<Claim[]>(`/claims/item/${id}`);
          setItemClaims(claimsRes.data);
        }

        // Lấy danh sách gợi ý khớp đồ vật thông minh (AI Smart Match)
        try {
          const matchRes = await api.get(`/items/${id}/matches`);
          setSmartMatches(matchRes.data || []);
        } catch {
          // ignore
        }
      } catch (err: any) {
        setError('Không thể tìm thấy thông tin bài đăng hoặc bài đăng đã bị gỡ.');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchItem();
  }, [id, isAuthenticated, user, isAdminOrStaff]);

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofDescription.trim()) return;

    setSubmittingClaim(true);
    try {
      await api.post('/claims', {
        itemID: Number(id),
        proofDescription: proofDescription.trim(),
        contactPhone: contactPhone.trim() || undefined,
      });

      setClaimSuccessMsg('Yêu cầu nhận đồ đã được gửi thành công! Người giữ tài sản hoặc nhân viên sẽ đối chiếu và phản hồi bạn sớm.');
      setClaimModalOpen(false);
      setProofDescription('');
      setContactPhone('');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Có lỗi xảy ra khi gửi yêu cầu nhận đồ.');
    } finally {
      setSubmittingClaim(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center space-y-3">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500">Đang tải chi tiết đồ vật...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-4 max-w-lg mx-auto">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Không tìm thấy bài đăng</h2>
        <p className="text-xs text-slate-500">{error}</p>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại trang chủ
        </button>
      </div>
    );
  }

  const isLost = item.itemType === 'Lost';
  const isOwner = user?.userID === item.userID;
  const isHandedOver = item.status === 'Returned_HandedOver';

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* Back button */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại danh sách
        </button>
      </div>

      {claimSuccessMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{claimSuccessMsg}</span>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm">
        {/* Images Column */}
        <div className="space-y-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-100">
            <img
              src={item.imageUrls && item.imageUrls.length > 0 ? item.imageUrls[0] : 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=800'}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                isLost ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isLost ? 'Tin báo mất đồ' : 'Tin nhặt được đồ'}
            </span>

            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
              <Tag className="w-3.5 h-3.5 text-blue-500" />
              {item.categoryName}
            </span>

            {isHandedOver ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Đã trao trả thành công
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                Đang tìm chủ nhân
              </span>
            )}
          </div>
        </div>

        {/* Info Column */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
              {item.title}
            </h1>

            {/* Meta details */}
            <div className="space-y-2.5 text-sm text-slate-600 border-y border-slate-100 py-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  <strong>Địa điểm:</strong> {item.locationName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  <strong>Thời gian {isLost ? 'mất' : 'nhặt được'}:</strong>{' '}
                  {new Date(item.lostFoundDate).toLocaleString('vi-VN')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  <strong>Người đăng:</strong> {item.userFullName}
                </span>
              </div>
              {item.currentStorageLocation && (
                <div className="flex items-center gap-2 text-indigo-700 font-medium">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    <strong>Vị trí lưu kho:</strong> {item.currentStorageLocation}
                  </span>
                </div>
              )}
            </div>

            {/* Public Description */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Mô tả chi tiết công khai
              </h3>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {item.description}
              </p>
            </div>

            {/* Private Description (Only if permitted) */}
            {item.privateDescription && (
              <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl space-y-1.5 text-amber-900">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Đặc điểm nhận dạng riêng tư (Dành cho kiểm duyệt/đối chiếu):</span>
                </div>
                <p className="text-xs text-amber-950 font-medium leading-relaxed">
                  {item.privateDescription}
                </p>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-slate-100">
            {!isHandedOver && !isOwner && (
              isAuthenticated ? (
                <button
                  onClick={() => setClaimModalOpen(true)}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 px-6 rounded-2xl shadow-md hover:shadow-lg transition"
                >
                  <Send className="w-4 h-4" />
                  {isLost
                    ? 'Tôi nhặt được / Có thông tin món đồ này'
                    : 'Đây là đồ của tôi – Gửi yêu cầu nhận lại'}
                </button>
              ) : (
                <Link
                  to="/login"
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-2xl transition"
                >
                  Đăng nhập để gửi yêu cầu nhận đồ
                </Link>
              )
            )}

            {isOwner && (
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-center text-xs text-blue-700 font-medium">
                Bạn là người tạo bài đăng này. Bạn có thể xem các yêu cầu nhận đồ ở bảng bên dưới.
              </div>
            )}

            {/* QR Code Tra cứu & Bàn giao nhanh */}
            <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-4">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=${encodeURIComponent(window.location.href)}`}
                alt="QR Code"
                className="w-16 h-16 rounded-xl border border-slate-200 bg-white p-1 shrink-0"
              />
              <div className="space-y-1 flex-1">
                <div className="text-xs font-bold text-slate-800">Mã QR Tra cứu & Bàn giao nhanh</div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Quét mã QR bằng điện thoại để mở nhanh bài đăng này hoặc dùng đối chiếu khi bàn giao tại văn phòng trường.
                </p>
              </div>
              {isAuthenticated && !isOwner && (
                <button
                  type="button"
                  onClick={async () => {
                    const reason = window.prompt('Nhập lý do báo cáo bài đăng vi phạm / tin giả:');
                    if (!reason || !reason.trim()) return;
                    try {
                      await api.post(`/items/${item.itemID}/report`, { reason: reason.trim() });
                      alert('Đã gửi báo cáo vi phạm tới Quản trị viên!');
                    } catch {
                      alert('Không thể gửi báo cáo lúc này.');
                    }
                  }}
                  className="px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition shrink-0"
                >
                  🚨 Báo cáo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* AI Smart Matches Section */}
      {smartMatches.length > 0 && (
        <div className="bg-gradient-to-br from-violet-50/80 to-indigo-50/80 rounded-3xl border border-violet-200 p-6 md:p-8 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-violet-950 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-violet-600" />
              Gợi ý khớp đồ vật thông minh (AI Smart Match)
            </h2>
            <span className="text-xs font-semibold text-violet-700 bg-white px-3 py-1 rounded-full border border-violet-200">
              Tìm thấy {smartMatches.length} bài đăng tương đồng
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {smartMatches.map((m) => (
              <Link
                key={m.item.itemID}
                to={`/items/${m.item.itemID}`}
                className="bg-white rounded-2xl border border-violet-100 p-4 hover:shadow-md transition flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      m.item.itemType === 'Found' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {m.item.itemType === 'Found' ? 'Đồ nhặt được' : 'Đồ bị mất'}
                    </span>
                    <span className="text-xs font-extrabold text-violet-700 bg-violet-100 px-2.5 py-0.5 rounded-full">
                      {m.matchScore}% Khớp
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{m.item.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{m.item.description}</p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                  {m.matchReasons.map((reason, idx) => (
                    <span key={idx} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                      ✓ {reason}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Floating ChatBox 11 bên phải màn hình (Thu nhỏ / Phóng to) */}
      {isAuthenticated && (
        <div className="fixed bottom-20 right-5 z-50">
          {!chatOpen ? (
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-full shadow-2xl transition transform hover:scale-105 text-xs font-bold"
            >
              <MessageCircle className="w-5 h-5" />
              ChatBox 11 ({chatMessages.length})
            </button>
          ) : (
            <div className={`bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
              chatExpanded ? 'w-[360px] sm:w-[460px] h-[540px]' : 'w-[320px] sm:w-[360px] h-[400px]'
            }`}>
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  <div>
                    <div className="text-xs font-bold">ChatBox 11</div>
                    <div className="text-[10px] text-blue-100">Realtime SignalR • Bảo mật SĐT</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setChatExpanded(!chatExpanded)}
                    title={chatExpanded ? 'Thu nhỏ' : 'Phóng to'}
                    className="px-2 py-1 text-[10px] font-bold bg-white/20 hover:bg-white/30 rounded-lg transition"
                  >
                    {chatExpanded ? 'Thu nhỏ' : 'Phóng to'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatOpen(false)}
                    title="Đóng"
                    className="px-2 py-1 text-[10px] font-bold bg-white/20 hover:bg-white/30 rounded-lg transition"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Thanh hiển thị đang nhắn tin với ai */}
              <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 text-[11px] text-blue-900 flex items-center justify-between">
                <span>
                  Đang nhắn tin với:{' '}
                  <strong>
                    {isItemOwner
                      ? (chatThreads.find((t) => t.participantID === selectedParticipantId)?.participantName || 'Chưa có người nhắn')
                      : item.userFullName}
                  </strong>
                </span>
                <span className="text-[10px] text-emerald-700 font-semibold">● Riêng tư 1-1</span>
              </div>

              <div className="flex-1 overflow-y-auto bg-slate-50 p-3.5 space-y-2.5">
                {isItemOwner && chatThreads.length > 0 && (
                  <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-slate-200">
                    {chatThreads.map((t) => (
                      <button
                        key={t.participantID}
                        type="button"
                        onClick={() => handleSelectThread(t.participantID)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 transition ${
                          selectedParticipantId === t.participantID
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-blue-50'
                        }`}
                      >
                        {t.participantName}
                      </button>
                    ))}
                  </div>
                )}

                {isItemOwner && !activeParticipantId ? (
                  <div className="h-full flex items-center justify-center text-center text-xs text-slate-400 px-4">
                    Chưa có ai nhắn tin riêng cho bạn về món đồ này.
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-xs text-slate-400 px-4">
                    Đoạn chat riêng tư 1-1. Chỉ bạn và {isItemOwner ? 'người này' : 'người đăng'} xem được!
                  </div>
                ) : (
                  chatMessages.map((m, idx) => {
                    const isMe = m.senderID === user?.userID;
                    return (
                      <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <span className="text-[10px] text-slate-400 mb-0.5 px-1">{m.senderName}</span>
                        <div
                          className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs ${
                            isMe
                              ? 'bg-blue-600 text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          {m.message}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendChat} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhập tin nhắn..."
                  className="flex-1 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Claims List for Owner or Staff */}
      {(isOwner || isAdminOrStaff) && itemClaims.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            Danh sách yêu cầu nhận lại tài sản ({itemClaims.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {itemClaims.map((claim) => (
              <div key={claim.claimID} className="py-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-slate-800">
                    Người yêu cầu: {claim.userFullName}
                  </span>
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                    claim.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                    claim.status === 'Rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {claim.status === 'Approved' ? 'Đã duyệt' : claim.status === 'Rejected' ? 'Bị từ chối' : 'Chờ xác minh'}
                  </span>
                </div>
                <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
                  <strong>Bằng chứng đối chiếu:</strong> {claim.proofDescription}
                </div>
                {claim.contactPhone && (
                  <div className="text-xs text-slate-500">
                    SĐT liên hệ: <strong>{claim.contactPhone}</strong>
                  </div>
                )}
                {claim.reviewNote && (
                  <div className="text-xs text-indigo-700 bg-indigo-50 p-2.5 rounded-xl font-medium">
                    <strong>Ghi chú xử lý:</strong> {claim.reviewNote}
                  </div>
                )}
                {claim.status === 'Pending' && (
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      disabled={reviewingClaimId === claim.claimID}
                      onClick={() => handleReviewClaim(claim.claimID, 'Approved')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition disabled:opacity-50"
                    >
                      {reviewingClaimId === claim.claimID ? 'Đang xử lý...' : 'Xác nhận (Chấp thuận)'}
                    </button>
                    <button
                      type="button"
                      disabled={reviewingClaimId === claim.claimID}
                      onClick={() => handleReviewClaim(claim.claimID, 'Rejected')}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition disabled:opacity-50"
                    >
                      Từ chối
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Claim Modal */}
      {claimModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-slate-900">
                Xác minh quyền sở hữu tài sản
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Để tránh nhận nhầm hoặc gian lận, vui lòng cung cấp các đặc điểm nhận dạng đặc trưng mà người ngoài không biết (ví dụ: vết trầy, số tiền bên trong, tên thẻ ngân hàng, sticker riêng...).
              </p>
            </div>

            <form onSubmit={handleClaimSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Thông tin chứng minh quyền sở hữu <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={proofDescription}
                  onChange={(e) => setProofDescription(e.target.value)}
                  placeholder="Mô tả chi tiết những đặc điểm bí mật để đối chiếu..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Số điện thoại liên hệ (để gọi nhận đồ)
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setClaimModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="px-6 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition disabled:opacity-50"
                >
                  {submittingClaim ? 'Đang gửi...' : 'Xác nhận gửi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

