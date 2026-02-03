
import { PrintRecord, DashboardStats } from './types';

export const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vROpwl_gcMJ81M89OS2D9iuf9VFy2SR6libhgpZcwxp_GvLPy2Pyv9yQEcDFromvJy3s0drzNYo57sr/pub?gid=0&single=true&output=csv';

export async function fetchPrintData(): Promise<PrintRecord[]> {
  try {
    const response = await fetch(CSV_URL);
    if (!response.ok) throw new Error('Failed to fetch data');
    const csvText = await response.text();
    
    // Parse CSV simple implementation
    const lines = csvText.split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    
    return lines.slice(1).filter(line => line.trim()).map(line => {
      const values = line.split(',');
      const record: any = {};
      headers.forEach((header, index) => {
        const val = values[index]?.trim();
        if (header === 'pages_per_sheet' || header === 'total_pages' || header === 'copies' || header === 'sheet_used') {
          record[header] = Number(val) || 0;
        } else {
          record[header] = val;
        }
      });
      return record as PrintRecord;
    });
  } catch (error) {
    console.error('Error fetching CSV:', error);
    return [];
  }
}

export function processStats(records: PrintRecord[]): DashboardStats {
  const userTypeMap: Record<string, number> = {};
  const deptMap: Record<string, number> = {};
  const dailyMap: Record<string, number> = {};
  const ppsMap: Record<string, number> = { '1 Page/Sheet': 0, '2 Pages/Sheet': 0 };
  
  let totalSheets = 0;
  let totalPagesLogical = 0;

  records.forEach(rec => {
    totalSheets += rec.sheet_used;
    totalPagesLogical += (rec.total_pages * rec.copies);
    
    userTypeMap[rec.user_Type] = (userTypeMap[rec.user_Type] || 0) + 1;
    deptMap[rec.department] = (deptMap[rec.department] || 0) + rec.sheet_used;
    dailyMap[rec.date] = (dailyMap[rec.date] || 0) + rec.sheet_used;
    
    const key = rec.pages_per_sheet === 2 ? '2 Pages/Sheet' : '1 Page/Sheet';
    ppsMap[key]++;
  });

  const pagesSaved = totalPagesLogical - totalSheets;

  return {
    totalSheets,
    totalJobs: records.length,
    pagesSaved: Math.max(0, pagesSaved),
    avgSheetsPerJob: records.length ? Number((totalSheets / records.length).toFixed(2)) : 0,
    userTypeData: Object.entries(userTypeMap).map(([name, value]) => ({ name, value })),
    departmentData: Object.entries(deptMap).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 8),
    pagesPerSheetData: Object.entries(ppsMap).map(([name, value]) => ({ name, value })),
    dailyTrends: Object.entries(dailyMap).map(([date, sheets]) => ({ date, sheets })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
  };
}
