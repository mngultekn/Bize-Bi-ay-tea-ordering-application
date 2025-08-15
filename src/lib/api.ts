import { config } from './config';

// API helper fonksiyonları
export async function apiFetch(input: RequestInfo, init: RequestInit = {}) {
  // Kullanıcıya özel token'ı bul
  const allKeys = Object.keys(localStorage);
  const userKeys = allKeys.filter(key => key.startsWith('user_'));
  
  let token = null;
  let latestUser = null;
  let latestTime = 0;
  
  if (userKeys.length > 0) {
    // En son giriş yapılan kullanıcının token'ını al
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
    
    if (latestUser && (latestUser as any).token) {
      token = (latestUser as any).token;
    }
  }

  // API base URL'i ekle
  const fullUrl = input.toString().startsWith('http') ? input : `${config.apiBaseUrl}${input}`;

  const headers = new Headers(init.headers || {});
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const response = await fetch(fullUrl, { ...init, headers });
    
    if (response.status === 401) {
      // Token geçersiz/süresi dolmuş -> temizle
      if (latestUser) {
        localStorage.removeItem(`user_${(latestUser as any).username}`);
        localStorage.removeItem(`token_${(latestUser as any).username}`);
      }
      throw new Error('Oturum süresi dolmuş. Lütfen tekrar giriş yapın.');
    }
    
    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = 'Bir hata oluştu';
      
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch {
        errorMessage = errorText || errorMessage;
      }
      
      throw new Error(errorMessage);
    }
    
    return response;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Network hatası oluştu. Lütfen internet bağlantınızı kontrol edin.');
  }
}

// Tea types API
export async function getTeaTypes() {
  const response = await apiFetch('/api/tea-types');
  if (!response.ok) throw new Error('Çay türleri alınamadı');
  return response.json();
}

// Cup sizes API
export async function getCupSizes() {
  const response = await apiFetch('/api/cup-sizes');
  if (!response.ok) throw new Error('Bardak boyutları alınamadı');
  return response.json();
}

// Orders API
export async function createOrder(orderData: any) {
  const response = await apiFetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify(orderData)
  });
  if (!response.ok) throw new Error('Sipariş oluşturulamadı');
  return response.json();
}

export async function getUserOrders(userId: string) {
  const response = await apiFetch(`/api/orders/user/${userId}`);
  if (!response.ok) throw new Error('Siparişler alınamadı');
  return response.json();
}

export async function getTeaHouseOrders(teaHouseId: string) {
  const response = await apiFetch(`/api/orders/tea-house/${teaHouseId}`);
  if (!response.ok) throw new Error('Siparişler alınamadı');
  return response.json();
}

export async function updateOrderStatus(orderId: string, status: string) {
  const response = await apiFetch(`/api/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
  if (!response.ok) throw new Error('Sipariş durumu güncellenemedi');
  return response.json();
}
