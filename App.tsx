
import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { UserData, AuthData } from './types';
import { fetchData } from './data';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [allUsers, setAllUsers] = useState<UserData[]>([]);
  const [authData, setAuthData] = useState<AuthData[]>([]);

  useEffect(() => {
    const initApp = async () => {
      const { users, auth } = await fetchData();
      setAllUsers(users);
      setAuthData(auth);
      setIsLoading(false);

      const savedUser = localStorage.getItem('qt_user');
      if (savedUser && users.length > 0) {
        const parsed = JSON.parse(savedUser);
        const found = users.find(u => u.name === parsed.name);
        if (found) {
          setCurrentUser(found);
          setIsLoggedIn(true);
        }
      }
    };

    initApp();
  }, []);

  const handleLogin = (name: string, pass: string) => {
    // 데이터 자체가 로드되지 않은 경우 확인
    if (authData.length === 0) {
      alert("데이터를 불러오지 못했습니다. 파일 경로(qt.jsonl)와 서버 상태를 확인해주세요.");
      return false;
    }

    const trimmedName = name.trim();
    const trimmedPass = pass.trim();
    
    const foundAuth = authData.find(a => a.name === trimmedName && a.password === trimmedPass);
    if (foundAuth) {
      const foundUser = allUsers.find(u => u.name === trimmedName);
      if (foundUser) {
        setCurrentUser(foundUser);
        setIsLoggedIn(true);
        localStorage.setItem('qt_user', JSON.stringify({ name: foundUser.name }));
        return true;
      }
    }
    return false;
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    localStorage.removeItem('qt_user');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdfaf6]">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="text-6xl font-black text-indigo-200">QT</div>
          <div className="w-48 h-1.5 bg-indigo-100 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600 w-1/3 animate-[loading_1.5s_infinite_ease-in-out]"></div>
          </div>
          <p className="text-indigo-300 font-bold text-xs uppercase tracking-widest">Loading Data...</p>
        </div>
        <style>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(300%); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#fdfaf6] transition-colors duration-500">
      {!isLoggedIn ? (
        <Login onLogin={handleLogin} />
      ) : (
        currentUser && <Dashboard user={currentUser} allUsers={allUsers} onLogout={handleLogout} />
      )}
    </div>
  );
};

export default App;
