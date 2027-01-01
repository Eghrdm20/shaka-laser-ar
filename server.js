const http = require('http');
const path = require('path');
const express = require('express');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || ((process.env.K_SERVICE || process.env.RENDER) ? '0.0.0.0' : '127.0.0.1');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size, uptime: Math.round(process.uptime()) });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

/**
 * In-memory multiplayer room state.
 * Modes: 'ffa' (max 4 players) | 'teams' (max 6 players)
 */
const rooms = new Map();
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = ['طارق_AR', 'سلمى_برو', 'عمر_ليزر', 'لينا_نوفا', 'كريم_X', 'نور_شاكا'];
const BOT_CARDS = ['coral_wave', 'cyan_pulse', 'gold_crest', 'lime_striker'];

function generateRoomCode() {
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return 'SH' + Math.floor(100 + Math.random() * 899);
}

function generateId(prefix = 'p') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function safeSend(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room) {
  return {
    code: room.code,
    mode: room.mode,
    maxPlayers: room.mode === 'ffa' ? 4 : 6,
    durationSec: room.durationSec,
    status: room.status,
    hostId: room.hostId,
    timeLeftSec: room.status === 'active'
      ? Math.max(0, Math.ceil((room.endsAt - Date.now()) / 1000))
      : room.durationSec,
    teamScores: room.teamScores,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      team: p.team,
      tagCard: p.tagCard,
      beamColor: p.beamColor,
      isBot: Boolean(p.isBot),
      hp: p.hp,
      maxHp: p.maxHp,
      shield: p.shield,
      alive: p.alive,
      respawnAt: p.respawnAt,
      score: p.score,
      tags: p.tags,
      deaths: p.deaths,
      yaw: p.yaw,
      pitch: p.pitch
    }))
  };
}

function broadcastRoom(room, payload) {
  const raw = JSON.stringify(payload);
  for (const player of room.players.values()) {
    if (player.ws && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(raw);
    }
  }
}

function broadcastSnapshot(room) {
  broadcastRoom(room, { type: 'room_state', room: serializeRoom(room) });
}

function assignTeam(room) {
  if (room.mode !== 'teams') return 'solo';
  let coral = 0;
  let cyan = 0;
  for (const p of room.players.values()) {
    if (p.team === 'coral') coral++;
    else if (p.team === 'cyan') cyan++;
  }
  return coral <= cyan ? 'coral' : 'cyan';
}

function placeAngle(index, total) {
  const step = (Math.PI * 2) / Math.max(total, 1);
  return (index * step - Math.PI / 2) * (180 / Math.PI);
}

function startMatch(room) {
  room.status = 'active';
  room.startedAt = Date.now();
  room.endsAt = room.startedAt + room.durationSec * 1000;
  room.teamScores = { coral: 0, cyan: 0 };

  const list = Array.from(room.players.values());
  list.forEach((p, idx) => {
    p.hp = 100;
    p.maxHp = 100;
    p.shield = 50;
    p.alive = true;
    p.respawnAt = 0;
    p.score = 0;
    p.tags = 0;
    p.deaths = 0;
    p.lastShotAt = 0;
    p.yaw = placeAngle(idx, list.length);
    p.pitch = (idx % 2 === 0 ? 4 : -3);
  });

  if (room.tickTimer) clearInterval(room.tickTimer);
  room.tickTimer = setInterval(() => tickRoom(room), 350);

  broadcastRoom(room, { type: 'match_started', room: serializeRoom(room) });
}

function endMatch(room) {
  if (room.status === 'ended') return;
  room.status = 'ended';
  if (room.tickTimer) {
    clearInterval(room.tickTimer);
    room.tickTimer = null;
  }

  const ranking = Array.from(room.players.values())
    .map((p) => ({
      id: p.id,
      name: p.name,
      team: p.team,
      tagCard: p.tagCard,
      score: p.score,
      tags: p.tags,
      deaths: p.deaths,
      isBot: Boolean(p.isBot)
    }))
    .sort((a, b) => b.score - a.score || b.tags - a.tags);

  let winnerLabel = '';
  if (room.mode === 'teams') {
    if (room.teamScores.coral > room.teamScores.cyan) winnerLabel = 'فريق المرجان';
    else if (room.teamScores.cyan > room.teamScores.coral) winnerLabel = 'فريق المحيط';
    else winnerLabel = 'تعادل';
  } else {
    winnerLabel = ranking[0]?.name || '';
  }

  broadcastRoom(room, {
    type: 'match_ended',
    winnerLabel,
    teamScores: room.teamScores,
    ranking,
    room: serializeRoom(room)
  });
}

