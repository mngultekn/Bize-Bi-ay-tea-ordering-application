import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginForm from './components/LoginForm';
import UserDashboard from './components/UserDashboard';
import TeaHouseDashboard from './components/TeaHouseDashboard';
import AdminDashboard from './components/AdminDashboard';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';

// Basit Protected Route - sadece rol kontrolü yapar
const ProtectedRoute: React.FC<{ 
  children: React.ReactNode; 
  allowedRoles: string[];
}> = ({ children, allowedRoles }) => {
  const { user, isLoading, isInitialized } = useAuth();

  // Sayfa yüklenirken loading göster
  if (isLoading || !isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Kullanıcı yoksa ve sayfa yüklendiyse login'e yönlendir
  if (!user && isInitialized) {
    return <Navigate to="/login" replace />;
  }

  // Kullanıcı varsa rol kontrolü yap
  if (user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Ana routing component
const AppRoutes: React.FC = () => {
  const { user, isLoading } = useAuth();

  // Loading durumunda spinner göster
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <Routes>
      {/* Login sayfası - herkes erişebilir */}
      <Route path="/login" element={<LoginForm />} />
      
      {/* Kullanıcı paneli - sadece user rolü */}
      <Route path="/kullanici" element={
        <ProtectedRoute allowedRoles={['user']}>
          <UserDashboard />
        </ProtectedRoute>
      } />
      
      {/* Çay ocağı paneli - sadece tea_house rolü */}
      <Route path="/cay_ocagi" element={
        <ProtectedRoute allowedRoles={['tea_house']}>
          <TeaHouseDashboard />
        </ProtectedRoute>
      } />
      
      {/* Admin paneli - sadece admin rolü */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminDashboard />
        </ProtectedRoute>
      } />
      
      {/* Ana sayfa - giriş yapmış kullanıcıyı kendi paneline yönlendir */}
      <Route path="/" element={
        user ? (
          <Navigate to={
            user.role === 'user' ? '/kullanici' :
            user.role === 'tea_house' ? '/cay_ocagi' : '/admin'
          } replace />
        ) : (
          <Navigate to="/login" replace />
        )
      } />
      
      {/* Bilinmeyen sayfalar - login'e yönlendir */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
};

export default App;
