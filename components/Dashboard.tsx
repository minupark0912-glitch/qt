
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
    <div className="w-full max-w-md mx-auto min-h-screen bg-white flex flex-col rounded-[40px] overflow-hidden shadow-2xl border border-orange-50/50">
      {/* Header */}
      <div className="p-8 pb-8 flex items-center justify-between border-b border-orange-50/50 bg-white sticky top-0 z-20">
        <div>
          <h2 className="text-2xl font-black text-gray-900">
            {user.name}
          </h2>
          <p className="text-gray-400 text-xs font-bold mt-1 uppercase tracking-widest">QT Progress</p>
        </div>
        <button 
          onClick={onLogout}
          className="p-3 bg-orange-50/30 text-gray-400 rounded-2xl hover:bg-orange-50 hover:text-indigo-600 transition-all"
        >
          <LogOut size={20} />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 space-y-8 overflow-y-auto">
        {user.months.map((month: MonthGroup) => (
          <div key={month.monthName} className="space-y-4">
            <button 
              onClick={() => toggleMonth(month.monthName)}
              className="w-full flex items-center justify-between px-2 group"
            >
              <span className="text-gray-900 font-bold text-lg group-hover:text-indigo-600 transition-colors">{month.monthName}</span>
              <div className="p-1 bg-orange-50/30 rounded-lg text-gray-400">
                {expandedMonths.includes(month.monthName) ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
              </div>
            </button>
            
            {expandedMonths.includes(month.monthName) && (
              <div className="grid grid-cols-1 gap-3 animate-in slide-in-from-top-2 duration-300">
                {month.weeks.map((week) => (
                  <button
                    key={week.id}
                    onClick={() => setSelectedWeek(week)}
                    className="relative bg-orange-50/20 border border-orange-50/50 p-5 rounded-[28px] hover:bg-white hover:shadow-lg hover:shadow-orange-100/50 transition-all text-left flex items-center justify-between group"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-gray-900 text-lg">{week.id}주차</span>
                        <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase flex items-center justify-center ${
                          week.isUnmet 
                          ? 'bg-red-50 text-red-500' 
                          : 'bg-indigo-50 text-indigo-600'
                        }`}>
                          {week.isUnmet ? '🥲' : '달성'}
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-400 font-bold tracking-tight">{week.weekRange}</p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="block text-gray-900 font-black text-lg">{week.total}회</span>
                        <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Done</span>
                      </div>
                      {week.isUnmet && (
                        <div className={`p-2 rounded-xl transition-all ${
                          week.isFinePaid ? 'text-indigo-400 bg-indigo-50' : 'text-orange-500 bg-orange-50'
                        }`}>
                          <Wallet size={18} />
                        </div>
                      )}
                      <ChevronRight size={18} className="text-gray-300 group-hover:text-indigo-600 transition-all" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Fine Summary Section */}
        <div className="mt-8 bg-indigo-600 rounded-[36px] p-7 shadow-xl shadow-indigo-100 space-y-6">
          <div className="flex items-center gap-2">
            <Calendar className="text-indigo-200" size={18} />
            <h3 className="text-lg font-bold text-white">정산 요약</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 p-4 rounded-2xl space-y-1">
              <span className="text-[10px] text-indigo-100 font-bold uppercase tracking-widest">내야 할 벌금</span>
              <span className="text-xl font-black text-white block">
                {totalFineToPay.toLocaleString()}원
              </span>
            </div>
            <div className="bg-white/10 p-4 rounded-2xl space-y-1">
              <span className="text-[10px] text-indigo-100 font-bold uppercase tracking-widest">납부 완료</span>
              <span className="text-xl font-black text-white block">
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
