// @ts-nocheck
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  LayoutGrid, 
  List as ListIcon, 
  LogOut, 
  Settings, 
  Calendar, 
  User, 
  FileText, 
  Image as ImageIcon,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Trash2,
  Edit2,
  X,
  Check,
  AlertCircle,
  Share2,
  QrCode,
  Download,
  Copy,
  ExternalLink,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';
import { QRCodeSVG } from 'qrcode.react';
import { format, parseISO, getMonth, getYear } from 'date-fns';
import { th } from 'date-fns/locale';
import { Toaster, toast } from 'react-hot-toast';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Dashboard } from './components/Dashboard';

// --- Types ---
interface NewsItem {
  id: string;
  docNumber: string;
  newsDate: string;
  title: string;
  imageUrl: string;
  image1?: string;
  image2?: string;
  image3?: string;
  image4?: string;
  image5?: string;
  details: string;
  reporter: string;
  createdAt: string;
}

// --- Utils ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const formatThaiDate = (dateStr: string, pattern: string = 'd MMMM yyyy') => {
  try {
    const date = parseISO(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    
    const day = format(date, 'd');
    const month = format(date, pattern.includes('MMMM') ? 'MMMM' : 'MMM', { locale: th });
    const year = Number(format(date, 'yyyy')) + 543;
    
    if (pattern === 'd MMM yyyy') return `${day} ${month} ${year}`;
    return `${day} ${month} ${year}`;
  } catch (e) {
    return dateStr;
  }
};

const API_URL = 'https://script.google.com/macros/s/AKfycbzwBTqQa29W_ZPflzH3i2MGT6bNwRCE4vZaAtoHbmOe3nTDhq7iJPOxtARJWB7UIpFNFA/exec';

// --- Components ---

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost', size?: 'sm' | 'md' | 'lg' }>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variants = {
      primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
      secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50',
      danger: 'bg-red-500 text-white hover:bg-red-600',
      ghost: 'bg-transparent text-slate-600 hover:bg-slate-100',
    };
    const sizes = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-4 py-2',
      lg: 'px-6 py-3 text-lg',
    };
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-xl font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all',
        className
      )}
      {...props}
    />
  )
);

const TextArea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all min-h-[100px]',
        className
      )}
      {...props}
    />
  )
);

// --- Main App ---

