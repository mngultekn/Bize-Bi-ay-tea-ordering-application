# Çay Sipariş Sistemi

Modern ve kullanıcı dostu çay sipariş uygulaması. React, TypeScript ve Tailwind CSS kullanılarak geliştirilmiştir.

## 🚀 Özellikler

- **Kullanıcı Paneli**: Çay siparişi verme ve takip etme
- **Çay Ocağı Paneli**: Siparişleri yönetme ve durum güncelleme
- **Admin Paneli**: Kullanıcı, çay türü ve bardak boyutu yönetimi
- **Gerçek Zamanlı Güncellemeler**: WebSocket ile anlık bildirimler
- **Responsive Tasarım**: Mobil ve masaüstü uyumlu
- **TypeScript**: Tip güvenliği ve daha iyi geliştirici deneyimi

## 🛠️ Teknolojiler

- **Frontend**: React 18 + TypeScript
- **Styling**: Tailwind CSS
- **Routing**: React Router DOM
- **Build Tool**: Vite
- **State Management**: React Context API
- **Real-time**: WebSocket

## 📦 Kurulum

1. **Bağımlılıkları yükleyin:**
```bash
npm install
```

2. **Environment variables ayarlayın:**
```bash
# .env dosyası oluşturun
VITE_API_BASE_URL=http://localhost:5000
VITE_WS_BASE_URL=ws://localhost:5000
```

3. **Geliştirme sunucusunu başlatın:**
```bash
npm run dev
```

4. **Production build:**
```bash
npm run build
```

## 🔧 Yapılandırma

### Environment Variables

| Değişken | Açıklama | Varsayılan |
|-----------|----------|------------|
| `VITE_API_BASE_URL` | API sunucu adresi | `http://localhost:5000` |
| `VITE_WS_BASE_URL` | WebSocket sunucu adresi | `ws://localhost:5000` |

### Demo Kullanıcılar

| Kullanıcı Adı | Şifre | Rol |
|---------------|-------|-----|
| `admin` | `123456` | Admin |
| `musteri` | `123456` | Müşteri |
| `cayci` | `123456` | Çay Ocağı |
| `musteri2` | `123456` | Müşteri |
| `musteri3` | `123456` | Müşteri |

## 📁 Proje Yapısı

```
src/
├── components/          # React bileşenleri
│   ├── AdminDashboard.tsx
│   ├── LoginForm.tsx
│   ├── TeaHouseDashboard.tsx
│   └── UserDashboard.tsx
├── contexts/           # React Context'ler
│   └── AuthContext.tsx
├── lib/               # Yardımcı fonksiyonlar
│   ├── api.ts        # API istekleri
│   └── config.ts     # Yapılandırma
├── types/            # TypeScript tip tanımları
│   └── index.ts
├── App.tsx           # Ana uygulama bileşeni
└── main.tsx          # Uygulama giriş noktası
```

## 🔐 Güvenlik

- JWT token tabanlı kimlik doğrulama
- Role-based access control (RBAC)
- Güvenli localStorage kullanımı
- API endpoint koruması

## 🌐 API Endpoints

### Kimlik Doğrulama
- `POST /api/auth/login` - Kullanıcı girişi

### Admin
- `GET /api/admin/users` - Kullanıcı listesi
- `POST /api/admin/users` - Yeni kullanıcı
- `PUT /api/admin/users/:id` - Kullanıcı güncelleme
- `DELETE /api/admin/users/:id` - Kullanıcı silme

### Çay Türleri
- `GET /api/tea-types` - Çay türleri listesi
- `POST /api/admin/tea-types` - Yeni çay türü
- `PUT /api/admin/tea-types/:id` - Çay türü güncelleme
- `DELETE /api/admin/tea-types/:id` - Çay türü silme

### Siparişler
- `GET /api/orders/user/:id` - Kullanıcı siparişleri
- `GET /api/orders/tea-house/:id` - Çay ocağı siparişleri
- `POST /api/orders` - Yeni sipariş
- `PATCH /api/orders/:id/status` - Sipariş durumu güncelleme

## 🚨 Bilinen Sorunlar ve Çözümler

### TypeScript Hataları
- `AdminDashboard.tsx`'te form data tipleri düzeltildi
- `any` tip kullanımı minimize edildi
- Interface'ler daha spesifik hale getirildi

### API Uyumsuzluğu
- Hardcoded URL'ler config dosyasına taşındı
- Environment variables desteği eklendi
- Error handling iyileştirildi

### LocalStorage Tutarsızlığı
- Kullanıcıya özel key formatı standardize edildi
- Token yönetimi iyileştirildi
- AuthContext ile tutarlılık sağlandı

## 🧪 Test

```bash
# Lint kontrolü
npm run lint

# Type check
npm run type-check

# Build test
npm run build
```

## 📝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Commit yapın (`git commit -m 'Add amazing feature'`)
4. Push yapın (`git push origin feature/amazing-feature`)
5. Pull Request oluşturun

## 📄 Lisans

Bu proje MIT lisansı altında lisanslanmıştır.

## 🤝 Destek

Herhangi bir sorun yaşarsanız:
1. GitHub Issues'da sorun bildirin
2. Detaylı hata mesajı ve adımları ekleyin
3. Ekran görüntüleri ekleyin

## 🔮 Gelecek Planları

- [ ] PWA desteği
- [ ] Offline çalışma
- [ ] Push notifications
- [ ] Dark mode
- [ ] Çoklu dil desteği
- [ ] Unit testler
- [ ] E2E testler
- [ ] Performance optimizasyonu
