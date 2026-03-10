
import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { UserData, AuthData } from './types';
import { fetchData, cleanPassword } from './data';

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
        try {
          const parsed = JSON.parse(savedUser);
          if (parsed.name && parsed.pass) {
            const isAuthValid = auth.some(a => a.name === parsed.name && cleanPassword(a.password) === parsed.pass);
            if (isAuthValid) {
              const found = users.find(u => u.name === parsed.name);
              if (found) {
                setCurrentUser(found);
                setIsLoggedIn(true);
              }
            } else {
              localStorage.removeItem('qt_user');
            }
          } else {
            localStorage.removeItem('qt_user');
          }
        } catch (e) {
          localStorage.removeItem('qt_user');
        }
      }
    };

    initApp();
  }, []);

  const handleLogin = (name: string, pass: string) => {
    const trimmedName = name.trim();
    const trimmedPass = cleanPassword(pass);
    
    const foundAuth = authData.find(a => a.name === trimmedName && cleanPassword(a.password) === trimmedPass);
    if (foundAuth) {
      const foundUser = allUsers.find(u => u.name === trimmedName);
      if (foundUser) {
        setCurrentUser(foundUser);
        setIsLoggedIn(true);
        localStorage.setItem('qt_user', JSON.stringify({ name: foundUser.name, pass: trimmedPass }));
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
