
import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { UserData, AuthData } from './types';
import { parseData } from './data';

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [allUsers, setAllUsers] = useState<UserData[]>([]);
  const [authData, setAuthData] = useState<AuthData[]>([]);

  useEffect(() => {
    const { users, auth } = parseData();
    setAllUsers(users);
    setAuthData(auth);

    // Persist login if available
    const savedUser = localStorage.getItem('qt_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      const found = users.find(u => u.name === parsed.name);
      if (found) {
        setCurrentUser(found);
        setIsLoggedIn(true);
      }
    }
  }, []);

  const handleLogin = (name: string, pass: string) => {
    const foundAuth = authData.find(a => a.name === name && a.password === pass);
    if (foundAuth) {
      const foundUser = allUsers.find(u => u.name === name);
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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#fdfaf6] transition-colors duration-500">
      {!isLoggedIn ? (
        <Login onLogin={handleLogin} />
      ) : (
        currentUser && <Dashboard user={currentUser} onLogout={handleLogout} />
      )}
    </div>
  );
};

export default App;
