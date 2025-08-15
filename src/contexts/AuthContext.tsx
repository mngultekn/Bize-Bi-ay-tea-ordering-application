import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, LoginCredentials, AuthContextType } from '../types';
import { config } from '../lib/config';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  // Kullanıcıya özel localStorage key'leri oluştur
  const getUserKey = (username: string) => `user_${username}`;
  const getTokenKey = (username: string) => `token_${username}`;

  useEffect(() => {
    // Sayfa yüklendiğinde localStorage'dan kullanıcı bilgisini al
    // Eğer birden fazla kullanıcı varsa, en son giriş yapılanı al
    const initializeAuth = () => {
      try {
        const allKeys = Object.keys(localStorage);
        const userKeys = allKeys.filter(key => key.startsWith('user_'));
        
        if (userKeys.length > 0) {
          // En son giriş yapılan kullanıcıyı bul (en son timestamp'e göre)
          let latestUser = null;
          let latestTime = 0;
          
          userKeys.forEach(key => {
            try {
              const userData = JSON.parse(localStorage.getItem(key) || '{}');
              if (userData.lastLogin && userData.lastLogin > latestTime) {
                latestTime = userData.lastLogin;
                latestUser = userData;
              }
            } catch (e) {
              console.error('Error parsing user data:', e);
            }
          });
          
          if (latestUser) {
            setUser(latestUser);
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setIsLoading(false);
        setIsInitialized(true);
      }
    };

    initializeAuth();
  }, []);

  const login = async (credentials: LoginCredentials): Promise<User> => {
    try {
      setIsLoading(true);
      
      const response = await fetch(`${config.apiBaseUrl}${config.endpoints.auth.login}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        throw new Error('Giriş başarısız');
      }

      const userData = await response.json();
      
      // Giriş zamanını ekle
      const userWithTimestamp = {
        ...userData,
        lastLogin: Date.now()
      };
      
      setUser(userWithTimestamp);
      
      // Kullanıcıya özel key'lerle localStorage'a kaydet
      localStorage.setItem(getUserKey(credentials.username), JSON.stringify(userWithTimestamp));
      if (userData.token) {
        localStorage.setItem(getTokenKey(credentials.username), userData.token);
      }

      return userWithTimestamp;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    if (user) {
      // Sadece mevcut kullanıcının bilgilerini temizle
      localStorage.removeItem(getUserKey(user.username));
      localStorage.removeItem(getTokenKey(user.username));
    }
    setUser(null);
  };

  const switchUser = () => {
    if (user) {
      // Sadece mevcut kullanıcının bilgilerini temizle
      localStorage.removeItem(getUserKey(user.username));
      localStorage.removeItem(getTokenKey(user.username));
    }
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    login,
    logout,
    switchUser,
    isLoading: isLoading || !isInitialized,
    isInitialized
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
