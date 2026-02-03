
import { GoogleGenAI } from "@google/genai";
import { DashboardStats } from "./types";

export async function getDataInsights(stats: DashboardStats): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `
    As a Data Analyst, provide a brief, professional summary (in Thai) of this printing data:
    - Total Sheets Used: ${stats.totalSheets}
    - Total Print Jobs: ${stats.totalJobs}
    - Pages Saved (by printing 2 pages/sheet): ${stats.pagesSaved}
    - Average Sheets per Job: ${stats.avgSheetsPerJob}
    - Top User Types and Departments are included in the dataset.
    
    Highlight the environmental impact and give 1-2 suggestions to improve efficiency. Keep it concise.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "ไม่สามารถสรุปข้อมูลได้ในขณะนี้";
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return "เกิดข้อผิดพลาดในการดึงข้อมูลจาก AI";
  }
}
