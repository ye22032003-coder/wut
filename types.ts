
export interface PrintRecord {
  date: string;
  user_Type: string;
  department: string;
  pages_per_sheet: number;
  total_pages: number;
  copies: number;
  sheet_used: number;
}

export interface DashboardStats {
  totalSheets: number;
  totalJobs: number;
  pagesSaved: number;
  avgSheetsPerJob: number;
  userTypeData: { name: string; value: number }[];
  pagesPerSheetData: { name: string; value: number }[];
  dailyTrends: { date: string; sheets: number }[];
  departmentData: { name: string; value: number }[];
}
