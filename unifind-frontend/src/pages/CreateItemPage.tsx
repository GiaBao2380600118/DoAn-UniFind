import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PlusCircle, Lock, ShieldAlert, Sparkles, Image, Upload, CheckCircle2, Loader2 } from 'lucide-react';
import api from '../services/api';
import type { Category, Location } from '../types';
import { useAuth } from '../contexts/AuthContext';

export const CreateItemPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();

  const initialType = searchParams.get('type') === 'Found' ? 'Found' : 'Lost';

  const [itemType, setItemType] = useState<'Lost' | 'Found'>(initialType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [privateDescription, setPrivateDescription] = useState('');
  const [categoryID, setCategoryID] = useState<number | ''>('');
  const [locationID, setLocationID] = useState<number | ''>('');
  const [lostFoundDate, setLostFoundDate] = useState(
    new Date().toISOString().slice(0, 16)
  );
  const [custodyType, setCustodyType] = useState('SelfRetained');
  const [storageLocation, setStorageLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // AI Analysis State
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<{
    suggestedCategoryName: string;
    color: string;
    brand: string;
    material: string;
    keywords: string[];
    summary: string;
    securityTip?: string;
  } | null>(null);

  const handleAiAnalyze = async () => {
    if (!title.trim() && !description.trim()) {
      alert('Vui lòng nhập tiêu đề hoặc mô tả đồ vật trước khi phân tích AI.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.post('/items/analyze', {
        title: title.trim(),
        description: description.trim(),
        itemType,
      });
      setAiAnalysis(res.data);
      if (res.data.suggestedCategoryID) {
        setCategoryID(res.data.suggestedCategoryID);
      }
    } catch {
      alert('Không thể phân tích đồ vật lúc này.');
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const fetchMasterData = async () => {
      try {
        const [catRes, locRes] = await Promise.all([
          api.get<Category[]>('/items/categories'),
          api.get<Location[]>('/items/locations'),
        ]);
        setCategories(catRes.data);
        setLocations(locRes.data);

        if (catRes.data.length > 0) setCategoryID(catRes.data[0].categoryID);
        if (locRes.data.length > 0) setLocationID(locRes.data[0].locationID);
      } catch (err) {
        console.error('Error fetching master data', err);
      }
    };

    fetchMasterData();
  }, [isAuthenticated, navigate]);

  const [visionResult, setVisionResult] = useState<{
    detectedColor: string;
    suggestedCategoryName: string;
  } | null>(null);

  const extractDominantColor = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const img = new window.Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 40;
        canvas.height = 40;
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve('Đen');
          return;
        }
        ctx.drawImage(img, 0, 0, 40, 40);
        const data = ctx.getImageData(0, 0, 40, 40).data;
        let rSum = 0, gSum = 0, bSum = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2];
          // Bỏ qua nền quá sáng (trắng)
          if (r > 235 && g > 235 && b > 235) continue;
          rSum += r; gSum += g; bSum += b; count++;
        }
        URL.revokeObjectURL(url);
        if (count === 0) { resolve('Trắng'); return; }
        const r = rSum / count, g = gSum / count, b = bSum / count;
        if (r < 60 && g < 60 && b < 60) resolve('Đen');
        else if (r > 190 && g > 190 && b > 190) resolve('Trắng / Bạc');
        else if (r > g + 40 && r > b + 40) resolve(g > 90 ? 'Cam / Nâu' : 'Đỏ');
        else if (g > r + 25 && g > b + 25) resolve('Xanh lá');
        else if (b > r + 25 && b > g + 25) resolve('Xanh dương');
        else if (r > 150 && g > 140 && b < 100) resolve('Vàng');
        else if (r > 110 && g > 70 && b < 70) resolve('Nâu');
        else resolve('Xám');
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve('Chưa xác định');
      };
      img.src = url;
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploadingImage(true);
    setAnalyzing(true);
    try {
      const [uploadRes, dominantColor] = await Promise.all([
        api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        }),
        extractDominantColor(file),
      ]);
      setImageUrl(uploadRes.data.url);

      // 1. Gọi Vision AI tự động điền Tên đồ vật, Danh mục, Màu sắc
      const visionRes = await api.post('/items/analyze-image', {
        fileName: file.name,
        dominantColor,
        itemType,
      });
      setVisionResult({
        detectedColor: visionRes.data.detectedColor,
        suggestedCategoryName: visionRes.data.suggestedCategoryName,
      });

      const finalTitle = !title.trim() && visionRes.data.suggestedTitle ? visionRes.data.suggestedTitle : title;
      const finalDesc = !description.trim() && visionRes.data.suggestedDescription ? visionRes.data.suggestedDescription : description;

      if (!title.trim() && visionRes.data.suggestedTitle) {
        setTitle(visionRes.data.suggestedTitle);
      }
      if (!description.trim() && visionRes.data.suggestedDescription) {
        setDescription(visionRes.data.suggestedDescription);
      }
      if (visionRes.data.suggestedCategoryID) {
        setCategoryID(visionRes.data.suggestedCategoryID);
      }

      // 2. Tự động chạy AI Phân tích thuộc tính để gợi ý từ khóa & cách mô tả công khai chuẩn
      try {
        const analyzeRes = await api.post('/items/analyze', {
          title: finalTitle,
          description: finalDesc,
          itemType,
        });
        setAiAnalysis(analyzeRes.data);
      } catch {
        // ignore
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể tải ảnh lên.');
    } finally {
      setUploadingImage(false);
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryID || !locationID || !title.trim() || !description.trim()) {
      alert('Vui lòng điền đầy đủ thông tin bắt buộc.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        privateDescription: privateDescription.trim() || null,
        itemType,
        lostFoundDate: new Date(lostFoundDate).toISOString(),
        categoryID: Number(categoryID),
        locationID: Number(locationID),
        custodyType: itemType === 'Lost' ? 'NotApplicable' : custodyType,
        currentStorageLocation: itemType === 'Found' && custodyType === 'HandedToOffice' ? storageLocation : null,
        imageUrls: imageUrl.trim() ? [imageUrl.trim()] : [],
      };

      const res = await api.post('/items', payload);
      alert('Đăng bài thành công!');
      navigate(`/items/${res.data.itemID}`);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Có lỗi xảy ra khi tạo bài đăng.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-6 space-y-8 pb-16">
      {/* Header */}
      <div className={`text-center space-y-2 p-6 rounded-3xl border ${
        itemType === 'Lost'
          ? 'bg-rose-50/70 border-rose-200'
          : 'bg-emerald-50/70 border-emerald-200'
      }`}>
        <h1 className={`text-2xl sm:text-3xl font-bold ${
          itemType === 'Lost' ? 'text-rose-900' : 'text-emerald-900'
        }`}>
          {itemType === 'Lost' ? 'Đăng tin Báo mất tài sản' : 'Đăng tin Nhặt được tài sản'}
        </h1>
        <p className={`text-xs sm:text-sm max-w-lg mx-auto ${
          itemType === 'Lost' ? 'text-rose-700' : 'text-emerald-700'
        }`}>
          {itemType === 'Lost'
            ? 'Hãy mô tả chi tiết đặc điểm đồ vật bị mất để cộng đồng và AI dễ dàng ghép đôi với tin nhặt được.'
            : 'Chỉ công khai thông tin chung và giữ kín đặc điểm riêng tư để tránh tình trạng nhận vơ tài sản.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
        {/* Type Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">Loại bài đăng</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setItemType('Lost')}
              className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-semibold text-sm transition ${
                itemType === 'Lost'
                  ? 'bg-rose-50 border-rose-500 text-rose-700 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-rose-500" />
              Tôi bị mất đồ (Lost)
            </button>
            <button
              type="button"
              onClick={() => setItemType('Found')}
              className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-semibold text-sm transition ${
                itemType === 'Found'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-4 h-4 text-emerald-500" />
              Tôi nhặt được đồ (Found)
            </button>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Tiêu đề bài đăng <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              itemType === 'Lost'
                ? 'Ví dụ: Rơi ví da màu đen có thẻ sinh viên tại Canteen...'
                : 'Ví dụ: Nhặt được ví da màu đen tại Canteen (liên hệ nhận lại)...'
            }
            className="w-full text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
          />
        </div>

        {/* Category & Location */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Danh mục đồ vật <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={categoryID}
              onChange={(e) => setCategoryID(Number(e.target.value))}
              className="w-full text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 bg-white"
            >
              {categories.map((c) => (
                <option key={c.categoryID} value={c.categoryID}>
                  {c.categoryName}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Khu vực trong trường <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={locationID}
              onChange={(e) => setLocationID(Number(e.target.value))}
              className="w-full text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 bg-white"
            >
              {locations.map((l) => (
                <option key={l.locationID} value={l.locationID}>
                  {l.building} - {l.areaName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date & Time */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Thời gian ước tính {itemType === 'Lost' ? 'bị mất' : 'nhặt được'}
          </label>
          <input
            type="datetime-local"
            value={lostFoundDate}
            onChange={(e) => setLostFoundDate(e.target.value)}
            className="w-full text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
          />
        </div>

        {/* Public Description */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">
              Mô tả công khai <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={handleAiAnalyze}
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-[11px] font-semibold shadow-sm transition disabled:opacity-50"
            >
              {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {analyzing ? 'Đang phân tích...' : 'AI Phân tích thuộc tính'}
            </button>
          </div>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              itemType === 'Lost'
                ? 'Mô tả càng chi tiết càng tốt: màu sắc, nhãn hiệu, kích thước, tình trạng để người nhặt dễ nhận ra...'
                : 'Chỉ mô tả đặc điểm chung (màu sắc, loại đồ, vị trí nhặt). KHÔNG công khai số tiền, số thẻ hay tên trên giấy tờ...'
            }
            className="w-full text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
          />
        </div>

        {/* AI Extracted Attributes Card */}
        {aiAnalysis && (
          <div className="p-4 bg-violet-50/80 border border-violet-200 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-2 text-violet-900 font-bold text-xs">
              <Sparkles className="w-4 h-4 text-violet-600" />
              <span>Kết quả AI phân tích thuộc tính đồ vật:</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-violet-100">
                <div className="text-[10px] text-slate-400 font-semibold">Danh mục gợi ý</div>
                <div className="font-bold text-violet-700 truncate">{aiAnalysis.suggestedCategoryName}</div>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-violet-100">
                <div className="text-[10px] text-slate-400 font-semibold">Màu sắc</div>
                <div className="font-bold text-slate-800 capitalize">{aiAnalysis.color}</div>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-violet-100">
                <div className="text-[10px] text-slate-400 font-semibold">Thương hiệu</div>
                <div className="font-bold text-slate-800">{aiAnalysis.brand}</div>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-violet-100">
                <div className="text-[10px] text-slate-400 font-semibold">Chất liệu</div>
                <div className="font-bold text-slate-800 capitalize">{aiAnalysis.material}</div>
              </div>
            </div>
            {aiAnalysis.keywords && aiAnalysis.keywords.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-semibold text-violet-800">Từ khóa:</span>
                {aiAnalysis.keywords.map((kw, i) => (
                  <span key={i} className="px-2 py-0.5 bg-white border border-violet-200 rounded-full text-[10px] font-medium text-violet-700">
                    #{kw}
                  </span>
                ))}
              </div>
            )}
            {aiAnalysis.securityTip && (
              <div className="p-2.5 bg-white/90 border border-violet-200 rounded-xl text-[11px] text-violet-900 font-medium">
                💡 {aiAnalysis.securityTip}
              </div>
            )}
          </div>
        )}

        {/* Private Description (Chỉ hiển thị cho tin Nhặt được để chống nhận vơ) */}
        {itemType === 'Found' && (
          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
              <Lock className="w-4 h-4 text-amber-600" />
              <span>Đặc điểm nhận dạng riêng tư (Bảo mật - Chỉ bạn & Nhân viên thấy)</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Giúp đối chiếu khi có người liên hệ xin nhận lại. Hãy giữ kín những chi tiết đặc biệt như: tên trên thẻ, số tiền cụ thể, sticker bên trong nắp, hoặc mật khẩu màn hình khóa.
            </p>
            <textarea
              rows={2}
              required
              value={privateDescription}
              onChange={(e) => setPrivateDescription(e.target.value)}
              placeholder="BẮT BUỘC cho tin nhặt được: Ghi rõ số tiền, số đuôi thẻ, vết trầy riêng... để đối chiếu chống nhận vơ."
              className="w-full text-xs p-3 rounded-xl border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-800 bg-white"
            />
          </div>
        )}

        {/* Image Upload / URL */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Image className="w-3.5 h-3.5 text-blue-500" />
            Hình ảnh đồ vật
          </label>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition shrink-0"
            >
              {uploadingImage ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              ) : (
                <Upload className="w-4 h-4 text-blue-600" />
              )}
              {uploadingImage ? 'Đang tải ảnh...' : 'Tải ảnh từ máy tính'}
            </button>

            <span className="text-xs text-slate-400">hoặc</span>

            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Dán đường dẫn ảnh trực tiếp (URL)..."
              className="flex-1 w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            />
          </div>

          {imageUrl && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <div className="relative w-32 h-24 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                <div className="absolute top-1 right-1 bg-emerald-500 text-white rounded-full p-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              </div>
              {visionResult && (
                <div className="flex-1 min-w-[200px] p-3 bg-indigo-50 border border-indigo-200 rounded-2xl text-xs space-y-1">
                  <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Vision AI đã quét ảnh & tự động điền:
                  </div>
                  <div className="text-indigo-800">
                    Màu sắc: <strong>{visionResult.detectedColor}</strong> • Danh mục: <strong>{visionResult.suggestedCategoryName}</strong>
                  </div>
                  <div className="text-[11px] text-indigo-600 font-medium">
                    ✓ Đã tự động điền Tiêu đề, Mô tả và Danh mục phù hợp
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Found specific options */}
        {itemType === 'Found' && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-700">Phương thức bàn giao tài sản</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="custody"
                  checked={custodyType === 'SelfRetained'}
                  onChange={() => setCustodyType('SelfRetained')}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800">Tự giữ tài sản</div>
                  <div className="text-[11px] text-slate-500">Tôi tự giữ và chờ người liên hệ nhận</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="custody"
                  checked={custodyType === 'HandedToOffice'}
                  onChange={() => setCustodyType('HandedToOffice')}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800">Bàn giao cho Văn phòng/Bảo vệ</div>
                  <div className="text-[11px] text-slate-500">Tôi đã gửi lại văn phòng trường</div>
                </div>
              </label>
            </div>

            {custodyType === 'HandedToOffice' && (
              <input
                type="text"
                value={storageLocation}
                onChange={(e) => setStorageLocation(e.target.value)}
                placeholder="Nhập nơi bạn đã gửi đồ (Vd: Quầy bạn đọc Thư viện, Phòng CTSV...)"
                className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            )}
          </div>
        )}

        {/* Submit */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={submitting}
            className={`w-full flex items-center justify-center gap-2 text-white font-semibold py-3.5 px-6 rounded-2xl shadow-md transition disabled:opacity-50 ${
              itemType === 'Lost'
                ? 'bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700'
            }`}
          >
            <PlusCircle className="w-5 h-5" />
            {submitting
              ? 'Đang gửi bài...'
              : itemType === 'Lost'
              ? 'Đăng tin Báo mất đồ'
              : 'Đăng tin Nhặt được đồ'}
          </button>
        </div>
      </form>
    </div>
  );
};
