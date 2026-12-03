
import { createContext, useContext, useState } from 'react';
import api from './api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

function getStoredUser() {
  try {
    const savedUser = localStorage.getItem('user');

    if (!savedUser || savedUser === 'undefined') {
      localStorage.removeItem('user');
      return null;
    }

    return JSON.parse(savedUser);
  } catch (error) {
    console.error('Invalid stored user:', error);
    localStorage.removeItem('user');
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', {
      email,
      password
    });

    const data = response.data;

    if (!data || !data.user) {
      throw new Error('Login response does not contain user data');
    }

    if (data.token) {
      localStorage.setItem('token', data.token);
    }

    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);

    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAdmin: user?.role === 'admin'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
