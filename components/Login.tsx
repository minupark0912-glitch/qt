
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
    <div className="w-full max-w-[400px] bg-white rounded-[40px] p-10 flex flex-col items-center shadow-xl border border-orange-50/50 animate-in fade-in zoom-in duration-500">
      
      <div className="flex flex-col items-center justify-center mb-10 select-none">
        <h1 className="text-5xl font-black text-indigo-600 tracking-tighter">QT</h1>
        <p className="text-gray-400 font-bold text-sm tracking-widest mt-2 uppercase">Manager</p>
      </div>

      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div className="space-y-1">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="성함"
            className="w-full h-14 bg-orange-50/30 border border-orange-100/50 rounded-2xl px-6 text-lg font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
            required
          />
        </div>

        <div className="space-y-1">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            className="w-full h-14 bg-orange-50/30 border border-orange-100/50 rounded-2xl px-6 text-lg font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
            required
          />
        </div>

        {error && <p className="text-red-500 text-sm text-center font-bold">{error}</p>}

        <button
          type="submit"
          disabled={!isFormValid}
          className={`w-full h-14 font-bold text-lg rounded-2xl transition-all duration-300 mt-4 active:scale-95 shadow-lg shadow-indigo-100 ${
            isFormValid 
            ? 'bg-indigo-600 text-white hover:bg-indigo-700' 
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          로그인
        </button>
      </form>
    </div>
  );
};

export default Login;
