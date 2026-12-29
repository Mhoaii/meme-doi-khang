// Optional Cloudflare Worker + Durable Object WebSocket relay.
// Giao thức khớp 100% với noi-cf.js và server.js (/ws/<roomName>?p=<peerId>).
// Chỉ cần deploy file này nếu bạn muốn bật "Tìm kèo online" toàn cầu
// hoặc xuyên 100% mạng 4G/NAT khó, sau đó dán URL wss://... vào config.js -> window.MDK_CONFIG.wsUrl.

const MAX_PEERS = 100;

export class RoomHub {
  constructor(state) {
    this.state = state;
    this.peers = new Map(); // peerId -> { ws, presence }
  }

  broadcast(obj, exceptId) {
    const msg = JSON.stringify(obj);
    for (const [id, peer] of this.peers.entries()) {
      if (id !== exceptId) {
        try { peer.ws.send(msg); } catch {}
      }
    }
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }
    const url = new URL(request.url);
    const rawPeer = url.searchParams.get('p') || '';
    const peerId = /^[a-z0-9]{1,32}$/.test(rawPeer) ? rawPeer : crypto.randomUUID().replace(/-/g, '').slice(0, 16);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    if (this.peers.size >= MAX_PEERS && !this.peers.has(peerId)) {
      server.send(JSON.stringify({ full: true }));
      server.close(1013, 'Room full');
      return new Response(null, { status: 101, webSocket: client });
    }

    const old = this.peers.get(peerId);
    if (old) {
      try { old.ws.close(1000, 'Replaced'); } catch {}
    }

    const peer = { ws: server, presence: {} };
    this.peers.set(peerId, peer);

    const all = [];
    for (const [id, p] of this.peers.entries()) {
      if (id !== peerId) all.push([id, p.presence]);
    }
    server.send(JSON.stringify({ all }));

    const cleanup = () => {
      if (this.peers.get(peerId)?.ws !== server) return;
      this.peers.delete(peerId);
      this.broadcast({ x: peerId }, peerId);
    };

    server.addEventListener('message', (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if ('s' in m && m.s && typeof m.s === 'object') {
        peer.presence = m.s;
        this.broadcast({ s: [peerId, peer.presence] }, peerId);
      } else if (Array.isArray(m.e) && m.e.length === 2) {
        this.broadcast({ e: [peerId, m.e[0], m.e[1]] }, peerId);
      }
    });

    server.addEventListener('close', cleanup);
    server.addEventListener('error', cleanup);

    return new Response(null, { status: 101, webSocket: client });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = /^\/ws\/([a-zA-Z0-9_-]{1,64})$/.exec(url.pathname);
    if (!match) {
      return new Response('Meme doi khang WebSocket relay OK', {
        status: 200,
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }
    const id = env.ROOMS.idFromName(match[1]);
    return env.ROOMS.get(id).fetch(request);
  },
};