function applyDamage(room, attacker, victim, rawDamage, isCrit) {
  if (!attacker || !victim || !victim.alive || room.status !== 'active') return;
  if (attacker.id === victim.id) return;
  if (room.mode === 'teams' && attacker.team === victim.team) return;

  const damage = Math.max(8, Math.min(60, Math.round(rawDamage || 24)));
  let remaining = damage;

  if (victim.shield > 0) {
    const absorbed = Math.min(victim.shield, remaining);
    victim.shield -= absorbed;
    remaining -= absorbed;
  }
  if (remaining > 0) {
    victim.hp = Math.max(0, victim.hp - remaining);
  }
  victim.lastHitAt = Date.now();

  let eliminated = false;
  if (victim.hp <= 0) {
    eliminated = true;
    victim.alive = false;
    victim.deaths += 1;
    victim.respawnAt = Date.now() + 3000;
    attacker.tags += 1;
    attacker.score += 100 + (isCrit ? 25 : 0);
    if (room.mode === 'teams' && attacker.team !== 'solo') {
      room.teamScores[attacker.team] = (room.teamScores[attacker.team] || 0) + 1;
    }
  } else {
    attacker.score += isCrit ? 20 : 12;
  }

  broadcastRoom(room, {
    type: 'hit_event',
    attackerId: attacker.id,
    attackerName: attacker.name,
    victimId: victim.id,
    victimName: victim.name,
    damage,
    isCrit: Boolean(isCrit),
    eliminated,
    victimHp: victim.hp,
    victimShield: victim.shield,
    room: serializeRoom(room)
  });
}

function tickRoom(room) {
  const now = Date.now();
  if (room.status !== 'active') return;

  if (now >= room.endsAt) {
    endMatch(room);
    return;
  }

  // Respawns, shield regen, and AI bot movement/skirmishes
  for (const p of room.players.values()) {
    if (!p.alive && now >= p.respawnAt) {
      p.alive = true;
      p.hp = p.maxHp;
      p.shield = 50;
      p.yaw = ((Math.random() * 320) - 160);
      p.pitch = ((Math.random() * 20) - 10);
    } else if (p.alive && p.shield < 50 && now - (p.lastHitAt || 0) > 4000) {
      p.shield = Math.min(50, p.shield + 6);
    }

    if (p.isBot && p.alive) {
      p.yaw += (Math.sin(now / 1100 + p.seed) * 14) + ((Math.random() - 0.5) * 6);
      if (p.yaw > 180) p.yaw -= 360;
      if (p.yaw < -180) p.yaw += 360;
      p.pitch = Math.sin(now / 1500 + p.seed * 2) * 10;

      // Occasional bot shot at a random valid opponent
      if (now - (p.lastBotShotAt || 0) > 2600 + Math.random() * 2200) {
        p.lastBotShotAt = now;
        const enemies = Array.from(room.players.values()).filter(
          (other) => other.id !== p.id && other.alive && (room.mode !== 'teams' || other.team !== p.team)
        );
        if (enemies.length > 0 && Math.random() < 0.55) {
          const target = enemies[Math.floor(Math.random() * enemies.length)];
          applyDamage(room, p, target, 14 + Math.floor(Math.random() * 10), Math.random() < 0.18);
        }
      }
    }
  }

  broadcastSnapshot(room);
}

function removePlayerFromRoom(ws) {
  const roomCode = ws.roomCode;
  const playerId = ws.playerId;
  if (!roomCode || !playerId) return;

  const room = rooms.get(roomCode);
  if (!room) return;
  room.players.delete(playerId);

  const realPlayers = Array.from(room.players.values()).filter((p) => !p.isBot);
  if (realPlayers.length === 0) {
    if (room.tickTimer) clearInterval(room.tickTimer);
    rooms.delete(roomCode);
    return;
  }

  if (room.hostId === playerId) {
    room.hostId = realPlayers[0].id;
  }
  broadcastSnapshot(room);
}

