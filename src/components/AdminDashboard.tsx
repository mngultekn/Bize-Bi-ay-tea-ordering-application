import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { User, TeaHouse, TeaType, CupSize, UserFormData, TeaHouseFormData, TeaTypeFormData, CupSizeFormData } from '../types';
import { apiFetch } from '../lib/api';
import { config } from '../lib/config';
import LoadingSpinner from './LoadingSpinner';
import { useAdminContext } from '../contexts/AdminContext';

type FormData = UserFormData | TeaHouseFormData | TeaTypeFormData | CupSizeFormData;

const AdminDashboard: React.FC = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState<User[]>([]);
  const [teaHouses, setTeaHouses] = useState<TeaHouse[]>([]);
  const [teaTypes, setTeaTypes] = useState<TeaType[]>([]);
  const [cupSizes, setCupSizes] = useState<CupSize[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [ws, setWs] = useState<WebSocket | null>(null);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'add' | 'edit'>('add');
  const [editingItem, setEditingItem] = useState<User | TeaHouse | TeaType | CupSize | null>(null);
  const [formData, setFormData] = useState<FormData>({});

  // WebSocket connection for real-time updates
  useEffect(() => {
    if (!user?.id) return;

    let ws: WebSocket | null = null;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;
    const reconnectDelay = 1000;

    const connectWebSocket = () => {
      try {
        // Admin için özel WebSocket endpoint (tüm güncellemeleri alır)
        const wsUrl = `${config.wsBaseUrl}${config.wsEndpoints.admin(user.id)}`;
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('Admin WebSocket connected');
          setWsConnected(true);
          reconnectAttempts = 0;
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'SYSTEM_UPDATE') {
              // Sistem güncellemesi - tüm verileri yenile
              fetchData();
            } else if (data.type === 'USER_UPDATE') {
              fetchUsers();
            } else if (data.type === 'TEA_HOUSE_UPDATE') {
              fetchTeaHouses();
            } else if (data.type === 'MENU_UPDATE') {
              fetchTeaTypes();
              fetchCupSizes();
            }
          } catch (error) {
            console.error('WebSocket message error:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('Admin WebSocket error:', error);
          setWsConnected(false);
        };

        ws.onclose = (event) => {
          console.log('Admin WebSocket disconnected:', event.code, event.reason);
          setWsConnected(false);
          
          if (event.code !== 1000 && reconnectAttempts < maxReconnectAttempts) {
            reconnectAttempts++;
            const delay = reconnectDelay * Math.pow(2, reconnectAttempts - 1);
            
            console.log(`Attempting to reconnect in ${delay}ms (attempt ${reconnectAttempts}/${maxReconnectAttempts})`);
            
            setTimeout(() => {
              if (ws?.readyState === WebSocket.CLOSED) {
                connectWebSocket();
              }
            }, delay);
          }
        };

        setWs(ws);
      } catch (error) {
        console.error('WebSocket connection error:', error);
        setWsConnected(false);
      }
    };

    connectWebSocket();

    return () => {
      if (ws) {
        ws.close(1000, 'Component unmounting');
      }
    };
  }, [user?.id]);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      switch (activeTab) {
        case 'users':
          await fetchUsers();
          break;
        case 'tea-houses':
          await fetchTeaHouses();
          break;
        case 'tea-types':
          await fetchTeaTypes();
          break;
        case 'cup-sizes':
          await fetchCupSizes();
          break;
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [activeTab]);

  const fetchUsers = async () => {
    try {
      const response = await apiFetch('/api/admin/users');
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchTeaHouses = async () => {
    try {
      const response = await apiFetch('/api/admin/tea-houses');
      const data = await response.json();
      setTeaHouses(data);
    } catch (error) {
      console.error('Error fetching tea houses:', error);
    }
  };

  const fetchTeaTypes = async () => {
    try {
      const response = await apiFetch('/api/admin/tea-types');
      const data = await response.json();
      setTeaTypes(data);
    } catch (error) {
      console.error('Error fetching tea types:', error);
    }
  };

  const fetchCupSizes = async () => {
    try {
      const response = await apiFetch('/api/admin/cup-sizes');
      const data = await response.json();
      setCupSizes(data);
    } catch (error) {
      console.error('Error fetching cup sizes:', error);
    }
  };

  const openAddModal = () => {
    setModalType('add');
    setEditingItem(null);
    setFormData({});
    setShowModal(true);
  };

  const openEditModal = (item: User | TeaHouse | TeaType | CupSize) => {
    setModalType('edit');
    setEditingItem(item);
    
    // Type-safe form data setting
    if (activeTab === 'users' && 'username' in item) {
      setFormData({
        username: item.username,
        brandName: item.brandName,
        role: item.role,
        teaHouseId: item.teaHouseId,
      } as UserFormData);
    } else if (activeTab === 'tea-houses' && 'name' in item && 'location' in item) {
      setFormData({
        name: item.name,
        location: item.location,
        isActive: item.isActive,
      } as TeaHouseFormData);
    } else if (activeTab === 'tea-types' && 'category' in item) {
      setFormData({
        name: item.name,
        category: item.category,
        brand: item.brand,
      } as TeaTypeFormData);
    } else if (activeTab === 'cup-sizes' && 'brand' in item) {
      setFormData({
        name: item.name,
        brand: item.brand,
      } as CupSizeFormData);
    }
    
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setFormData({});
    setEditingItem(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      let response;
      const endpoint = getEndpoint();
      
      if (modalType === 'add') {
        response = await apiFetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      } else {
        response = await apiFetch(`${endpoint}/${editingItem?.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      }

      if (response.ok) {
        closeModal();
        fetchData();
        
        // Diğer kullanıcılara bildirim gönder
        notifyOtherUsers();
      } else {
        const error = await response.json();
        alert(`Hata: ${error.error}`);
      }
    } catch (error) {
      console.error('Error saving:', error);
      alert('Bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  // Diğer kullanıcılara bildirim gönder
  const notifyOtherUsers = () => {
    fetch(`${config.apiBaseUrl}${config.endpoints.admin.notifyUpdate}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem(`token_${user?.username}`)}`
      },
      body: JSON.stringify({
        type: 'ADMIN_UPDATE',
        tab: activeTab,
        action: modalType === 'add' ? 'created' : 'updated'
      })
    }).catch(console.error);
  };

  const getEndpoint = () => {
    switch (activeTab) {
      case 'users': return '/api/admin/users';
      case 'tea-houses': return '/api/admin/tea-houses';
      case 'tea-types': return '/api/admin/tea-types';
      case 'cup-sizes': return '/api/admin/cup-sizes';
      default: return '/api/admin/users';
    }
  };

  const getModalTitle = () => {
    const action = modalType === 'add' ? 'Ekle' : 'Düzenle';
    switch (activeTab) {
      case 'users': return `${action} Kullanıcı`;
      case 'tea-houses': return `${action} Çay Ocağı`;
      case 'tea-types': return `${action} Çay Türü`;
      case 'cup-sizes': return `${action} Bardak Boyutu`;
      default: return `${action} Öğe`;
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Bu kullanıcıyı silmek istediğinizden emin misiniz?')) return;
    setIsLoading(true);
    try {
      const response = await apiFetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      if (response.ok) {
        fetchUsers();
        notifyOtherUsers();
      }
    } catch (error) {
      console.error('Error deleting user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTeaHouse = async (teaHouseId: string) => {
    if (!confirm('Bu çay ocağını silmek istediğinizden emin misiniz?')) return;
    setIsLoading(true);
    try {
      const response = await apiFetch(`/api/admin/tea-houses/${teaHouseId}`, { method: 'DELETE' });
      if (response.ok) {
        fetchTeaHouses();
        notifyOtherUsers();
      }
    } catch (error) {
      console.error('Error deleting tea house:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTeaType = async (teaTypeId: string) => {
    if (!confirm('Bu çay türünü silmek istediğinizden emin misiniz?')) return;
    setIsLoading(true);
    try {
      const response = await apiFetch(`/api/admin/tea-types/${teaTypeId}`, { method: 'DELETE' });
      if (response.ok) {
        fetchTeaTypes();
        notifyOtherUsers();
      }
    } catch (error) {
      console.error('Error deleting tea type:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteCupSize = async (cupSizeId: string) => {
    if (!confirm('Bu bardak boyutunu silmek istediğinizden emin misiniz?')) return;
    setIsLoading(true);
    try {
      const response = await apiFetch(`/api/admin/cup-sizes/${cupSizeId}`, { method: 'DELETE' });
      if (response.ok) {
        fetchCupSizes();
        notifyOtherUsers();
      }
    } catch (error) {
      console.error('Error deleting cup size:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSwitchUser = () => {
    logout();
    navigate('/login');
  };

  // Kullanıcı yoksa loading göster
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Statistics calculations
  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.role === 'user').length;
  const totalTeaHouses = teaHouses.length;
  const activeTeaHouses = teaHouses.filter(th => th.isActive).length;
  const totalMenuItems = teaTypes.length + cupSizes.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-blue-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <img src="/logo.png" alt="Logo" className="h-10 w-auto" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Admin Paneli</h1>
                <p className="text-gray-600">Sistem yönetimi ve konfigürasyon</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* WebSocket Status */}
              <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                wsConnected 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {wsConnected ? '🟢 Bağlı' : '🔴 Bağlantı Yok'}
              </div>
              
              <button
                onClick={handleSwitchUser}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                Kullanıcı Değiştir
              </button>
              
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Çıkış Yap
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <div className="text-3xl font-bold text-blue-600 mb-2">{totalUsers}</div>
            <div className="text-gray-600">Toplam Kullanıcı</div>
            <div className="text-sm text-gray-500 mt-1">{activeUsers} aktif</div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">{totalTeaHouses}</div>
            <div className="text-gray-600">Çay Ocağı</div>
            <div className="text-sm text-gray-500 mt-1">{activeTeaHouses} aktif</div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">{teaTypes.length}</div>
            <div className="text-gray-600">Çay Türü</div>
            <div className="text-sm text-gray-500 mt-1">Menü öğeleri</div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <div className="text-3xl font-bold text-orange-600 mb-2">{cupSizes.length}</div>
            <div className="text-gray-600">Bardak Boyutu</div>
            <div className="text-sm text-gray-500 mt-1">Seçenekler</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 px-6">
              {[
                { id: 'users', label: 'Kullanıcılar', count: users.length, icon: '👥' },
                { id: 'tea-houses', label: 'Çay Ocakları', count: teaHouses.length, icon: '🏠' },
                { id: 'tea-types', label: 'Çay Türleri', count: teaTypes.length, icon: '🍵' },
                { id: 'cup-sizes', label: 'Bardak Boyutları', count: cupSizes.length, icon: '☕' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                  <span className="bg-gray-100 text-gray-600 py-1 px-2 rounded-full text-xs">
                    {tab.count}
                  </span>
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {activeTab === 'users' && '👥 Kullanıcı Yönetimi'}
                {activeTab === 'tea-houses' && '🏠 Çay Ocağı Yönetimi'}
                {activeTab === 'tea-types' && '🍵 Çay Türü Yönetimi'}
                {activeTab === 'cup-sizes' && '☕ Bardak Boyutu Yönetimi'}
              </h2>
              <button
                onClick={openAddModal}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center space-x-2"
              >
                <span>+</span>
                <span>Yeni Ekle</span>
              </button>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner size="md" />
              </div>
            ) : (
              <>
                {activeTab === 'users' && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Kullanıcı Adı
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Marka Adı
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Rol
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            İşlemler
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {users.map((user) => (
                          <tr key={user.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">{user.username}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-500">{user.brandName}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                                user.role === 'tea_house' ? 'bg-green-100 text-green-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {user.role === 'user' ? '👤 Kullanıcı' : 
                                 user.role === 'tea_house' ? '🏠 Çay Ocağı' : '👑 Admin'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => openEditModal(user)}
                                  className="text-blue-600 hover:text-blue-900 font-medium"
                                >
                                  ✏️ Düzenle
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="text-red-600 hover:text-red-900 font-medium"
                                >
                                  🗑️ Sil
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeTab === 'tea-houses' && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ad
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Konum
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Durum
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            İşlemler
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {teaHouses.map((teaHouse) => (
                          <tr key={teaHouse.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">{teaHouse.name}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-500">{teaHouse.location || '-'}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                teaHouse.isActive 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {teaHouse.isActive ? '✅ Aktif' : '❌ Pasif'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => openEditModal(teaHouse)}
                                  className="text-blue-600 hover:text-blue-900 font-medium"
                                >
                                  ✏️ Düzenle
                                </button>
                                <button
                                  onClick={() => handleDeleteTeaHouse(teaHouse.id)}
                                  className="text-red-600 hover:text-red-900 font-medium"
                                >
                                  🗑️ Sil
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeTab === 'tea-types' && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ad
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Kategori
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Marka
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            İşlemler
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {teaTypes.map((teaType) => (
                          <tr key={teaType.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">{teaType.name}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                teaType.category === 'hot' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                              }`}>
                                {teaType.category === 'hot' ? '🔥 Sıcak' : '❄️ Soğuk'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-500">{teaType.brand}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => openEditModal(teaType)}
                                  className="text-blue-600 hover:text-blue-900 font-medium"
                                >
                                  ✏️ Düzenle
                                </button>
                                <button
                                  onClick={() => handleDeleteTeaType(teaType.id)}
                                  className="text-red-600 hover:text-red-900 font-medium"
                                >
                                  🗑️ Sil
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeTab === 'cup-sizes' && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ad
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Marka
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            İşlemler
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {cupSizes.map((cupSize) => (
                          <tr key={cupSize.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">{cupSize.name}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-500">{cupSize.brand}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => openEditModal(cupSize)}
                                  className="text-blue-600 hover:text-blue-900 font-medium"
                                >
                                  ✏️ Düzenle
                                </button>
                                <button
                                  onClick={() => handleDeleteCupSize(cupSize.id)}
                                  className="text-red-600 hover:text-red-900 font-medium"
                                >
                                  🗑️ Sil
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">{getModalTitle()}</h3>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              {renderForm()}
              
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-md"
                >
                  {isLoading ? 'Kaydediliyor...' : (modalType === 'add' ? 'Ekle' : 'Güncelle')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

  // Form rendering function
  const renderForm = () => {
    switch (activeTab) {
      case 'users':
        return (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kullanıcı Adı
              </label>
              <input
                type="text"
                value={(formData as UserFormData).username || ''}
                onChange={(e) => setFormData({...formData, username: e.target.value} as UserFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            {modalType === 'add' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Şifre
                </label>
                <input
                  type="password"
                  value={(formData as UserFormData).password || ''}
                  onChange={(e) => setFormData({...formData, password: e.target.value} as UserFormData)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
            )}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Marka Adı
              </label>
              <input
                type="text"
                value={(formData as UserFormData).brandName || ''}
                onChange={(e) => setFormData({...formData, brandName: e.target.value} as UserFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rol
              </label>
              <select
                value={(formData as UserFormData).role || ''}
                onChange={(e) => setFormData({...formData, role: e.target.value as 'user' | 'tea_house' | 'admin'} as UserFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">Seçiniz</option>
                <option value="user">👤 Kullanıcı</option>
                <option value="tea_house">🏠 Çay Ocağı</option>
                <option value="admin">👑 Admin</option>
              </select>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Çay Ocağı
              </label>
              <select
                value={(formData as UserFormData).teaHouseId || ''}
                onChange={(e) => setFormData({...formData, teaHouseId: e.target.value} as UserFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Seçiniz</option>
                {teaHouses.map((th: TeaHouse) => (
                  <option key={th.id} value={th.id}>{th.name}</option>
                ))}
              </select>
            </div>
          </>
        );

      case 'tea-houses':
        return (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ad
              </label>
              <input
                type="text"
                value={(formData as TeaHouseFormData).name || ''}
                onChange={(e) => setFormData({...formData, name: e.target.value} as TeaHouseFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Konum
              </label>
              <input
                type="text"
                value={(formData as TeaHouseFormData).location || ''}
                onChange={(e) => setFormData({...formData, location: e.target.value} as TeaHouseFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Örn: Ana Bina, 1. Kat"
              />
            </div>
            <div className="mb-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={(formData as TeaHouseFormData).isActive || false}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked} as TeaHouseFormData)}
                  className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Aktif</span>
              </label>
            </div>
          </>
        );

      case 'tea-types':
        return (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ad
              </label>
              <input
                type="text"
                value={(formData as TeaTypeFormData).name || ''}
                onChange={(e) => setFormData({...formData, name: e.target.value} as TeaTypeFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kategori
              </label>
              <select
                value={(formData as TeaTypeFormData).category || ''}
                onChange={(e) => setFormData({...formData, category: e.target.value as 'hot' | 'cold'} as TeaTypeFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">Seçiniz</option>
                <option value="hot">🔥 Sıcak</option>
                <option value="cold">❄️ Soğuk</option>
              </select>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Marka
              </label>
              <input
                type="text"
                value={(formData as TeaTypeFormData).brand || ''}
                onChange={(e) => setFormData({...formData, brand: e.target.value} as TeaTypeFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
          </>
        );

      case 'cup-sizes':
        return (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ad
              </label>
              <input
                type="text"
                value={(formData as CupSizeFormData).name || ''}
                onChange={(e) => setFormData({...formData, name: e.target.value} as CupSizeFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Marka
              </label>
              <input
                type="text"
                value={(formData as CupSizeFormData).brand || ''}
                onChange={(e) => setFormData({...formData, brand: e.target.value} as CupSizeFormData)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
          </>
        );

      default:
        return null;
    }
  };

export default AdminDashboard;
