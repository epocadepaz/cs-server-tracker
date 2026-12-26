const express = require('express');
const cors = require('cors');
const path = require('path');
const { GameDig } = require('gamedig');

const app = express();
app.use(cors());

// Serve your index.html and any static files directly
app.use(express.static(path.join(__dirname, 'public')));

// Replace these with the actual IP:Port list for Savage & FireGames
const SERVERS = [
  // Arena & Retake
  { id: 'savage-arena-1', network: 'savage', mode: 'Arena', ip: 'ip.savagepro.com.br', port: 27002, fps: false },
  { id: 'savage-retake-1', network: 'savage', mode: 'Retake', ip: 'ip.savagepro.com.br', port: 27012, fps: false },

  // MIX 5v5
  { id: 'savage-mix-1', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27021, fps: false },
  { id: 'savage-mix-2', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27022, fps: false },
  { id: 'savage-mix-3', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27023, fps: false },
  { id: 'savage-mix-4', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27024, fps: true },
  { id: 'savage-mix-5', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27003, fps: false },
  { id: 'savage-mix-6', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27026, fps: false },
  { id: 'savage-mix-7', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27027, fps: false }, // Nostalgia / old maps
  { id: 'savage-mix-8', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27029, fps: true },
  { id: 'savage-mix-9', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27028, fps: true },
  { id: 'savage-mix-10', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27016, fps: true },
  { id: 'savage-mix-11', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27030, fps: false },
  { id: 'savage-mix-12', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27014, fps: true },
  { id: 'savage-mix-13', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27031, fps: false },
  { id: 'savage-mix-14', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27032, fps: true },
  { id: 'savage-mix-15', network: 'savage', mode: '5v5', ip: 'ip.savagepro.com.br', port: 27033, fps: false }
];

let cache = { timestamp: 0, data: [] };
const CACHE_TTL = 15000; // 15 seconds

async function queryServer(srv) {
  try {
    const state = await GameDig.query({
      type: 'csgo',
      host: srv.ip,
      port: srv.port,
      attemptTimeout: 2000
    });

    const isFpsMap = Boolean(srv.fps) || /fps/i.test(state.map);

    return {
      ...srv,
      online: true,
      name: state.name,
      map: state.map,
      players: state.numplayers,
      maxPlayers: state.maxplayers,
      ping: state.ping,
      isEmpty: state.numplayers === 0,
      isNonFps: !isFpsMap,
      connect: `connect ${srv.ip}:${srv.port}`,
      steamUrl: `steam://connect/${srv.ip}:${srv.port}`
    };
  } catch {
    return {
      ...srv,
      online: false,
      name: `${srv.network.toUpperCase()} (${srv.mode})`,
      map: 'Offline',
      players: 0,
      maxPlayers: 0,
      ping: 0,
      isEmpty: false,
      isNonFps: false,
      connect: `connect ${srv.ip}:${srv.port}`,
      steamUrl: `steam://connect/${srv.ip}:${srv.port}`
    };
  }
}

// Lightweight route for UptimeRobot to keep Render awake without spamming game servers
app.get('/health', (req, res) => {
  res.status(200).send('ok');
});

app.get('/api/servers', async (req, res) => {
  const now = Date.now();
  if (now - cache.timestamp > CACHE_TTL) {
    const results = await Promise.all(SERVERS.map(queryServer));
    cache = { timestamp: now, data: results };
  }
  res.json(cache.data);
});

// Fallback to index.html for the root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Render injects the PORT environment variable automatically
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Tracker running on port ${PORT}`));