wss.on('connection', (ws) => {
  ws.roomCode = null;
  ws.playerId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'create_room') {
      removePlayerFromRoom(ws);
      const code = generateRoomCode();
      const mode = msg.mode === 'teams' ? 'teams' : 'ffa';
      const durationSec = [90, 120, 180].includes(Number(msg.durationSec)) ? Number(msg.durationSec) : 120;
      const playerId = generateId('pl');
      const player = {
        id: playerId,
        name: String(msg.name || 'لاعب').trim().slice(0, 18) || 'لاعب',
        team: mode === 'teams' ? 'coral' : 'solo',
        tagCard: String(msg.tagCard || 'coral_wave'),
        beamColor: String(msg.beamColor || '#00d2df'),
        isBot: false,
        ws,
        hp: 100,
        maxHp: 100,
        shield: 50,
        alive: true,
        respawnAt: 0,
        score: 0,
        tags: 0,
        deaths: 0,
        yaw: 0,
        pitch: 0,
        lastHitAt: 0,
        lastShotAt: 0
      };

      const room = {
        code,
        mode,
        durationSec,
        status: 'lobby',
        hostId: playerId,
        teamScores: { coral: 0, cyan: 0 },
        players: new Map([[playerId, player]]),
        createdAt: Date.now(),
        startedAt: 0,
        endsAt: 0,
        tickTimer: null
      };

      rooms.set(code, room);
      ws.roomCode = code;
      ws.playerId = playerId;

      safeSend(ws, { type: 'joined_room', playerId, room: serializeRoom(room) });
      return;
    }

    if (msg.type === 'join_room') {
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        safeSend(ws, { type: 'error', message: 'لم يتم العثور على الغرفة بهذا الرمز.' });
        return;
      }
      const maxPlayers = room.mode === 'ffa' ? 4 : 6;
      if (room.players.size >= maxPlayers) {
        safeSend(ws, { type: 'error', message: 'الغرفة ممتلئة حالياً.' });
        return;
      }
      removePlayerFromRoom(ws);

      const playerId = generateId('pl');
      const player = {
        id: playerId,
        name: String(msg.name || 'لاعب').trim().slice(0, 18) || 'لاعب',
        team: assignTeam(room),
        tagCard: String(msg.tagCard || 'cyan_pulse'),
        beamColor: String(msg.beamColor || '#ff5a36'),
        isBot: false,
        ws,
        hp: 100,
        maxHp: 100,
        shield: 50,
        alive: true,
        respawnAt: 0,
        score: 0,
        tags: 0,
        deaths: 0,
        yaw: ((Math.random() * 240) - 120),
        pitch: 0,
        lastHitAt: 0,
        lastShotAt: 0
      };
      room.players.set(playerId, player);
      ws.roomCode = code;
      ws.playerId = playerId;

      safeSend(ws, { type: 'joined_room', playerId, room: serializeRoom(room) });
      broadcastSnapshot(room);
      return;
    }

    const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
    if (!room) return;
    const player = room.players.get(ws.playerId);
    if (!player) return;

    if (msg.type === 'switch_team' && room.mode === 'teams' && room.status === 'lobby') {
      const targetTeam = player.team === 'coral' ? 'cyan' : 'coral';
      let count = 0;
      for (const p of room.players.values()) {
        if (p.team === targetTeam) count++;
      }
      if (count < 3) {
        player.team = targetTeam;
        broadcastSnapshot(room);
      }
      return;
    }

    if (msg.type === 'add_bot' && room.hostId === player.id && room.status === 'lobby') {
      const maxPlayers = room.mode === 'ffa' ? 4 : 6;
      if (room.players.size >= maxPlayers) return;
      const botIndex = room.players.size;
      const botId = generateId('bot');
      const bot = {
        id: botId,
        name: BOT_NAMES[botIndex % BOT_NAMES.length],
        team: assignTeam(room),
        tagCard: BOT_CARDS[botIndex % BOT_CARDS.length],
        beamColor: botIndex % 2 === 0 ? '#ff5a36' : '#00d2df',
        isBot: true,
        ws: null,
        seed: Math.random() * 10,
        hp: 100,
        maxHp: 100,
        shield: 50,
        alive: true,
        respawnAt: 0,
        score: 0,
        tags: 0,
        deaths: 0,
        yaw: placeAngle(botIndex, maxPlayers),
        pitch: 0,
        lastHitAt: 0,
        lastBotShotAt: Date.now()
      };
      room.players.set(botId, bot);
      broadcastSnapshot(room);
      return;
    }

    if (msg.type === 'remove_bots' && room.hostId === player.id && room.status === 'lobby') {
      for (const [id, p] of room.players.entries()) {
        if (p.isBot) room.players.delete(id);
      }
      broadcastSnapshot(room);
      return;
    }

    if (msg.type === 'start_match' && room.hostId === player.id) {
      if (room.players.size < 2) {
        safeSend(ws, { type: 'error', message: 'أضف لاعباً آخر أو أضف روبوتات تدريب لبدء المباراة.' });
        return;
      }
      startMatch(room);
      return;
    }

    if (msg.type === 'return_lobby' && room.hostId === player.id) {
      if (room.tickTimer) {
        clearInterval(room.tickTimer);
        room.tickTimer = null;
      }
      room.status = 'lobby';
      broadcastSnapshot(room);
      return;
    }

    if (msg.type === 'orientation') {
      if (Number.isFinite(msg.yaw)) player.yaw = Number(msg.yaw);
      if (Number.isFinite(msg.pitch)) player.pitch = Number(msg.pitch);
      return;
    }

    if (msg.type === 'tag_hit' && room.status === 'active') {
      const now = Date.now();
      if (now - (player.lastShotAt || 0) < 90) return;
      player.lastShotAt = now;
      const victim = room.players.get(String(msg.targetId || ''));
      if (!victim) return;
      applyDamage(room, player, victim, Number(msg.damage) || 26, Boolean(msg.isCrit));
      return;
    }

    if (msg.type === 'leave_room') {
      removePlayerFromRoom(ws);
      ws.roomCode = null;
      ws.playerId = null;
      return;
    }
  });

  ws.on('close', () => {
    removePlayerFromRoom(ws);
  });
});

// Cleanup stale idle rooms every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.createdAt > 1000 * 60 * 60 * 2 && room.status !== 'active') {
      if (room.tickTimer) clearInterval(room.tickTimer);
      rooms.delete(code);
    }
  }
}, 1000 * 60 * 5);

server.listen(PORT, HOST, () => {
  console.log(`Shaka Laser AR server running at http://localhost:${PORT}`);
});
