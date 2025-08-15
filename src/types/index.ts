export interface User {
  id: string;
  username: string;
  brandName: string;
  department?: string;
  role: 'user' | 'tea_house' | 'admin';
  teaHouseId?: string;
  lastLogin?: number;
}

export interface TeaType {
  id: string;
  name: string;
  category: 'hot' | 'cold';
  brand: string;
  description?: string;
}

export interface CupSize {
  id: string;
  name: string;
  brand: string;
  description?: string;
}

export interface Order {
  id: string;
  userId: string;
  userBrandName: string;
  teaHouseId: string;
  teaTypeId: string;
  teaTypeName: string;
  cupSizeId: string;
  cupSizeName: string;
  quantity: number;
  notes?: string;
  status: 'waiting' | 'approved' | 'preparing' | 'ready';
  createdAt: string;
  updatedAt: string;
}

export interface TeaHouse {
  id: string;
  name: string;
  location?: string;
  isActive: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthContextType {
  user: User | null;
  login: (credentials: LoginCredentials) => Promise<User>;
  logout: () => void;
  switchUser: () => void;
  isLoading: boolean;
  isInitialized: boolean;
}

// Form data interfaces for admin forms
export interface UserFormData {
  username?: string;
  password?: string;
  brandName?: string;
  role?: 'user' | 'tea_house' | 'admin';
  teaHouseId?: string;
}

export interface TeaHouseFormData {
  name?: string;
  location?: string;
  isActive?: boolean;
}

export interface TeaTypeFormData {
  name?: string;
  category?: 'hot' | 'cold';
  brand?: string;
}

export interface CupSizeFormData {
  name?: string;
  brand?: string;
}

export type AdminFormData = UserFormData | TeaHouseFormData | TeaTypeFormData | CupSizeFormData;
