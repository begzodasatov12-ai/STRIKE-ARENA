# STRIKE ARENA

Telegram Mini App uchun mustaqil third-person shooter (TPS) prototipi. React + Vite + Three.js.

## Ishga tushirish

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

WebSocket relay skeleti alohida servis sifatida:

```bash
npm run server
```

Server uchun `PORT` environment variable ishlatiladi. Vercel frontend deploymenti bu Node/WebSocket serverini avtomatik ishga tushirmaydi; realtime server alohida WebSocket qo‘llaydigan hostingga deploy qilinishi kerak.

## Hozir ishlaydigan prototip funksiyalari

- Telegram WebApp SDK: ready, expand, Telegram ranglarini moslash.
- Third-person kamera va 3D maydon.
- Klaviaturada WASD / arrow harakati, Shift yugurish, Space sakrash.
- Sichqoncha bilan kamerani aylantirish va nishonga olish.
- 6 ta qayta paydo bo‘ladigan mashq nishoni, hit hisoblagichi va score.
- O‘q-dori hisoblagichi, R bilan qayta o‘qlash, o‘q uzish izi.
- Mobil ekranda yo‘nalish tugmalari, FIRE, JUMP va RELOAD.
- GLB askar, ombor, konteynerlar, HDRI yoritish va PBR teksturalar.
- Demo xona kodi, nusxalash va Telegram orqali taklif ulashish UI.
- GitHub Actions orqali assetlarni yuklash va production build tekshiruvi.

## Hali ulanmagan (production multiplayer uchun)

- Xona kodi serverda saqlanishi va matchmaking.
- Server-authoritative player sync, hit validation, latency compensation.
- Haqiqiy 1v1 / 2v2 / 5v5 tarmoq jangi.
- WebRTC voice chat va TURN/STUN konfiguratsiyasi.
- Qurol modeli, reload/fire animatsiyalari, to‘liq audio, collision/navmesh, bot AI.
- Qurilmalarda FPS profiling va yakuniy optimizatsiya.

Bu loyiha hozir o‘ynaladigan target-practice prototipi; tayyor multiplayer shooter deb hisoblanmaydi. Bot tokeni yoki boshqa maxfiy kalitlarni frontendga joylamang.