import { GoogleGenAI, Type } from "@google/genai";
import { ReceiptAnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeReceipt(base64Image: string, mimeType: string): Promise<ReceiptAnalysisResult> {
  const prompt = `Analyze this receipt image and extract the following information. 
IMPORTANT: If the receipt is in a foreign language, translate all extracted text (Store name and Items) into Traditional Chinese (Taiwan usage/臺灣慣用術語).

Extract:
1. Store name (商店名稱)
2. Date (日期, YYYY-MM-DD)
3. Total amount (總金額, as number)
4. Items (各品項名稱與價格)

Please focus on accuracy. If the date is not found, use today's date (${new Date().toISOString().split('T')[0]}).
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            storeName: { type: Type.STRING, description: "商店名稱" },
            date: { type: Type.STRING, description: "消費日期" },
            totalAmount: { type: Type.NUMBER, description: "總金額" },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "品項名稱" },
                  price: { type: Type.NUMBER, description: "單價" },
                },
                required: ["name", "price"],
              },
            },
          },
          required: ["storeName", "date", "totalAmount", "items"],
        },
      },
    });

    const resultStr = response.text;
    return JSON.parse(resultStr);
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw new Error("無法分析照片，請嘗試更清楚的照片或手動輸入。");
  }
}
