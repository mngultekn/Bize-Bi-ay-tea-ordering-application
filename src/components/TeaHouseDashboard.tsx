import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Order } from '../types';
import { apiFetch } from '../lib/api';
import { config } from '../lib/config';
import LoadingSpinner from './LoadingSpinner';

const TeaHouseDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);

  // Veri çekme fonksiyonu
  const fetchOrders = useCallback(async () => {
    try {
      if (user?.teaHouseId) {
        const response = await apiFetch(`/api/orders/tea-house/${user.teaHouseId}`);
        const data = await response.json();
        setOrders(data);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  }, [user?.teaHouseId]);

  // İlk yükleme
  useEffect(() => {
    if (user?.teaHouseId) {
      fetchOrders();
    }
  }, [user?.teaHouseId, fetchOrders]);

  // WebSocket bağlantısı - sadece user.teaHouseId varsa
  useEffect(() => {
    if (!user?.teaHouseId) return;

    let ws: WebSocket | null = null;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;
    const reconnectDelay = 1000; // Start with 1 second
    
    const connectWebSocket = () => {
      try {
        ws = new WebSocket(`${config.wsBaseUrl}${config.wsEndpoints.teaHouse(user.teaHouseId)}`);
        
        ws.onopen = () => {
          console.log('TeaHouse WebSocket bağlandı');
          setWsConnected(true);
          reconnectAttempts = 0; // Reset reconnect attempts on successful connection
        };
        
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'NEW_ORDER' || data.type === 'ORDER_UPDATE') {
              if (data.type === 'NEW_ORDER' && audioEnabled) {
                playNotificationSound();
              }
              fetchOrders();
            } else if (data.type === 'ADMIN_UPDATE') {
              // Admin panelinde değişiklik yapıldığında sayfayı yenile
              window.location.reload();
            }
          } catch (error) {
            console.error('WebSocket message error:', error);
          }
        };
        
        ws.onerror = (error) => {
          console.error('TeaHouse WebSocket error:', error);
          setWsConnected(false);
        };
        
        ws.onclose = (event) => {
          console.log('TeaHouse WebSocket kapandı:', event.code, event.reason);
          setWsConnected(false);
          
          // Attempt to reconnect if not a normal closure
          if (event.code !== 1000 && reconnectAttempts < maxReconnectAttempts) {
            reconnectAttempts++;
            const delay = reconnectDelay * Math.pow(2, reconnectAttempts - 1); // Exponential backoff
            
            console.log(`Attempting to reconnect in ${delay}ms (attempt ${reconnectAttempts}/${maxReconnectAttempts})`);
            
            setTimeout(() => {
              if (ws?.readyState === WebSocket.CLOSED) {
                connectWebSocket();
              }
            }, delay);
          }
        };
        
      } catch (error) {
        console.error('WebSocket bağlantı hatası:', error);
      }
    };

    connectWebSocket();

    // Cleanup
    return () => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close(1000, 'Component unmounting');
      }
    };
  }, [user?.teaHouseId, audioEnabled, fetchOrders]);

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setIsLoading(true);
    try {
      const response = await apiFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      if (response.ok) {
        await fetchOrders();
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      alert('Sipariş durumu güncellenirken hata oluştu!');
    } finally {
      setIsLoading(false);
    }
  };

  const playNotificationSound = () => {
    try {
      // Daha güzel bir ses efekti
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Çay demleme sesi efekti
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(1000, audioContext.currentTime + 0.2);
      
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('Audio notification failed:', error);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const getStatusText = (status: string) => {
    const statusMap = {
      waiting: 'Bekliyor',
      approved: 'Onaylandı',
      preparing: 'Hazırlanıyor',
      ready: 'Çıktı'
    } as const;
    return (statusMap as any)[status] || status;
  };

  const getStatusColor = (status: string) => {
    const colorMap = {
      waiting: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      preparing: 'bg-orange-100 text-orange-800',
      ready: 'bg-green-100 text-green-800'
    } as const;
    return (colorMap as any)[status] || 'bg-gray-100 text-gray-800';
  };

  const getNextStatus = (currentStatus: string) => {
    const statusFlow = {
      waiting: 'approved',
      approved: 'preparing',
      preparing: 'ready'
    } as const;
    return (statusFlow as any)[currentStatus];
  };

  const getStatusButtonText = (status: string) => {
    const buttonTextMap = {
      waiting: 'Onayla',
      approved: 'Hazırlamaya Başla',
      preparing: 'Hazır'
    } as const;
    return (buttonTextMap as any)[status] || '';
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

  const waitingOrders = orders.filter(order => order.status === 'waiting');
  const activeOrders = orders.filter(order => ['approved', 'preparing'].includes(order.status));

  return (
    <div className="min-h-screen bg-gradient-to-br from-tea-50 to-tea-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {user.brandName}
              </h1>
              <p className="text-gray-600">Çay Ocağı</p>
              <div className="flex items-center mt-2">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  wsConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {wsConnected ? '🟢 Bağlı' : '🔴 Bağlantı Yok'}
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  audioEnabled 
                    ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                    : 'bg-red-100 text-red-800 hover:bg-red-200'
                }`}
              >
                {audioEnabled ? '🔊 Ses Açık' : '🔇 Ses Kapalı'}
              </button>
              <button onClick={handleLogout} className="btn-secondary">Çıkış</button>
              <button
                onClick={handleSwitchUser}
                className="px-3 py-2 text-sm font-medium text-tea-600 hover:text-tea-700 border border-tea-300 rounded-md hover:bg-tea-50"
              >
                Kullanıcı Değiştir
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Statistics */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 text-center shadow-sm">
            <h3 className="text-2xl font-bold text-yellow-600">{waitingOrders.length}</h3>
            <p className="text-gray-600">Bekleyen</p>
          </div>
          <div className="bg-white rounded-lg p-4 text-center shadow-sm">
            <h3 className="text-2xl font-bold text-blue-600">{activeOrders.length}</h3>
            <p className="text-blue-600">Hazırlanan</p>
          </div>
        </div>

        {/* Waiting Orders - Ana Odak */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">
            Bekleyen Siparişler
          </h2>
          
          {waitingOrders.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">☕</div>
              <p className="text-gray-500 text-lg">Bekleyen sipariş yok</p>
              <p className="text-gray-400">Yeni sipariş geldiğinde burada görünecek</p>
            </div>
          ) : (
            <div className="space-y-4">
              {waitingOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onStatusUpdate={updateOrderStatus}
                  isLoading={isLoading}
                  getStatusText={getStatusText}
                  getStatusColor={getStatusColor}
                  getNextStatus={getNextStatus}
                  getStatusButtonText={getStatusButtonText}
                />
              ))}
            </div>
          )}
        </div>

        {/* Active Orders - Sadece varsa göster */}
        {activeOrders.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm p-6 mt-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900">
              Hazırlanan Siparişler
            </h2>
            <div className="space-y-3">
              {activeOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <span className="font-medium">{order.teaTypeName}</span>
                    <span className="text-gray-500 ml-2">
                      {order.cupSizeName} - {order.quantity} adet
                    </span>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                    {getStatusText(order.status)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface OrderCardProps {
  order: Order;
  onStatusUpdate: (orderId: string, status: string) => void;
  isLoading: boolean;
  getStatusText: (status: string) => string;
  getStatusColor: (status: string) => string;
  getNextStatus: (status: string) => string;
  getStatusButtonText: (status: string) => string;
}

const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onStatusUpdate,
  isLoading,
  getStatusText,
  getStatusColor,
  getNextStatus,
  getStatusButtonText
}) => {
  const nextStatus = getNextStatus(order.status);

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-gradient-to-r from-yellow-50 to-orange-50">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{order.teaTypeName}</h3>
          <p className="text-gray-700">
            {order.cupSizeName} • {order.quantity} adet
          </p>
          <p className="text-sm text-gray-600 mt-1">
            Müşteri: {order.userBrandName}
          </p>
          {order.notes && (
            <p className="text-sm text-gray-600 mt-2 p-2 bg-white rounded border-l-4 border-blue-400">
              📝 {order.notes}
            </p>
          )}
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
          {getStatusText(order.status)}
        </span>
      </div>
      
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-500">
          {new Date(order.createdAt).toLocaleTimeString('tr-TR')}
        </span>
        <button
          onClick={() => onStatusUpdate(order.id, nextStatus)}
          disabled={isLoading}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium disabled:opacity-50 transition-colors"
        >
          {getStatusButtonText(order.status)}
        </button>
      </div>
    </div>
  );
};

export default TeaHouseDashboard;
