# STRIKE ARENA

Telegram Mini App uchun mustaqil, realistik ko‘rinishdagi third-person tactical shooter. Frontend: React + Three.js. Realtime server: Node.js + WebSocket.

## Hozirgi funksiyalar

- TPS kamera, 3D maydon, GLB askar va muhit modellari, HDRI/PBR yoritish.
- WASD/Shift/Space boshqaruvi, sichqoncha bilan kamera, mobil sensorli tugmalar.
- Mashq maydoni: qayta paydo bo‘ladigan nishonlar, o‘q-dori, qayta o‘qlash va hisob.
- Xona kodi, serverga ulanish, xonadagi o‘yinchilar ro‘yxati.
- WebSocket orqali o‘yinchi pozitsiyasi va aylanishini sinxronlash.
- Server tekshiradigan o‘q uzish, urish, jon kamayishi, eliminatsiya va qayta tirilish.
- Telegram Mini App ichida ochilish.

## Lokal ishga tushirish

```bash
npm install
npm run dev
```

Realtime serverni ikkinchi terminalda ishga tushiring:

```bash
npm run server
```

Frontend uchun `.env.local` fayl yarating:

```env
VITE_WS_URL=ws://localhost:3001
```

## Onlayn deploy

### 1. Realtime server — Render

1. GitHub'da ushbu STRIKE-ARENA repository'ni oching.
2. Render'da **New → Blueprint** tanlang va repository'ni ulang.
3. Render `render.yaml` faylidan `strike-arena-realtime` servisni yaratadi.
4. Deploy tugagach, Render bergan domenni oling. Masalan: `https://strike-arena-realtime.onrender.com`.
5. Health tekshiruvi: domen oxiriga `/health` qo‘shing. Javobda `"ok": true` bo‘lishi kerak.

Render URL'ni WebSocket manziliga aylantiring: `https://...onrender.com` → `wss://...onrender.com`.

### 2. Vercel frontend

Vercel → STRIKE ARENA project → Settings → Environment Variables:

- Name: `VITE_WS_URL`
- Value: Render bergan domenning `wss://` ko‘rinishi, masalan `wss://strike-arena-realtime.onrender.com`.

Production, Preview va Development uchun kerakli muhitlarni belgilang va **Redeploy** qiling.

### 3. Telegram Mini App

BotFather'da `@StrikeArena_uz_bot` uchun Mini App URL sifatida Vercel domenini kiriting: `https://strike-arena-rho.vercel.app/`. Bot menyusidan Web App ochilishini tekshiring.

## Muhim chegaralar

- Haqiqiy online lobby va pozitsiya/otish sinxronlash uchun Render realtime serveri hamda Vercel'dagi `VITE_WS_URL` majburiy.
- Server hozir xonaga kirish, harakat va sodda server-side hit tekshiruvini bajaradi. Bu hali professional anti-cheat, to‘liq fizik dvijok, matchmaking reytingi yoki 5v5 turnir serveri emas.
- WebRTC mikrofon chat tugmasi va peer-to-peer audio signal almashinuvi mavjud. STUN ishlatiladi; ayrim mobil/operator tarmoqlarida barqaror aloqa uchun alohida TURN xizmati kerak bo‘lishi mumkin. Brauzer mikrofonga ruxsat so‘raydi.
- Hozirgi sahna target-practice va kichik xonali jang prototipi; katta xaritalar, bot AI, qurol tanlash, animatsiyali arsenal va to‘liq audio keyingi ishlar.
- WebSocket serveri Vercel frontendidan alohida deploy qilinadi. Faqat Vercel deploy qilingani multiplayer server ham ishga tushdi degani emas.
- Bot tokeni, API kalitlari yoki maxfiy ma'lumotlarni frontend kodiga yozmang.
