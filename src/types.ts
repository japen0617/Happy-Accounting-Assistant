import { v4 as uuidv4 } from 'uuid';

export type CurrencyCode = 'TWD' | 'USD' | 'JPY' | 'EUR' | 'CNY' | 'KRW' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  rateToTwd: number; // Approximate conversion rate to TWD for unified chart statistics
}

export const CURRENCIES: CurrencyConfig[] = [
  { code: 'TWD', symbol: 'NT$', name: '新台幣', rateToTwd: 1 },
  { code: 'USD', symbol: '$', name: '美元', rateToTwd: 32 },
  { code: 'JPY', symbol: '¥', name: '日圓', rateToTwd: 0.21 },
  { code: 'EUR', symbol: '€', name: '歐元', rateToTwd: 34.5 },
  { code: 'CNY', symbol: '¥', name: '人民幣', rateToTwd: 4.4 },
  { code: 'KRW', symbol: '₩', name: '韓元', rateToTwd: 0.024 },
  { code: 'GBP', symbol: '£', name: '英鎊', rateToTwd: 40.8 },
];

export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
}

export interface Receipt {
  id: string;
  storeName: string;
  date: string;
  totalAmount: number;
  items: ReceiptItem[];
  imageUrl?: string;
  createdAt: number;
  ownerId: string;
  currency?: CurrencyCode; // Optional to preserve previous local and DB receipts without breaking them
}

export interface ReceiptAnalysisResult {
  storeName: string;
  date: string;
  totalAmount: number;
  items: { name: string; price: number }[];
  currency?: CurrencyCode;
}

