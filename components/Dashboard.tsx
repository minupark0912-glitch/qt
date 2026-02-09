
import React, { useState, useEffect, useMemo } from 'react';
import { UserData, WeekRecord, MonthGroup } from '../types';
import { LogOut, ChevronRight, ChevronDown, Wallet, Calendar, BarChart3, Users, X, Sparkles, Trophy } from 'lucide-react';
import WeekDetail from './WeekDetail';

interface DashboardProps {
  user: UserData;
  allUsers: UserData[];
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, allUsers, onLogout }) => {
  const [selectedWeek, setSelectedWeek] = useState<WeekRecord | null>(null);
  const [expandedMonths, setExpandedMonths] = useState<string[]>([]);
  const [showAllSummary, setShowAllSummary] = useState(false);

  useEffect(() => {
    if (user.months && user.months.length > 0) {
      const latestMonth = user.months[user.months.length - 1].monthName;
      setExpandedMonths([latestMonth]);
    }
  }, [user]);

  const toggleMonth = (month: string) => {
    setExpandedMonths(prev => 
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    );
  };

  const FINE_PER_WEEK = 3000;
  
  // 개인 정산 계산
  const myFineInfo = useMemo(() => {
    let toPay = 0;
    let paid = 0;
    user.months.forEach(month => {
      month.weeks.forEach(week => {
        if (week.isUnmet) {
          toPay += FINE_PER_WEEK;
          if (week.isFinePaid) paid += FINE_PER_WEEK;
        }
      });
    });
    return { toPay, paid };
  }, [user]);

  // 전체 멤버 정산 및 스트릭(Streak) 계산
  const streakInfo = useMemo(() => {
    // 1. 데이터 평면화 (모든 유저의 주차 리스트 확보)
    const allWeeksFlattened = user.months.flatMap(m => m.weeks);
    const totalWeekCount = allWeeksFlattened.length;
    
    if (totalWeekCount === 0) return { streak: 0, isLatestWeekSuccess: false };

    // 2. 실제로 활동이 있는 마지막 주차(Current Active Week) 찾기
    // 데이터 끝에 미리 만들어둔 빈 주차가 있을 수 있으므로, 누군가 한 명이라도 QT를 한 주차를 찾음
    let lastActiveIdx = -1;
    for (let i = totalWeekCount - 1; i >= 0; i--) {
      const isAnyActivity = allUsers.some(u => {
        const uWeeks = u.months.flatMap(m => m.weeks);
        const w = uWeeks[i];
        return w && !w.isNotJoined && w.total > 0;
      });
      if (isAnyActivity) {
        lastActiveIdx = i;
        break;
      }
    }

    // 활동 중인 주차가 전혀 없다면 종료
    if (lastActiveIdx === -1) return { streak: 0, isLatestWeekSuccess: false };

    let currentStreak = 0;
    
    // 3. 찾은 활성 주차부터 역순으로 '전원 성공' 여부 체크
    for (let i = lastActiveIdx; i >= 0; i--) {
      const isAllSuccess = allUsers.every(u => {
        const userWeeks = u.months.flatMap(m => m.weeks);
        const w = userWeeks[i];
        
        // 데이터가 없는 주차나 참여 전(신규 멤버 등)인 경우는 성공 방해 요소에서 제외
        if (!w || w.isNotJoined) return true;
        
        // 성공 기준: 데이터의 '미달' 항목이 false여야 함
        return !w.isUnmet;
      });

      if (isAllSuccess) {
        currentStreak++;
      } else {
        // 단 한 주라도 전원 성공이 아니면 스트릭 끊김
        break;
      }
    }

    return { 
      streak: currentStreak, 
      isLatestWeekSuccess: currentStreak > 0 
    };
  }, [allUsers, user]);

  // 전체 멤버 정산 합계
  const allFineSummary = useMemo(() => {
    let toPay = 0;
    let paid = 0;
    allUsers.forEach(u => {
      u.months.forEach(m => {
        m.weeks.forEach(w => {
          if (w.isUnmet) {
            toPay += FINE_PER_WEEK;
            if (w.isFinePaid) paid += FINE_PER_WEEK;
          }
        });
      });
    });
    return { toPay, paid };
  }, [allUsers]);

  return (
    <div className="w-full max-w-md mx-auto min-h-[90vh] sm:min-h-0 bg-white flex flex-col rounded-[40px] overflow-hidden shadow-2xl shadow-orange-300/40 border border-orange-200/50 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="p-8 pb-6 flex items-center justify-between border-b-2 border-orange-100/50 bg-white sticky top-0 z-20">
        <div>
          <h2 className="text-3xl font-black text-gray-900 leading-tight">
            {user.name}
          </h2>
          <p className="text-orange-600 text-[11px] font-black mt-1 uppercase tracking-[0.15em]">QT Progress Track</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowAllSummary(true)}
            className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
          >
            <BarChart3 size={22} />
          </button>
          <button 
            onClick={onLogout}
            className="p-3 bg-orange-100 text-orange-600 rounded-2xl hover:bg-orange-600 hover:text-white transition-all shadow-sm"
          >
            <LogOut size={22} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 space-y-6 overflow-y-auto max-h-[75vh]">
        
        {/* Celebration Banner: 전원 성공 시 표시 */}
        {streakInfo.streak > 0 && (
          <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[32px] p-6 shadow-xl shadow-indigo-200 animate-in zoom-in duration-500">
            <div className="absolute -right-4 -top-4 opacity-20 transform rotate-12">
              <Trophy size={100} className="text-white" />
            </div>
            <div className="relative z-10 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-white/20 rounded-lg">
                  <Sparkles size={18} className="text-yellow-300 fill-yellow-300" />
                </div>
                <span className="text-indigo-100 text-xs font-black uppercase tracking-widest">Great Together!</span>
              </div>
              <div>
                <h3 className="text-xl font-black text-white leading-tight">
                  우리 모두 {streakInfo.streak}주 연속<br />
                  <span className="text-yellow-300">성공 기준</span>을 달성했어요! 🎉
                </h3>
                <p className="text-indigo-100/80 text-[11px] font-medium mt-2 leading-relaxed">
                  단톡방 멤버 모두가 한 마음으로 승리하고 있습니다. <br />
                  이 귀한 흐름이 끊기지 않도록 서로 응원해요!
                </p>
              </div>
            </div>
          </div>
        )}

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
                        <span className="font-black text-gray-900 text-xl">{week.displayId}주차</span>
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

        {/* My Fine Summary Section */}
        <div className="mt-4 bg-orange-500 rounded-[36px] p-8 shadow-2xl shadow-orange-200 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl">
              <Calendar className="text-white" size={20} />
            </div>
            <h3 className="text-xl font-black text-white">나의 정산 요약</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 p-5 rounded-3xl border border-white/5 space-y-1">
              <span className="text-[11px] text-orange-100 font-black uppercase tracking-[0.1em]">누적 벌금</span>
              <span className="text-2xl font-black text-white block">
                {myFineInfo.toPay.toLocaleString()}원
              </span>
            </div>
            <div className="bg-white/10 p-5 rounded-3xl border border-white/5 space-y-1">
              <span className="text-[11px] text-orange-100 font-black uppercase tracking-[0.1em]">납부 완료</span>
              <span className="text-2xl font-black text-white block">
                {myFineInfo.paid.toLocaleString()}원
              </span>
            </div>
          </div>
          
          {myFineInfo.toPay > myFineInfo.paid && (
            <div className="bg-white/20 border border-white/30 p-4 rounded-2xl text-center">
              <p className="text-white font-bold text-xs uppercase tracking-widest">
                미납 벌금: {(myFineInfo.toPay - myFineInfo.paid).toLocaleString()}원
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Collective Summary Modal */}
      {showAllSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-[340px] bg-white rounded-[40px] p-8 shadow-2xl space-y-6 border border-indigo-50 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
                  <Users size={20} />
                </div>
                <h3 className="text-xl font-black text-gray-900">전체 멤버 요약</h3>
              </div>
              <button 
                onClick={() => setShowAllSummary(false)}
                className="p-2 bg-gray-50 text-gray-400 rounded-full hover:bg-gray-100 transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-500">총 누적 벌금</span>
                <span className="text-xl font-black text-indigo-700">{allFineSummary.toPay.toLocaleString()}원</span>
              </div>
              <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-500">총 납부 금액</span>
                <span className="text-xl font-black text-emerald-600">{allFineSummary.paid.toLocaleString()}원</span>
              </div>
              <div className="bg-orange-50 p-5 rounded-3xl border border-orange-100 flex items-center justify-between">
                <span className="text-sm font-bold text-orange-600">남은 잔액</span>
                <span className="text-xl font-black text-orange-700">{(allFineSummary.toPay - allFineSummary.paid).toLocaleString()}원</span>
              </div>
            </div>

            <button 
              onClick={() => setShowAllSummary(false)}
              className="w-full py-4 bg-indigo-700 text-white font-black rounded-2xl shadow-lg shadow-indigo-100 active:scale-95 transition-all"
            >
              닫기
            </button>
          </div>
        </div>
      )}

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
