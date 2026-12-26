let allServers = [];
let selectedNetwork = 'all';
let selectedMode = 'all';

async function fetchServers() {
  const btn = document.getElementById('refreshBtn');
  btn.textContent = 'Refreshing...';
  btn.disabled = true;

  try {
    const res = await fetch('/api/servers');
    allServers = await res.json();
    render();
    document.getElementById('updatedText').textContent =
      'Last updated: ' + new Date().toLocaleTimeString();
  } catch (err) {
    document.getElementById('serverBody').innerHTML =
      '<tr><td colspan="7" class="empty-state">Failed to reach /api/servers. Is server.js running?</td></tr>';
  } finally {
    btn.textContent = 'Refresh';
    btn.disabled = false;
  }
}

function render() {
  const emptyOnly = document.getElementById('emptyOnly').checked;
  const nonFpsOnly = document.getElementById('nonFpsOnly').checked;
  const hideOffline = document.getElementById('hideOffline').checked;
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  const minVal = document.getElementById('minPlayers').value;
  const maxVal = document.getElementById('maxPlayers').value;
  const minPlayers = minVal === '' ? null : Number(minVal);
  const maxPlayers = maxVal === '' ? null : Number(maxVal);
  const sortMode = document.getElementById('sortSelect').value;

  const filtered = allServers.filter(s => {
    if (selectedNetwork !== 'all' && s.network !== selectedNetwork) return false;
    if (selectedMode !== 'all' && s.mode !== selectedMode) return false;
    if (emptyOnly && !s.isEmpty) return false;
    if (nonFpsOnly && !s.isNonFps) return false;
    if (hideOffline && !s.online) return false;
    if (minPlayers !== null && (!s.online || s.players < minPlayers)) return false;
    if (maxPlayers !== null && (!s.online || s.players > maxPlayers)) return false;

    if (query) {
      const name = (s.name || '').toLowerCase();
      const map = (s.map || '').toLowerCase();
      if (!name.includes(query) && !map.includes(query)) return false;
    }

    return true;
  });

  // Sort results (keep offline servers at the bottom when sorting by players or ping)
  filtered.sort((a, b) => {
    if (sortMode === 'players-desc') {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return b.players - a.players;
    }
    if (sortMode === 'players-asc') {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return a.players - b.players;
    }
    if (sortMode === 'ping-asc') {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return a.ping - b.ping;
    }
    if (sortMode === 'name-asc') {
      return (a.name || '').localeCompare(b.name || '');
    }
    return 0;
  });

  const tbody = document.getElementById('serverBody');
  document.getElementById('countText').textContent =
    `${filtered.length} server${filtered.length === 1 ? '' : 's'} shown`;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No servers match your filters.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td>
        <span class="dot ${s.online ? 'online' : 'offline'}"></span>
        ${escapeHtml(s.name || `${s.network} (${s.mode})`)}
      </td>
      <td><span class="badge ${s.network}">${s.network}</span></td>
      <td><span class="badge mode">${s.mode}</span></td>
      <td>${escapeHtml(s.map)}</td>
      <td>${s.online ? `${s.players}/${s.maxPlayers}` : '—'}</td>
      <td>${s.online ? `${s.ping} ms` : '—'}</td>
      <td>
        <div class="actions">
          <button class="btn-sm" onclick="copyConnect('${escapeHtml(s.connect)}', this)">Copy IP</button>
          <a class="btn-sm join" href="${escapeHtml(s.steamUrl)}">Join</a>
        </div>
      </td>
    </tr>
  `).join('');
}

function copyConnect(cmd, btn) {
  navigator.clipboard.writeText(cmd).then(() => {
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = orig, 1200);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

document.querySelectorAll('#networkFilters .chip').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#networkFilters .chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedNetwork = btn.dataset.val;
    render();
  });
});

document.querySelectorAll('#modeFilters .chip').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#modeFilters .chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedMode = btn.dataset.val;
    render();
  });
});

// Wire up controls
document.getElementById('emptyOnly').addEventListener('change', render);
document.getElementById('nonFpsOnly').addEventListener('change', render);
document.getElementById('hideOffline').addEventListener('change', render);
document.getElementById('searchInput').addEventListener('input', render);
document.getElementById('minPlayers').addEventListener('input', render);
document.getElementById('maxPlayers').addEventListener('input', render);
document.getElementById('sortSelect').addEventListener('change', render);

fetchServers();
setInterval(fetchServers, 30000);