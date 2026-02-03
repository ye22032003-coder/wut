
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area 
} from 'recharts';
import { fetchPrintData, processStats } from './dataService';
import { getDataInsights } from './geminiService';
import { PrintRecord, DashboardStats } from './types';

const COLORS = ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#1e3a8a', '#bfdbfe'];

const MONTHS_TH = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
];

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; subtitle?: string; trend?: string }> = ({ 
  title, value, icon, subtitle, trend 
}) => (
  <div className="bg-white rounded-[2rem] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-blue-50/50 flex flex-col justify-between transition-all duration-300 hover:shadow-[0_20px_40px_rgba(37,99,235,0.08)] hover:-translate-y-1">
    <div className="flex justify-between items-start mb-4">
      <div className="p-3.5 rounded-2xl bg-blue-50 text-blue-600">
        {icon}
      </div>
      {trend && (
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">
          {trend}
        </span>
      )}
    </div>
    <div>
      <p className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-1">{title}</p>
      <h3 className="text-4xl font-extrabold text-slate-800 tracking-tight">{value}</h3>
      {subtitle && <p className="text-xs text-blue-500 mt-2 font-semibold flex items-center">
        <span className="mr-1.5">●</span> {subtitle}
      </p>}
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 backdrop-blur-xl p-4 border border-blue-100/50 shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-2xl ring-1 ring-black/5">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter mb-2 border-b border-blue-50 pb-2">{label}</p>
        <div className="flex items-center space-x-3">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
          <p className="text-xl font-black text-slate-800">
            {payload[0].value.toLocaleString()} 
            <span className="text-xs font-bold text-slate-400 ml-1.5 uppercase">รายการ</span>
          </p>
        </div>
      </div>
    );
  }
  return null;
};

const FilterSelect: React.FC<{ label: string; value: string; options: (string | number)[]; onChange: (val: string) => void; labelsMap?: Record<string, string> }> = ({ label, value, options, onChange, labelsMap }) => (
  <div className="flex flex-col space-y-1.5 min-w-[120px]">
    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <div className="relative group">
      <select 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        className="bg-white border border-blue-50 px-4 py-2.5 rounded-2xl text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 appearance-none cursor-pointer shadow-sm hover:border-blue-200 transition-all w-full pr-10"
      >
        <option value="all">ทั้งหมด</option>
        {options.map(opt => (
          <option key={opt} value={opt}>{labelsMap ? labelsMap[opt] || opt : opt}</option>
        ))}
      </select>
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300 group-hover:text-blue-500 transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
      </div>
    </div>
  </div>
);

