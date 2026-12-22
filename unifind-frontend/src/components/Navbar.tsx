import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  MapPin, PlusCircle, User, LogOut, ShieldCheck, 
  Bell, Check, Menu, X, MessageCircle 
} from 'lucide-react';
import * as signalR from '@microsoft/signalr';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import type { NotificationItem } from '../types';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdminOrStaff, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Notification state
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notiOpen, setNotiOpen] = useState(false);
  const [globalChatOpen, setGlobalChatOpen] = useState(false);
  const [toastNoti, setToastNoti] = useState<NotificationItem | null>(null);
  const notiRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchNotifications();
    if (!isAuthenticated || !user?.userID) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5031/hubs/unifind')
      .withAutomaticReconnect()
      .build();

    connection.start()
      .then(() => connection.invoke('JoinUserGroup', user.userID))
      .catch(() => { /* ignore */ });

    connection.on('ReceiveNotification', (noti: NotificationItem) => {
      setNotifications((prev) => [noti, ...prev]);
      setUnreadCount((prev) => prev + 1);
      setToastNoti(noti);
      setTimeout(() => setToastNoti(null), 6000);
    });

    return () => {
      connection.stop().catch(() => { /* ignore */ });
    };
  }, [isAuthenticated, user?.userID]);

  // Click outside to close noti dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notiRef.current && !notiRef.current.contains(event.target as Node)) {
        setNotiOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: number, linkUrl?: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.notificationID === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      if (linkUrl) {
        setNotiOpen(false);
        navigate(linkUrl);
      }
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const chatNotifications = notifications.filter((n) => n.type === 'ChatMessage' && !n.isRead);
  const allChatNotifications = notifications.filter((n) => n.type === 'ChatMessage');
  const isItemDetailPage = location.pathname.startsWith('/items/') && location.pathname.length > 7;

  return (
    <>
      {/* Bong bóng & Cửa sổ ChatBox 11 toàn cục bên phải màn hình */}
      {isAuthenticated && !isItemDetailPage && (
        <div className="fixed bottom-20 right-5 z-50">
          {!globalChatOpen ? (
            <button
              type="button"
              onClick={() => setGlobalChatOpen(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-full shadow-2xl transition transform hover:scale-105 text-xs font-bold"
            >
              <MessageCircle className="w-5 h-5" />
              <span>ChatBox 11</span>
              {chatNotifications.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-rose-500 text-white text-[10px] rounded-full animate-pulse">
                  {chatNotifications.length} mới
                </span>
              )}
            </button>
          ) : (
            <div className="w-[340px] sm:w-[380px] h-[420px] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  <div>
                    <div className="text-xs font-bold">ChatBox 11</div>
                    <div className="text-[10px] text-blue-100">Hội thoại riêng tư 1-1</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGlobalChatOpen(false)}
                  className="px-2 py-1 text-[10px] font-bold bg-white/20 hover:bg-white/30 rounded-lg transition"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto bg-slate-50 p-3.5 space-y-2.5">
                {allChatNotifications.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 px-4 space-y-2">
                    <MessageCircle className="w-8 h-8 text-slate-300" />
                    <p>Chưa có đoạn hội thoại nào. Hãy mở một bài đăng đồ vật để bắt đầu nhắn tin riêng 1-1!</p>
                  </div>
                ) : (
                  allChatNotifications.map((c) => (
                    <div
                      key={c.notificationID}
                      onClick={() => {
                        setGlobalChatOpen(false);
                        if (c.linkUrl) navigate(c.linkUrl);
                      }}
                      className="p-3 bg-white border border-slate-200 hover:border-blue-400 rounded-2xl cursor-pointer transition space-y-1 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-900">{c.title}</span>
                        {!c.isRead && (
                          <span className="text-[10px] bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full font-bold">
                            Mới
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{c.message}</p>
                      <div className="text-[10px] text-blue-600 font-semibold pt-1">
                        Bấm để trả lời trong hội thoại →
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {toastNoti && (
        <div
          onClick={() => {
            if (toastNoti.linkUrl) navigate(toastNoti.linkUrl);
            setToastNoti(null);
          }}
          className="fixed top-20 right-5 z-[60] max-w-sm bg-white border-l-4 border-indigo-600 rounded-2xl shadow-2xl p-4 cursor-pointer animate-bounce"
        >
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-900">{toastNoti.title}</div>
              <div className="text-xs text-slate-600 line-clamp-2">{toastNoti.message}</div>
            </div>
          </div>
        </div>
      )}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                UniFind
              </span>
              <span className="hidden sm:inline-block ml-1 text-xs text-slate-400 font-medium tracking-tight">
                Campus Lost & Found
              </span>
            </div>
          </Link>

          {/* Nav links desktop */}
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition">
              Trang chủ
            </Link>
            <Link to="/items" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition">
              Tất cả đồ vật
            </Link>
            {isAdminOrStaff && (
              <Link
                to="/admin"
                className="flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg transition"
              >
                <ShieldCheck className="w-4 h-4" />
                Quản trị {user?.role === 'Staff' ? 'Nhân viên' : 'Admin'}
              </Link>
            )}
          </nav>

          {/* Action buttons */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/create"
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-sm hover:shadow transition"
            >
              <PlusCircle className="w-4 h-4" />
              Đăng tin mới
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                {/* Notification Dropdown */}
                <div className="relative" ref={notiRef}>
                  <button
                    onClick={() => setNotiOpen(!notiOpen)}
                    className="relative p-2 text-slate-500 hover:text-blue-600 rounded-xl hover:bg-slate-100 transition"
                    title="Thông báo"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notiOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 space-y-3 z-50">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="font-bold text-sm text-slate-900">
                          Thông báo ({unreadCount} chưa đọc)
                        </span>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Đã đọc tất cả
                          </button>
                        )}
                      </div>

                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? (
                          <div className="py-6 text-center text-xs text-slate-400">
                            Chưa có thông báo nào.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.notificationID}
                              onClick={() => handleMarkAsRead(n.notificationID, n.linkUrl)}
                              className={`p-2.5 rounded-xl cursor-pointer transition text-left space-y-1 ${
                                n.isRead ? 'opacity-70 hover:bg-slate-50' : 'bg-blue-50/70 hover:bg-blue-50 font-medium'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-800">{n.title}</span>
                                <span className="text-[10px] text-slate-400">
                                  {new Date(n.createdAt).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 line-clamp-2">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to="/my-items"
                  className="flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-blue-600 transition pl-1"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                    <User className="w-4 h-4" />
                  </div>
                  <span className="max-w-[120px] truncate">{user?.fullName}</span>
                </Link>

                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="p-2 text-slate-400 hover:text-rose-600 transition rounded-lg hover:bg-slate-100"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-700 hover:text-blue-600 px-3 py-2 rounded-xl hover:bg-slate-100 transition"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl transition"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-600 rounded-lg hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-5 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-slate-700 hover:text-blue-600"
          >
            Trang chủ
          </Link>
          <Link
            to="/items"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-slate-700 hover:text-blue-600"
          >
            Tất cả đồ vật
          </Link>
          <Link
            to="/create"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-blue-600"
          >
            + Đăng tin mới
          </Link>
          {isAdminOrStaff && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-indigo-600"
            >
              Quản trị hệ thống
            </Link>
          )}
          <div className="pt-3 border-t border-slate-200">
            {isAuthenticated ? (
              <div className="space-y-2">
                <Link
                  to="/my-items"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-base font-medium text-slate-700"
                >
                  Hồ sơ cá nhân ({user?.fullName})
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left text-base font-medium text-rose-600"
                >
                  Đăng xuất
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-center w-full bg-blue-600 text-white font-semibold py-2 rounded-xl"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-center w-full border border-blue-600 text-blue-600 font-semibold py-2 rounded-xl"
                >
                  Đăng ký tài khoản mới
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
    </>
  );
};
