import React, { useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';
import { 
  FileText, 
  Users, 
  Calendar, 
  TrendingUp,
  Award,
  Clock
} from 'lucide-react';
import { format, parseISO, getMonth, getYear, subMonths, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { th } from 'date-fns/locale';

interface NewsItem {
  id: string;
  docNumber: string;
  newsDate: string;
  title: string;
  imageUrl: string;
  reporter: string;
  createdAt: string;
}

interface DashboardProps {
  news: NewsItem[];
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4'];

export const Dashboard: React.FC<DashboardProps> = ({ news }) => {
  // 1. Total Stats
  const totalNews = news.length;
  const uniqueReporters = new Set(news.map(n => n.reporter)).size;
  
  // 2. News by Month (Last 12 Months)
  const monthlyData = useMemo(() => {
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const date = subMonths(new Date(), i);
      const monthName = format(date, 'MMM', { locale: th });
      const yearThai = getYear(date) + 543;
      
      const count = news.filter(n => {
        const nDate = parseISO(n.newsDate);
        return getMonth(nDate) === getMonth(date) && getYear(nDate) === getYear(date);
      }).length;
      
      months.push({
        name: `${monthName} ${yearThai.toString().slice(-2)}`,
        count
      });
    }
    return months;
  }, [news]);

  // 3. News by Reporter
  const reporterData = useMemo(() => {
    const counts: Record<string, number> = {};
    news.forEach(n => {
      counts[n.reporter] = (counts[n.reporter] || 0) + 1;
    });
    
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8); // Top 8
  }, [news]);

  // 4. Recent Activity (Last 5)
  const recentNews = useMemo(() => {
    return [...news].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);
  }, [news]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="ข่าวทั้งหมด" 
          value={totalNews} 
          icon={<FileText className="text-indigo-600" />} 
          color="bg-indigo-50"
          trend="+12% จากเดือนที่แล้ว"
        />
        <StatCard 
          title="ผู้รายงานข่าว" 
          value={uniqueReporters} 
          icon={<Users className="text-emerald-600" />} 
          color="bg-emerald-50"
          trend="ทีมงานคุณภาพ"
        />
        <StatCard 
          title="ข่าวเดือนนี้" 
          value={news.filter(n => {
            const d = parseISO(n.newsDate);
            return getMonth(d) === getMonth(new Date()) && getYear(d) === getYear(new Date());
          }).length} 
          icon={<Calendar className="text-amber-600" />} 
          color="bg-amber-50"
          trend="อัปเดตล่าสุด"
        />
        <StatCard 
          title="ความเคลื่อนไหว" 
          value="Active" 
          icon={<TrendingUp className="text-rose-600" />} 
          color="bg-rose-50"
          trend="ระบบทำงานปกติ"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Monthly Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Clock className="text-indigo-500" size={20} />
              สถิติการเผยแพร่ข่าว (12 เดือนย้อนหลัง)
            </h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                    padding: '12px'
                  }}
                />
                <Bar 
                  dataKey="count" 
                  fill="#6366f1" 
                  radius={[6, 6, 0, 0]} 
                  barSize={30}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Reporter Chart */}
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
            <Award className="text-indigo-500" size={20} />
            สัดส่วนผู้รายงานข่าว
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={reporterData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {reporterData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                  }}
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={36}
                  iconType="circle"
                  formatter={(value) => <span className="text-xs text-slate-600 font-medium">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-50">
          <h3 className="text-xl font-bold text-slate-900">ความเคลื่อนไหวล่าสุด</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">ชื่อเรื่อง</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">ผู้รายงาน</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">วันที่บันทึก</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recentNews.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-4">
                    <p className="text-sm font-bold text-slate-900 line-clamp-1">{item.title}</p>
                    <p className="text-[10px] text-slate-400">เลขที่ {item.docNumber}</p>
                  </td>
                  <td className="px-8 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-[10px] font-bold">
                        {item.reporter.charAt(0)}
                      </div>
                      <span className="text-sm text-slate-600 font-medium">{item.reporter}</span>
                    </div>
                  </td>
                  <td className="px-8 py-4">
                    <span className="text-sm text-slate-500">
                      {format(parseISO(item.createdAt), 'd MMM yyyy HH:mm', { locale: th })}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-bold">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      สำเร็จ
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color, trend }: { title: string, value: string | number, icon: React.ReactNode, color: string, trend: string }) => (
  <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 ${color} rounded-2xl flex items-center justify-center`}>
        {icon}
      </div>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{trend}</span>
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
      <p className="text-3xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);