const App: React.FC = () => {
  const [allData, setAllData] = useState<PrintRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [insights, setInsights] = useState<string>('');
  
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedDay, setSelectedDay] = useState('all');
  const [selectedUserType, setSelectedUserType] = useState('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    const records = await fetchPrintData();
    setAllData(records);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredData = useMemo(() => {
    return allData.filter(rec => {
      const dateObj = new Date(rec.date);
      const year = dateObj.getFullYear().toString();
      const month = (dateObj.getMonth() + 1).toString();
      const day = dateObj.getDate().toString();

      const yearMatch = selectedYear === 'all' || year === selectedYear;
      const monthMatch = selectedMonth === 'all' || month === selectedMonth;
      const dayMatch = selectedDay === 'all' || day === selectedDay;
      const userMatch = selectedUserType === 'all' || rec.user_Type === selectedUserType;

      return yearMatch && monthMatch && dayMatch && userMatch;
    });
  }, [allData, selectedYear, selectedMonth, selectedDay, selectedUserType]);

  const stats = useMemo(() => processStats(filteredData), [filteredData]);

  const years = useMemo(() => Array.from(new Set(allData.map(d => new Date(d.date).getFullYear().toString()))).sort(), [allData]);
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => (i + 1).toString()), []);
  const days = useMemo(() => Array.from({ length: 31 }, (_, i) => (i + 1).toString()), []);
  const userTypes = useMemo(() => Array.from(new Set(allData.map(d => d.user_Type))).sort(), [allData]);

  const monthLabels = useMemo(() => {
    const map: Record<string, string> = {};
    MONTHS_TH.forEach((name, i) => map[(i + 1).toString()] = name);
    return map;
  }, []);

  useEffect(() => {
    if (stats.totalJobs > 0) {
      const timer = setTimeout(async () => {
        setInsights('กำลังวิเคราะห์ข้อมูลเชิงลึกด้วย AI...');
        const aiResponse = await getDataInsights(stats);
        setInsights(aiResponse);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setInsights('ไม่มีข้อมูลสำหรับการวิเคราะห์ในช่วงที่เลือก');
    }
  }, [stats]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc]">
        <div className="relative">
          <div className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-20"></div>
          <div className="relative rounded-full h-12 w-12 border-4 border-blue-100 border-t-blue-600 animate-spin"></div>
        </div>
        <p className="mt-6 text-blue-800/60 font-medium tracking-tight">กำลังจัดเตรียมแดชบอร์ดข้อมูลแบบอัจฉริยะ...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen selection:bg-blue-100 selection:text-blue-900 pb-20">
      <header className="max-w-7xl mx-auto px-6 pt-10 pb-6 flex flex-col xl:flex-row justify-between items-start xl:items-center space-y-6 xl:space-y-0">
        <div>
          <div className="flex items-center space-x-2 mb-1">
             <div className="w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
             </div>
             <span className="text-sm font-bold text-blue-600 uppercase tracking-tighter">Usage Statistics</span>
          </div>
          <h1 className="text-4xl font-extrabold text-slate-800 tracking-tight">EcoPrint <span className="text-blue-500/80 font-medium italic">Dashboard</span></h1>
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-white/50 backdrop-blur-sm p-4 rounded-[2rem] border border-blue-50/50 shadow-sm">
          <FilterSelect label="ปี" value={selectedYear} options={years} onChange={setSelectedYear} />
          <FilterSelect label="เดือน" value={selectedMonth} options={months} onChange={setSelectedMonth} labelsMap={monthLabels} />
          <FilterSelect label="วัน" value={selectedDay} options={days} onChange={setSelectedDay} />
          <FilterSelect label="ผู้ใช้งาน" value={selectedUserType} options={userTypes} onChange={setSelectedUserType} />
          
          <div className="h-10 w-[1px] bg-blue-100 mx-2 hidden xl:block" />
          
          <button 
            onClick={() => { setSelectedYear('all'); setSelectedMonth('all'); setSelectedDay('all'); setSelectedUserType('all'); }}
            className="mt-4 xl:mt-0 text-[10px] font-black text-blue-600 uppercase tracking-widest hover:text-blue-700 transition-all flex items-center bg-blue-50/50 px-4 py-2.5 rounded-2xl border border-transparent hover:border-blue-200"
          >
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
            Reset
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-4">
        {stats.totalJobs === 0 ? (
          <div className="bg-white rounded-[2.5rem] p-20 text-center border border-dashed border-blue-200 shadow-sm">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">ไม่พบข้อมูล</h3>
            <p className="text-slate-400 font-medium max-w-sm mx-auto">โปรดเปลี่ยนเงื่อนไขการกรองข้อมูลเพื่อดูสถิติใหม่</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
              <StatCard 
                title="Total Sheets" 
                value={stats.totalSheets.toLocaleString()} 
                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
                subtitle="แผ่นทั้งหมดที่ใช้"
              />
              <StatCard 
                title="Saved" 
                value={stats.pagesSaved.toLocaleString()} 
                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" /></svg>}
                subtitle="หน้าที่ประหยัดได้"
                trend="+8.5%"
              />
              <StatCard 
                title="Jobs" 
                value={stats.totalJobs.toLocaleString()} 
                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>}
                subtitle="รายการพิมพ์สำเร็จ"
              />
              <StatCard 
                title="Avg per Job" 
                value={stats.avgSheetsPerJob} 
                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
                subtitle="แผ่นต่อการพิมพ์"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
              <div className="lg:col-span-2 bg-white rounded-[2.5rem] p-10 shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-blue-50/30 overflow-hidden relative">
                <div className="flex justify-between items-center mb-10 relative z-10">
                  <div>
                    <h3 className="text-xl font-black text-slate-800 mb-1 tracking-tight">ความเคลื่อนไหวรายวัน</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Usage Trend Analytics</p>
                  </div>
                  <div className="flex space-x-2">
                    <span className="flex items-center text-[10px] font-black text-blue-600 bg-blue-50/80 backdrop-blur-sm px-4 py-2 rounded-xl ring-1 ring-blue-100/50">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2.5 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.5)]"></span> 
                      DAILY SHEETS
                    </span>
                  </div>
                </div>
                <div className="h-[360px] -ml-6 relative z-10">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.dailyTrends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorSheets" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        <filter id="shadow" height="200%">
                          <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur" />
                          <feOffset in="blur" dx="0" dy="4" result="offsetBlur" />
                          <feFlood floodColor="#3b82f6" floodOpacity="0.4" result="offsetFlood" />
                          <feComposite in="offsetFlood" in2="offsetBlur" operator="in" result="offsetShadow" />
                          <feMerge>
                            <feMergeNode in="offsetShadow" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>
                      <CartesianGrid strokeDasharray="6 6" vertical={false} stroke="#f1f5f9" />
                      <XAxis 
                        dataKey="date" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fontSize: 10, fontStyle: 'normal', fontWeight: 800, fill: '#cbd5e1'}} 
                        dy={15}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fontSize: 10, fontWeight: 800, fill: '#cbd5e1'}}
                        dx={-10}
                      />
                      <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#3b82f6', strokeWidth: 1, strokeDasharray: '4 4' }} />
                      <Area 
                        type="monotone" 
                        dataKey="sheets" 
                        stroke="#3b82f6" 
                        strokeWidth={5} 
                        fillOpacity={1} 
                        fill="url(#colorSheets)"
                        filter="url(#shadow)"
                        animationBegin={300}
                        animationDuration={2000}
                        animationEasing="ease-in-out"
                        dot={{ r: 4, fill: '#fff', stroke: '#3b82f6', strokeWidth: 2 }}
                        activeDot={{ r: 8, fill: '#3b82f6', stroke: '#fff', strokeWidth: 4 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-100/20 blur-[100px] rounded-full -mr-32 -mt-32 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-cyan-100/20 blur-[80px] rounded-full -ml-24 -mb-24 pointer-events-none"></div>
              </div>

              <div className="bg-blue-600 rounded-[2.5rem] p-10 text-white shadow-2xl shadow-blue-200/50 flex flex-col justify-between relative overflow-hidden transition-all duration-500 hover:scale-[1.01]">
                <div className="relative z-10">
                  <div className="inline-flex items-center px-4 py-1.5 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-widest mb-8 backdrop-blur-md ring-1 ring-white/30">
                    <span className="w-1.5 h-1.5 bg-white rounded-full mr-2 animate-pulse"></span>
                    AI ANALYTICS ENGINE
                  </div>
                  <h4 className="text-3xl font-black mb-6 leading-[1.1] tracking-tight">สรุปผลวิเคราะห์ <br/><span className="text-blue-200">ข้อมูลการพิมพ์</span></h4>
                  <div className="space-y-4">
                    <p className="text-blue-50/90 text-base leading-relaxed font-semibold">
                      {insights || "กำลังวิเคราะห์โครงสร้างข้อมูล..."}
                    </p>
                  </div>
                </div>
                
                <div className="mt-8 pt-8 border-t border-white/10 relative z-10">
                  <p className="text-[10px] font-black text-blue-200/50 uppercase mb-3 tracking-widest">Active Scope</p>
                  <p className="text-sm text-white font-bold bg-white/10 p-4 rounded-2xl ring-1 ring-white/5 backdrop-blur-sm">
                    {selectedUserType !== 'all' ? `👤 ${selectedUserType} • ` : ''}
                    {selectedDay !== 'all' ? `📅 ${selectedDay} ` : ''}
                    {selectedMonth !== 'all' ? `${monthLabels[selectedMonth]} ` : ''}
                    {selectedYear !== 'all' ? `ปี ${selectedYear}` : ''}
                    {selectedDay === 'all' && selectedMonth === 'all' && selectedYear === 'all' && selectedUserType === 'all' ? '📊 ข้อมูลประวัติทั้งหมด' : ''}
                  </p>
                </div>

                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-5 pointer-events-none scale-150 rotate-12">
                   <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                      <path fill="#FFFFFF" d="M44.7,-76.4C58.1,-69.2,69.2,-58.1,76.4,-44.7C83.6,-31.3,86.9,-15.7,85.2,-0.9C83.5,13.8,76.8,27.7,68.2,40.1C59.6,52.4,49.1,63.2,36.4,69.5C23.7,75.8,8.8,77.6,-5.5,76.4C-19.8,75.2,-33.5,71.1,-45.8,63.8C-58.1,56.5,-69,46,-75.6,33.3C-82.2,20.6,-84.5,5.6,-82.4,-8.6C-80.3,-22.8,-73.8,-36.2,-64.3,-47.2C-54.8,-58.2,-42.3,-66.8,-29.4,-74.3C-16.5,-81.8,-3.2,-88.2,10.7,-88.4C24.7,-88.6,31.3,-83.6,44.7,-76.4Z" transform="translate(100 100)" />
                   </svg>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
              <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-blue-50/30">
                 <h4 className="text-lg font-black text-slate-800 mb-8 tracking-tight">จำนวนรายการแยกตามกลุ่ม</h4>
                 <div className="h-64">
                   <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={stats.userTypeData} margin={{ top: 5, right: 30, left: -20, bottom: 5 }}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                       <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#64748b'}} />
                       <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#64748b'}} />
                       <Tooltip cursor={{fill: '#f8fafc'}} content={<CustomTooltip />} />
                       <Bar dataKey="value" radius={[10, 10, 0, 0]} barSize={35}>
                         {stats.userTypeData.map((entry, index) => (
                           <Cell key={`cell-user-${index}`} fill={COLORS[index % COLORS.length]} />
                         ))}
                       </Bar>
                     </BarChart>
                   </ResponsiveContainer>
                 </div>
              </div>

              <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-blue-50/30">
                 <h4 className="text-lg font-black text-slate-800 mb-8 tracking-tight">สัดส่วนประหยัดกระดาษ</h4>
                 <div className="h-64">
                   <ResponsiveContainer width="100%" height="100%">
                     <PieChart>
                       <Pie
                         data={stats.pagesPerSheetData}
                         cx="50%"
                         cy="50%"
                         innerRadius={70}
                         outerRadius={95}
                         paddingAngle={10}
                         dataKey="value"
                         stroke="none"
                         cornerRadius={12}
                         animationDuration={1500}
                       >
                         {stats.pagesPerSheetData.map((entry, index) => (
                           <Cell 
                              key={`cell-${index}`} 
                              fill={entry.name.includes('2') ? '#2563eb' : '#60a5fa'} 
                              fillOpacity={entry.name.includes('2') ? 1 : 0.3}
                              className="hover:opacity-80 transition-opacity cursor-pointer"
                           />
                         ))}
                       </Pie>
                       <Tooltip />
                       <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{paddingTop: '20px', fontSize: '11px', fontWeight: 900, color: '#64748b'}} />
                     </PieChart>
                   </ResponsiveContainer>
                 </div>
              </div>

              <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-blue-50/30">
                 <div className="flex justify-between items-center mb-8">
                   <h4 className="text-lg font-black text-slate-800 tracking-tight">แผนกที่ใช้งานสูงสุด</h4>
                 </div>
                 <div className="h-64">
                   <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={stats.departmentData} layout="vertical" margin={{left: 10, right: 30}}>
                       <XAxis type="number" hide />
                       <YAxis 
                        dataKey="name" 
                        type="category" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fontSize: 10, fontWeight: 800, fill: '#64748b'}} 
                        width={90}
                       />
                       <Tooltip cursor={{fill: '#f8fafc'}} content={<CustomTooltip />} />
                       <Bar 
                        dataKey="value" 
                        fill="#2563eb" 
                        radius={[0, 12, 12, 0]} 
                        barSize={20}
                        animationDuration={2000}
                       >
                          {stats.departmentData.map((entry, index) => (
                            <Cell key={`cell-dept-${index}`} fill={index === 0 ? '#2563eb' : '#3b82f6'} fillOpacity={1 - index*0.1} />
                          ))}
                       </Bar>
                     </BarChart>
                   </ResponsiveContainer>
                 </div>
              </div>
            </div>
          </>
        )}

        <footer className="mt-20 pt-10 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0 opacity-40 hover:opacity-100 transition-opacity duration-500">
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
             <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></span>
             © 2024 EcoPrint Platform • Data Driven Solutions
           </p>
           <div className="flex items-center space-x-4">
              <span className="text-[9px] font-black text-blue-600 bg-blue-50/50 px-3 py-1.5 rounded-lg uppercase border border-blue-100/50">Enterprise Ready</span>
              <span className="text-[9px] font-black text-slate-400 bg-slate-50 px-3 py-1.5 rounded-lg uppercase tracking-widest border border-slate-100">v3.3.0-AZURE</span>
           </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
