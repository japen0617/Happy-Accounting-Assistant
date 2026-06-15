import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Store, Trash2, ChevronDown, ChevronRight, ReceiptText, Image as ImageIcon } from 'lucide-react';
import { Receipt, CURRENCIES } from '../types';

interface ReceiptListProps {
  receipts: Receipt[];
  onDelete: (id: string) => void;
}

export default function ReceiptList({ receipts, onDelete }: ReceiptListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (receipts.length === 0) {
    return (
      <div className="text-center py-20 bg-gray-50 rounded-3xl border-4 border-dashed border-gray-200">
        <ReceiptText size={64} className="mx-auto text-gray-300 mb-4" />
        <p className="text-gray-500 font-bold text-lg">還沒有任何紀錄喔！</p>
        <p className="text-gray-400 text-sm">趕快點擊上方的按鈕來新增第一筆吧 ✨</p>
      </div>
    );
  }

  const handleToggleExpand = (id: string, e: React.MouseEvent) => {
    // If we click the delete button or standard action trigger, don't trigger expand
    const target = e.target as HTMLElement;
    if (target.closest('.delete-btn')) {
      return;
    }
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center px-2">
        <h3 className="font-black text-gray-700 uppercase tracking-widest text-sm">最近的快樂消費 (點選查看品項明細說明 💡)</h3>
        <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-black">
          共 {receipts.length} 筆
        </span>
      </div>
      
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {receipts.sort((a, b) => b.createdAt - a.createdAt).map((receipt) => {
            const isExpanded = expandedId === receipt.id;
            const currencyConfig = CURRENCIES.find(c => c.code === receipt.currency) || CURRENCIES.find(c => c.code === 'TWD') || { symbol: 'NT$' };
            const symbol = currencyConfig.symbol;

            return (
              <motion.div
                key={receipt.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={(e) => handleToggleExpand(receipt.id, e)}
                className={`bg-white rounded-2xl p-4 shadow-md border-2 transition-all group cursor-pointer ${
                  isExpanded 
                    ? 'border-yellow-400 ring-4 ring-yellow-100/75' 
                    : 'border-gray-100 hover:border-yellow-300'
                }`}
              >
                <div className="flex items-center gap-4">
                  {receipt.imageUrl ? (
                    <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 border-2 border-gray-50 shadow-inner group-hover:scale-105 transition-all">
                      <img src={receipt.imageUrl} alt="Receipt" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-yellow-50 flex items-center justify-center text-yellow-500 flex-shrink-0 group-hover:scale-105 transition-all">
                      <Store size={28} />
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <h4 className="font-black text-gray-800 text-lg truncate pr-2">{receipt.storeName}</h4>
                      <p className="font-black text-teal-600 text-xl flex-shrink-0">
                        <span className="text-sm mr-0.5">{symbol}</span>
                        {receipt.totalAmount.toLocaleString()}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-3 mt-1">
                      <div className="flex items-center gap-1 text-gray-400 text-xs font-bold">
                        <Calendar size={12} />
                        {receipt.date}
                      </div>
                      {receipt.items && receipt.items.length > 0 && (
                        <div className="flex items-center gap-1 text-teal-500 bg-teal-50 px-2 py-0.5 rounded-full text-xs font-black">
                          {receipt.items.length} 個品項
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(receipt.id);
                      }}
                      className="delete-btn p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                      title="刪除"
                    >
                      <Trash2 size={20} />
                    </button>
                    <div className={`text-gray-400 p-1 rounded-lg transition-transform duration-200 ${isExpanded ? 'rotate-180 text-yellow-500' : ''}`}>
                      <ChevronDown size={20} />
                    </div>
                  </div>
                </div>

                {/* Expanded Details Panel */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="mt-4 pt-4 border-t-2 border-dashed border-gray-100 space-y-4">
                        {/* Items Breakdown */}
                        <div className="bg-yellow-50/40 rounded-2xl p-4 border border-yellow-100/50 space-y-3">
                          <div className="flex justify-between items-center pb-2 border-b border-yellow-100/75">
                            <span className="text-xs font-black text-yellow-850 uppercase tracking-widest flex items-center gap-1">
                              <ReceiptText size={14} /> 消費品項細目
                            </span>
                            <span className="text-xs text-yellow-700 font-bold">幣值: {receipt.currency || 'TWD'} ({symbol})</span>
                          </div>

                          {receipt.items && receipt.items.length > 0 ? (
                            <div className="space-y-2">
                              {receipt.items.map((item, idx) => (
                                <div key={item.id || idx} className="flex justify-between items-center text-sm py-1">
                                  <span className="text-gray-700 font-bold flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
                                    {item.name || '(未命名品項)'}
                                  </span>
                                  <span className="text-gray-900 font-black">
                                    {symbol} {item.price.toLocaleString()}
                                  </span>
                                </div>
                              ))}
                              
                              <div className="pt-2 border-t border-dashed border-yellow-200 flex justify-between items-center text-teal-600 font-black">
                                <span>總計金額</span>
                                <span className="text-lg">
                                  {symbol} {receipt.totalAmount.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-gray-500 italic py-2 text-center">沒有個別品項明細</p>
                          )}
                        </div>

                        {/* Image Preview Block */}
                        {receipt.imageUrl && (
                          <div className="space-y-2">
                            <span className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-1">
                              <ImageIcon size={14} /> 收據影像備份
                            </span>
                            <div className="rounded-2xl overflow-hidden border-2 border-gray-100 shadow-md">
                              <img 
                                src={receipt.imageUrl} 
                                alt="Original invoice snapshot" 
                                className="w-full max-h-96 object-contain bg-gray-950"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
