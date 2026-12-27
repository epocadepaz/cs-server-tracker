const express = require('express');
const cors = require('cors');
const path = require('path');
const dns = require('dns').promises;
const { GameDig } = require('gamedig');

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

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

async function queryServer(srv) {
  let resolvedIp = srv.ip;
  try {
    const { address } = await dns.lookup(srv.ip);
    resolvedIp = address;
  } catch {}

  const resolvedAddr = `${resolvedIp}:${srv.port}`;

  try {
    const state = await GameDig.query({
      type: 'csgo',
      host: srv.ip,
      port: srv.port,
      socketTimeout: 2500,
    });

    const isFpsMap = Boolean(srv.fps) || /fps/i.test(state.map);

    return {
      id: srv.id,
      network: srv.network,
      mode: srv.mode,
      name: state.name,
      map: state.map,
      players: state.players.length,
      maxPlayers: state.maxplayers,
      ping: state.ping,
      online: true,
      isEmpty: state.players.length === 0,
      isNonFps: !isFpsMap,
      connect: `connect ${resolvedAddr}`,
      steamUrl: `steam://connect/${resolvedAddr}`,
    };
  } catch (err) {
    return {
      id: srv.id,
      network: srv.network,
      mode: srv.mode,
      name: `${srv.network.toUpperCase()} (${srv.mode})`,
      map: 'Offline',
      players: 0,
      maxPlayers: 0,
      ping: 0,
      online: false,
      isEmpty: false,
      isNonFps: false,
      connect: `connect ${resolvedAddr}`,
      steamUrl: `steam://connect/${resolvedAddr}`,
    };
  }
}

app.get('/api/servers', async (req, res) => {
  const results = await Promise.all(SERVERS.map(queryServer));
  res.json(results);
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Tracker running on port ${PORT}`);
});