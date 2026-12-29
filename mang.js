// Chơi online, không đụng DOM. Gói phím đi hai đường: emit (nhanh, có thể rơi hoặc bị cấm) và presence (chậm hơn, luôn tới).
// Gói nào cũng chứa mọi phím chưa được xác nhận nên mất gói không sao.
const BIT = 'lrudpkx';
const enc = o => { let b = 0; for (let i = 0; i < 7; i++) { if (o[BIT[i]]) b |= 1 << i; if (o.E?.[BIT[i]]) b |= 128 << i; } return b; };
const dec = b => { const o = { E:{} }; for (let i = 0; i < 7; i++) { if (b >> i & 1) o[BIT[i]] = 1; if (b >> i + 7 & 1) o.E[BIT[i]] = 1; } return o; };

/* Rollback: chạy ngay bằng phím của mình, đoán phím đối thủ; khi phím thật tới mà khác thì tua lại và tính lại. */
function rollback(w, me, onEvent = () => {}, delay = 3, max = 26) {
  const op = 1 - me, inp = [[], []], saves = [], used = [], seen = [], sums = {}; let f = 0, overF = -1, acked = 0, radv = 0, skip = 0, bad = false, pop = [0, 0];
  for (let i = 0; i < delay; i++) inp[me].push(0);
  const have = () => inp[op].length;
  function sim() {
    saves[f] = structuredClone(w); const r = used[f] = inp[op][f] ?? ((inp[op].at(-1) || 0) & 127), a = dec(inp[me][f] || 0), b = dec(r), was = w.over;
    step(w, me ? b : a, me ? a : b); if (!was && w.over) overF = f;
    for (const e of w.ev) { if (e.t === 'ko') continue; const key = e.t + (e.who ?? '') + (e.k || '') + (e.combo || ''); if (seen.some(s => s.key === key && Math.abs(s.f - f) < 7)) continue; seen.push({ key, f }); if (seen.length > 60) seen.shift(); onEvent(e); }
    w.ev.length = 0; f++;
  }
  const g = { get w() { return w; }, get f() { return f; }, get desync() { return bad; }, get lag() { return f - have(); }, get last() { return inp[me].at(-1); },
    take() { const p = pop; pop = [0, 0]; return p; }, // nhân vật bị dời bao nhiêu do tua lại, để phần vẽ làm mượt
    get final() { return w.over && overF < have(); },
    get end() { return saves[overF + 1] || w; }, // trạng thái ngay lúc hết hiệp, giống nhau ở hai máy
    ready() { if (g.final) return true; if (f - have() >= max) return false; if (++skip > 7 && (f - have() - radv) / 2 > 1) { skip = 0; return false; } return true; }, // chạy nhanh hơn đối thủ thì nhường một khung
    advance(o) { inp[me].push(enc(o)); sim(); for (let i = Math.min(f, have()) - 60; i >= 0 && saves[i]; i--) saves[i] = undefined; },
    packet() { const n = Math.min(have(), f), c = n - n % 30; if (saves[c] && !sums[c]) { const s = saves[c]; sums[c] = [s.t, ...s.f.flatMap(q => [q.x, q.y, q.hp, q.rage, q.t])].reduce((h, v) => (Math.imul(h, 31) + Math.round(v * 1000)) | 0, 7); }
      return { f:acked, i:inp[me].slice(acked, acked + 240), a:have(), d:f - have(), c:sums[c] ? [c, sums[c]] : null }; },
    receive(p) {
      if (!p || !Array.isArray(p.i) || !Number.isInteger(p.f) || p.f < 0) return; let from = f;
      p.i.slice(0, 240).forEach((v, k) => { const n = p.f + k; if (n !== have() || !Number.isInteger(v) || v < 0 || v > 16383 || n > f + 600) return; inp[op].push(v); if (n < f && used[n] !== v) from = Math.min(from, n); });
      if (Number.isInteger(p.a)) acked = Math.max(acked, Math.min(p.a, inp[me].length)); if (Number.isFinite(p.d)) radv = p.d;
      if (Array.isArray(p.c) && sums[p.c[0]] !== undefined && sums[p.c[0]] !== p.c[1]) bad = true;
      if (from < f) { const to = f, pre = w.f.map(q => q.x); w = saves[from]; f = from; while (f < to) sim(); w.f.forEach((q, i) => pop[i] += pre[i] - q.x); }
    } };
  return g;
}

