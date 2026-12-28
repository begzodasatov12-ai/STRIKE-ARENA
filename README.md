# STRIKE ARENA

Telegram Mini App uchun TPS arena prototipi. React + Vite + Three.js.

## Ishga tushirish

```bash
npm install
npm run dev
```

Realtime WebSocket prototipi uchun alohida terminalda `npm run server`.

## Hozirgi holat
- Three.js procedural 3D training arena
- Uchinchi shaxs kamera va WASD harakati
- Telegram WebApp SDK ready/expand integratsiyasi
- Demo xona yaratish va xona kodini nusxalash
- Minimal WebSocket relay server skeleti

Bu hali yakuniy multiplayer o‘yin emas. Server tomonidan tasdiqlanadigan harakat/hit, matchmaking, do‘st takliflari, WebRTC voice chat, realistik 3D modellar va optimizatsiya keyingi bosqichlarda qo‘shiladi. Bot tokenini frontendga joylamang; Telegram bot tokeni faqat server environment variable’da saqlanishi kerak.