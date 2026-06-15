import React, { useState, useRef } from 'react';
import { Camera, Upload, Plus, Trash2, Loader2, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { v4 as uuidv4 } from 'uuid';
import { Receipt, ReceiptItem, CURRENCIES, CurrencyCode } from '../types';
import { analyzeReceipt } from '../services/geminiService';
import { auth } from '../lib/firebase';

interface ReceiptFormProps {
  onSave: (receipt: Receipt) => void;
  onCancel: () => void;
}

export default function ReceiptForm({ onSave, onCancel }: ReceiptFormProps) {
  const user = auth.currentUser;
  const [storeName, setStoreName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [items, setItems] = useState<ReceiptItem[]>([]);
  const [currency, setCurrency] = useState<CurrencyCode>('TWD');
  const [isManualTotal, setIsManualTotal] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const compressImage = (base64Str: string, maxWidth = 1000, maxHeight = 1000): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    });
  };

  const handleAddItem = () => {
    setItems([...items, { id: uuidv4(), name: '', price: 0 }]);
  };

  const handleRemoveItem = (id: string) => {
    const newItems = items.filter(item => item.id !== id);
    setItems(newItems);
    if (!isManualTotal) {
      setTotalAmount(newItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0));
    }
  };

  const handleUpdateItem = (id: string, field: keyof ReceiptItem, value: string | number) => {
    const newItems = items.map(item => item.id === id ? { ...item, [field]: value } : item);
    setItems(newItems);
    
    // Automatically recalculate total amount if price is updated and not manually overridden
    if (field === 'price' && !isManualTotal) {
      const newTotal = newItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
      setTotalAmount(newTotal);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawBase64 = event.target?.result as string;
      
      // 壓縮圖片以確保小於 1MB 限制
      const base64 = await compressImage(rawBase64);
      setPreviewImage(base64);
      
      const mimeType = 'image/jpeg'; 
      const base64Data = base64.split(',')[1];
      
      setIsAnalyzing(true);
      try {
        const result = await analyzeReceipt(base64Data, mimeType);
        setStoreName(result.storeName);
        setDate(result.date);
        setTotalAmount(result.totalAmount);
        setItems(result.items.map(item => ({ id: uuidv4(), name: item.name, price: item.price })));
      } catch (error: any) {
        alert(error.message);
      } finally {
        setIsAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName || totalAmount <= 0) {
      alert('請輸入商店名稱及金額！');
      return;
    }

    if (!user) {
      alert('請先登入！');
      return;
    }

    const newReceipt: Receipt = {
      id: uuidv4(),
      storeName,
      date,
      totalAmount,
      items,
      createdAt: Date.now(),
      ownerId: user.uid,
      currency,
    };

    if (previewImage) {
      newReceipt.imageUrl = previewImage;
    }

    onSave(newReceipt);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl p-6 shadow-xl border-4 border-yellow-400 max-w-2xl mx-auto"
    >
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Sparkles className="text-yellow-500" /> 新增快樂發票
        </h2>
        <button onClick={onCancel} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <X size={24} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Photo Upload Section */}
        <div className="relative group">
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
          <input 
            type="file" 
            accept="image/*" 
            capture="environment" 
            className="hidden" 
            ref={cameraInputRef}
            onChange={handleFileUpload}
          />
          <div 
            className={`h-48 border-4 border-dashed rounded-3xl flex flex-col items-center justify-center transition-all ${
              previewImage ? 'border-teal-400 bg-teal-50' : 'border-gray-200 bg-gray-50/50'
            }`}
          >
            {previewImage ? (
              <img src={previewImage} alt="Receipt Preview" className="h-full w-full object-contain p-2 rounded-2xl" />
            ) : (
              <div className="flex flex-col items-center gap-3 p-4 text-center">
                <p className="text-gray-650 font-black text-sm mb-1 flex items-center justify-center gap-1.5">
                  <Sparkles className="text-yellow-500 animate-pulse animate-repeat-infinite" size={16} /> 選擇一種辨識方式，AI 將為您分析
                </p>
                <div className="flex gap-4">
                  {/* 拍照按鈕 */}
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex flex-col items-center justify-center w-28 h-24 bg-white hover:bg-yellow-50 rounded-2xl border-2 border-gray-100 hover:border-yellow-400 shadow-sm transition-all text-gray-600 hover:text-yellow-600 active:scale-95 group bouncy-hover"
                  >
                    <div className="p-2.5 bg-yellow-100 rounded-xl mb-1 group-hover:scale-110 transition-transform">
                      <Camera size={24} className="text-yellow-600" />
                    </div>
                    <span className="text-xs font-black">拍照辨識</span>
                  </button>

                  {/* 相簿按鈕 */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center w-28 h-24 bg-white hover:bg-teal-50 rounded-2xl border-2 border-gray-100 hover:border-teal-400 shadow-sm transition-all text-gray-600 hover:text-teal-600 active:scale-95 group bouncy-hover"
                  >
                    <div className="p-2.5 bg-teal-100 rounded-xl mb-1 group-hover:scale-110 transition-transform">
                      <Upload size={24} className="text-teal-600" />
                    </div>
                    <span className="text-xs font-black">相簿選取</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          {previewImage && (
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); setPreviewImage(null); }}
              className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-lg"
            >
              <X size={16} />
            </button>
          )}
          {isAnalyzing && (
            <div className="absolute inset-0 bg-white/80 rounded-2xl flex flex-col items-center justify-center backdrop-blur-sm">
              <Loader2 className="animate-spin text-yellow-500 mb-2" size={32} />
              <p className="text-yellow-600 font-bold animate-pulse">AI 正在幫您看收據...</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-sm font-bold text-gray-600">商店名稱</label>
            <input 
              type="text" 
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="例如：7-11、全家"
              className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl focus:border-yellow-400 outline-none transition-all font-medium"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-bold text-gray-600">日期</label>
            <input 
              type="date" 
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl focus:border-yellow-400 outline-none transition-all font-medium"
            />
          </div>
        </div>

        {/* Currency Picker Component */}
        <div className="bg-yellow-50/50 p-4 rounded-2xl border-2 border-dashed border-yellow-200 space-y-2">
          <label className="block text-sm font-black text-yellow-800">儲存幣值</label>
          <div className="flex flex-wrap gap-2">
            {CURRENCIES.map((cur) => (
              <button
                key={cur.code}
                type="button"
                onClick={() => setCurrency(cur.code)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all bouncy-hover border-2 ${
                  currency === cur.code
                    ? 'bg-yellow-400 border-yellow-400 text-gray-900 shadow-md scale-105'
                    : 'bg-white border-gray-150 hover:border-yellow-300 text-gray-650 hover:bg-yellow-50'
                }`}
              >
                {cur.symbol} {cur.name} ({cur.code})
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-bold text-gray-600">購買品項</label>
            <button 
              type="button"
              onClick={handleAddItem}
              className="px-3 py-1 bg-teal-500 text-white rounded-full text-xs font-bold hover:bg-teal-600 transition-colors flex items-center gap-1 shadow-sm"
            >
              <Plus size={14} /> 新增品項
            </button>
          </div>
          
          <div className="max-h-60 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
            <AnimatePresence>
              {items.map((item) => (
                <motion.div 
                  key={item.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="flex gap-2 items-center bg-gray-50 p-2 rounded-xl border border-gray-100"
                >
                  <input 
                    type="text" 
                    value={item.name}
                    onChange={(e) => handleUpdateItem(item.id, 'name', e.target.value)}
                    placeholder="品項名稱"
                    className="flex-1 bg-transparent px-2 py-1 outline-none text-sm font-medium"
                  />
                  <div className="flex items-center bg-white px-2 py-1 rounded-lg shadow-inner border border-gray-100">
                    <span className="text-gray-400 text-xs mr-1">
                      {CURRENCIES.find(c => c.code === currency)?.symbol || '$'}
                    </span>
                    <input 
                      type="number" 
                      value={item.price || ''}
                      onChange={(e) => handleUpdateItem(item.id, 'price', e.target.value)}
                      placeholder="金額"
                      className="w-20 bg-transparent outline-none text-sm font-bold text-right"
                    />
                  </div>
                  <button 
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            {items.length === 0 && (
              <p className="text-center text-gray-400 text-sm py-4 italic">尚未新增任何品項</p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t-2 border-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left w-full md:w-auto">
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">總計金額 (可手動修改)</p>
            <div className="flex items-center bg-teal-50 px-4 py-2 rounded-2xl border-2 border-teal-100">
              <span className="text-teal-600 font-black text-xl mr-2">
                {CURRENCIES.find(c => c.code === currency)?.symbol || 'NT$'}
              </span>
              <input 
                type="number" 
                value={totalAmount}
                onChange={(e) => {
                  setTotalAmount(Number(e.target.value));
                  setIsManualTotal(true);
                }}
                className="text-3xl font-black text-teal-600 bg-transparent outline-none w-full md:w-40"
              />
            </div>
          </div>
          <button 
            type="submit"
            className="w-full md:w-auto px-10 py-4 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-black rounded-2xl shadow-[0_5px_0_rgb(234,179,8)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 text-lg"
          >
            存入存錢筒 <Plus size={24} />
          </button>
        </div>
      </form>
    </motion.div>
  );
}