/* Sảnh: ghép trận và phòng bạn bè. room là phòng chung của trang, pull() được gọi đều đặn. */
function lobby(room, nick, on) {
  let l = null, op = null, chan = null, prop = 0, lost = 0, off = 0, sure = 0, pend = null, emOk = typeof room.emit === 'function'; const mute = new Map();
  const hear = r => r.on?.('i', m => { if (m && !m.sameTab && m.peer === op) on('pkt', m.data); }, () => {}); hear(room);
  const peers = () => room.peers().filter(p => p.kind === 'viewer'), meP = () => peers().find(p => p.sameTab)?.peer, L = p => p.presence?.l && typeof p.presence.l === 'object' ? p.presence.l : {};
  const put = q => { l = q && { ...q, n:nick() }; room.presence({ l }).catch(() => {}); }, ord = (a, b) => a.t - b.t || (a.id < b.id ? -1 : 1);
  const leave = () => { chan?.leave?.().catch?.(() => {}); chan = null; op = null; room.presence({ g:null }).catch(() => {}); };
  function matched(p) {
    const me = { id:meP(), t:l.t }, ot = { id:p.peer, t:L(p).t }, host = ord(me, ot) < 0; op = p.peer; lost = off = 0; sure = 0; put({ ...l, s:'play', to:op });
    const nm = 'tran-' + (host ? me.id : ot.id).toLowerCase().replace(/[^a-z0-9]/g, ''), mine = op;
    room.join?.(nm).then(r => { if (op === mine) { chan = r; hear(r); } else r.leave(); }, () => {}); pend = { host, nick:String(L(p).n || '').slice(0, 14), at:Date.now() };
  }
  const api = {
    get state() { return l?.s || 'idle'; }, get code() { return l?.rm; }, count:() => peers().length, opp:() => op,
    find() { leave(); mute.clear(); put({ s:'find', t:Date.now(), to:null }); }, room(rm) { leave(); put({ s:'room', t:Date.now(), rm }); }, stop() { leave(); put(null); },
    get canEmit() { return emOk; }, emit(d) { (chan || room).emit('i', d).catch(e => { if (e?.code === 'not_permitted') emOk = false; }); },
    send(g) { (chan || room).presence({ g }).catch(() => {}); if (chan && room.peers().find(p => p.sameTab)?.presence?.g) room.presence({ g:null }).catch(() => {}); },
    read() { const a = chan?.peers().find(p => p.peer === op)?.presence?.g, b = room.peers().find(p => p.peer === op)?.presence?.g; return a && b ? (b.k > a.k ? b : a) : a || b || null; },
    pull(now = Date.now()) {
      const me = meP(); if (!l || !me) return; const all = peers().filter(p => p.peer !== me);
      if (l.s === 'play') { const p = all.find(q => q.peer === op), both = p && L(p).s === 'play' && L(p).to === me;
        if (!sure) { if (both) { sure = 1; on('match', pend); } else if (now - pend.at > 2500) { mute.set(op, now + 3000); const q = l; leave(); put(q.rm ? { s:'room', t:q.t, rm:q.rm } : { s:'find', t:q.t, to:null }); } return; } // chỉ vào trận khi cả hai đã nhận nhau
        lost = both ? 0 : lost || now; off = room.connected() ? 0 : off || now; if (lost && now - lost > 3500 || off && now - off > 7000) { const why = off ? 'off' : 'left'; api.stop(); on(why); } return; }
      if (l.s === 'room') { const s = all.filter(p => L(p).rm === l.rm && ['room', 'play'].includes(L(p).s)).map(p => ({ id:p.peer, t:+L(p).t || 0, p })).concat({ id:me, t:l.t }).sort(ord), i = s.findIndex(q => q.id === me); if (i > 1) { api.stop(); on('full'); } else if (s.length > 1) matched(s[1 - i].p); return; }
      const c = all.filter(p => ['find', 'play'].includes(L(p).s) && !L(p).rm && Number.isFinite(L(p).t) && !(mute.get(p.peer) > now)), t = l.to && c.find(p => p.peer === l.to);
      if (t && L(t).to === me) return matched(t);
      if (l.to && (!t || L(t).to || now - prop > 4000)) { if (now - prop > 4000) mute.set(l.to, now + 10000); put({ ...l, to:null }); }
      if (l.to) return; const pr = c.filter(p => L(p).to === me).sort((a, b) => ord({ t:L(a).t, id:a.peer }, { t:L(b).t, id:b.peer }))[0]; if (pr) return matched(pr);
      const e = c.filter(p => L(p).s === 'find' && !L(p).to).map(p => ({ id:p.peer, t:L(p).t })).concat({ id:me, t:l.t }).sort(ord)[0]; if (e.id !== me) { prop = now; put({ ...l, to:e.id }); }
    } };
  return api;
}
if (typeof module !== 'undefined') module.exports = { enc, dec, rollback, lobby };
