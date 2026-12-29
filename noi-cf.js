// Adapter phòng chơi hỗ trợ 2 chế độ (cùng API window.claude.use('room')):
// 1. WebSocket relay (local server.js hoặc Cloudflare Worker cấu hình qua window.MDK_CONFIG.wsUrl)
// 2. WebRTC P2P qua PeerJS (mặc định khi deploy tĩnh lên Vercel — 2 người kết nối thẳng bằng mã phòng #phong-XXXXX)
(() => {
  const cfg = window.MDK_CONFIG || {};
  const ME = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const wsBase = String(cfg.wsUrl || '').replace(/\/+$/, '');
  const useP2p = !!cfg.forceP2p || (!wsBase && !isLocal);

  /* ---------- Chế độ 1: WebSocket relay ---------- */
  function mkWs(name) {
    const rooms = new Map();
    let ws, open = false, dead = false, mine = {}, dirty = false, snap = null, wait = 0, lui = 1500, full = false;
    const others = new Map(), subs = {}, pf = new Set(), cf = new Set();
    const tell = () => {
      snap = null;
      if (wait) return;
      wait = 1;
      setTimeout(() => {
        wait = 0;
        const peers = api.peers();
        pf.forEach(f => { try { f({ peers, joined: [], left: [], updated: [] }); } catch {} });
      }, 0);
    };
    const flush = () => { dirty = false; if (open && ws?.readyState === 1) ws.send(JSON.stringify({ s: mine })); };
    const con = v => { open = v; cf.forEach(f => { try { f(v); } catch {} }); };
    const wsUrlFor = n => {
      if (wsBase) return `${wsBase}/ws/${n}?p=${ME}`;
      return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${n}?p=${ME}`;
    };
    function connect() {
      if (dead) return;
      try {
        ws = new WebSocket(wsUrlFor(name));
      } catch {
        setTimeout(connect, lui);
        return;
      }
      ws.onopen = () => { con(true); flush(); tell(); };
      ws.onmessage = ev => {
        let m;
        try { m = JSON.parse(ev.data); } catch { return; }
        if (m.e) return (subs[m.e[1]] || []).forEach(f => { try { f({ topic: m.e[1], data: m.e[2], peer: m.e[0], by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false }); } catch {} });
        if (m.full) { full = true; lui = 300000; return tell(); }
        if (m.all) { full = false; lui = 1500; others.clear(); for (const [p, s] of m.all) others.set(p, s || {}); }
        else if (m.s) others.set(m.s[0], m.s[1] || {});
        else if (m.x) others.delete(m.x);
        tell();
      };
      ws.onclose = () => {
        if (open) con(false);
        others.clear();
        tell();
        if (!dead) {
          setTimeout(connect, lui * (.8 + Math.random() * .4));
          if (!full) lui = Math.min(60000, lui * 2);
        }
      };
    }
    const api = {
      name,
      mode: 'ws',
      connected: () => open,
      get full() { return full; },
      peers() {
        return snap ||= [
          { peer: ME, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: mine },
          ...[...others].map(([peer, presence]) => ({ peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence })),
        ];
      },
      async presence(patch) {
        mine = { ...mine };
        for (const k in patch) if (patch[k] == null) delete mine[k]; else mine[k] = patch[k];
        snap = null;
        if (!dirty) { dirty = true; queueMicrotask(flush); }
      },
      async emit(t, d) { if (open && ws?.readyState === 1) ws.send(JSON.stringify({ e: [t, d] })); },
      on(t, f) { (subs[t] ||= []).push(f); return () => { subs[t] = subs[t].filter(g => g !== f); }; },
      onPeers(f) { pf.add(f); tell(); return () => pf.delete(f); },
      onConnection(f) { cf.add(f); queueMicrotask(() => f(open)); return () => cf.delete(f); },
      async join(n) { let r = rooms.get(n); if (!r) rooms.set(n, r = mkWs(n)); return r; },
      async leave() { dead = true; rooms.delete(name); pf.clear(); cf.clear(); try { ws?.close(1000); } catch {} },
    };
    connect();
    return api;
  }

  /* ---------- Chế độ 2: WebRTC P2P qua PeerJS (chạy tĩnh trên Vercel) ---------- */
  function mkP2p(name) {
    const prefix = cfg.roomPrefix || 'mdk-pk-v1-';
    const iceServers = cfg.iceServers || [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ];
    let peer = null, conn = null, activeRoom = '', role = '', open = false, full = false, errMsg = '';
    let status = 'ready', gen = 0, mine = {}, dirty = false, snap = null, wait = 0, retryN = 0, retryTimer = null, iceTimer = null, iceWatch = null;
    const others = new Map(), subs = {}, pf = new Set(), cf = new Set();

    const clearTimers = () => {
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
      if (iceTimer) { clearTimeout(iceTimer); iceTimer = null; }
      if (iceWatch) { clearInterval(iceWatch); iceWatch = null; }
    };
    const tell = () => {
      snap = null;
      if (wait) return;
      wait = 1;
      setTimeout(() => {
        wait = 0;
        const peers = api.peers();
        pf.forEach(f => { try { f({ peers, joined: [], left: [], updated: [] }); } catch {} });
      }, 0);
    };
    const con = v => {
      if (open === v) return;
      open = v;
      cf.forEach(f => { try { f(v); } catch {} });
    };
    const setStatus = (s, err = '') => { status = s; errMsg = err; tell(); };
    const sendObj = obj => {
      if (conn && conn.open) {
        try { conn.send(obj); } catch {}
      }
    };
    const flush = () => {
      dirty = false;
      if (conn && conn.open) sendObj({ s: mine });
    };

    function teardownRoom() {
      gen++;
      clearTimers();
      activeRoom = '';
      role = '';
      full = false;
      retryN = 0;
      others.clear();
      if (conn) {
        try { conn.close(); } catch {}
        conn = null;
      }
      if (peer) {
        try { peer.removeAllListeners?.(); peer.destroy(); } catch {}
        peer = null;
      }
      con(false);
      setStatus('ready', '');
    }

    function watchIce(c, myGen) {
      if (iceWatch) { clearInterval(iceWatch); iceWatch = null; }
      if (iceTimer) { clearTimeout(iceTimer); iceTimer = null; }
      let hooked = false;
      const hook = () => {
        if (myGen !== gen || conn !== c) return true;
        const pc = c.peerConnection;
        if (!pc) return false;
        if (hooked) return true;
        hooked = true;
        const onIce = () => {
          if (myGen !== gen || conn !== c) return;
          const st = pc.iceConnectionState;
          if (st === 'checking') {
            if (!c.open) setStatus('connecting', '');
          } else if (st === 'failed') {
            if (iceTimer) { clearTimeout(iceTimer); iceTimer = null; }
            setStatus('error', 'Mạng chặn kết nối P2P trực tiếp (NAT/4G). Thử đổi sang Wi-Fi khác hoặc gắn relay WebSocket.');
          } else if (st === 'connected' || st === 'completed') {
            if (iceTimer) { clearTimeout(iceTimer); iceTimer = null; }
          }
        };
        pc.addEventListener('iceconnectionstatechange', onIce);
        onIce();
        return true;
      };
      if (!hook()) {
        let tries = 0;
        iceWatch = setInterval(() => {
          if (hook() || ++tries > 40) { clearInterval(iceWatch); iceWatch = null; }
        }, 100);
      }
      // Nếu quá 14 giây vẫn chưa mở DataChannel (thường do symmetric NAT / 4G chặn STUN)
      iceTimer = setTimeout(() => {
        iceTimer = null;
        if (myGen !== gen || conn !== c || c.open) return;
        setStatus('error', 'Không bắt tay được WebRTC (thường do 4G/NAT chặt chặn P2P). Thử đổi Wi-Fi hoặc dùng relay WebSocket.');
      }, 14000);
    }

    function bindConn(c, myGen) {
      // Chỉ chặn người thứ 3 nếu kênh cũ đang THỰC SỰ mở với người khác.
      // Nếu kênh cũ bị treo/chưa mở (ví dụ bạn bè bấm lại link hoặc mở trong Zalo/Messenger) thì thay thế bằng kênh mới.
      if (conn && conn !== c) {
        const samePeer = c.metadata?.peerId && conn.metadata?.peerId === c.metadata.peerId;
        if (conn.open && !samePeer) {
          try { c.send({ full: true }); } catch {}
          setTimeout(() => { try { c.close(); } catch {} }, 80);
          return;
        }
        try { conn.close(); } catch {}
        others.clear();
        con(false);
      }
      conn = c;
      let remoteId = c.metadata?.peerId || c.peer;
      setStatus('connecting', '');
      watchIce(c, myGen);

      const onReady = () => {
        if (myGen !== gen || conn !== c) return;
        if (iceTimer) { clearTimeout(iceTimer); iceTimer = null; }
        if (iceWatch) { clearInterval(iceWatch); iceWatch = null; }
        retryN = 0;
        con(true);
        setStatus('connected', '');
        sendObj({ id: ME, s: mine });
      };

      c.on('open', onReady);
      c.on('data', m => {
        if (myGen !== gen || !m || typeof m !== 'object') return;
        if (m.full) {
          full = true;
          if (iceTimer) { clearTimeout(iceTimer); iceTimer = null; }
          setStatus('full', 'Phòng này đã đủ 2 người.');
          return;
        }
        if (m.id && typeof m.id === 'string') {
          if (remoteId !== m.id) others.delete(remoteId);
          remoteId = m.id;
        }
        if ('s' in m && m.s && typeof m.s === 'object') {
          others.set(remoteId, m.s);
          tell();
        }
        if (Array.isArray(m.e)) {
          const [topic, data] = m.e;
          (subs[topic] || []).forEach(f => {
            try { f({ topic, data, peer: remoteId, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false }); } catch {}
          });
        }
      });
      const onDrop = () => {
        if (myGen !== gen || conn !== c) return;
        if (iceTimer) { clearTimeout(iceTimer); iceTimer = null; }
        if (iceWatch) { clearInterval(iceWatch); iceWatch = null; }
        conn = null;
        others.delete(remoteId);
        con(false);
        setStatus(role === 'host' ? 'waiting' : 'closed', '');
      };
      c.on('close', onDrop);
      c.on('error', onDrop);
      if (c.open) onReady();
    }

    function connectGuest(p, code, myGen) {
      if (myGen !== gen || !p || p.destroyed) return;
      setStatus('joining', '');
      const c = p.connect(prefix + code, {
        reliable: true,
        serialization: 'json',
        metadata: { peerId: ME },
      });
      bindConn(c, myGen);
    }

    function enterAsGuest(code, myGen) {
      if (myGen !== gen) return;
      role = 'guest';
      retryN = 0;
      setStatus('joining', '');
      const p = new window.Peer({ config: { iceServers, iceCandidatePoolSize: 2 }, debug: 0 });
      peer = p;
      p.on('open', () => {
        if (myGen !== gen) return;
        connectGuest(p, code, myGen);
      });
      p.on('error', err => {
        if (myGen !== gen) return;
        if (err?.type === 'peer-unavailable') {
          if (retryN < 3) {
            retryN++;
            setStatus('joining', `Chưa thấy chủ phòng, đang thử lại (${retryN}/3)…`);
            if (retryTimer) clearTimeout(retryTimer);
            retryTimer = setTimeout(() => {
              retryTimer = null;
              if (myGen === gen && (!conn || !conn.open)) connectGuest(p, code, myGen);
            }, 2500);
          } else {
            setStatus('error', 'Không tìm thấy phòng (chủ phòng đã thoát hoặc sai mã).');
          }
        } else {
          setStatus('error', 'Không nối được P2P (' + (err?.type || 'lỗi mạng') + ').');
        }
      });
      p.on('disconnected', () => {
        if (myGen !== gen) return;
        try { p.reconnect(); } catch {}
      });
    }

    function enterRoom(code) {
      if (!window.Peer) {
        setStatus('error', 'Thiếu thư viện PeerJS để kết nối P2P.');
        return;
      }
      teardownRoom();
      const myGen = ++gen;
      activeRoom = code;
      role = 'host';
      setStatus('creating', '');

      const p = new window.Peer(prefix + code, { config: { iceServers, iceCandidatePoolSize: 2 }, debug: 0 });
      peer = p;
      p.on('open', () => {
        if (myGen !== gen) return;
        setStatus('waiting', '');
      });
      p.on('connection', c => {
        if (myGen !== gen) return;
        bindConn(c, myGen);
      });
      p.on('error', err => {
        if (myGen !== gen) return;
        if (err?.type === 'unavailable-id') {
          try { p.removeAllListeners?.(); p.destroy(); } catch {}
          peer = null;
          setTimeout(() => {
            if (myGen === gen) enterAsGuest(code, myGen);
          }, 150);
        } else {
          setStatus('error', 'Lỗi tín hiệu P2P (' + (err?.type || 'lỗi mạng') + ').');
        }
      });
      p.on('disconnected', () => {
        if (myGen !== gen) return;
        try { p.reconnect(); } catch {}
      });
    }

    const api = {
      name,
      mode: 'p2p',
      get status() { return status; },
      get error() { return errMsg; },
      get role() { return role; },
      get full() { return full; },
      connected: () => open,
      peers() {
        return snap ||= [
          { peer: ME, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: mine },
          ...[...others].map(([peerId, presence]) => ({ peer: peerId, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence })),
        ];
      },
      async presence(patch) {
        mine = { ...mine };
        for (const k in patch) if (patch[k] == null) delete mine[k]; else mine[k] = patch[k];
        snap = null;

        const l = mine.l;
        if (l && l.s === 'room' && typeof l.rm === 'string' && /^[a-z0-9]{5}$/.test(l.rm)) {
          if (activeRoom !== l.rm) enterRoom(l.rm);
        } else if (!l && activeRoom) {
          teardownRoom();
        }

        if (!dirty) { dirty = true; queueMicrotask(flush); }
      },
      async emit(t, d) { sendObj({ e: [t, d] }); },
      on(t, f) { (subs[t] ||= []).push(f); return () => { subs[t] = subs[t].filter(g => g !== f); }; },
      onPeers(f) { pf.add(f); tell(); return () => pf.delete(f); },
      onConnection(f) { cf.add(f); queueMicrotask(() => f(open)); return () => cf.delete(f); },
      // Trong phòng P2P chỉ có 2 người trên 1 DataChannel sẵn có -> bỏ qua sub-channel để mang.js dùng trực tiếp room (tránh tự xoá presence.g)
      join: undefined,
      async leave() { teardownRoom(); pf.clear(); cf.clear(); },
    };

    return api;
  }

  let lobby;
  window.claude = {
    use: async n => {
      if (n !== 'room') return null;
      return (lobby ||= useP2p ? mkP2p('sanh') : mkWs('sanh'));
    },
  };
})();
