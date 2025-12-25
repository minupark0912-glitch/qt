
import React, { useState } from 'react';

interface LoginProps {
  onLogin: (name: string, pass: string) => boolean;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const isFormValid = name.trim().length > 0 && password.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    
    if (onLogin(name, password)) {
      setError('');
    } else {
      setError('정보가 일치하지 않습니다.');
    }
  };

  return (
    <div className="w-full max-w-[400px] bg-white rounded-[40px] p-10 flex flex-col items-center shadow-2xl shadow-indigo-200/40 border border-indigo-50 animate-in fade-in zoom-in duration-500">
      
      <div className="flex flex-col items-center justify-center mb-10 select-none">
        <h1 className="text-6xl font-black text-indigo-700 tracking-tighter">QT</h1>
        <p className="text-slate-500 font-black text-sm tracking-[0.2em] mt-2 uppercase">Manager</p>
      </div>

      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div className="space-y-1">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="이름"
            className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 text-lg font-medium text-gray-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all"
            required
          />
        </div>

        <div className="space-y-1">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl px-6 text-lg font-medium text-gray-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all"
            required
          />
        </div>

        {error && <p className="text-red-600 text-sm text-center font-black animate-pulse">{error}</p>}

        <button
          type="submit"
          disabled={!isFormValid}
          className={`w-full h-14 font-black text-lg rounded-2xl transition-all duration-300 mt-4 active:scale-95 shadow-xl ${
            isFormValid 
            ? 'bg-indigo-700 text-white hover:bg-indigo-800 shadow-indigo-200' 
            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          로그인
        </button>
      </form>
    </div>
  );
};

export default Login;
