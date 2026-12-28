import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import http from 'node:http';
import cors from 'cors';
import crypto from 'node:crypto';

const app = express();
app.use(cors({ origin: process.env.ALLOWED_ORIGIN?.split(',') || true }));
app.get('/health', (_req, res) => res.json({
  ok: true,
  service: 'strike-arena-realtime',
  rooms: rooms.size,
  players: [...rooms.values()].reduce((n, room) => n + room.players.size, 0)
}));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });
const rooms = new Map();
const MAX_PLAYERS = 10;
const ROOM_RE = /^[A-Z0-9]{4,8}$/;

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function snapshot(room) {
  return [...room.players.values()].map(({ id, name, position, rotation, team }) => ({
    id, name, position, rotation, team
  }));
}
function broadcast(room, data, except = null) {
  const payload = JSON.stringify(data);
  for (const peer of room.players.keys()) {
    if (peer !== except && peer.readyState === WebSocket.OPEN) peer.send(payload);
  }
}
function removePlayer(ws) {
  const roomCode = ws.roomCode;
  if (!roomCode) return;
  const room = rooms.get(roomCode);
  ws.roomCode = null;
  if (!room) return;
  const player = room.players.get(ws);
  room.players.delete(ws);
  if (player) broadcast(room, { type: 'player-left', playerId: player.id, players: snapshot(room) });
  if (room.players.size === 0) rooms.delete(roomCode);
}

wss.on('connection', (ws) => {
  ws.id = crypto.randomUUID();
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let data;
    try { data = JSON.parse(raw.toString()); } catch { return send(ws, { type: 'error', code: 'BAD_JSON' }); }
    if (!data || typeof data.type !== 'string') return;

    if (data.type === 'join') {
      const code = String(data.room || '').toUpperCase().trim();
      if (!ROOM_RE.test(code)) return send(ws, { type: 'error', code: 'INVALID_ROOM', message: 'Xona kodi noto‘g‘ri.' });
      if (ws.roomCode) removePlayer(ws);
      let room = rooms.get(code);
      if (!room) { room = { players: new Map(), createdAt: Date.now() }; rooms.set(code, room); }
      if (room.players.size >= MAX_PLAYERS) return send(ws, { type: 'error', code: 'ROOM_FULL', message: 'Xona to‘la.' });
      const player = {
        id: ws.id,
        name: String(data.name || 'Operative').slice(0, 20),
        team: room.players.size % 2 === 0 ? 'alpha' : 'bravo',
        position: { x: room.players.size % 2 ? 7 : -7, y: 0, z: 8 },
        rotation: 0
      };
      room.players.set(ws, player);
      ws.roomCode = code;
      send(ws, { type: 'joined', room: code, playerId: ws.id, players: snapshot(room), maxPlayers: MAX_PLAYERS });
      broadcast(room, { type: 'player-joined', player, players: snapshot(room) }, ws);
      return;
    }

    const code = ws.roomCode;
    const room = code && rooms.get(code);
    if (!room) return send(ws, { type: 'error', code: 'NOT_IN_ROOM', message: 'Avval jang xonasiga kiring.' });
    const player = room.players.get(ws);
    if (!player) return;

    if (data.type === 'state') {
      const p = data.position || {};
      const x = Number(p.x), y = Number(p.y), z = Number(p.z), rotation = Number(data.rotation);
      if (![x, y, z, rotation].every(Number.isFinite)) return;
      player.position = { x: Math.max(-28, Math.min(28, x)), y: Math.max(0, Math.min(5, y)), z: Math.max(-28, Math.min(28, z)) };
      player.rotation = rotation;
      broadcast(room, { type: 'player-state', playerId: player.id, position: player.position, rotation }, ws);
    } else if (data.type === 'shot') {
      broadcast(room, { type: 'player-shot', playerId: player.id, origin: data.origin, direction: data.direction }, ws);
    } else if (data.type === 'voice-signal') {
      const target = [...room.players.entries()].find(([, p]) => p.id === data.to);
      if (target) send(target[0], { type: 'voice-signal', from: player.id, signal: data.signal });
    } else if (data.type === 'leave') {
      removePlayer(ws);
      send(ws, { type: 'left' });
    }
  });

  ws.on('close', () => removePlayer(ws));
  ws.on('error', () => removePlayer(ws));
});

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);
wss.on('close', () => clearInterval(heartbeat));

const port = Number(process.env.PORT || 3001);
server.listen(port, '0.0.0.0', () => console.log('STRIKE ARENA realtime server listening on ' + port));
