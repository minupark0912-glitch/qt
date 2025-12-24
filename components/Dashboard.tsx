
import React, { useState, useEffect } from 'react';
import { UserData, WeekRecord, MonthGroup } from '../types';
import { LogOut, ChevronRight, ChevronDown, Wallet, Calendar } from 'lucide-react';
import WeekDetail from './WeekDetail';

interface DashboardProps {
  user: UserData;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [selectedWeek, setSelectedWeek] = useState<WeekRecord | null>(null);
  const [expandedMonths, setExpandedMonths] = useState<string[]>([]);

  useEffect(() => {
    const now = new Date();
    const currentMonthName = `${now.getMonth() + 1}월`;
    const hasCurrentMonth = user.months.some(m => m.monthName === currentMonthName);
    
    if (hasCurrentMonth) {
      setExpandedMonths([currentMonthName]);
    } else if (user.months.length > 0) {
      setExpandedMonths([user.months[0].monthName]);
    }
  }, [user]);

  const toggleMonth = (month: string) => {
    setExpandedMonths(prev => 
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    );
  };

  // Calculate Fines
  const FINE_PER_WEEK = 3000;
  let totalFineToPay = 0;
  let totalFinePaid = 0;

  user.months.forEach(month => {
    month.weeks.forEach(week => {
      if (week.isUnmet) {
        totalFineToPay += FINE_PER_WEEK;
        if (week.isFinePaid) {
          totalFinePaid += FINE_PER_WEEK;
        }
      }
    });
  });

  return (
    <div className="w-full max-w-md mx-auto min-h-[90vh] sm:min-h-0 bg-white flex flex-col rounded-[40px] overflow-hidden shadow-2xl shadow-orange-300/40 border border-orange-200/50 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="p-8 pb-8 flex items-center justify-between border-b-2 border-orange-100/50 bg-white sticky top-0 z-20">
        <div>
          <h2 className="text-3xl font-black text-gray-900 leading-tight">
            {user.name}
          </h2>
          <p className="text-orange-600 text-[11px] font-black mt-1 uppercase tracking-[0.15em]">QT Progress Track</p>
        </div>
        <button 
          onClick={onLogout}
          className="p-3 bg-orange-100 text-orange-600 rounded-2xl hover:bg-orange-600 hover:text-white transition-all shadow-sm"
        >
          <LogOut size={22} />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 space-y-8 overflow-y-auto max-h-[70vh]">
        {user.months.map((month: MonthGroup) => (
          <div key={month.monthName} className="space-y-4">
            <button 
              onClick={() => toggleMonth(month.monthName)}
              className="w-full flex items-center justify-between px-2 group"
            >
              <span className="text-gray-900 font-black text-xl group-hover:text-orange-600 transition-colors">{month.monthName}</span>
              <div className="p-1.5 bg-orange-100 rounded-xl text-orange-600">
                {expandedMonths.includes(month.monthName) ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
              </div>
            </button>
            
            {expandedMonths.includes(month.monthName) && (
              <div className="grid grid-cols-1 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                {month.weeks.map((week) => (
                  <button
                    key={week.id}
                    onClick={() => setSelectedWeek(week)}
                    className="relative bg-[#fafaf8] border-2 border-orange-100/60 p-5 rounded-[28px] hover:border-orange-200 transition-all text-left flex items-center justify-between group"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-black text-gray-900 text-xl">{week.id}주차</span>
                        <div className={`px-2.5 py-1 rounded-full text-xs font-black uppercase flex items-center justify-center tracking-wider ${
                          week.isNotJoined
                          ? 'bg-slate-100 text-slate-500'
                          : week.isUnmet 
                          ? 'bg-red-100 text-red-700' 
                          : 'bg-indigo-100 text-indigo-700'
                        }`}>
                          {week.isNotJoined ? '-' : (week.isUnmet ? '🥲' : '성공')}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 font-bold tracking-tight">{week.weekRange}</p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="block text-gray-900 font-black text-xl">{week.total}회</span>
                        <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Done</span>
                      </div>
                      {week.isUnmet && (
                        <div className={`p-2.5 rounded-2xl transition-all shadow-sm ${
                          week.isFinePaid ? 'text-indigo-700 bg-indigo-100' : 'text-orange-700 bg-orange-100'
                        }`}>
                          <Wallet size={20} strokeWidth={2.5} />
                        </div>
                      )}
                      <ChevronRight size={20} strokeWidth={3} className="text-slate-300 group-hover:text-orange-600 transition-all" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Fine Summary Section */}
        <div className="mt-8 bg-indigo-700 rounded-[36px] p-8 shadow-2xl shadow-indigo-300/40 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl">
              <Calendar className="text-white" size={20} />
            </div>
            <h3 className="text-xl font-black text-white">정산 요약</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 p-5 rounded-3xl border border-white/5 space-y-1">
              <span className="text-[11px] text-indigo-100 font-black uppercase tracking-[0.1em]">총 벌금</span>
              <span className="text-2xl font-black text-white block">
                {totalFineToPay.toLocaleString()}원
              </span>
            </div>
            <div className="bg-white/10 p-5 rounded-3xl border border-white/5 space-y-1">
              <span className="text-[11px] text-indigo-100 font-black uppercase tracking-[0.1em]">납부 완료</span>
              <span className="text-2xl font-black text-white block">
                {totalFinePaid.toLocaleString()}원
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Week Detail Modal */}
      {selectedWeek && (
        <WeekDetail 
          week={selectedWeek} 
          onClose={() => setSelectedWeek(null)} 
        />
      )}
    </div>
  );
};

export default Dashboard;
