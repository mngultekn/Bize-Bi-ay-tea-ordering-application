import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const LoginForm: React.FC = () => {
  const [credentials, setCredentials] = useState({
    username: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, switchUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const userData = await login(credentials);
      
      // Login başarılı olduktan sonra kullanıcıyı kendi paneline yönlendir
      if (userData) {
        switch (userData.role) {
          case 'user':
            navigate('/kullanici');
            break;
          case 'tea_house':
            navigate('/cay_ocagi');
            break;
          case 'admin':
            navigate('/admin');
            break;
          default:
            navigate('/login');
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      if (err instanceof Error) {
        setError(err.message);
      } else if (typeof err === 'string') {
        setError(err);
      } else {
        setError('Giriş yapılırken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value,
    });
  };

  const handleSwitchUser = () => {
    // Tüm localStorage'ı temizle ve login sayfasına yönlendir
    switchUser();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-tea-50 to-tea-100">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <img src="/logo.png" alt="Logo" className="h-16 w-auto" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900">
            Çay Sipariş Sistemi
          </h2>
          <p className="mt-2 text-gray-600">
            Hesabınıza giriş yapın
          </p>
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-center space-x-2 text-blue-700">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-700"></div>
              <span className="text-sm font-medium">Çay ocağı aranıyor...</span>
            </div>
            <p className="text-xs text-blue-600 mt-1 text-center">
              IP adresinize göre en yakın çay ocağı bulunuyor
            </p>
          </div>
        </div>
        
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                Kullanıcı Adı
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={credentials.username}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-tea-500 focus:border-tea-500"
                placeholder="Kullanıcı adınızı girin"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Şifre
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={credentials.password}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-tea-500 focus:border-tea-500"
                placeholder="Şifrenizi girin"
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-tea-600 hover:bg-tea-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-tea-500 disabled:opacity-50"
              >
                {isLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
              </button>
            </div>
            {error && (
              <div className="text-red-600 text-sm text-center">
                {error}
              </div>
            )}
          </form>
          
          <div className="mt-6 text-center">
            <button
              onClick={handleSwitchUser}
              className="text-sm text-tea-600 hover:text-tea-500 underline"
            >
              Farklı Kullanıcı ile Giriş Yap
            </button>
          </div>
        </div>
        
        <div className="text-center text-sm text-gray-600">
          <p>Demo kullanıcılar:</p>
          <p className="mt-1">
            <strong>Admin:</strong> admin / 123456<br />
            <strong>Müşteri:</strong> musteri / 123456<br />
            <strong>Çay Ocağı:</strong> cayci / 123456<br />
            <strong>Müşteri 2:</strong> musteri2 / 123456<br />
            <strong>Müşteri 3:</strong> musteri3 / 123456
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
