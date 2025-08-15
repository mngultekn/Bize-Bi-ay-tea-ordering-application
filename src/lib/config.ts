// Environment configuration
export const config = {
  // API base URL
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',
  
  // WebSocket base URL
  wsBaseUrl: import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:5000',
  
  // App Configuration
  appName: import.meta.env.VITE_APP_NAME || 'Çay Sipariş Sistemi',
  appVersion: import.meta.env.VITE_APP_VERSION || '1.0.0',
  
  // API endpoints
  endpoints: {
    auth: {
      login: '/api/auth/login',
      logout: '/api/auth/logout',
    },
    admin: {
      users: '/api/admin/users',
      teaHouses: '/api/admin/tea-houses',
      teaTypes: '/api/admin/tea-types',
      cupSizes: '/api/admin/cup-sizes',
      notifyUpdate: '/api/admin/notify-update',
    },
    teaTypes: '/api/tea-types',
    cupSizes: '/api/cup-sizes',
    orders: '/api/orders',
  },
  
  // WebSocket endpoints
  wsEndpoints: {
    user: (userId: string) => `/ws/user/${userId}`,
    teaHouse: (teaHouseId: string) => `/ws/tea-house/${teaHouseId}`,
    admin: (adminId: string) => `/ws/admin/${adminId}`,
  }
};
