'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = path.resolve(__dirname, '..');
const MAX_PEERS_PER_ROOM = 100;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

// roomName -> Map<peerId, { socket, presence }>
const rooms = new Map();

function wsFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendJson(socket, obj) {
  if (!socket.destroyed && socket.writable) {
    try {
      socket.write(wsFrame(JSON.stringify(obj)));
    } catch {
      // Ignore write errors on closing sockets
    }
  }
}

function broadcast(room, obj, exceptId) {
  const msg = wsFrame(JSON.stringify(obj));
  for (const [id, peer] of room.entries()) {
    if (id !== exceptId && !peer.socket.destroyed && peer.socket.writable) {
      try {
        peer.socket.write(msg);
      } catch {
        // Ignore
      }
    }
  }
}

function parseFrames(buffer, onMessage, onClose, onPing) {
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const byte0 = buffer[offset];
    const byte1 = buffer[offset + 1];
    const opcode = byte0 & 0x0f;
    const masked = (byte1 & 0x80) !== 0;
    let len = byte1 & 0x7f;
    let headerLen = 2;

    if (len === 126) {
      if (offset + 4 > buffer.length) break;
      len = buffer.readUInt16BE(offset + 2);
      headerLen = 4;
    } else if (len === 127) {
      if (offset + 10 > buffer.length) break;
      const big = buffer.readBigUInt64BE(offset + 2);
      if (big > 1024n * 1024n) {
        onClose();
        return Buffer.alloc(0);
      }
      len = Number(big);
      headerLen = 10;
    }

    const maskLen = masked ? 4 : 0;
    const totalLen = headerLen + maskLen + len;
    if (offset + totalLen > buffer.length) break;

    const payloadStart = offset + headerLen + maskLen;
    const payload = Buffer.from(buffer.subarray(payloadStart, offset + totalLen));
    if (masked) {
      const mask = buffer.subarray(offset + headerLen, offset + headerLen + 4);
      for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
    }

    offset += totalLen;

    if (opcode === 0x8) {
      onClose();
      return Buffer.alloc(0);
    }
    if (opcode === 0x9) {
      onPing(payload);
    } else if (opcode === 0x1) {
      onMessage(payload.toString('utf8'));
    }
  }
  return buffer.subarray(offset);
}

function sendPong(socket, payload) {
  if (socket.destroyed || !socket.writable) return;
  const header = Buffer.alloc(2);
  header[0] = 0x8a;
  header[1] = payload.length & 0x7f;
  socket.write(Buffer.concat([header, payload.subarray(0, 125)]));
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  let reqPath = decodeURIComponent(urlObj.pathname);
  if (reqPath === '/') reqPath = '/index.html';

  const resolved = path.resolve(ROOT, '.' + reqPath);
  const rel = path.relative(ROOT, resolved);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.startsWith('docs') || rel.startsWith('local') || rel.startsWith('relay')) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': ext === '.webp' || ext === '.woff2' ? 'public, max-age=3600' : 'no-cache',
    });
    fs.createReadStream(resolved).pipe(res);
  });
});

// Minimal WebSocket relay matching noi-cf.js protocol (/ws/<roomName>?p=<peerId>)
server.on('upgrade', (req, socket) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const match = /^\/ws\/([a-zA-Z0-9_-]{1,64})$/.exec(urlObj.pathname);
  const wsKey = req.headers['sec-websocket-key'];
  if (!match || !wsKey) {
    socket.destroy();
    return;
  }

  const accept = crypto
    .createHash('sha1')
    .update(wsKey + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  socket.write(
    [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '\r\n',
    ].join('\r\n')
  );

  const roomName = match[1];
  const rawPeer = urlObj.searchParams.get('p') || '';
  const peerId = /^[a-z0-9]{1,32}$/.test(rawPeer) ? rawPeer : crypto.randomBytes(8).toString('hex');

  let room = rooms.get(roomName);
  if (!room) {
    room = new Map();
    rooms.set(roomName, room);
  }

  if (room.size >= MAX_PEERS_PER_ROOM && !room.has(peerId)) {
    sendJson(socket, { full: true });
    socket.end();
    return;
  }

  const peer = { socket, presence: {} };
  room.set(peerId, peer);

  const all = [];
  for (const [id, p] of room.entries()) {
    if (id !== peerId) all.push([id, p.presence]);
  }
  sendJson(socket, { all });

  let buf = Buffer.alloc(0);
  const cleanup = () => {
    const r = rooms.get(roomName);
    if (!r || r.get(peerId)?.socket !== socket) return;
    r.delete(peerId);
    broadcast(r, { x: peerId }, peerId);
    if (r.size === 0) rooms.delete(roomName);
  };

  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    buf = parseFrames(
      buf,
      (text) => {
        let msg;
        try {
          msg = JSON.parse(text);
        } catch {
          return;
        }
        if (msg && typeof msg === 'object') {
          if ('s' in msg && msg.s && typeof msg.s === 'object') {
            peer.presence = msg.s;
            broadcast(room, { s: [peerId, peer.presence] }, peerId);
          } else if (Array.isArray(msg.e) && msg.e.length === 2) {
            broadcast(room, { e: [peerId, msg.e[0], msg.e[1]] }, peerId);
          }
        }
      },
      () => {
        cleanup();
        socket.end();
      },
      (payload) => sendPong(socket, payload)
    );
  });

  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

server.listen(PORT, HOST, () => {
  console.log(`Meme doi khang local server running at http://${HOST}:${PORT}`);
});