export default function App() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState<string | null>(null);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [editingItem, setEditingItem] = useState<NewsItem | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState<'news' | 'dashboard'>('news');
  
  // Filters
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchNews = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}?action=getNews`);
      const data = await response.json();
      if (data.status === 'success') {
        const cleanedData = data.data.map((item: any) => ({
          ...item,
          docNumber: item.docNumber?.toString().startsWith("'") 
            ? item.docNumber.slice(1) 
            : item.docNumber?.toString() || ''
        }));
        setNews(cleanedData);
      } else {
        toast.error('ไม่สามารถดึงข้อมูลได้');
      }
    } catch (error) {
      console.error(error);
      toast.error('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  const filteredNews = useMemo(() => {
    return news.filter(item => {
      const date = parseISO(item.newsDate);
      const month = (getMonth(date) + 1).toString();
      const year = (getYear(date) + 543).toString(); // Thai Year
      
      const matchMonth = filterMonth === 'all' || month === filterMonth;
      const matchYear = filterYear === 'all' || year === filterYear;
      const matchSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (item.docNumber && item.docNumber.toLowerCase().includes(searchQuery.toLowerCase()));
      
      return matchMonth && matchYear && matchSearch;
    });
  }, [news, filterMonth, filterYear, searchQuery]);

  const years = useMemo(() => {
    const yrs = news.map(item => {
      // @ts-ignore
      const y = new Date(item.newsDate).getFullYear();
      // @ts-ignore
      return y + 543;
    });
    return Array.from(new Set(yrs)).sort((a, b) => b - a);
  }, [news]);

  const handleLogin = async (password: string) => {
    try {
      const response = await fetch(`${API_URL}?action=login&password=${password}`);
      const data = await response.json();
      if (data.status === 'success') {
        setIsAdmin(true);
        setShowLogin(false);
        toast.success('เข้าสู่ระบบสำเร็จ');
      } else {
        toast.error('รหัสผ่านไม่ถูกต้อง');
      }
    } catch (error) {
      toast.error('เกิดข้อผิดพลาด');
    }
  };

  const handleDelete = async (id: string) => {
    setShowConfirmDelete(null);
    toast.loading('กำลังลบ...', { id: 'delete' });
    try {
      const response = await fetch(`${API_URL}?action=delete&id=${id}`);
      const data = await response.json();
      if (data.status === 'success') {
        toast.success('ลบข้อมูลสำเร็จ', { id: 'delete' });
        fetchNews();
      } else {
        toast.error('ลบข้อมูลไม่สำเร็จ', { id: 'delete' });
      }
    } catch (error) {
      toast.error('เกิดข้อผิดพลาด', { id: 'delete' });
    }
  };

  return (
    <div className="min-h-screen pb-20">
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-indigo-200 shadow-lg">
              <FileText size={24} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">Nonggard NEWS</h1>
              <p className="text-xs text-slate-500">ระบบจัดการข่าวประชาสัมพันธ์โรงเรียนบ้านหนองกาด สพป.ศรีสะเกษ เขต 3</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin ? (
              <>
                <div className="hidden md:flex bg-slate-100 p-1 rounded-xl mr-2">
                  <button 
                    onClick={() => setActiveTab('news')}
                    className={cn("px-4 py-1.5 text-sm font-bold rounded-lg transition-all", activeTab === 'news' ? "bg-white shadow-sm text-indigo-600" : "text-slate-500")}
                  >
                    ข่าวสาร
                  </button>
                  <button 
                    onClick={() => setActiveTab('dashboard')}
                    className={cn("px-4 py-1.5 text-sm font-bold rounded-lg transition-all", activeTab === 'dashboard' ? "bg-white shadow-sm text-indigo-600" : "text-slate-500")}
                  >
                    แดชบอร์ด
                  </button>
                </div>
                <Button variant="secondary" size="sm" onClick={() => { setEditingItem(null); setShowForm(true); }}>
                  <Plus size={18} className="mr-1" /> เพิ่มข่าว
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { setIsAdmin(false); setActiveTab('news'); }}>
                  <LogOut size={18} />
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setShowLogin(true)}>
                <Settings size={18} />
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {isAdmin && activeTab === 'dashboard' ? (
          <Dashboard news={news} />
        ) : (
          <>
            {/* Filters */}
            <div className="mb-8 flex flex-col md:flex-row gap-4 items-end">
              <div className="w-full md:w-auto flex-1">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">ค้นหา</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <Input 
                    placeholder="ค้นหาชื่อเรื่อง หรือ เลขที่เอกสาร..." 
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="w-full md:w-40">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">เดือน</label>
                <select 
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                >
                  <option value="all">ทุกเดือน</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                    <option key={m} value={m.toString()}>
                      {format(new Date(2024, m - 1, 1), 'MMMM', { locale: th })}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full md:w-32">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">ปี (พ.ศ.)</label>
                <select 
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                  value={filterYear}
                  onChange={(e) => setFilterYear(e.target.value)}
                >
                  <option value="all">ทุกปี</option>
                  {years.map(y => (
                    <option key={y} value={y.toString()}>{y}</option>
                  ))}
                </select>
              </div>

              <div className="flex bg-slate-100 p-1 rounded-xl">
                <button 
                  onClick={() => setViewMode('grid')}
                  className={cn("p-1.5 rounded-lg transition-all", viewMode === 'grid' ? "bg-white shadow-sm text-indigo-600" : "text-slate-500")}
                >
                  <LayoutGrid size={20} />
                </button>
                <button 
                  onClick={() => setViewMode('list')}
                  className={cn("p-1.5 rounded-lg transition-all", viewMode === 'list' ? "bg-white shadow-sm text-indigo-600" : "text-slate-500")}
                >
                  <ListIcon size={20} />
                </button>
              </div>
            </div>

            {/* Content */}
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <Loader2 className="animate-spin mb-4" size={40} />
                <p>กำลังโหลดข้อมูล...</p>
              </div>
            ) : filteredNews.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400 border-2 border-dashed border-slate-200 rounded-3xl">
                <AlertCircle size={48} className="mb-4 opacity-20" />
                <p>ไม่พบข้อมูลข่าวประชาสัมพันธ์</p>
              </div>
            ) : (
              <div className={cn(
                "grid gap-6",
                viewMode === 'grid' ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1"
              )}>
                <AnimatePresence mode="popLayout">
                  {filteredNews.map((item) => (
                    // @ts-ignore
                    <NewsCard 
                      key={item.id} 
                      item={item} 
                      isAdmin={isAdmin} 
                      viewMode={viewMode}
                      onEdit={() => { setEditingItem(item); setShowForm(true); }}
                      onDelete={() => { setShowConfirmDelete(item.id); }}
                      onView={() => setSelectedNews(item)}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <AnimatePresence>
        {showLogin && (
          <LoginModal 
            onClose={() => setShowLogin(false)} 
            onLogin={handleLogin} 
          />
        )}
        {showForm && (
          <NewsFormModal 
            item={editingItem}
            onClose={() => setShowForm(false)} 
            onSuccess={() => { setShowForm(false); fetchNews(); }}
          />
        )}
        {showConfirmDelete && (
          <ConfirmDeleteModal 
            onClose={() => setShowConfirmDelete(null)}
            onConfirm={() => handleDelete(showConfirmDelete)}
          />
        )}
        {selectedNews && (
          <NewsDetailModal 
            item={selectedNews}
            onClose={() => setSelectedNews(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function NewsDetailModal({ item, onClose }: { item: NewsItem, onClose: () => void }) {
  const [showQR, setShowQR] = useState(false);
  const shareUrl = window.location.href; // In a real app, this would be a specific news URL

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: item.details.substring(0, 100) + '...',
          url: shareUrl,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback: Copy to clipboard
      navigator.clipboard.writeText(shareUrl);
      toast.success('คัดลอกลิงก์แล้ว');
    }
  };

  const downloadImage = () => {
    const link = document.createElement('a');
    link.href = item.imageUrl;
    link.download = `news-${item.docNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-5xl bg-white rounded-[2rem] shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
      >
        <div className="absolute top-4 right-4 z-20 flex gap-2">
          <button 
            onClick={() => setShowQR(!showQR)}
            className="w-10 h-10 bg-white/80 hover:bg-white backdrop-blur-md text-slate-800 rounded-full flex items-center justify-center transition-all shadow-sm border border-slate-100"
            title="QR Code"
          >
            <QrCode size={20} />
          </button>
          <button 
            onClick={handleShare}
            className="w-10 h-10 bg-white/80 hover:bg-white backdrop-blur-md text-slate-800 rounded-full flex items-center justify-center transition-all shadow-sm border border-slate-100"
            title="แชร์"
          >
            <Share2 size={20} />
          </button>
          <button 
            onClick={onClose} 
            className="w-10 h-10 bg-black/10 hover:bg-black/20 backdrop-blur-md text-slate-800 rounded-full flex items-center justify-center transition-all"
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="w-full md:w-1/2 bg-slate-50 flex items-center justify-center p-4 relative group">
          <Zoom>
            <img 
              src={item.imageUrl} 
              alt={item.title} 
              className="max-w-full max-h-[70vh] md:max-h-full object-contain rounded-xl shadow-lg cursor-zoom-in"
              referrerPolicy="no-referrer"
            />
          </Zoom>
          
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              onClick={downloadImage}
              className="flex items-center gap-2 px-4 py-2 bg-black/50 hover:bg-black/70 backdrop-blur-md text-white rounded-full text-sm font-medium transition-all"
            >
              <Download size={16} />
              บันทึกรูปภาพ
            </button>
          </div>

          <AnimatePresence>
            {showQR && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute inset-0 z-10 bg-white/95 flex flex-col items-center justify-center p-8 text-center"
              >
                <div className="bg-white p-4 rounded-3xl shadow-xl border border-slate-100 mb-6">
                  <QRCodeSVG value={shareUrl} size={200} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">สแกนเพื่อดูข่าว</h3>
                <p className="text-slate-500 text-sm mb-6 max-w-[240px]">
                  แชร์ QR Code นี้เพื่อให้ผู้อื่นเข้าถึงข่าวสารนี้ได้ทันที
                </p>
                <button 
                  onClick={() => setShowQR(false)}
                  className="px-6 py-2 bg-slate-900 text-white rounded-full text-sm font-bold hover:bg-slate-800 transition-all"
                >
                  ปิด
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        <div className="flex-1 p-8 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-200">
              <FileText size={18} />
              <span className="text-sm font-bold uppercase tracking-wider">
                เลขที่ {item.docNumber}
              </span>
            </div>
            <span className="text-sm text-slate-400 font-medium flex items-center gap-1.5 px-4 py-2 bg-slate-50 rounded-2xl">
              <Calendar size={18} className="text-indigo-500" />
              {formatThaiDate(item.newsDate)}
            </span>
          </div>
          
          <h2 className="text-3xl font-bold text-slate-900 mb-6 leading-tight">
            {item.title}
          </h2>
          
          <div className="space-y-6">
            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed text-lg">
                {item.details}
              </p>
            </div>
          </div>
          
          <div className="mt-12 pt-8 border-t border-slate-100 flex items-center gap-4 text-slate-500">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-inner">
              <User size={28} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-1">เจ้าหน้าที่ผู้รายงาน</p>
              <p className="text-lg font-bold text-slate-900">{item.reporter}</p>
            </div>
          </div>

          {/* Additional Images Gallery */}
          {(item.image1 || item.image2 || item.image3 || item.image4 || item.image5) && (
            <div className="mt-12 pt-8 border-t border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <ImageIcon size={20} className="text-indigo-500" />
                ภาพประกอบกิจกรรมเพิ่มเติม
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[item.image1, item.image2, item.image3, item.image4, item.image5].map((img, idx) => img && (
                  <div key={idx} className="aspect-video rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 group relative">
                    <Zoom>
                      <img 
                        src={img} 
                        alt={`Activity ${idx + 1}`} 
                        className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    </Zoom>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function ConfirmDeleteModal({ onClose, onConfirm }: { onClose: () => void, onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8 text-center"
      >
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Trash2 size={32} />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">ยืนยันการลบ</h2>
        <p className="text-sm text-slate-500 mb-8">คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลนี้? การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>ยกเลิก</Button>
          <Button variant="danger" className="flex-1" onClick={onConfirm}>ลบข้อมูล</Button>
        </div>
      </motion.div>
    </div>
  );
}

function NewsCard({ item, isAdmin, viewMode, onEdit, onDelete, onView }: { 
  item: NewsItem, 
  isAdmin: boolean, 
  viewMode: 'grid' | 'list',
  onEdit: () => void,
  onDelete: () => void | Promise<void>,
  onView: () => void
}) {
  if (viewMode === 'list') {
    return (
      <motion.div 
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={onView}
        className="bg-white rounded-3xl border border-slate-100 p-4 flex flex-col md:flex-row gap-6 hover:shadow-xl hover:shadow-indigo-500/5 transition-all group cursor-pointer"
      >
        <div className="w-full md:w-56 h-40 rounded-2xl overflow-hidden bg-slate-50 flex-shrink-0 relative">
          <img 
            src={item.imageUrl} 
            alt={item.title} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            referrerPolicy="no-referrer"
          />
          <div className="absolute top-3 left-3">
            <span className="px-3 py-1 bg-white/90 backdrop-blur-md text-indigo-600 text-[10px] font-bold rounded-full shadow-sm uppercase tracking-wider border border-white">
              {item.docNumber}
            </span>
          </div>
        </div>
        <div className="flex-1 flex flex-col justify-between py-1">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-1.5">
                <Calendar size={14} className="text-indigo-500" />
                {formatThaiDate(item.newsDate, 'd MMM yyyy')}
              </span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2 leading-tight group-hover:text-indigo-600 transition-colors line-clamp-1">{item.title}</h3>
            <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">{item.details}</p>
          </div>
          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
                <User size={14} />
              </div>
              <span className="text-xs font-bold text-slate-600">{item.reporter}</span>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <div className="flex gap-2 mr-2" onClick={e => e.stopPropagation()}>
                  <button onClick={onEdit} className="w-9 h-9 bg-slate-50 text-slate-600 rounded-xl flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all border border-slate-100">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={onDelete} className="w-9 h-9 bg-slate-50 text-red-500 rounded-xl flex items-center justify-center hover:bg-red-500 hover:text-white transition-all border border-slate-100">
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
              <div className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                <ArrowRight size={18} />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      onClick={onView}
      className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden hover:shadow-2xl hover:shadow-indigo-500/10 transition-all group flex flex-col cursor-pointer h-full"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">
        <img 
          src={item.imageUrl} 
          alt={item.title} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          referrerPolicy="no-referrer"
        />
        <div className="absolute top-4 left-4">
          <span className="px-4 py-1.5 bg-white/90 backdrop-blur-md text-indigo-600 text-[10px] font-bold rounded-full shadow-sm uppercase tracking-wider border border-white">
            {item.docNumber || 'ไม่มีเลขที่'}
          </span>
        </div>
        {isAdmin && (
          <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0" onClick={e => e.stopPropagation()}>
            <button onClick={onEdit} className="w-10 h-10 bg-white/90 backdrop-blur-md text-slate-700 rounded-2xl flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-lg border border-white">
              <Edit2 size={16} />
            </button>
            <button onClick={onDelete} className="w-10 h-10 bg-white/90 backdrop-blur-md text-red-500 rounded-2xl flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shadow-lg border border-white">
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>
      <div className="p-7 flex-1 flex flex-col">
        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">
          <Calendar size={14} className="text-indigo-500" />
          {formatThaiDate(item.newsDate)}
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-3 line-clamp-2 leading-tight group-hover:text-indigo-600 transition-colors">
          {item.title}
        </h3>
        <p className="text-sm text-slate-500 line-clamp-3 leading-relaxed mb-6 flex-1">
          {item.details}
        </p>
        <div className="pt-6 border-t border-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
              <User size={16} />
            </div>
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider leading-none mb-1">ผู้รายงาน</p>
              <p className="text-xs font-bold text-slate-700">{item.reporter}</p>
            </div>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all group-hover:translate-x-1">
            <ArrowRight size={20} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function LoginModal({ onClose, onLogin }: { onClose: () => void, onLogin: (pw: string) => void }) {
  const [password, setPassword] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8"
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
          <X size={20} />
        </button>
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Settings size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Admin Login</h2>
          <p className="text-sm text-slate-500">กรุณากรอกรหัสผ่านเพื่อเข้าสู่ระบบ</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onLogin(password); }}>
          <div className="mb-6">
            <Input 
              type="password" 
              placeholder="รหัสผ่าน" 
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button className="w-full" size="lg">เข้าสู่ระบบ</Button>
        </form>
      </motion.div>
    </div>
  );
}

function NewsFormModal({ item, onClose, onSuccess }: { item: NewsItem | null, onClose: () => void, onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    docNumber: item?.docNumber || '',
    newsDate: item?.newsDate || format(new Date(), 'yyyy-MM-dd'),
    title: item?.title || '',
    details: item?.details || '',
    reporter: item?.reporter || '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(item?.imageUrl || null);
  
  const [additionalImages, setAdditionalImages] = useState<(File | null)[]>([null, null, null, null, null]);
  const [additionalPreviews, setAdditionalPreviews] = useState<(string | null)[]>([
    item?.image1 || null,
    item?.image2 || null,
    item?.image3 || null,
    item?.image4 || null,
    item?.image5 || null,
  ]);
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAdditionalImageChange = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const newFiles = [...additionalImages];
      newFiles[idx] = file;
      setAdditionalImages(newFiles);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        const newPreviews = [...additionalPreviews];
        newPreviews[idx] = reader.result as string;
        setAdditionalPreviews(newPreviews);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.docNumber || (!imageFile && !item)) {
      toast.error('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    setIsSubmitting(true);
    toast.loading(item ? 'กำลังอัปเดต...' : 'กำลังบันทึก...', { id: 'save' });

    try {
      let base64Image = '';
      if (imageFile) {
        const reader = new FileReader();
        base64Image = await new Promise((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(imageFile);
        });
      }

      const additionalBase64: string[] = [];
      for (const file of additionalImages) {
        if (file) {
          const reader = new FileReader();
          const b64 = await new Promise<string>((resolve) => {
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
          additionalBase64.push(b64);
        } else {
          additionalBase64.push('');
        }
      }

      const payload = {
        action: 'saveNews',
        id: item?.id || '',
        ...formData,
        docNumber: formData.docNumber.startsWith("'") ? formData.docNumber : "'" + formData.docNumber,
        image: base64Image,
        image1: additionalBase64[0],
        image2: additionalBase64[1],
        image3: additionalBase64[2],
        image4: additionalBase64[3],
        image5: additionalBase64[4],
        imageName: formData.title
      };

      const response = await fetch(API_URL, {
        method: 'POST',
        mode: 'no-cors', // Apps Script often requires no-cors for simple POST
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      // Since we use no-cors, we can't read the response body directly.
      // We'll assume success if no error is thrown, and wait a bit.
      setTimeout(() => {
        toast.success(item ? 'อัปเดตข้อมูลสำเร็จ' : 'บันทึกข้อมูลสำเร็จ', { id: 'save' });
        onSuccess();
      }, 2000);

    } catch (error) {
      console.error(error);
      toast.error('เกิดข้อผิดพลาดในการบันทึก', { id: 'save' });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-50/50">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            {item ? <Edit2 size={20} /> : <Plus size={20} />}
            {item ? 'แก้ไขข่าวประชาสัมพันธ์' : 'เพิ่มข่าวประชาสัมพันธ์'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-1.5 block">เลขที่เอกสาร</label>
                <Input 
                  placeholder="เช่น 1/2569" 
                  value={formData.docNumber}
                  onChange={e => setFormData({...formData, docNumber: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-1.5 block">วันที่รายงานข่าว</label>
                <Input 
                  type="date" 
                  value={formData.newsDate}
                  onChange={e => setFormData({...formData, newsDate: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-1.5 block">ชื่อเรื่อง/กิจกรรม</label>
                <Input 
                  placeholder="ระบุชื่อเรื่อง..." 
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-1.5 block">ผู้รายงาน</label>
                <Input 
                  placeholder="ระบุชื่อผู้รายงาน..." 
                  value={formData.reporter}
                  onChange={e => setFormData({...formData, reporter: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-1.5 block">รายละเอียดข่าว</label>
                <TextArea 
                  placeholder="ระบุรายละเอียด..." 
                  className="h-[140px]"
                  value={formData.details}
                  onChange={e => setFormData({...formData, details: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-1.5 block">ภาพอินโฟกราฟฟิก (หลัก)</label>
                <div 
                  className="relative aspect-video rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center overflow-hidden group cursor-pointer hover:border-indigo-400 transition-all"
                  onClick={() => document.getElementById('image-upload')?.click()}
                >
                  {imagePreview ? (
                    <>
                      <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <p className="text-white text-sm font-medium">เปลี่ยนรูปภาพ</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <ImageIcon size={32} className="text-slate-300 mb-2" />
                      <p className="text-xs text-slate-400">คลิกเพื่อเลือกรูปภาพหลัก</p>
                    </>
                  )}
                  <input 
                    id="image-upload"
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleImageChange}
                  />
                </div>
              </div>

              <div className="pt-2">
                <label className="text-sm font-semibold text-slate-700 mb-3 block">ภาพประกอบกิจกรรมเพิ่มเติม (สูงสุด 5 ภาพ)</label>
                <div className="grid grid-cols-3 gap-3">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <div 
                      key={idx}
                      className="relative aspect-square rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center overflow-hidden group cursor-pointer hover:border-indigo-400 transition-all"
                      onClick={() => document.getElementById(`additional-image-${idx}`)?.click()}
                    >
                      {additionalPreviews[idx] ? (
                        <>
                          <img src={additionalPreviews[idx]!} className="w-full h-full object-cover" alt={`Preview ${idx + 1}`} referrerPolicy="no-referrer" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Edit2 size={16} className="text-white" />
                          </div>
                        </>
                      ) : (
                        <>
                          <Plus size={20} className="text-slate-300" />
                        </>
                      )}
                      <input 
                        id={`additional-image-${idx}`}
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => handleAdditionalImageChange(idx, e)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex gap-3 justify-end">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>ยกเลิก</Button>
            <Button type="submit" className="min-w-[120px]" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'บันทึกข้อมูล'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
