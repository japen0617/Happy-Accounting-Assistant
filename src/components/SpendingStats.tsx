import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Receipt, CURRENCIES } from '../types';

interface SpendingStatsProps {
  receipts: Receipt[];
}

export default function SpendingStats({ receipts }: SpendingStatsProps) {
  const chartData = useMemo(() => {
    // Determine the "end date" for the chart. 
    // It should be either today or the date of the latest receipt, whichever is later.
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    let endDate = today;
    if (receipts.length > 0) {
      const latestReceiptDate = [...receipts].sort((a, b) => b.date.localeCompare(a.date))[0].date;
      if (latestReceiptDate > todayStr) {
        endDate = new Date(latestReceiptDate);
      }
    }

    // Get 7 days ending at endDate
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(endDate);
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const dailyTotals = dates.map(date => {
      const total = receipts
        .filter(r => r.date === date)
        .reduce((sum, r) => {
          const config = CURRENCIES.find(c => c.code === r.currency) || { rateToTwd: 1 };
          const inTwd = r.totalAmount * (config.rateToTwd || 1);
          return sum + inTwd;
        }, 0);
      
      // Format label for display (e.g., 05/14)
      const dateParts = date.split('-');
      const label = dateParts.length === 3 ? `${dateParts[1]}/${dateParts[2]}` : date;
      
      return {
        date,
        label,
        amount: Math.round(total)
      };
    });

    return dailyTotals;
  }, [receipts]);

  const maxAmount = Math.max(...chartData.map(d => d.amount), 0);

  if (receipts.length === 0) return null;

  return (
    <div className="bg-white rounded-3xl p-6 shadow-md border-2 border-gray-100 mb-8 overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-black text-gray-700 uppercase tracking-widest text-sm flex items-center gap-2">
           每日消費趨勢 <span className="text-[10px] bg-yellow-105 text-yellow-700 px-2 py-0.5 rounded-full">(近 7 日)</span>
        </h3>
        <span className="text-teal-500 text-xs font-bold uppercase">單位: NT$ 等值</span>
      </div>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis 
              dataKey="label" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 700 }}
              dy={10}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#94a3b8', fontSize: 10 }}
            />
            <Tooltip 
              cursor={{ fill: '#f8fafc' }}
              contentStyle={{ 
                borderRadius: '16px', 
                border: '4px solid #fef08a', 
                boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                padding: '12px'
              }}
              labelStyle={{ fontWeight: 900, color: '#1e293b', marginBottom: '4px' }}
              itemStyle={{ fontWeight: 700, color: '#0d9488' }}
              formatter={(value: number) => [`NT$ ${value.toLocaleString()}`, '消費額 (等值 TWD)']}
            />
            <Bar 
              dataKey="amount" 
              radius={[6, 6, 0, 0]}
              barSize={32}
              animationDuration={1500}
            >
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.amount === maxAmount && maxAmount > 0 ? '#14b8a6' : '#facc15'} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-4 flex justify-between text-[10px] font-black text-gray-300 uppercase tracking-widest border-t border-gray-50 pt-4">
        <span>一</span>
        <span>二</span>
        <span>三</span>
        <span>四</span>
        <span>五</span>
        <span>六</span>
        <span>日</span>
      </div>
    </div>
  );
}
