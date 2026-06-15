import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Wallet, PieChart, Sparkles, ReceiptText, BarChart3, Search, X as CloseIcon, LogOut, LogIn } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import ReceiptForm from './components/ReceiptForm';
import ReceiptList from './components/ReceiptList';
import SpendingStats from './components/SpendingStats';
import { Receipt } from './types';
import { auth, signIn, logout } from './lib/firebase';
import { subscribeToReceipts, deleteReceipt, saveReceipt } from './services/firebaseService';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Authentication observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Listen to Firestore changes
  useEffect(() => {
    if (!user) {
      setReceipts([]);
      return;
    }
    const unsubscribe = subscribeToReceipts((data) => {
      setReceipts(data);
    });
    return () => unsubscribe();
  }, [user]);

  const handleSaveReceipt = async (newReceipt: Receipt) => {
    if (!user) return;
    try {
      await saveReceipt({ ...newReceipt, ownerId: user.uid });
      setIsFormOpen(false);
    } catch (error: any) {
      console.error('Save failed:', error);
      alert('儲存失敗：' + (error.message || '發生未知錯誤'));
    }
  };

  const handleDeleteReceipt = async (id: string) => {
    if (confirm('確定要刪除這筆精彩的消費紀錄嗎？')) {
      try {
        await deleteReceipt(id);
      } catch (error) {
        alert('刪除失敗。');
      }
    }
  };

  const filteredReceipts = useMemo(() => {
    if (!searchTerm.trim()) return receipts;
    const term = searchTerm.toLowerCase();
    return receipts.filter(r => 
      r.storeName.toLowerCase().includes(term) || 
      r.items.some(item => item.name.toLowerCase().includes(term))
    );
  }, [receipts, searchTerm]);

  const totalSpending = filteredReceipts.reduce((sum, r) => sum + r.totalAmount, 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-yellow-50">
        <Sparkles className="animate-pulse text-yellow-400" size={48} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-yellow-50 px-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-10 rounded-[3rem] shadow-xl border-4 border-yellow-400 max-w-md w-full text-center"
        >
          <div className="inline-block p-4 bg-yellow-100 rounded-3xl mb-6 shadow-inner border-2 border-white rotate-3">
            <ReceiptText size={64} className="text-yellow-500" />
          </div>
          <h1 className="text-4xl font-black text-gray-800 mb-2">快樂收據助手</h1>
          <p className="text-gray-500 font-bold mb-10">開始您的智慧記帳旅程 ✨</p>
          
          <button 
            onClick={signIn}
            className="w-full flex items-center justify-center gap-3 bg-yellow-400 hover:bg-yellow-500 text-gray-900 px-8 py-4 rounded-2xl font-black text-lg shadow-[0_6px_0_rgb(234,179,8)] active:translate-y-1 active:shadow-none transition-all bouncy-hover"
          >
            <LogIn size={24} /> 使用 Google 登入
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="happy-gradient px-6 py-10 rounded-b-[3rem] shadow-lg border-b-8 border-yellow-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-white p-3 rounded-2xl shadow-lg border-2 border-yellow-400 rotate-3">
              <ReceiptText size={32} className="text-yellow-500" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-gray-800 tracking-tight">快樂收據助手</h1>
              <div className="flex gap-2 items-center">
                <img src={user.photoURL || ''} className="w-5 h-5 rounded-full border border-white" />
                <p className="text-gray-600 text-xs font-bold truncate max-w-[120px]">嗨，{user.displayName}！</p>
                <button onClick={logout} className="text-gray-400 hover:text-red-400 transition-colors">
                  <LogOut size={14} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="bg-white/80 backdrop-blur-md px-6 py-3 rounded-2xl border-2 border-white shadow-sm flex items-center gap-3">
              <div className="p-2 bg-teal-100 text-teal-600 rounded-xl">
                <Wallet size={20} />
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">
                  {searchTerm ? '搜尋結果' : '總計支出'}
                </p>
                <p className="text-xl font-black text-gray-800 leading-none">
                  <span className="text-sm mr-0.5">$</span>
                  {totalSpending.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 mt-10">
        <AnimatePresence mode="wait">
          {isFormOpen ? (
            <ReceiptForm 
              onSave={handleSaveReceipt} 
              onCancel={() => setIsFormOpen(false)} 
            />
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                {/* Add New Button */}
                <button 
                  onClick={() => setIsFormOpen(true)}
                  className="md:col-span-2 py-6 border-4 border-dashed border-gray-200 rounded-3xl flex flex-col items-center justify-center gap-2 hover:border-yellow-400 hover:bg-yellow-50 transition-all group"
                >
                  <div className="bg-white p-3 rounded-2xl shadow-md border-2 border-gray-100 group-hover:border-yellow-400 group-hover:scale-110 transition-all">
                    <Plus size={32} className="text-yellow-500" />
                  </div>
                  <span className="font-black text-gray-500 group-hover:text-yellow-600 transition-colors">點我記錄一筆新快樂</span>
                </button>

                {/* Search Sidebar/Widget on Desktop */}
                <div className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm flex flex-col justify-center">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2 px-1">快速搜尋</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                      type="text" 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="搜尋商店或品項..."
                      className="w-full pl-10 pr-10 py-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-yellow-400 focus:bg-white outline-none transition-all font-bold text-gray-700"
                    />
                    {searchTerm && (
                      <button 
                        onClick={() => setSearchTerm('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <CloseIcon size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <SpendingStats receipts={receipts} />

              <ReceiptList 
                receipts={filteredReceipts} 
                onDelete={handleDeleteReceipt} 
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Action Button for Mobile / Quick Access */}
      {!isFormOpen && (
        <motion.button 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={() => setIsFormOpen(true)}
          className="fixed bottom-8 right-8 bg-yellow-400 p-5 rounded-3xl shadow-[0_8px_0_rgb(234,179,8)] hover:translate-y-1 hover:shadow-[0_4px_0_rgb(234,179,8)] active:translate-y-2 active:shadow-none transition-all z-20 bouncy-hover"
        >
          <Plus size={32} className="text-gray-900 font-bold" />
        </motion.button>
      )}

      {/* Stats Section Overlay (Optional/Future) */}
      <footer className="mt-20 text-center pb-10">
        <p className="text-gray-300 font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2">
          Made with <span className="text-pink-400">♥</span> in Taiwan
        </p>
      </footer>
    </div>
  );
}

