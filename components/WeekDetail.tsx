
import React from 'react';
import { WeekRecord } from '../types';
import { X, Check, X as XIcon, CreditCard } from 'lucide-react';

interface WeekDetailProps {
  week: WeekRecord;
  onClose: () => void;
}

const WeekDetail: React.FC<WeekDetailProps> = ({ week, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-4 bg-gray-900/40 backdrop-blur-sm transition-all animate-in fade-in duration-300">
      <div className="w-full max-w-md bg-white rounded-t-[40px] sm:rounded-[40px] shadow-2xl p-8 flex flex-col space-y-8 animate-in slide-in-from-bottom-10 duration-500 border border-gray-100">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-2xl font-black text-gray-900 tracking-tight">
              {week.displayId || week.id}주차 상세
            </h3>
            <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">{week.weekRange}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 bg-gray-50 text-gray-400 rounded-full hover:bg-gray-100 hover:text-gray-600 transition-all"
          >
            <X size={24} strokeWidth={3} />
          </button>
        </div>

        {/* Daily Progress */}
        <div className="grid grid-cols-4 gap-3">
          {week.days.map((day, idx) => (
            <div key={idx} className="flex flex-col items-center space-y-2">
              <span className="text-[10px] font-bold text-gray-400 uppercase">{day.day}</span>
              <div className={`w-full aspect-square rounded-2xl flex items-center justify-center transition-all border-2 ${
                day.status === 'checked' 
                ? 'bg-indigo-600 border-indigo-100 text-white shadow-lg shadow-indigo-100' 
                : day.status === 'not-joined'
                ? 'bg-gray-50 border-gray-100 text-gray-400'
                : 'bg-gray-50 border-gray-50 text-gray-200'
              }`}>
                {day.status === 'checked' ? (
                  <Check size={24} strokeWidth={4} />
                ) : day.status === 'not-joined' ? (
                  <span className="text-xl font-bold">-</span>
                ) : (
                  <XIcon size={18} strokeWidth={3} />
                )}
              </div>
              <span className="text-[9px] text-gray-400 font-bold">
                {day.date.split(' ').length > 1 ? day.date.split(' ')[1] : day.date}
              </span>
            </div>
          ))}
        </div>

        {/* Stats Summary */}
        <div className="bg-gray-50 rounded-[32px] p-6 space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-gray-500 font-bold text-sm">주간 총 완료 횟수</span>
            <span className="text-indigo-600 font-black text-2xl">{week.total}회</span>
          </div>

          {week.isUnmet && (
            <>
              <div className="h-px bg-gray-200 w-full" />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                    <CreditCard size={16} className={week.isFinePaid ? "text-indigo-500" : "text-orange-500"} strokeWidth={2.5} />
                    납부 현황
                  </div>
                  <span className={`text-[9px] px-3 py-1.5 rounded-xl font-black tracking-widest uppercase ${
                    week.isFinePaid ? "bg-indigo-100 text-indigo-600" : "bg-orange-100 text-orange-600"
                  }`}>
                    {week.isFinePaid ? "Completed" : "Pending"} 
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        <button 
          onClick={onClose}
          className="w-full h-16 bg-indigo-600 text-white font-black text-lg rounded-2xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-[0.98] transition-all"
        >
          확인
        </button>
      </div>
    </div>
  );
};

export default WeekDetail;
