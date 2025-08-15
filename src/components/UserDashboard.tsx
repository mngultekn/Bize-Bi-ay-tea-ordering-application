import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { config } from '../lib/config';
import LoadingSpinner from './LoadingSpinner';
import { apiFetch } from '../lib/api';

interface MenuCategory {
  id: string;
  name: string;
  displayName: string;
  items: MenuItem[];
}

interface MenuItem {
  id: string;
  name: string;
  displayName: string;
  description: string;
  price: number;
}

interface TeaHouse {
  id: string;
  name: string;
  building: string;
  floor: string;
  location: string;
  description: string;
  menuItemCount: number;
}

interface CartItem {
  id: string;
  menuItemId: string;
  menuItemName: string;
  categoryName: string;
  selectedOptions: any;
  quantity: number;
  notes: string;
  price: number;
}

interface Order {
  id: string;
  menuItemName: string;
  selectedOptions: string | null;
  quantity: number;
  notes: string;
  status: string;
  createdAt: string;
}

const UserDashboard: React.FC = () => {
  const { user, logout, switchUser } = useAuth();
  const [menu, setMenu] = useState<MenuCategory[]>([]);
  const [availableTeaHouses, setAvailableTeaHouses] = useState<TeaHouse[]>([]);
  const [selectedTeaHouse, setSelectedTeaHouse] = useState<TeaHouse | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [ws, setWs] = useState<WebSocket | null>(null);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);

  // Form state
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedItem, setSelectedItem] = useState<string>('');
  const [selectedOptions, setSelectedOptions] = useState<any>({});
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  // Fetch menu for selected tea house
  const fetchMenu = useCallback(async (teaHouseId: string) => {
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/tea-houses/${teaHouseId}/menu`);
      if (response.ok) {
        const data = await response.json();
        setMenu(data);
      }
    } catch (error) {
      console.error('Error fetching menu:', error);
    }
  }, []);



  // Fetch available tea houses
  const fetchAvailableTeaHouses = useCallback(async () => {
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/tea-houses/available`);
      if (response.ok) {
        const data = await response.json();
        setAvailableTeaHouses(data);
        
        // İlk çay ocağını seç
        if (data.length > 0) {
          setSelectedTeaHouse(data[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching tea houses:', error);
    }
  }, []);

  // Auto-assign user to nearest tea house
  const autoAssignTeaHouse = useCallback(async () => {
    if (!user?.id) return;
    
    try {
      // Simple approach: just pick the first available tea house
      if (availableTeaHouses.length > 0) {
        const selectedTeaHouse = availableTeaHouses[0];
        setSelectedTeaHouse(selectedTeaHouse);
        fetchMenu(selectedTeaHouse.id);
        
        // Update user's teaHouseId in backend
        const response = await fetch(`${config.apiBaseUrl}/api/tea-houses/${selectedTeaHouse.id}/assign`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem(`token_${user?.username}`)}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          alert(`Çay ocağı atandı: ${selectedTeaHouse.name}`);
        }
      }
    } catch (error) {
      console.error('Error auto-assigning tea house:', error);
    }
  }, [user?.id, availableTeaHouses, fetchMenu]);

  // Get user's assigned tea house
  const fetchUserTeaHouse = useCallback(async () => {
    if (!user?.id) return;
    
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/users/${user.id}/tea-house`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem(`token_${user?.username}`)}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedTeaHouse(data);
        fetchMenu(data.id);
      } else if (response.status === 404) {
        // User doesn't have a tea house, auto-assign
        autoAssignTeaHouse();
      }
    } catch (error) {
      console.error('Error fetching user tea house:', error);
      // Fallback: auto-assign
      autoAssignTeaHouse();
    }
  }, [user?.id, fetchMenu, autoAssignTeaHouse]);

  // Fetch user orders
  const fetchOrders = useCallback(async () => {
    if (!user?.id) return;
    
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/orders/user/${user.id}`);
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  }, [user?.id]);

  // WebSocket connection
  useEffect(() => {
    if (!user?.id) return;

    let ws: WebSocket | null = null;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;
    const reconnectDelay = 1000; // Start with 1 second

    const connectWebSocket = () => {
      try {
        const wsUrl = `${config.wsBaseUrl}${config.wsEndpoints.user(user.id)}`;
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('WebSocket connected');
          setWsConnected(true);
          reconnectAttempts = 0; // Reset reconnect attempts on successful connection
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'ORDER_UPDATE') {
              fetchOrders();
            } else if (data.type === 'MENU_UPDATE') {
              if (selectedTeaHouse) {
                fetchMenu(selectedTeaHouse.id);
              }
            }
          } catch (error) {
            console.error('WebSocket message error:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setWsConnected(false);
        };

        ws.onclose = (event) => {
          console.log('WebSocket disconnected:', event.code, event.reason);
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
  }, [user?.id, selectedTeaHouse, fetchOrders, fetchMenu]);

  // Initial data fetch
  useEffect(() => {
    if (user?.id) {
      fetchAvailableTeaHouses();
      fetchOrders();
    }
  }, [user?.id, fetchAvailableTeaHouses, fetchOrders]);

  // Demo: Hemen çay ocağı ata
  useEffect(() => {
    if (user?.id && !selectedTeaHouse) {
      // Demo için hardcoded çay ocağı oluştur
      const demoTeaHouse: TeaHouse = {
        id: 'merkez-cay-ocagi-id', // Backend'deki gerçek ID ile eşleştir
        name: 'Merkez Çay Ocağı',
        building: 'Ana Bina',
        floor: '1',
        location: 'Ana Bina, 1. Kat',
        description: 'Merkez çay ocağı',
        menuItemCount: 5
      };
      
      console.log('Auto-assigning demo tea house:', demoTeaHouse.id);
      setSelectedTeaHouse(demoTeaHouse);
      
      // Direkt çay ocağı ataması yap
      handleTeaHouseSelect(demoTeaHouse);
    }
  }, [user?.id, selectedTeaHouse]);

  // Handle tea house selection
  const handleTeaHouseSelect = async (teaHouse: TeaHouse) => {
    try {
      console.log('Assigning tea house:', teaHouse.id);
      
      // Frontend'de direkt çay ocağı ata (backend'e gitmeden)
      setSelectedTeaHouse(teaHouse);
      
      // Kullanıcının teaHouseId'sini güncelle
      if (user) {
        const updatedUser = { ...user, teaHouseId: teaHouse.id };
        localStorage.setItem(`user_${user.username}`, JSON.stringify(updatedUser));
        console.log('User updated with teaHouseId:', teaHouse.id);
      }
      
      // Menu'yu yenile
      fetchMenu(teaHouse.id);
      
      console.log('Tea house assigned successfully (frontend)');
      
    } catch (error) {
      console.error('Error assigning tea house:', error);
    }
  };

  // Handle form changes
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLTextAreaElement | HTMLInputElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'number') {
      setQuantity(parseInt(value) || 1);
    } else if (name === 'category') {
      setSelectedCategory(value);
      setSelectedItem('');
      setSelectedOptions({});
    } else if (name === 'item') {
      setSelectedItem(value);
      setSelectedOptions({});
    } else if (name === 'notes') {
      setNotes(value);
    }
  };

  // Handle option selection for coffee
  const handleOptionChange = (optionType: string, value: string) => {
    setSelectedOptions((prev: any) => ({
      ...prev,
      [optionType]: value
    }));
  };

  // Add item to cart
  const addToCart = () => {
    if (!selectedTeaHouse) {
      alert('Lütfen çay ocağı seçin');
      return;
    }

    // Demo için hardcoded menu item kullan
    const demoMenuItem = {
      id: 'demo-menu-item-id',
      displayName: 'Demo Çay',
      price: 0
    };

    // Check if item already exists in cart with same options
    const existingItemIndex = cart.findIndex(item => 
      item.menuItemId === demoMenuItem.id && 
      JSON.stringify(item.selectedOptions) === JSON.stringify(selectedOptions)
    );

    if (existingItemIndex !== -1) {
      // Update quantity of existing item
      const updatedCart = [...cart];
      updatedCart[existingItemIndex].quantity += quantity;
      setCart(updatedCart);
    } else {
      // Add new item to cart
      const newCartItem: CartItem = {
        id: Date.now().toString(), // Simple ID for cart items
        menuItemId: demoMenuItem.id,
        menuItemName: demoMenuItem.displayName,
        categoryName: 'Demo Kategori',
        selectedOptions: { ...selectedOptions },
        quantity,
        notes,
        price: 0 // Kurumsal kullanım için fiyat 0
      };
      setCart([...cart, newCartItem]);
    }

    // Reset form
    setSelectedCategory('');
    setSelectedItem('');
    setSelectedOptions({});
    setQuantity(1);
    setNotes('');

    alert('Ürün sepete eklendi!');
  };

  // Remove item from cart
  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  // Update cart item quantity
  const updateCartItemQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    
    setCart(cart.map(item => 
      item.id === itemId ? { ...item, quantity: newQuantity } : item
    ));
  };

  // Calculate cart total
  const cartTotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);

  // Handle cart submit
  const handleCartSubmit = async () => {
    if (cart.length === 0) {
      alert('Sepette ürün bulunmuyor!');
      return;
    }

    setIsLoading(true);

    try {
      // Backend'e sipariş gönder
      const orderPromises = cart.map(async (cartItem) => {
        const orderData = {
          menuItemId: cartItem.menuItemId,
          selectedOptions: Object.keys(cartItem.selectedOptions).length > 0
            ? JSON.stringify(cartItem.selectedOptions)
            : null,
          quantity: cartItem.quantity,
          notes: cartItem.notes
          // teaHouseId backend'de otomatik olarak kullanıcıdan alınacak
        };

        const response = await apiFetch('/api/orders', {
          method: 'POST',
          body: JSON.stringify(orderData)
        });

        if (!response.ok) {
          throw new Error(`Sipariş hatası: ${response.statusText}`);
        }

        const order = await response.json();
        return order;
      });

      const newOrders = await Promise.all(orderPromises);
      
      // Orders state'ini güncelle
      setOrders(prev => [...newOrders, ...prev]);

      alert('🎉 Tüm siparişler başarıyla verildi!');

      // Clear cart and close modal
      setCart([]);
      setShowCart(false);

    } catch (error) {
      console.error('Cart submission error:', error);
      alert(`Sipariş hatası: ${error instanceof Error ? error.message : 'Bilinmeyen hata'}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle logout
  const handleLogout = () => {
    logout();
  };

  // Handle switch user
  const handleSwitchUser = () => {
    switchUser();
  };

  if (!user) {
    return <LoadingSpinner text="Kullanıcı bilgileri yükleniyor..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-tea-50 to-tea-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-tea-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <img src="/logo.png" alt="Logo" className="h-10 w-auto" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {user.brandName}
                </h1>
                <p className="text-sm text-gray-600">
                  {user.department || 'Departman bilgisi yok'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Cart Button */}
              <button
                onClick={() => setShowCart(!showCart)}
                className="relative bg-tea-600 hover:bg-tea-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                🛒 Sepet ({cart.length})
                {cart.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {cart.length}
                  </span>
                )}
              </button>

              {/* WebSocket Status */}
              <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                wsConnected 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {wsConnected ? 'Bağlı' : 'Bağlantı Yok'}
              </div>
              
              <button
                onClick={handleSwitchUser}
                className="text-tea-600 hover:text-tea-700 text-sm font-medium"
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
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Cart Modal */}
        {showCart && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Sepetim</h2>
                <button
                  onClick={() => setShowCart(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="text-center text-gray-500 py-8">Sepetiniz boş</p>
              ) : (
                <>
                  <div className="space-y-4 mb-6">
                    {cart.map((item) => (
                      <div key={item.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-medium text-gray-900">
                              {item.menuItemName}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {item.categoryName}
                            </p>
                            {Object.keys(item.selectedOptions).length > 0 && (
                              <p className="text-sm text-gray-500">
                                {Object.entries(item.selectedOptions)
                                  .map(([key, value]) => `${key}: ${value}`)
                                  .join(', ')}
                              </p>
                            )}
                            {item.notes && (
                              <p className="text-sm text-gray-500">
                                Not: {item.notes}
                              </p>
                            )}
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => updateCartItemQuantity(item.id, item.quantity - 1)}
                              className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                            >
                              -
                            </button>
                            <span className="w-12 text-center">{item.quantity}</span>
                            <button
                              onClick={() => updateCartItemQuantity(item.id, item.quantity + 1)}
                              className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                            >
                              +
                            </button>
                            <button
                              onClick={() => removeFromCart(item.id)}
                              className="text-red-500 hover:text-red-700 ml-2"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                        
                        <div className="mt-2 text-right">
                          <span className="text-sm text-gray-500">
                            Kurumsal kullanım
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t pt-4">
                    <div className="text-center mb-4">
                      <span className="text-lg font-semibold text-gray-700">
                        Kurumsal Sipariş
                      </span>
                    </div>
                    
                    <div className="flex space-x-3">
                      <button
                        onClick={() => setShowCart(false)}
                        className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-2 rounded-md"
                      >
                        Alışverişe Devam Et
                      </button>
                      <button
                        onClick={handleCartSubmit}
                        disabled={isLoading}
                        className="flex-1 bg-tea-600 hover:bg-tea-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md"
                      >
                        {isLoading ? 'Sipariş Veriliyor...' : 'Siparişi Onayla'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Tea House Info Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Çay Ocağı Bilgileri
              </h2>
              
              {selectedTeaHouse ? (
                <div className="space-y-4">
                  <div className="p-4 border border-tea-200 rounded-lg bg-tea-50">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-tea-500 rounded-full"></div>
                      <div>
                        <h3 className="font-medium text-gray-900">
                          {selectedTeaHouse.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {selectedTeaHouse.building} {selectedTeaHouse.floor}. Kat
                        </p>
                        <p className="text-xs text-gray-500">
                          {selectedTeaHouse.location}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <button
                      onClick={() => {
                        if (availableTeaHouses.length > 1) {
                          const currentIndex = availableTeaHouses.findIndex(th => th.id === selectedTeaHouse.id);
                          const nextIndex = (currentIndex + 1) % availableTeaHouses.length;
                          const nextTeaHouse = availableTeaHouses[nextIndex];
                          setSelectedTeaHouse(nextTeaHouse);
                          fetchMenu(nextTeaHouse.id);
                          alert(`Çay ocağı değiştirildi: ${nextTeaHouse.name}`);
                        } else {
                          alert('Sadece 1 çay ocağı mevcut');
                        }
                      }}
                      className="text-tea-600 hover:text-tea-700 text-sm font-medium underline"
                    >
                      Farklı Çay Ocağı Seç
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tea-600 mx-auto mb-4"></div>
                  <p className="text-gray-500">Çay ocağı atanıyor...</p>
                </div>
              )}
            </div>
          </div>

          {/* Order Form */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Sepete Ürün Ekle
              </h2>
              
              {selectedTeaHouse ? (
                <form onSubmit={(e) => { e.preventDefault(); addToCart(); }} className="space-y-6">
                  {/* Category Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kategori Seçin
                    </label>
                    <select
                      name="category"
                      value={selectedCategory}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-tea-500 focus:border-tea-500"
                      required
                    >
                      <option value="">Kategori seçin</option>
                      {menu.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.displayName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Item Selection */}
                  {selectedCategory && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Ürün Seçin
                      </label>
                      <select
                        name="item"
                        value={selectedItem}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-tea-500 focus:border-tea-500"
                        required
                      >
                        <option value="">Ürün seçin</option>
                        {menu
                          .find(cat => cat.id === selectedCategory)
                          ?.items.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.displayName} - {item.description}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  {/* Coffee Options */}
                  {selectedItem && selectedCategory && 
                   menu.find(cat => cat.id === selectedCategory)?.name === 'coffee' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Boyut
                        </label>
                        <div className="flex space-x-4">
                          {['Normal', 'Double'].map((size) => (
                            <label key={size} className="flex items-center">
                              <input
                                type="radio"
                                name="size"
                                value={size}
                                checked={selectedOptions.size === size}
                                onChange={() => handleOptionChange('size', size)}
                                className="mr-2"
                              />
                              {size}
                            </label>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Şeker
                        </label>
                        <div className="flex space-x-4">
                          {['Sade', 'Az Şekerli', 'Orta', 'Çok Şekerli'].map((sugar) => (
                            <label key={sugar} className="flex items-center">
                              <input
                                type="radio"
                                name="sugar"
                                value={sugar}
                                checked={selectedOptions.sugar === sugar}
                                onChange={() => handleOptionChange('sugar', sugar)}
                                className="mr-2"
                              />
                              {sugar}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Quantity */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Miktar
                    </label>
                    <input
                      type="number"
                      name="quantity"
                      min="1"
                      max="20"
                      value={quantity}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-tea-500 focus:border-tea-500"
                      required
                    />
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notlar
                    </label>
                    <textarea
                      name="notes"
                      value={notes}
                      onChange={handleChange}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-tea-500 focus:border-tea-500"
                      placeholder="Özel isteklerinizi yazın..."
                    />
                  </div>

                  {/* Add to Cart Button */}
                  <button
                    type="submit"
                    disabled={!selectedItem}
                    className="w-full bg-tea-600 hover:bg-tea-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-md transition-colors"
                  >
                    Sepete Ekle
                  </button>
                </form>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">
                    Sepete ürün eklemek için önce bir çay ocağı seçin
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Orders History */}
        <div className="mt-8">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Sipariş Geçmişi
              </h2>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Sipariş
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Miktar
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Notlar
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Durum
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tarih
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.length > 0 ? (
                    orders.map((order) => (
                      <tr key={order.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {order.menuItemName}
                          </div>
                          {order.selectedOptions && (
                            <div className="text-sm text-gray-500">
                              {(() => {
                                try {
                                  const options = JSON.parse(order.selectedOptions);
                                  const parts = [];
                                  if (options.size) parts.push(`${options.size} boyut`);
                                  if (options.sugar) parts.push(options.sugar);
                                  return parts.join(', ');
                                } catch (e) {
                                  return order.selectedOptions;
                                }
                              })()}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {order.quantity} adet
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {order.notes || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            order.status === 'completed' ? 'bg-green-100 text-green-800' :
                            order.status === 'preparing' ? 'bg-yellow-100 text-yellow-800' :
                            order.status === 'waiting' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {order.status === 'completed' ? 'Tamamlandı' :
                             order.status === 'preparing' ? 'Hazırlanıyor' :
                             order.status === 'waiting' ? 'Bekliyor' :
                             order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(order.createdAt).toLocaleString('tr-TR')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                        Henüz sipariş verilmedi
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
