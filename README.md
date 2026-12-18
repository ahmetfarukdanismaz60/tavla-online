# Tavla Online

Linki açan herkesin hesap açmadan oynayabildiği, davet kodlu tavla. Bilgisayara karşı, aynı ekranda 2 kişi ve online mod var.

## Bilgisayarında dene

Node.js 18 veya üstü gerekir.

```
npm install
npm start
```

Sonra tarayıcıda http://localhost:3000 adresini aç. Online oyunu denemek için iki sekme aç: birinde "Online > Oda kur", diğerinde çıkan kodu gir.

## İnternete yayınla (örnek: Render, ücretsiz)

1. Bu klasörü bir GitHub deposuna yükle.
2. render.com'da "New > Web Service" seç, depoyu bağla.
3. Ayarlar:
   - Build Command: `npm install`
   - Start Command: `npm start`
4. Yayınlanınca sana `https://...onrender.com` gibi bir adres verir. Bu adresi herkesle paylaşabilirsin.

Railway, Fly.io, Glitch gibi servislerde de aynı mantık: `npm install` ile kur, `npm start` ile çalıştır. Port için `PORT` ortam değişkeni otomatik okunur. HTTPS olan sitelerde WebSocket otomatik güvenli (wss) bağlanır.

## Nasıl oynanır

1. Oda kuran kişi "Online" düğmesine basar, "Oda kur" der ve 5 haneli kodu ya da davet linkini arkadaşına gönderir.
2. Arkadaşı linke tıklar ya da "Online" düğmesinden kodu girer.
3. Oyun kendiliğinden başlar. Oda kuran beyaz, katılan siyah oynar.

## Bilmen gerekenler

- Odalar sunucunun belleğinde tutulur. Sunucu yeniden başlarsa açık odalar kaybolur. 6 saat hareketsiz odalar silinir.
- Ücretsiz planlarda sunucu bir süre kullanılmayınca uyuyabilir, ilk açılış 30-60 saniye sürebilir.
- Rakibin hamlelerini sunucu doğrulamaz. Hamle kurallarını her tarayıcı kendi uygular, yani arkadaşlar arası oyun için uygundur, turnuva için değil.
- Oda kodunu bilen biri odaya katılabilir, bu yüzden kodu sadece oynayacağın kişiye gönder.

## Dosyalar

- `server.js`: web sunucusu ve oda eşleştirme (WebSocket)
- `public/index.html`: oyunun kendisi
- `package.json`: tek bağımlılık `ws`
