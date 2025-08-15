# Proje Yapısı

```
cayla_beni/
├── README.md                           # Proje dokümantasyonu
├── PROJECT_STRUCTURE.md                # Bu dosya
├── package.json                        # Frontend bağımlılıkları
├── vite.config.ts                      # Vite yapılandırması
├── tsconfig.json                       # TypeScript yapılandırması
├── tsconfig.node.json                  # Node.js TypeScript yapılandırması
├── tailwind.config.js                  # Tailwind CSS yapılandırması
├── index.html                          # Ana HTML dosyası
├── src/                                # Frontend kaynak kodları
│   ├── main.tsx                       # React uygulama giriş noktası
│   ├── App.tsx                        # Ana uygulama bileşeni
│   ├── index.css                      # Ana CSS dosyası
│   ├── types/                         # TypeScript tip tanımları
│   │   └── index.ts                   # Tüm tip tanımları
│   ├── contexts/                      # React context'leri
│   │   └── AuthContext.tsx            # Kimlik doğrulama context'i
│   └── components/                    # React bileşenleri
│       ├── LoginForm.tsx              # Giriş formu
│       ├── UserDashboard.tsx          # Kullanıcı paneli
│       ├── TeaHouseDashboard.tsx      # Çay ocağı paneli
│       └── AdminDashboard.tsx         # Admin paneli
└── backend/                            # Backend kaynak kodları
    ├── package.json                    # Backend bağımlılıkları
    └── server.js                       # Ana backend sunucu dosyası
```

## Dosya Açıklamaları

### Frontend (React + TypeScript)

- **main.tsx**: React uygulamasının başlangıç noktası
- **App.tsx**: Ana uygulama bileşeni, routing ve rol bazlı panel seçimi
- **index.css**: Tailwind CSS importları ve özel stil tanımları
- **types/index.ts**: Tüm TypeScript interface'leri ve tip tanımları
- **contexts/AuthContext.tsx**: Kullanıcı kimlik doğrulama state yönetimi
- **components/LoginForm.tsx**: Giriş formu bileşeni
- **components/UserDashboard.tsx**: Kullanıcı sipariş paneli
- **components/TeaHouseDashboard.tsx**: Çay ocağı yönetim paneli
- **components/AdminDashboard.tsx**: Sistem yönetim paneli

### Backend (Node.js + Express)

- **server.js**: Ana sunucu dosyası, tüm API endpoint'leri ve WebSocket yönetimi
- **package.json**: Backend bağımlılıkları ve script'leri

### Yapılandırma Dosyaları

- **vite.config.ts**: Vite build tool yapılandırması
- **tsconfig.json**: TypeScript derleyici yapılandırması
- **tailwind.config.js**: Tailwind CSS yapılandırması

## Teknoloji Stack'i

### Frontend
- **React 18**: Modern UI framework
- **TypeScript**: Tip güvenliği
- **Tailwind CSS**: Utility-first CSS framework
- **Vite**: Hızlı build tool

### Backend
- **Node.js**: JavaScript runtime
- **Express.js**: Web framework
- **SQLite**: Hafif veritabanı
- **WebSocket**: Gerçek zamanlı iletişim
- **JWT**: Kimlik doğrulama
- **bcrypt**: Şifre hashleme

## Veritabanı Şeması

### Tablolar
1. **users**: Kullanıcı bilgileri
2. **tea_houses**: Çay ocağı bilgileri
3. **tea_types**: Çay türleri
4. **cup_sizes**: Bardak boyutları
5. **orders**: Sipariş bilgileri

### İlişkiler
- Kullanıcılar bir çay ocağına bağlı olabilir
- Siparişler kullanıcı, çay ocağı, çay türü ve bardak boyutu ile ilişkili
- Admin kullanıcılar tüm sistemlere erişebilir

## API Endpoints

### Public
- `POST /api/auth/login`: Kullanıcı girişi

### Protected (Authentication Required)
- `GET /api/tea-types`: Çay türleri listesi
- `GET /api/cup-sizes`: Bardak boyutları listesi
- `POST /api/orders`: Yeni sipariş oluşturma
- `GET /api/orders/user/:userId`: Kullanıcı siparişleri
- `GET /api/orders/tea-house/:teaHouseId`: Çay ocağı siparişleri
- `PATCH /api/orders/:orderId/status`: Sipariş durumu güncelleme

### Admin Only
- `GET /api/admin/*`: Tüm admin endpoint'leri
- `DELETE /api/admin/*`: Silme işlemleri

## WebSocket Endpoints

- `ws://localhost:5000/ws/user/:userId`: Kullanıcı bildirimleri
- `ws://localhost:5000/ws/tea-house/:teaHouseId`: Çay ocağı bildirimleri

## Güvenlik Özellikleri

- JWT tabanlı kimlik doğrulama
- Rol bazlı yetkilendirme
- Şifre hashleme (bcrypt)
- SQL injection koruması
- CORS yapılandırması

## Performans Özellikleri

- Gerçek zamanlı WebSocket iletişimi
- In-memory SQLite veritabanı (demo için)
- React 18 concurrent features
- Tailwind CSS utility-first yaklaşımı
- Vite ile hızlı development server
