'use strict'; // giữ các hàm dưới đây trong khối, không đè lên hàm trùng tên của sim.js
{
const $ = i => document.getElementById(i), cv = $('c'), c = cv.getContext('2d'), FT = 'Bungee,Impact,sans-serif', INK = '#1a0f0d', LINK = location.origin + location.pathname;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('mdk-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mdk-' + k, JSON.stringify(v)); } catch {} } };
const MAPS = [{ id:'cho-dem', name:'Chợ đêm', h:.835, p:'30%' }, { id:'san-thuong', name:'Sân thượng', h:.775, p:'50%' }, { id:'tiem-net', name:'Tiệm net', h:.8, p:'35%' }, { id:'ruong', name:'Ruộng bậc thang', h:.79, p:'42%' }];
for (const m of MAPS) { m.im = new Image(); m.im.src = `art/map-${m.id}.webp`; }
// Ảnh nhỏ dùng tạm và cho nút chọn; ảnh nét chỉ tải khi sắp vào trận
const sharp = m => { if (!m || m.big) return; m.big = new Image(); m.big.onload = () => m.im = m.big; m.big.src = `art/map-${m.id}-net.webp`; }; // ảnh nét chỉ tải cho map đang chọn

/* ---------- Hình nhân vật ---------- */
// Mỗi bộ hình 2048x2048 chiếm 16 MB khi mở ra, nên chỉ tải con nào sắp dùng. Mặt và hình ở trang chủ lấy từ ảnh nhỏ art/the.webp.
const SRC = { xanh:['mat-xanh', '#ffb27a'], do:['anh-do', '#9db8ff'], meo:['meo-choi', '#ffc9a8'], cam:['meo-cam', '#a9c4ff'], ca:['meo-ca', '#ffc4d6'], ly:['hai-ly', '#b9a8ff'], u:['meo-u', '#a9d4ff'], vang:['tho-vang', '#a8f0c0'], hong:['tho-hong', '#a9c4ff'], cho:['cho', '#ffc4d6'], gau:['gau', '#ffd9a8'], vit:['vit', '#ffe08a'], rach:['cho-rach', '#a9c4ff'] };
const SH = {}, ALT = {}, WAIT = {}, THE = new Image(); THE.onload = () => thumbs(); THE.src = 'art/the.webp';
function need(id) { // tải bộ hình của một nhân vật, giữ tối đa bốn bộ
  if (id === 'rach' && !DOX.src) DOX.src = 'art/do-xom.webp';
  if (SH[id] || WAIT[id]) return; const i = WAIT[id] = new Image();
  i.onload = async () => { let b = i; try { b = await createImageBitmap(i); } catch {} SH[id] = b; delete WAIT[id]; const keep = cfg.c.map(k => CHARS[k]?.id); for (const k of Object.keys(SH)) if (Object.keys(SH).length > 4 && k !== id && !keep.includes(k)) { SH[k].close?.(); delete SH[k]; delete ALT[k]; } if (scr === 'select') cards(); };
  i.src = `art/${SRC[id][0]}.webp`;
}
function altOf(id) { // bản đổi màu cho trận hai bên cùng nhân vật, chỉ tạo khi cần
  const i = SH[id]; if (!i || ALT[id]) return ALT[id] || i; const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = SRC[id][1]; g.fillRect(0, 0, k.width, k.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(i, 0, 0); return ALT[id] = k;
}
const FR = {
  xanh:{ idle:[0, 1], walk:[2, 0, 3, 0], jump:4, crouch:16, pw:5, punch:6, pf:7, kick:17, sweep:18, upper:19, tw:8, throw:9, block:10, hurt:11, ko:14, win:15, breath:12, ult:13, dash:2 },
  do:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:6, kick:8, sweep:9, upper:11, tw:6, throw:10, block:12, hurt:13, ko:14, win:15, breath:11, ult:11, dash:2 },
  meo:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:6, kick:8, sweep:9, upper:12, tw:11, throw:11, block:13, hurt:14, ko:15, win:11, breath:11, ult:11, dash:2, pounce:10, meme:11, slap:12 },
  cam:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:12, sweep:13, upper:9, tw:6, throw:8, block:5, hurt:14, ko:15, win:9, breath:0, ult:0, dash:3, duck:5, wind:6, hookR:8, hookL:10, hay:11 },
  ca:{ idle:[0, 1], walk:[2, 0], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:7, block:11, hurt:12, ko:13, win:14, breath:15, ult:15, dash:2 },
  ly:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:15, block:11, hurt:12, ko:13, win:14, breath:0, ult:14, dash:2 },
  u:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:7, block:11, hurt:12, ko:13, win:14, breath:0, ult:14, dash:2, ball:15 },
  vang:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:7, block:11, hurt:12, ko:13, win:14, breath:0, ult:14, dash:2, spin:15 },
  hong:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:7, block:11, hurt:12, ko:13, win:14, breath:0, ult:14, dash:2, point:15 },
  cho:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:7, block:11, hurt:12, ko:13, win:14, breath:0, ult:14, dash:2, scoot:14, mad:15 },
  gau:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:7, block:11, hurt:12, ko:13, win:14, breath:0, ult:14, dash:2, slap:15 },
  vit:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:7, block:11, hurt:12, ko:13, win:15, breath:0, ult:15, dash:2, mai:14 },
  rach:{ idle:[0, 1], walk:[2, 3], jump:4, crouch:5, pw:6, punch:7, pf:0, kick:8, sweep:9, upper:10, tw:6, throw:7, block:11, hurt:12, ko:13, win:14, breath:15, ult:15, dash:2, xin:15 },
};
const CELL = 156;
function frame(id, p, t, walk) { const f = FR[id][p]; return Array.isArray(f) ? p === 'idle' ? f[t % 64 < 36 ? 0 : 1] : f[((Math.floor(walk) % f.length) + f.length) % f.length] : f; }
function spr(g, id, n, x, y, face, o = {}) {
  need(id); if (!SH[id]) return; const im = o.alt ? altOf(id) : SH[id], s = CELL * (o.s || 1);
  g.save(); g.translate(x, y); g.scale(face * (o.sx || 1), o.sy || 1); if (o.rot) { g.translate(0, -55); g.rotate(o.rot); g.translate(0, 55); }
  if (o.a) g.globalAlpha = o.a; g.drawImage(im, n % 4 * 512, (n >> 2) * 512, 512, 512, -s / 2, -s * 310 / 320, s, s); g.restore();
}

/* ---------- Âm thanh 8 bit ---------- */
let ac = null, muted = store.get('mute', false);
const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => {}); } catch {} };
function tone(a, b, d, v = .1, at = 0, type = 'square') { if (!ac || muted) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
function noise(d, f, v = .3) { if (!ac || muted) return; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); let h = 0; for (let i = 0; i < n; i++) { if (i % 5 === 0) h = Math.random() * 2 - 1; a[i] = h * (1 - i / n) ** 2; } const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(ac.destination); s.start(); }

/* ---------- Trạng thái ---------- */
// W, H là toạ độ trong game; R là số điểm ảnh thật cho mỗi đơn vị, để hình nét theo màn hình
let W = 640, H = 360, R = 1, scr = 'home', T = 0, w = null, bots = [null, null], wins = [0, 0], round = 1, fx = [], shake = 0, msg = null, ghost = [], koT = 0, fin = null, camx = 500, cb = [null, null], ult = null, slow = 0, flash = 0, hist = [], show = [100, 100], vsT = 0, hold = false, boss = null; // boss: lượt đánh trùm đang chạy { n: số trùm đã hạ, hp: máu mang sang, k0: trùm đầu }
// cfg: trận đang chọn. kind: bot, train, two, net. side: mình ở bên nào
const mePick = () => { const k = store.get('me', 0) | 0; return k >= 0 && k < CHARS.length ? k : 0; }; // meme chọn lần trước
let cfg = { kind:'bot', side:0, c:[mePick(), mePick() ? 0 : 1], m:store.get('map', 0) % 5 | 0, map:0, names:['', ''] };
const edge = [{}, {}], inp = [{}, {}], lat = [{}, {}], amb = [];
const QUOTE = [['Mệt rồi đó, lần sau đừng rủ.', 'Gạch nhà còn cả đống, đánh tiếp không?', 'Khóc miếng thôi mà cũng thắng.'], ['Xin chào. Xin vĩnh biệt.', 'Cả làng gửi lời hỏi thăm nha.', 'Mặt vẫn tươi, đánh tiếp đê.'], ['Chói quá mở mắt không nổi hả?', 'Đấm nữa đi, mặt dày chấp hết.', 'Hả? Xong rồi đó hả?'], ['Bảy cú vào mỏ, đếm đủ chưa?', 'Về tập né đi rồi ra đây.', 'Mèo cam không đùa đâu nha.'], ['Chạy đâu cho thoát bàn tay này.', 'Cá tươi mới vớt, ăn ngon không?', 'Quay xong chóng mặt ghê á.'], ['Thôi xin đấy, tầm này ai đánh lại.', 'Tiền đè hơi nặng, thông cảm nha.', 'Từ chối nhận kèo thua.'], ['Ú chứ không có yếu đâu nha.', 'Làm miếng bánh cá cho đỡ quê.', 'Lăn xong mệt quá, nghỉ ăn cơm.'], ['YAHAAA! Chạy đâu cho thoát!', 'Xe tải mất phanh, không chịu trách nhiệm.', 'Unaaa! Làm kèo nữa đi!'], ['Ừ. Thắng rồi đó.', 'Mới chỉ tay sương sương thôi mà.', 'Đứng im nhìn hào quang nè.'], ['Gâu. Đứt phanh rồi né ra!', 'Nhìn hai hướng vẫn cắn trúng nha.', 'Mới đớp nhẹ một cái thôi á.'], ['Vả phát cho tỉnh ngủ.', 'Đánh thế này chán chả buồn khịa.', 'Còn mặt bên kia, đưa đây vả nốt.'], ['Dao bén ghê, thử miếng nữa không?', 'Chém gió thôi mà cũng xỉu.', 'Quạc. Ai kế tiếp?'], ['Áo rách chứ tay không rách.', 'Cho xin 5 nghìn đi xe ôm về.', 'Giả nghèo thôi, nhà mặt phố.']];
const LIST = [['Combo đấm móc', ['p', 'p', 'p']], ['Combo đá văng', ['p', 'p', 'k']], ['Đá rồi quét giò', ['k', 'k']], ['Đấm móc hất tung', ['↓', '+', 'p']], ['Quét giò (ngồi mới đỡ được)', ['↓', '+', 'k']], [c => CHARS[c].sp, ['↓', '→', 'p']], ['Đá bay', ['→', '→', 'k']], ['Đỡ đòn', ['giữ ←']], [c => 'Tuyệt chiêu: ' + CHARS[c].ult, ['đầy nộ', 'x']]];
const KEY = { p:'J', k:'K', x:'L' }, TK = { p:'Đấm', k:'Đá', x:'Nộ' }, isT = () => document.body.classList.contains('touch');
const go = s => { scr = s; document.body.dataset.s = s; if (s !== 'fight') document.activeElement?.blur(); };
let tt = 0; const toast = s => { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 4200); };
const nick = () => ($('nick').value.trim() || 'Báo thủ').slice(0, 14);

/* ---------- Online ---------- */
let slip = [0, 0], room, lob = null, rb = null, net = null, stall = 0, seq = 0, want = null, since = 0, wmode = '';
const newSel = (n, p) => ({ n, rdy:0, rnd:Math.random() * 1000 | 0, v:350, prev:p || null, em:0, emSeen:-999, tok:4, sentAt:0, dl:3, pdl:3, rtt:net?.rtt, ow:net?.ow });
function netUI() {
  const n = lob?.count() || 0, p2p = room?.mode === 'p2p';
  $('stat').textContent = room === undefined ? 'Đang nối mạng…' : p2p ? 'Sẵn sàng solo P2P qua mã phòng! Bấm Rủ bạn solo để chơi chung.' : room?.full ? 'Máy chủ online đang quá tải, lát quay lại nha. Giờ solo với máy đỡ buồn.' : room ? (n > 1 ? `${n} người đang kiếm kèo` : 'Chưa thấy ai, bạn mở bát trước rồi đó') : 'Chỗ này chưa mở mạng được, solo với máy đỡ buồn nha.';
  if (scr === 'wait') waitUI();
}
async function connect() {
  try { room = window.claude?.use ? await window.claude.use('room') : null; } catch { room = null; }
  if (room) { lob = lobby(room, nick, onNet); const die = () => { room = null; lob = null; if (cfg.kind === 'net' && scr !== 'home') { home(); toast('Rớt mạng mất rồi.'); } netUI(); }; room.onPeers(netUI, die); if (want) { const k = want; want = null; joinRoom(k); } }
  netUI();
}
function onNet(e, d) {
  if (e === 'pkt') { if (net && rb && scr === 'fight' && d && typeof d === 'object' && d.n === net.n && d.r === round) { rb.receive(d.h); net.em++; } return; }
  if (e === 'match') { cfg = { ...cfg, kind:'net', side:d.host ? 0 : 1, names:d.host ? [nick(), d.nick || 'Đối thủ'] : [d.nick || 'Đối thủ', nick()] }; const mine = mePick(); cfg.c = [mine, mine]; cfg.c[1 - cfg.side] = -1; net = newSel(1); rb = null; wake(); [523, 784, 1047].forEach((f, i) => tone(f, f, .1, .1, i * .1)); select(); }
  if (e === 'full') { toast('Phòng này đủ 2 người rồi, tìm kèo khác nha.'); home(); }
  if (e === 'left' || e === 'off') { const mid = scr === 'fight' && !fin; home(); toast(e === 'off' ? 'Rớt mạng giữa chừng, kèo tạm huỷ.' : mid ? 'Bên kia rén bỏ chạy rồi, bạn thắng!' : 'Đối thủ đã chuồn mất.'); }
}
const hex = () => Array.from({ length:5 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.random() * 31 | 0]).join('');
const joinRoom = k => { wmode = 'room'; since = Date.now(); if (lob) lob.room(k); else want = k; go('wait'); waitUI(k); };
function waitUI(k) {
  const code = lob?.code || k || want || '', f = wmode === 'find', p2p = room?.mode === 'p2p', no = room === null, s = (Date.now() - since) / 1000 | 0;
  const p2pMsg = {
    creating: 'Đang tạo phòng P2P…',
    waiting: 'Đang chờ chiến hữu vào phòng…',
    joining: 'Đang tìm chủ phòng…',
    connecting: 'Đang bắt tay WebRTC…',
    connected: 'Đã nối P2P! Đang vào màn chọn meme…',
    closed: 'Mất kết nối tới chủ phòng.',
    full: 'Phòng này đã đủ 2 người rồi.',
    error: 'Không kết nối được P2P.',
  };
  $('wT').textContent = no ? 'Chưa nối mạng được' : f && p2p ? 'Dùng mã phòng để solo' : f ? 'Đang tìm kèo' : 'Phòng riêng của bạn';
  $('wP').textContent = no ? 'Không nối được máy chủ. Check lại mạng rồi thử lại nha.' : f && p2p ? 'Bản Vercel đang chạy P2P trực tiếp giữa 2 máy (chưa gắn server sảnh). Bấm Tạo phòng riêng để gửi link/mã cho bạn bè nha.' : f ? 'Có ai tìm kèo là hệ thống đẩy hai bạn vào đấm nhau liền.' : 'Quăng link hoặc mã này cho bạn bè, bấm vô là vào thẳng phòng luôn.';
  $('code').textContent = code.toUpperCase();
  $('wRoom').hidden = $('wCopy').hidden = f || no;
  $('wJoin').hidden = f || no;
  $('wDots').hidden = no || (f && p2p);
  $('wS').textContent = room === undefined ? 'Đang nối mạng…' : p2p ? (room.error || p2pMsg[room.status] || 'Đang chờ chiến hữu vào…') : f ? `Đã chờ ${s} giây` : 'Đang chờ chiến hữu vào…';
  $('wBot').hidden = !f && !no;
  $('wRoomGo').hidden = !(f && p2p);
}
const oppG = () => { const g = lob?.read(); return g && typeof g === 'object' ? g : null; };
function netIn() { // nhận; chạy đều cả khi tab bị che
  if (!lob) return; if (T % 6 === 0) lob.pull(); if (T % 30 === 0 && scr === 'wait') waitUI(); if (cfg.kind !== 'net' || !net || !lob?.opp()) return;
  const g = oppG(), now = performance.now(); if (!g) return;
  if (g.k !== net.gk) { net.gk = g.k; // gói mới: đo vòng đi về, và xem đối thủ có nhận được kênh nhanh không
    if (Number.isFinite(g.t)) { net.pt = g.t; net.pat = now; } if (Array.isArray(g.e)) { const r = now - g.e[0] - g.e[1]; if (r >= 0 && r < 5000) net.rtt = net.rtt ? net.rtt + (r - net.rtt) * .15 : r; }
    if (g.x !== net.px) { net.px = g.x; net.emSeen = T; } net.pdl = g.dl >= 2 && g.dl <= 6 ? g.dl : 3;
    if (scr === 'select' && net.rtt) { net.ow = net.rtt / 2; $('sPing').textContent = `Ping ${Math.round(net.ow)} ms`; } }
  if (scr === 'select' && g.n === net.n) { const o = 1 - cfg.side, ch = g.c >= 0 && g.c < CHARS.length ? g.c | 0 : 0; if (cfg.c[o] !== ch || net.or !== !!g.rdy || net.om !== g.m) { cfg.c[o] = ch; net.or = !!g.rdy; net.om = g.m; selUI(); }
    if (net.rdy && g.rdy) { const rs = net.rnd + (g.rnd | 0), a = [cfg.m, g.m >= 0 && g.m < 5 ? g.m | 0 : 4], pick = (cfg.side ? [a[1], a[0]] : a)[rs % 2]; cfg.map = pick === 4 ? rs % 4 : pick; net.view = Math.max(300, Math.min(net.v, Number.isFinite(g.v) ? g.v : 350)); start(); } }
  if (scr === 'fight' && rb) { if (g.n === net.n && g.r === round && g.h) rb.receive(g.h); else if (g.p && g.p.n === net.n && g.p.r === round) rb.receive(g.p.h); }
}
function netOut() { // gửi ngay sau khi tính khung, để phím vừa bấm đi luôn
  if (cfg.kind !== 'net' || !net || !lob?.opp()) return; const fight = rb && scr === 'fight', now = performance.now(), quick = fight && T - net.emSeen < 90; // quick: đối thủ đang nhận được gói qua kênh nhanh
  // Kênh nhanh: gửi ngay khi phím đổi, không thì 20 lần mỗi giây. Chưa chắc dùng được thì chỉ thăm dò 4 lần mỗi giây. Nền tảng cho khoảng 40 gói mỗi giây cho cả hai kênh.
  if (fight && lob.canEmit) { net.tok = Math.min(4, net.tok + .5); const cur = rb.last; if (net.tok >= 1 && (quick ? cur !== net.sentIn || T - net.sentAt >= 3 : T - net.sentAt >= 15)) { net.tok--; net.sentIn = cur; net.sentAt = T; lob.emit({ n:net.n, r:round, h:rb.packet() }); } }
  if (fight ? !quick || T % 10 === 0 : T % 2 === 0) lob.send({ k:++seq, t:Math.round(now), e:net.pt ? [net.pt, Math.round(now - net.pat)] : null, x:net.em, dl:net.dl, n:net.n, c:cfg.c[cfg.side], m:cfg.m, rdy:net.rdy, rnd:net.rnd, v:net.v, ...(fight ? { r:round, h:rb.packet() } : {}), p:net.prev });
}

/* ---------- Chọn meme và map ---------- */
function home() { lob?.stop(); net = null; rb = null; fin = null; w = null; if (cfg.kind === 'net') cfg.kind = 'bot'; document.body.classList.remove('play'); try { const u = new URL(location.href); let chg = false; if (/^#phong-/i.test(u.hash)) { u.hash = ''; chg = true; } if (u.searchParams.has('phong') || u.searchParams.has('room')) { u.searchParams.delete('phong'); u.searchParams.delete('room'); chg = true; } if (chg) history.replaceState(null, '', u.pathname + u.search + u.hash); } catch {} go('home'); netUI(); }
function select() { act = cfg.kind === 'net' ? cfg.side : 0; go('select'); sharp(MAPS[cfg.m]); $('sPing').textContent = ''; fin = null; w = null; rb = null; $('end').hidden = true; if (cfg.kind !== 'net') { cfg.side = 0; cfg.c = cfg.c.map((v, i) => v < 0 ? 1 - cfg.c[1 - i] : v); cfg.names = cfg.kind === 'two' ? ['Người 1', 'Người 2'] : [nick(), cfg.kind === 'train' ? 'Bao cát' : cfg.kind === 'boss' ? 'Trùm đầu tiên' : 'Máy']; } if (boss) cfg.c[1] = boss.k0; boss = null; selUI(); }
let act = 0; // bên đang chọn meme
const tagOf = i => cfg.kind === 'net' ? (i === cfg.side ? 'Bạn' : 'Đối thủ') : cfg.kind === 'two' ? 'P' + (i + 1) : i ? (cfg.kind === 'train' ? 'Bao cát' : cfg.kind === 'boss' ? 'Trùm đầu' : 'Máy') : 'Bạn';

function selUI() {
  const N = cfg.kind === 'net'; if (N) act = cfg.side;
  [0, 1].forEach(i => { const el = $('p' + i), mine = !N || i === cfg.side, ch = cfg.c[i], rd = N && (i === cfg.side ? net.rdy : net.or);
    el.innerHTML = `<canvas width="640" height="640" data-i="${i}"></canvas><div><b class="g"></b><small></small>${N ? '' : `<button data-act="${i}" aria-pressed="${act === i}">${act === i ? 'Đang chọn' : 'Đổi meme'}</button>`}</div>`;
    el.classList.toggle('on', act === i && !rd); if (N) delete el.dataset.act; else el.dataset.act = i;
    el.querySelector('b').textContent = cfg.names[i]; el.querySelector('small').textContent = rd ? 'Đã chốt!' : N && !mine ? (ch < 0 ? 'Đang vào…' : 'Đang ngắm ' + CHARS[ch].name) : `${CHARS[ch].name}: ${CHARS[ch].sp.toLowerCase()}, ${CHARS[ch].ult.toLowerCase()}`; });
  $('ros').innerHTML = CHARS.map((h, k) => { const a = cfg.c[0] === k, b = cfg.c[1] === k; return `<button data-c="${k}" class="${a ? 's0 ' : ''}${b ? 's1' : ''}" aria-pressed="${cfg.c[act] === k}" title="${h.sp}, ${h.ult.toLowerCase()}" ${N && net.rdy ? 'disabled' : ''}><canvas width="288" height="240" data-f="${h.id}"></canvas><b>${h.name}</b>${a ? `<i class="t0">${tagOf(0)}</i>` : ''}${b ? `<i class="t1">${tagOf(1)}</i>` : ''}</button>`; }).join('') + `<button class="q" data-c="-1" ${N && net.rdy ? 'disabled' : ''}>?<b>Random</b></button>`;
  $('maps').innerHTML = MAPS.map((m, i) => `<button data-m="${i}" aria-pressed="${cfg.m === i}" style="background-image:url(art/map-${m.id}.webp)">${m.name}</button>`).join('') + `<button class="rd" data-m="4" aria-pressed="${cfg.m === 4}">Random</button>`;
  $('select').style.backgroundImage = `linear-gradient(rgba(19,26,58,.6),rgba(19,26,58,.6)),url(art/map-${MAPS[cfg.m % 4].id}.webp)`;
  $('lv').hidden = cfg.kind !== 'bot'; $('sGo').textContent = N ? (net.rdy ? 'Chờ bên kia chốt…' : 'Sẵn sàng') : 'Chiến luôn!'; $('sGo').disabled = !!(N && net.rdy); thumbs(); cards();
}
// Mặt trong lưới chọn và hình ở trang chủ: vẽ một lần từ ảnh nhỏ. Ô thứ n của art/the.webp rộng 400: mặt 288x240 ở trên, hình 400x400 ở dưới.
function thumbs() { if (!THE.naturalWidth) return; document.querySelectorAll('canvas[data-f],canvas[data-v]').forEach(k => { const v = k.dataset.v, n = CHARS.findIndex(h => h.id === (v || k.dataset.f)), g = k.getContext('2d'); g.clearRect(0, 0, k.width, k.height); if (v) g.drawImage(THE, n * 400, 240, 400, 400, 0, 2, 400, 400); else g.drawImage(THE, n * 400, 0, 288, 240, 0, 0, 288, 240); }); }
function cards() { document.querySelectorAll('canvas[data-i]').forEach(k => { const i = +k.dataset.i, ch = cfg.c[i], g = k.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 320, 320); if (ch < 0) return; const rd = cfg.kind === 'net' && (i === cfg.side ? net?.rdy : net?.or); spr(g, CHARS[ch].id, rd ? FR[CHARS[ch].id].win : frame(CHARS[ch].id, 'idle', T + i * 30, 0), 160, 312, i ? -1 : 1, { s:320 / CELL, alt:i && cfg.c[0] === ch }); }); }
$('select').onclick = e => { const b = e.target.closest('button') || e.target.closest('.pl[data-act]'); if (!b || b.disabled || net?.rdy && cfg.kind === 'net' && b.id !== 'sX') return; wake();
  if (b.dataset.act) { act = +b.dataset.act; tone(440, 560, .07, .07); selUI(); } else if (b.dataset.c) { const i = act, n = CHARS.length, k = +b.dataset.c < 0 ? (cfg.c[i] + 1 + (Math.random() * (n - 1) | 0)) % n : +b.dataset.c; cfg.c[i] = k; if (i === cfg.side) store.set('me', k); if (cfg.kind === 'two') act = 1 - i; tone(660, 880, .09, .08); selUI(); } else if (b.dataset.m) { cfg.m = +b.dataset.m; sharp(MAPS[cfg.m]); store.set('map', cfg.m); tone(520, 700, .08, .08); selUI(); }
  else if (b.id === 'sX') home(); else if (b.id === 'sGo') { if (cfg.kind === 'net') { net.rdy = 1; net.v = guessW(); selUI(); } else { cfg.map = cfg.m === 4 ? Math.random() * 4 | 0 : cfg.m; start(); } } };

/* ---------- Trận đấu ---------- */
function dims(r) { const a = r.width / Math.max(1, r.height); let x, y; if (a > .97) { y = 360; x = Math.round(Math.min(800, 360 * a)); if (a > 800 / 360) y = Math.round(x / a); } else { x = 350; y = Math.round(350 / a); if (y > 610) { y = 610; x = Math.round(610 * a); } } return [x, y]; }
const guessW = () => dims({ width:innerWidth, height:innerHeight - (isT() && innerHeight > innerWidth ? 204 : 0) })[0];
function size() { if (scr !== 'fight') return; [W, H] = dims($('stage').getBoundingClientRect()); const b = $('stage').getBoundingClientRect(); R = Math.max(1, Math.min(b.width * Math.min(devicePixelRatio || 1, 2), 2560) / W); cv.width = Math.round(W * R); cv.height = Math.round(H * R); if (w && cfg.kind !== 'net') w.view = W; }
const ro = new ResizeObserver(size); ro.observe($('stage'));
function start() { wake(); wins = [0, 0]; round = 1; fin = null; for (const o of [inp, lat, edge]) { o[0] = {}; o[1] = {}; } bots = [null, cfg.kind === 'bot' ? bot(+$('lv').value) : null]; boss = cfg.kind === 'boss' ? { n:0, hp:null, k0:boss ? boss.k0 : cfg.c[1] } : null; go('fight'); $('swap').hidden = cfg.kind === 'net'; amb.length = 0; size(); w = null; vsT = 110; newRound(); [196, 262, 330, 392].forEach((f, i) => tone(f, f, .16, .1, i * .12, 'sawtooth')); }
function newRound() {
  const old = w && round > 1 ? (rb ? rb.end : w).f.map(f => f.rage) : null, C = cfg.c.map(i => CHARS[i]); if (boss) { cfg.c[1] = (boss.k0 + boss.n * 5) % CHARS.length; C[1] = trum(cfg.c[1], boss.n); bots[1] = bot(C[1].lv); cfg.names[1] = C[1].name; } // mỗi trùm là một meme khác, trâu và khôn dần
  w = world(C[0], C[1], cfg.kind === 'net' ? net.view : W); if (old) w.f.forEach((f, i) => f.rage = old[i]); if (boss) { w.time = 120 * 60; w.f[1].rage = 0; if (boss.hp != null) w.f[0].hp = boss.hp; }
  if (cfg.kind === 'net') { if (rb) net.prev = { n:net.n, r:round - 1, h:rb.packet() }; net.ow ??= 95; net.dl = Math.max(2, Math.min(6, 2 + Math.floor((net.ow - 50) / 45))); slip = [0, 0]; rb = rollback(w, cfg.side, handle, net.dl); } // mạng càng trễ thì phím càng hoãn thêm vài khung, đổi lại ít bị tua lại
  fx = []; ghost = []; sm.p = null; koT = 0; ult = null; cb = [null, null]; flash = slow = stall = 0; camx = 500; show = w.f.map(f => f.hp); hist = []; $('end').hidden = true; msg = { s:cfg.kind === 'train' ? 'Phòng tập' : boss ? 'Trùm ' + (boss.n + 1) : 'Hiệp ' + round, t:0 };
}
const spark = (x, y, big, col = '#ffd21f') => { fx.push({ k:'star', x, y, t:0, life:big ? 14 : 10, r:big ? 38 : 24, col }); for (let i = 0; i < (big ? 9 : 5); i++) fx.push({ k:'p', x, y, vx:(Math.random() - .5) * 9, vy:-Math.random() * 6, t:0, life:20, col }); };
const dust = (x, n = 5) => { for (let i = 0; i < n; i++) fx.push({ k:'d', x, y:-2, vx:(Math.random() - .5) * 5, vy:-Math.random() * 1.4, t:0, life:18 }); };
function handle(e) {
  switch (e.t) {
    case 'move': noise(.05, 2600, .12); break;
    case 'hit': spark(e.x, e.y, e.big); shake = Math.max(shake, e.big ? 9 : 3); noise(e.big ? .2 : .1, e.big ? 1300 : 2600, e.big ? .7 : .4); tone(e.big ? 190 : 330, 55, e.big ? .18 : .09, .13); cb[1 - e.who] = { n:e.combo, t:0, d:w.f[e.who].cdmg, c:e.counter }; break;
    case 'block': spark(e.x, e.y, false, '#9fd0ff'); tone(900, 500, .06, .07); noise(.05, 5000, .15); break;
    case 'jump': dust(e.x, 3); tone(220, 480, .1, .06); break;
    case 'dash': dust(e.x, 5); noise(.08, 1800, .15); break;
    case 'thud': dust(e.x, 9); shake = Math.max(shake, 5); noise(.16, 500, .6); break;
    case 'throw': tone(300, 640, .12, .09); break;
    case 'taunt': tone(700, 500, .08, .06); tone(500, 760, .1, .06, .08); break;
    case 'parry': spark(e.x, e.y, true, '#fff'); flash = 5; shake = Math.max(shake, 6); [1320, 1760, 2640].forEach((f, i) => tone(f, f, .09, .1, i * .04)); break;
    case 'beam': shake = 7; flash = 6; tone(1800, 240, .9, .1, 0, 'sawtooth'); tone(90, 60, .9, .12); break;
    case 'arm': tone(260, 1100, .16, .09); break;
    case 'swing': tone(520, 210, .16, .07); noise(.12, 1500, .22); break;
    case 'mai': noise(.13, 4200, .3); tone(2300, 3100, .12, .035); for (let i = 0; i < 5; i++) fx.push({ k:'p', x:e.x, y:-26, vx:1 + i * .7, vy:-2 - i * .6, t:0, life:16, col:i % 2 ? '#ffd21f' : '#fff' }); break; // dao mài toé lửa
    case 'palm': tone(200, 620, .12, .1); noise(.1, 1800, .3); break;
    case 'cash': [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f, .08, .08, i * .06)); break;
    case 'point': tone(500, 1500, .1, .11); tone(1500, 1500, .08, .07, .08); break;
    case 'roll': tone(90, 180, .5, .14, 0, 'sawtooth'); noise(.4, 700, .35); break;
    case 'horn': for (const t of [0, .2]) { tone(370, 365, .15, .11, t); tone(466, 460, .15, .11, t); } noise(.7, 420, .4); dust(e.x ?? w.f[e.who]?.x ?? 500, 8); break;
    case 'charge': tone(120, 900, .36, .11, 0, 'sawtooth'); break;
    case 'boom': shake = Math.max(shake, 9); flash = 4; dust(e.x, 9); tone(240, 40, .3, .16, 0, 'sawtooth'); noise(.26, 900, .7); break;
    case 'bark': for (const t of [0, .11]) tone(620, 240, .08, .13, t, 'sawtooth'); break;
    case 'crack': dust(e.x, 7); noise(.09, 1200, .35); break;
    case 'heart': [784, 988, 1175].forEach((f, i) => tone(f, f, .07, .08, i * .05)); break;
    case 'ult': ult = { who:e.who, t:0 }; flash = 8; tone(110, 880, .5, .12, 0, 'sawtooth'); tone(880, 1760, .25, .08, .4); break;
    case 'wail': shake = 8; for (let i = 0; i < 6; i++) tone(560 + i % 2 * 120, 430, .2, .11, i * .19, 'sawtooth'); break;
    case 'call': [392, 392, 587].forEach((f, i) => tone(f, f, .11, .1, i * .13)); break;
    case 'ko': koT = 1; slow = 46; shake = 7; flash = 6; msg = { s:e.win < 0 ? 'HOÀ!' : e.time ? 'HẾT GIỜ!' : 'K.O.', t:60, big:1 }; tone(500, 60, .9, .16, 0, 'sawtooth'); break;
  }
}
function tick() {
  if (vsT > 0) { vsT--; return; }
  if (msg && !w.over && msg.t < 62) { msg.t++; if (msg.t === 40) { msg.s = 'CHIẾN!'; tone(880, 880, .3, .12); } return anim(); }
  // Quay chậm lúc K.O.: trận chỉ nhích 1 bước mỗi 3 khung, nên lúc vẽ phải nội suy vị trí (sm) cho khỏi giật
  if (slow > 0) { slow--; if (slow % 3) { sm.a = Math.min(1, sm.a + 1 / 3); return anim(); } sm.p = slow ? w.f.map(f => [f.x, f.y]) : null; sm.a = 1 / 3; } else sm.p = null;
  const get = i => { const o = { E:edge[i] }; edge[i] = {}; for (const k of 'lrudpkx') { if (inp[i][k] || lat[i][k] > 0) o[k] = 1; if (lat[i][k] > 0) lat[i][k]--; } return o; };
  if (rb) {
    const p = rb.take(); slip = slip.map((v, i) => { v = (v + p[i]) * .78; return Math.abs(v) > 90 || Math.abs(v) < .5 ? 0 : v; }); net.ow += ((Math.max(0, rb.lag) + net.pdl) * 16.7 - net.ow) * .02;
    if (rb.ready()) { rb.advance(get(0)); stall = 0; } else stall++; w = rb.w; if (rb.desync) { home(); return toast('Hai máy bị lệch nhịp, kèo huỷ. Ghép lại nha.'); } if (stall > 600) { home(); return toast('Bên kia rớt mạng rồi, bạn ăn kèo!'); }
    if (rb.final && !koT) handle({ t:'ko', win:w.win, time:rb.end.f.every(f => f.hp > 0) });
  } else step(w, bots[0] ? bots[0](w, 0) : get(0), bots[1] ? bots[1](w, 1) : cfg.kind === 'two' ? get(1) : {});
  if (cfg.kind === 'train') { w.time = 3600; const [A, B] = w.f; A.rage = Math.max(A.rage, A.mv === 'ult' || w.dark ? 0 : 100); if (!B.stun && !B.fall && !B.down) B.hp = Math.min(100, B.hp + 3); if (B.hp < 12) B.hp = 12; }
  else if (koT && ++koT === 130) after();
  if (!w || scr !== 'fight') return;
  w.f.forEach((f, i) => { if ((f.mv === 'fk' || f.mv === 'up' || f.mv === 'p3' || f.dash) && T % 3 === 0) ghost.push({ id:f.c.id, alt:alt(i), n:frame(f.c.id, pose(w, f), T, f.walk), x:f.x, y:f.y, face:f.face, t:0 }); });
  if (!rb) { w.ev.forEach(handle); w.ev.length = 0; } anim();
}
const alt = i => i === 1 && cfg.c[0] === cfg.c[1];
function anim() { for (const p of fx) { p.t++; if (p.vx) { p.x += p.vx; p.y += p.vy; p.vy += p.k === 'p' ? .35 : 0; } } fx = fx.filter(p => p.t < p.life); ghost = ghost.filter(g => ++g.t < 12); for (let i = amb.length; i--;) { const p = amb[i]; p.x += p.vx; p.y += p.vy; if (++p.t > p.life) amb.splice(i, 1); } shake *= .84; if (flash > 0) flash--; if (ult && ++ult.t > 46) ult = null; for (const q of cb) if (q) q.t++; w.f.forEach((f, i) => { if (!f.stun && !f.fall && show[i] > f.hp) show[i] = Math.max(f.hp, show[i] - 1.1); if (show[i] < f.hp) show[i] = f.hp; }); if (w.over && msg) msg.t++; }
function after() {
  if (boss) { // thắng thì hồi 35% máu rồi gặp trùm kế; thua (hoặc hết giờ mà ít máu hơn) là hết lượt
    if (w.win === 0) { const me = w.f[0]; boss.n++; boss.hp = Math.min(me.c.hp, me.hp + me.c.hp * .35); round++; [523, 659, 784].forEach((f, n) => tone(f, f, .12, .1, n * .1)); return newRound(); }
    const n = boss.n, k = n ? 0 : 1; fin = { i:k, id:cfg.c[k], k, t:0, title:n ? `Hạ được ${n} trùm!` : 'Trùm đè bẹp rồi!', q:n ? `Gục trước ${cfg.names[1]}. Kỷ lục máy này: ${Math.max(n, store.get('boss', 0))} trùm.` : 'Chưa hạ nổi trùm nào. Thử lại nha.' };
    if (n) { store.set('boss', Math.max(n, store.get('boss', 0))); } $('end').hidden = false; return;
  }
  if (w.win < 0) { wins[0]++; wins[1]++; } else wins[w.win]++;
  if (Math.max(...wins) >= 2) { const i = wins[0] === wins[1] ? -1 : wins[0] > wins[1] ? 0 : 1, k = Math.max(0, i), id = cfg.c[k]; fin = { i, id, k, q:(QUOTE[id] || QUOTE[0])[T % 3], t:0 }; $('end').hidden = false; [784, 784, 784, 1047, 932, 1047].forEach((f, n) => tone(f, f, .13, .1, n * .13)); } else { round++; newRound(); }
}

/* ---------- Vẽ ---------- */
function txt(s, x, y, z, col = '#fff', al = 'center', st = INK, max) { c.font = `${z}px ${FT}`; if (max) { const m = c.measureText(s).width; if (m > max) { z *= max / m; c.font = `${z}px ${FT}`; } } c.textAlign = al; c.lineJoin = 'round'; c.lineWidth = Math.max(3, z * .24); c.strokeStyle = st; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
const arm = (f, x, y, L) => { // cánh tay dài của Mèo Cá, vẽ cùng nét với sticker
  const x0 = x + f.face * 36, x1 = x + f.face * Math.max(34, L), wob = Math.sin(T * .8) * 5; c.save(); c.lineCap = 'round';
  for (const [z, k, q] of [[23, INK, 19], [16, '#deefff', 15.5]]) { c.strokeStyle = c.fillStyle = k; c.lineWidth = z; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y - 12 + wob, x1, y); c.stroke(); c.beginPath(); c.arc(x1, y, q, 0, 7); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 2.5; for (const d of [-5, 4]) { c.beginPath(); c.moveTo(x1 + f.face * 8, y + d); c.lineTo(x1 + f.face * 15, y + d); c.stroke(); } c.restore(); };
const CATO = new Image(); CATO.src = 'art/ca-to.webp';
const caTo = (x, y, sx, k, rot, a) => { if (!CATO.naturalWidth) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.scale(sx * k, k); c.drawImage(CATO, -6, -27, 128, 54); c.restore(); }; // gốc toạ độ là đuôi cá
// Xe tải vàng của Thỏ Vàng: x là giữa xe, đầu thỏ thò lên khỏi nóc
function xeTai(f, x, gy, o) {
  const run = Math.abs(f.vx) > 1, y = gy + 4 + (run ? Math.sin(T * 1.3) * 1.5 : 0), im = o.alt ? altOf('vang') : SH.vang, box = (a, b, p, q, col, m = 4) => { c.fillStyle = INK; c.fillRect(a - m, b - m, p + m * 2, q + m * 2); c.fillStyle = col; c.fillRect(a, b, p, q); };
  c.save(); c.translate(x, y); c.scale(f.face, 1);
  if (run) for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,255,255,${.6 - i * .1})`; c.fillRect(-110 - (T * 9 + i * 47) % 90, -20 - i * 17, 34, 4); }
  box(-84, -60, 76, 38, '#e9b500'); c.fillStyle = '#b98a00'; for (let i = 0; i < 4; i++) c.fillRect(-76 + i * 18, -54, 5, 26);
  box(-8, -98, 54, 76, '#ffd21f'); box(0, -90, 40, 32, '#bfe6ff', 3); box(46, -60, 44, 38, '#ffd21f');
  if (im) { const h = f.did === 1 || f.t > 60 ? 14 : 7, u = [0, 512 * (h >> 2)]; c.drawImage(im, h % 4 * 512 + 125, u[1] + 58, 270, 270, -20, -138 + Math.sin(T * .7) * 2, 78, 78); }
  box(-5, -59, 48, 36, '#ffd21f', 3); c.fillStyle = INK; c.fillRect(28, -48, 10, 4); c.fillRect(46, -40, 40, 3); box(82, -54, 10, 12, '#fff6b8', 3); box(-90, -24, 186, 7, '#5b5b66', 3);
  for (const q of [-52, 58]) { c.fillStyle = INK; c.beginPath(); c.arc(q, -15, 18, 0, 7); c.fill(); c.fillStyle = '#d9d9e0'; c.beginPath(); c.arc(q, -15, 8, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); const a = f.x * .07 * f.face; c.moveTo(q - Math.cos(a) * 8, -15 - Math.sin(a) * 8); c.lineTo(q + Math.cos(a) * 8, -15 + Math.sin(a) * 8); c.stroke(); }
  c.restore();
}
function haoQuang(f, x, gy) { // Thỏ Hồng: tụ sáng, rồi mỗi 12 bước nổ một vòng rộng 205
  const t = f.t, y = gy - 62; if (t < 10 || t > 84) return; c.save(); c.globalCompositeOperation = 'lighter';
  if (t < 36) { const k = (t - 10) / 26; for (let i = 0; i < 12; i++) { const a = i * .5236 + T * .08, q = 1 - (t * .06 + i * .37) % 1; c.fillStyle = `rgba(255,150,205,${.9 * k})`; c.fillRect(x + Math.cos(a) * q * 130 - 4, y + Math.sin(a) * q * 90 - 4, 8, 8); } c.fillStyle = `rgba(255,120,190,${.35 * k})`; c.beginPath(); c.arc(x, y, 30 + k * 36 + Math.sin(T) * 4, 0, 7); c.fill(); }
  else { const q = (t - 36) % 12 / 12, a = t > 78 ? (84 - t) / 6 : 1; for (let i = 0; i < 18; i++) { const n = i * .349 + T * .03, L = i % 2 ? 205 : 150; c.fillStyle = `rgba(255,${i % 2 ? 130 : 220},${i % 2 ? 195 : 120},${.4 * a})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(n) * L, y + Math.sin(n) * L); c.lineTo(x + Math.cos(n + .17) * L, y + Math.sin(n + .17) * L); c.fill(); } if (t < 84) { c.lineWidth = 14 * (1 - q) + 2; c.strokeStyle = `rgba(255,240,170,${1 - q})`; c.beginPath(); c.arc(x, y, 40 + q * 165, 0, 7); c.stroke(); } }
  c.restore();
}
// Cảm xúc của Gấu Trúc vẽ kiểu truyện tranh quanh đầu, không sửa khuôn mặt. GH: tâm đầu trong ô hình 512 của từng dáng.
// Đồ của Chó Rách: art/do-xom.webp, lưới 3x3 ô 224 (dép, xoong, mì, chổi, lon, nước mắm, quạt, gà, bao gạo). Chỉ tải khi có người chọn Chó Rách
const DOX = new Image(), DO_TT = [1, 7, 2, 0, 5, 3, 6, 4, 7, 8], DO_TO = [50, 62, 66, 68, 48, 62, 68, 74, 96];
const doVat = (x, y, k, a, d = 1) => { if (!DOX.naturalWidth) return; const z = DO_TO[k]; c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(a); c.drawImage(DOX, k % 3 * 224, (k / 3 | 0) * 224, 224, 224, -z / 2, -z / 2, z, z); c.restore(); };
const depLao = (x, y, d) => doVat(x, y, 0, T * .5, d), doXom = (x, y, n) => { const k = DO_TT[n]; doVat(x, y, k, k === 8 ? Math.sin(T * .2) * .15 : k === 7 ? Math.sin(T * .7) * .4 : (T * .16 + n) * (n % 2 ? 1 : -1)); }; // gà thì giãy, bao gạo rơi thẳng, còn lại xoay
function ruoi(x, y) { for (let i = 0; i < 4; i++) { const a = T * (.09 + i * .017) + i * 1.7, X = x + Math.cos(a) * (26 + i * 5), Y = y + Math.sin(a * 1.9) * 15; c.fillStyle = '#fff'; c.fillRect(X - 7, Y - 6 - T % 2 * 2, 6, 4); c.fillRect(X + 1, Y - 6 - T % 2 * 2, 6, 4); c.fillStyle = INK; c.fillRect(X - 4, Y - 3, 8, 6); } }
// Luồng gió hình lưỡi liềm của Vịt Mài Dao
function luoiGio(x, y, d) { c.save(); c.translate(x, y); c.scale(d, 1); for (const [m, k, a] of [[-26, .7, .3], [-13, .85, .55], [0, 1, 1]]) { c.globalAlpha = a; for (const [e, col] of a === 1 ? [[3, INK], [0, '#e9fbff']] : [[0, '#bfeaff']]) { c.fillStyle = col; c.beginPath(); c.moveTo(m - 8 - e, (-27 - e) * k); c.quadraticCurveTo(m + 30 + e * 2, 0, m - 8 - e, (27 + e) * k); c.quadraticCurveTo(m + 8 - e * 2, 0, m - 8 - e, (-27 - e) * k); c.fill(); } } c.restore(); }
const GH = { hurt:[130, 144], ko:[118, 344], block:[234, 116], win:[226, 114] };
function gauFx(f, p, x, y) {
  const [px, py] = GH[p] || [224, 112], d = f.face, hx = x + (px - 256) * .3047 * d, hy = y - 151 + py * .3047;
  const drop = (a, b, r) => { if (r < 1) return; for (const [m, col] of [[2, INK], [0, '#7fd0ff']]) { c.fillStyle = col; c.beginPath(); c.moveTo(a, b - r * 2 - m); c.lineTo(a + r + m, b); c.arc(a, b, r + m, 0, Math.PI); c.closePath(); c.fill(); } };
  const star = (a, b, r, col) => { for (const [m, k] of [[1.4, INK], [1, col]]) { c.fillStyle = k; c.beginPath(); for (let i = 0; i < 10; i++) { const z = r * m * (i % 2 ? .45 : 1), n = i * .628 + T * .1; c.lineTo(a + Math.cos(n) * z, b + Math.sin(n) * z); } c.fill(); } };
  if (p === 'hurt') { // nước mắt, mồ hôi văng ra sau và vạch đau phía trước
    for (let i = 0; i < 4; i++) { const q = (T * .06 + i / 4) % 1; drop(hx - d * (22 + q * 40), hy - 20 + i * 10 + q * q * 30, 5 - q * 3); }
    c.strokeStyle = '#ff3d3d'; c.lineWidth = 3.5; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const n = -1 + i * .55, k = 36 + T % 6; c.beginPath(); c.moveTo(hx + d * Math.cos(n) * k, hy - 4 + Math.sin(n) * k); c.lineTo(hx + d * Math.cos(n) * (k + 12), hy - 4 + Math.sin(n) * (k + 12)); c.stroke(); }
  } else if (p === 'ko') { // sao quay quanh đầu, hồn bay lên
    for (let i = 0; i < 3; i++) { const n = T * .09 + i * 2.094; star(hx + Math.cos(n) * 26, hy - 26 + Math.sin(n) * 8, 6.5, '#ffd21f'); }
    const q = T % 150 / 150, gx = hx + 10 + Math.sin(q * 9) * 7, gy2 = hy - 34 - q * 60; c.globalAlpha = Math.min(1, 2 - q * 2) * .9; for (const [m, col] of [[2, INK], [0, '#fff']]) { c.fillStyle = col; c.beginPath(); c.arc(gx, gy2, 9 + m, Math.PI, 0); c.lineTo(gx + 9 + m, gy2 + 12 + m); c.lineTo(gx + 3, gy2 + 8); c.lineTo(gx - 3, gy2 + 13 + m); c.lineTo(gx - 9 - m, gy2 + 8); c.closePath(); c.fill(); } c.fillStyle = INK; c.fillRect(gx - 5, gy2 - 2, 3, 3); c.fillRect(gx + 2, gy2 - 2, 3, 3); c.globalAlpha = 1;
  } else if (p === 'block') drop(hx - d * 30, hy - 26 + T % 36 * .5, 4.5);
  else if (p === 'win') { star(hx - 38, hy - 30, 6 + Math.sin(T * .2) * 2, '#fff'); star(hx + 40, hy - 12, 4 + Math.cos(T * .2) * 2, '#ffd21f'); }
  else if (f.mv === 'ult' || f.mv === 'sp') { // gân nổi
    const cx = hx + d * 30, cy = hy - 34, k = 1 + Math.sin(T * .5) * .12; c.strokeStyle = '#e0241b'; c.lineWidth = 4; c.lineCap = 'round'; for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = Math.atan2(-sy, -sx); c.beginPath(); c.arc(cx + sx * 10 * k, cy + sy * 10 * k, 7 * k, a - .7, a + .7); c.stroke(); }
  } else if (f.hp > 0 && f.hp < f.c.hp * .3) { // sắp hết máu: vạch u ám và mồ hôi
    c.strokeStyle = '#5b6bd6'; c.lineWidth = 2.5; for (let i = 0; i < 5; i++) { const a = hx - d * 30 + i * 6 * d; c.beginPath(); c.moveTo(a, hy - 46); c.lineTo(a, hy - 34 + i % 2 * 6); c.stroke(); } drop(hx + d * 34, hy - 16 + T % 44 * .4, 4);
  }
}
function banhCa(x, y, d, a) { // bánh cá taiyaki
  c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(a); for (const [m, col] of [[3, INK], [0, '#d08a3c']]) { c.fillStyle = col; c.beginPath(); c.ellipse(3, 0, 17 + m, 11 + m, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-9 + m, 0); c.lineTo(-25 - m, -11 - m); c.lineTo(-25 - m, 11 + m); c.fill(); }
  c.strokeStyle = '#8f5418'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-5 + i * 6, 0, 6, -1, 1); c.stroke(); } c.fillStyle = INK; c.fillRect(12, -5, 4, 4); c.restore();
}
function xoay(f, x, gy, o) { // Cá quay: giơ cá, xoay (mặt bên, mặt trước, sau lưng), rồi chóng mặt
  const t = f.t, y = gy + 5 + f.y, spin = t >= 14 && t <= 95, q = (t - 20) / 12 * 6.2832;
  if (!spin) { spr(c, 'ca', t < 14 ? 14 : 17, x, y, f.face, o); if (t < 14) caTo(x - f.face * 58, gy - 142 + Math.sin(T * .9) * 2, f.face, 1, 0, 1); else caTo(x + f.face * 40, gy - 16, f.face, 1, 0, 1); return; }
  const fish = (z, a) => { const u = Math.cos(z), v = Math.sin(z), sx = (Math.abs(u) < .22 ? .22 * (u < 0 ? -1 : 1) : u) * f.face; caTo(x + f.face * u * 32, gy - 50 + v * 12, sx, 1 + v * .22, 0, a); };
  const u = Math.cos(q), v = Math.sin(q), body = () => spr(c, 'ca', Math.abs(u) > .6 ? 16 : v > 0 ? 17 : 18, x, y, f.face * (u < -.6 ? -1 : 1), o);
  c.strokeStyle = 'rgba(150,205,255,.55)'; c.lineWidth = 7; c.beginPath(); c.ellipse(x, gy - 48, 142, 24, 0, f.face > 0 ? q - 1.5 : Math.PI - q, f.face > 0 ? q : Math.PI - q + 1.5); c.stroke();
  if (v < -.2) { fish(q - .5, .3); fish(q, 1); body(); } else { body(); fish(q - .5, .3); fish(q, 1); } }
const heart = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * .2, x - r * .8, y - r * 1.4, x, y - r * .45); c.bezierCurveTo(x + r * .8, y - r * 1.4, x + r * 1.7, y - r * .2, x, y + r); c.fill(); };
function ambient(m) { // chi tiết chuyển động riêng của từng map, toạ độ theo ảnh nền
  if (m.id === 'cho-dem') { for (const [x, y, k] of [[88, 340, 0], [152, 335, 1], [280, 325, 0], [388, 310, 0], [450, 325, 1], [515, 335, 0], [580, 345, 1], [710, 345, 1], [773, 340, 0], [838, 335, 1], [900, 320, 0], [1030, 325, 1], [1092, 332, 0], [1157, 340, 1]]) { const a = .13 + Math.sin(T * .05 + x) * .05, X = x, Y = y, g = c.createRadialGradient(X, Y, 2, X, Y, 46); g.addColorStop(0, k ? `rgba(255,90,40,${a * 2})` : `rgba(255,205,80,${a * 2})`); g.addColorStop(1, 'rgba(255,160,60,0)'); c.fillStyle = g; c.fillRect(X - 46, Y - 46, 92, 92); } if (T % 9 === 0) amb.push({ x:[438, 160, 865][T % 3], y:m.h * 698 - 105, vx:.15, vy:-.5, t:0, life:80, z:7, k:'240,240,255' }); }
  if (m.id === 'san-thuong' && T % 240 === 0) for (let i = 0; i < 5; i++) amb.push({ x:200 - i * 22, y:250 + Math.abs(i - 2) * 9, vx:1.1, vy:-.12, t:0, life:900, bird:1 });
  if (m.id === 'ruong' && T % 26 === 0) amb.push({ x:Math.random() * 1240, y:120, vx:-.5 - Math.random() * .5, vy:.7, t:0, life:600, z:4, k:T % 52 ? '120,180,60' : '205,215,90', leaf:1 });
  if (m.id === 'tiem-net' && (T % 310 < 5 || T % 310 > 12 && T % 310 < 16)) { c.fillStyle = 'rgba(8,8,24,.4)'; c.fillRect(0, 0, 1240, 698 * m.h); }
  for (const p of amb) { const X = p.x | 0, Y = p.y | 0, q = p.t / p.life; if (p.bird) { c.fillStyle = '#4a2340'; const f = (T + p.x | 0) % 20 < 10 ? 2 : -2; c.fillRect(X - 5, Y - f, 5, 2); c.fillRect(X, Y, 2, 2); c.fillRect(X + 2, Y - f, 5, 2); } else if (p.leaf) { c.fillStyle = `rgb(${p.k})`; c.fillRect(X + Math.sin(p.t * .06) * 9, Y, 5, 3); } else { const z = p.z + q * 16; c.fillStyle = `rgba(${p.k},${.2 * (1 - q)})`; c.fillRect(X - z / 2, Y - z / 2, z, z); } }
}
// Thu phóng map đúng cỡ màn hình một lần rồi dùng lại, vì làm lại mỗi khung hình rất nặng
let lay = {};
function layer(m, cut, k) {
  const key = [m.id, m.im.naturalWidth, R, k].join(); if (lay.key === key) return lay; const q = m.im.naturalWidth / 1240;
  const mk = (sy, sh, z) => { const v = document.createElement('canvas'); v.width = Math.ceil(1240 * z * R); v.height = Math.ceil(sh * z * R); const g = v.getContext('2d', { alpha:false }); g.imageSmoothingQuality = 'high'; g.drawImage(m.im, 0, sy * q, 1240 * q, sh * q, 0, 0, v.width, v.height); return v; };
  return lay = { key, bg:mk(0, cut + 1, k), fl:mk(cut, 697 - cut, 1) };
}
// Online: vị trí bị sửa do tua lại được vẽ trượt dần về chỗ đúng thay vì giật. Chỉ đổi lúc vẽ, trả lại ngay sau đó.
const sm = { p:null, a:1 };
function draw() { if (!w) return; if (!rb && !sm.p) return paint(); const k = w.f.map(f => [f.x, f.y]); w.f.forEach((f, i) => { if (rb) f.x += slip[i]; const q = sm.p?.[i]; if (q && sm.a < 1 && Math.abs(q[0] - k[i][0]) < 60) { f.x += (q[0] - k[i][0]) * (1 - sm.a); f.y += (q[1] - k[i][1]) * (1 - sm.a); } }); try { paint(); } finally { w.f.forEach((f, i) => { f.x = k[i][0]; f.y = k[i][1]; }); } }
function paint() {
  if (!w) return; const [A, B] = w.f, gy = H - Math.min(58, H * .17), lim = W / 2, m = MAPS[cfg.map]; sharp(m); camx += ((A.x + B.x) / 2 - camx) * .2; const cx = Math.max(lim - 60, Math.min(STAGE + 60 - lim, camx)), ox = W / 2 - cx, sh = calm ? 0 : shake, sx = (Math.random() - .5) * sh | 0, sy = (Math.random() - .5) * sh | 0;
  c.setTransform(R, 0, 0, R, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.setTransform(R, 0, 0, R, sx * R, sy * R); c.imageSmoothingEnabled = true; const dark = w.dark > 0 || A.mv === 'ult' || B.mv === 'ult';
  // nền trôi chậm hơn sàn để có chiều sâu
  const hy = gy - 24, cut = Math.round(m.h * 698), k = Math.max(.8, (hy + 12) / cut), bx = W / 2 - 620 * k + (500 - cx) * .4; if (m.im.naturalWidth) { const L = layer(m, cut, k); c.drawImage(L.bg, bx, hy - cut * k, 1240 * k, (cut + 1) * k); c.save(); c.translate(bx, hy - cut * k); c.scale(k, k); ambient(m); c.restore(); c.drawImage(L.fl, ox - 120, hy, 1240, 697 - cut); }
  if (dark) { c.fillStyle = 'rgba(20,6,30,.78)'; c.fillRect(-20, -20, W + 40, H + 40); c.fillStyle = 'rgba(255,210,31,.5)'; for (let i = 0; i < 26; i++) { const y = (i * 53 + T * 3) % H; c.fillRect((i * 97 - T * 26 % 900 + 900) % (W + 200) - 100, y, 70 + i % 4 * 30, 2); } }
  for (const f of w.f) { c.fillStyle = 'rgba(15,8,12,.42)'; c.beginPath(); c.ellipse(f.x + ox, gy + 3, Math.max(14, 38 + f.y * .12), 6, 0, 0, 7); c.fill(); }
  for (const g of ghost) spr(c, g.id, g.n, g.x + ox, gy + 5 + g.y, g.face, { a:.42 * (1 - g.t / 12), alt:g.alt });
  for (const p of w.pr) if (p.k === 'man') spr(c, 'do', p.n === 7 ? 8 : [2, 3][(T / 5 + p.n | 0) % 2], p.x + ox, gy + 7 + (p.n % 3) * 3, Math.sign(p.vx), { alt:alt(w.f.indexOf(p.o)) });
  const order = A.mv || B.down ? [B, A] : [A, B];
  for (const f of order) { const p = pose(w, f), i = w.f.indexOf(f), o = {}; if (f.c.id === 'xanh' && f.mv === 'ult' && f.t > 15 && f.t < 98) { o.sx = 1.12 + Math.sin(T) * .04; o.sy = 1.12 - Math.sin(T) * .04; }
    if (p === 'hurt' && f.fall) o.rot = -.55 + Math.min(.4, f.vy * .05); if (p === 'crouch' && f.y === 0 && f.c.id === 'xanh') o.sy = .86;
    if (p === 'idle') o.sy = 1 + Math.sin((T + i * 40) * .1) * .008; const jx = w.stop && (p === 'hurt' || p === 'block') ? (T % 4 < 2 ? 2 : -2) : 0;
    o.alt = alt(i); if (f.c.boss) o.s = 1.28; if (f.inv > 0 && !f.mv && f.hp > 0 && T % 6 < 3) o.a = .45; if (p === 'ball') o.rot = f.x * .02 * f.face; if (p === 'spin') o.sx = Math.cos(f.t * .75) || .1; if (p === 'mad') { o.sx = 1.12 + Math.sin(T * 1.6) * .07; o.sy = 1.2 - o.sx * .1; }
    if (f.c.id === 'hong' && f.mv === 'ult') haoQuang(f, f.x + ox, gy);
    if (f.c.id === 'ca' && f.mv === 'ult') xoay(f, f.x + ox, gy, o); else if (f.c.id === 'vang' && f.mv === 'ult' && f.t >= 12) xeTai(f, f.x + ox, gy, o); else spr(c, f.c.id, frame(f.c.id, p, T + i * 20, f.walk), f.x + ox + jx, gy + 5 + f.y, f.face, o);
    if (ngheo(f)) ruoi(f.x + ox + jx, gy + f.y - (p === 'ko' ? 40 : 105));
    if (f.c.id === 'gau') gauFx(f, p, f.x + ox + jx, gy + 5 + f.y);
    if (f.rage >= 100 && T % 8 < 4 && !f.mv) for (let k = 0; k < 4; k++) { c.fillStyle = '#ffd21f'; c.fillRect(f.x + ox - 40 + (k * 23 + T * 2) % 80, gy + f.y - (T * 3 + k * 31) % 110, 3, 7); }
    if (f.c.id === 'hong' && f.mv === 'sp' && f.t > 12 && f.t < 24) { const q = (24 - f.t) / 12, x0 = f.x + ox + f.face * 48, y = gy - 82; c.fillStyle = `rgba(255,255,255,${q})`; c.beginPath(); c.moveTo(x0, y - 2); c.lineTo(x0 + f.face * 200, y - 9 * q - 1); c.lineTo(x0 + f.face * 214, y); c.lineTo(x0 + f.face * 200, y + 9 * q + 1); c.lineTo(x0, y + 2); c.fill(); c.fillStyle = `rgba(255,61,120,${q})`; c.fillRect(Math.min(x0, x0 + f.face * 204), y - 2, 204, 4); }
    if (f.c.id === 'ca' && f.mv === 'sp' && armL(f.t) > 0) arm(f, f.x + ox, gy - 46, armL(f.t));
    if (f.c.id === 'meo' && f.mv === 'ult' && f.t > 15 && f.t < 90) { // tia sáng trắng ngang tầm đầu, kéo hết màn hình
      const x0 = f.x + ox + f.face * 30, x1 = f.face > 0 ? W + 20 : -20, y = gy - 92, k = Math.min(1, (f.t - 15) / 5) * Math.min(1, (90 - f.t) / 6), h = (15 + Math.sin(T * .9) * 4) * k;
      c.save(); c.globalCompositeOperation = 'lighter'; for (const [m, a] of [[3.2, .18], [1.8, .35], [1, .95]]) { c.fillStyle = `rgba(255,${m > 1 ? 244 : 255},${m > 1 ? 190 : 255},${a})`; c.fillRect(Math.min(x0, x1), y - h * m / 2, Math.abs(x1 - x0), h * m); }
      for (let q = 0; q < 14; q++) { const an = q / 14 * 6.283 + T * .05, L = (34 + (q * 37 % 30)) * k; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + Math.cos(an) * L, y + Math.sin(an) * L); c.stroke(); } c.restore(); }
    if (f.c.id === 'xanh' && f.mv === 'ult' && f.t > 16 && f.t < 96) { for (let k = 0; k < 4; k++) { const q = (f.t * .03 + k / 4) % 1; c.lineWidth = 5; c.strokeStyle = `rgba(150,220,255,${1 - q})`; c.beginPath(); c.arc(f.x + ox, gy - 60, 50 + q * 190, 0, 7); c.stroke(); } } }
  for (const p of w.pr) if (p.k === 'tien') { // cọc tiền
    const x = p.x + ox, y = gy + p.y, z = p.r / 20; c.save(); c.translate(x, y); c.rotate(p.n % 2 ? .3 : -.25); c.scale(z, z); c.fillStyle = INK; c.fillRect(-27, -16, 54, 32); c.fillStyle = '#4fae62'; c.fillRect(-24, -13, 48, 26); c.fillStyle = '#c9f0c4'; c.fillRect(-20, -9, 40, 18); c.fillStyle = '#f2d36b'; c.fillRect(-6, -13, 12, 26); c.restore(); }
  for (const p of w.pr) { const x = p.x + ox, y = gy + p.y; if (p.k === 'dep') depLao(x, y, p.d); else if (p.k === 'gao') doXom(x, y, p.n); else if (p.k === 'gio') luoiGio(x, y, Math.sign(p.vx) || 1); else if (p.k === 'banh') banhCa(x, y, Math.sign(p.vx) || 1, Math.sin(T * .35) * .5); else if (p.k === 'brick') { c.save(); c.translate(x, y); c.rotate(T * .3); c.fillStyle = INK; c.fillRect(-15, -9, 30, 18); c.fillStyle = '#b8483a'; c.fillRect(-13, -7, 26, 14); c.fillStyle = '#dd7a62'; c.fillRect(-13, -7, 26, 4); c.restore(); } else if (p.k === 'heart') { const r = 15 + Math.sin(T * .5) * 2; heart(x - p.vx * 5, y, r * .6, 'rgba(255,120,150,.5)'); heart(x, y, r + 3, INK); heart(x, y, r, '#ff3d63'); c.fillStyle = '#fff'; c.fillRect(x - 8, y - 8, 4, 4); } }
  for (const p of fx) { const x = p.x + ox, y = gy + p.y, q = p.t / p.life; if (p.k === 'star') { const r = p.r * (.5 + q * .7); for (const [m, k] of [[1.15, INK], [1, p.col], [.5, '#fff']]) { c.fillStyle = k; c.beginPath(); for (let i = 0; i < 16; i++) { const z = r * m * (i % 2 ? .38 : 1), a = i * Math.PI / 8 + p.x; c.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z); } c.fill(); } } else { c.fillStyle = p.k === 'd' ? `rgba(239,220,180,${1 - q})` : p.col; const z = p.k === 'd' ? 5 + q * 7 : 4; c.fillRect(x - z / 2 | 0, y - z / 2 | 0, z, z); } }
  if (flash) { c.fillStyle = `rgba(255,255,255,${flash / 9})`; c.fillRect(-20, -20, W + 40, H + 40); }
  c.setTransform(R, 0, 0, R, 0, 0); if (vsT > 0) return vsDraw(m); hud();
  if (msg && !w.over && (cfg.kind === 'net' || cfg.kind === 'two' && msg.t < 62) && (msg.t < 62 || w.t < 90)) w.f.forEach((f, i) => { if (cfg.kind === 'net' && i !== cfg.side) return; txt(cfg.kind === 'net' ? 'Bạn' : i + 1, f.x + ox, gy + f.y - 140 + Math.sin(T * .15) * 3, 14, '#ffd21f'); });
  if (ult) { const f = w.f[ult.who], d = ult.who ? 1 : -1, x = Math.max(0, 1 - ult.t / 9) * W * d, y = H * .36; c.save(); c.translate(x, 0); c.fillStyle = ult.who ? '#2257c9' : '#c4261d'; c.fillRect(0, y - 44, W, 88); c.fillStyle = '#ffd21f'; c.fillRect(0, y - 48, W, 4); c.fillRect(0, y + 44, W, 4); c.save(); c.beginPath(); c.rect(0, y - 44, W, 88); c.clip(); spr(c, f.c.id, { xanh:13, meo:11, cam:9, ca:16, ly:14, u:7, vang:14, hong:7, cho:15, gau:15, vit:15, rach:15 }[f.c.id] || 0, ult.who ? W - 70 : 70, y + ({ xanh:130, meo:215, cam:203, ca:120, ly:165, u:148, vang:118, hong:200, cho:92, gau:190, vit:172, rach:150 }[f.c.id] || 250), -d, { s:{ xanh:1.5, meo:1.9, cam:1.9, ca:1.35, ly:1.7, u:1.7, vang:1.6, hong:2.2, cho:1.6, gau:1.7, vit:1.7, rach:1.7 }[f.c.id] || 2.2, alt:alt(ult.who) }); c.restore(); txt(f.c.ult, ult.who ? (W - 130) / 2 : (W + 130) / 2, y + 10, 30, '#fff', 'center', INK, W - 160); c.restore(); }
  if (msg && !fin && (w.over ? msg.t < 190 : msg.t < 62)) { const q = msg.big ? Math.max(1, 2.4 - (msg.t - 60) / 8) : 1; txt(msg.s, W / 2, H * .48, (msg.big ? 74 : 46) * q, '#ffd21f', 'center', '#7d120e', msg.big ? undefined : W * .9); if (msg.big && w.win >= 0 && w.f[w.win].hp >= w.f[w.win].c.hp - .1) txt('KHÔNG MẤT GIỌT!', W / 2, H * .48 + 40, 24, '#fff'); }
  if (rb && net) txt(`Ping ${Math.round(net.ow)} ms${T - net.emSeen < 90 ? '' : ' · mạng phụ'}`, W / 2, H - 9, 11, net.ow > 220 ? '#ff9d8a' : '#fff');
  if (rb && stall > 40) txt('Bên kia đang lag, chờ xíu…', W / 2, H * .7, 15, '#fff'); if (fin) win();
}
function vsDraw(m) { const q = Math.max(0, (vsT - 96) / 14), o = Math.max(0, (8 - vsT) / 8); c.globalAlpha = 1 - o; c.fillStyle = 'rgba(12,8,24,.5)'; c.fillRect(0, 0, W, H); const s = Math.max(1.35, Math.min(2.2, W / 260)), t = W * .12;
  [0, 1].forEach(i => { const d = (i ? 1 : -1) * q * W; c.fillStyle = INK; c.beginPath(); if (i) { c.moveTo(W + d, H * .2); c.lineTo(W / 2 + t + d - 5, H * .2); c.lineTo(W / 2 - t + d - 5, H * .8); c.lineTo(W + d, H * .8); } else { c.moveTo(d, H * .2); c.lineTo(W / 2 + t + d + 5, H * .2); c.lineTo(W / 2 - t + d + 5, H * .8); c.lineTo(d, H * .8); } c.fill(); c.save(); c.beginPath(); if (i) { c.moveTo(W + d, H * .2 + 5); c.lineTo(W / 2 + t + d, H * .2 + 5); c.lineTo(W / 2 - t + d, H * .8 - 5); c.lineTo(W + d, H * .8 - 5); } else { c.moveTo(d, H * .2 + 5); c.lineTo(W / 2 + t + d, H * .2 + 5); c.lineTo(W / 2 - t + d, H * .8 - 5); c.lineTo(d, H * .8 - 5); } c.fillStyle = i ? '#2257c9' : '#c4261d'; c.fill(); c.clip(); const id = CHARS[cfg.c[i]].id; spr(c, id, id === 'xanh' ? 0 : 6, W * (i ? .78 : .22) + d, H * .8 + (id === 'xanh' ? 24 : 70) * s, i ? -1 : 1, { s, alt:alt(i) }); c.restore(); txt(cfg.names[i], (i ? W - 14 : 14) + d, H * .8 + 26, 20, '#fff', i ? 'right' : 'left', INK, W * .46); });
  txt('VS', W / 2, H * .5 + 22, 62 * (1 + q), '#ffd21f', 'center', '#7d120e'); txt(m.name, W / 2, H * .13, 22, '#fff', 'center', INK, W * .9); c.globalAlpha = 1; }
function bar(x, y, bw, v, g, flip) { c.fillStyle = INK; c.fillRect(x - 3, y - 3, bw + 6, 18); c.fillStyle = '#fff8e4'; c.fillRect(x - 1, y - 1, bw + 2, 14); c.fillStyle = '#8c1410'; c.fillRect(x, y, bw, 12); const a = Math.ceil(bw * g / 100), b = Math.ceil(bw * v / 100); c.fillStyle = '#ff7a3d'; c.fillRect(flip ? x : x + bw - a, y, a, 12); c.fillStyle = v < 25 && T % 16 < 8 ? '#ff4b2e' : '#ffd21f'; c.fillRect(flip ? x : x + bw - b, y, b, 12); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(flip ? x : x + bw - b, y + 2, b, 2); }
function hud() {
  const m = 10, bw = (W - 2 * m - 50) / 2 | 0; w.f.forEach((f, i) => { const x = i ? W - m - bw : m; bar(x, 14, bw, f.hp / f.c.hp * 100, Math.min(100, show[i] / f.c.hp * 100), i); txt(cfg.names[i], i ? W - m : m, 46, 13, '#fff', i ? 'right' : 'left');
    if (boss) { if (!i) txt('Đã hạ ' + boss.n + ' trùm', m, 62, 12, '#ffd21f', 'left'); } else if (cfg.kind !== 'train') for (let k = 0; k < 2; k++) { const q = i ? x + 8 + k * 16 : x + bw - 8 - k * 16; c.fillStyle = INK; c.beginPath(); c.arc(q, 40, 7, 0, 7); c.fill(); c.fillStyle = wins[i] > k ? '#ffd21f' : '#6d5a50'; c.beginPath(); c.arc(q, 40, 4.5, 0, 7); c.fill(); }
    // thanh nộ
    const rw = Math.min(170, W * .36) | 0, rx = i ? W - m - rw : m, ry = H - 16, full = f.rage >= 100; c.fillStyle = INK; c.fillRect(rx - 3, ry - 3, rw + 6, 14); c.fillStyle = '#4b2b27'; c.fillRect(rx, ry, rw, 8); const z = rw * f.rage / 100 | 0; c.fillStyle = full ? (T % 10 < 5 ? '#fff' : '#ff4b2e') : '#ff9d1f'; c.fillRect(i ? rx + rw - z : rx, ry, z, 8); c.fillStyle = INK; for (let k = 1; k < 4; k++) c.fillRect(rx + rw * k / 4 | 0, ry, 2, 8);
    if (!i || cfg.kind === 'two' || W > 500) txt(full ? 'ĐẦY NỘ!' : 'Nộ', i ? W - m : m, ry - 6, 12, full ? '#ffd21f' : '#fff', i ? 'right' : 'left');
    const q = cb[i]; if (q && q.n > 1 && q.t < 75) { const s = Math.max(1, 1.5 - q.t / 12), X = i ? W - m : m, al = i ? 'right' : 'left'; txt(`${q.n} HIT`, X, W < 500 ? 134 : 88, 26 * s, '#ffd21f', al, '#7d120e'); txt(`${Math.round(q.d)} máu`, X, W < 500 ? 150 : 104, 11, '#fff', al); } else if (q && q.c && q.t < 45) txt('PHẢN ĐÒN!', i ? W - m : m, W < 500 ? 130 : 84, 15, '#9fd0ff', i ? 'right' : 'left'); });
  c.fillStyle = INK; c.fillRect(W / 2 - 21, 8, 42, 30); txt(cfg.kind === 'train' ? '∞' : Math.max(0, Math.ceil(w.time / 60)), W / 2, 32, 23, '#fff');
  if (cfg.kind === 'train' && hist.length) hist.slice(-Math.min(12, W / 30 | 0)).forEach((k, i) => { const x = 22 + i * 25, y = 128; c.fillStyle = INK; c.fillRect(x - 11, y - 11, 22, 22); txt(({ l:'←', r:'→', u:'↑', d:'↓', p:isT() ? '●' : 'J', k:isT() ? '●' : 'K', x:isT() ? '★' : 'L' })[k], x, y + 5, 13, k === 'p' ? '#ff9d8a' : k === 'k' ? '#9fd0ff' : k === 'x' ? '#ffd21f' : '#fff'); });
}
function win() { c.fillStyle = '#c4261d'; c.fillRect(0, 0, W, H); c.fillStyle = '#a81c15'; for (let i = -H; i < W; i += 36) { c.beginPath(); const o = (T * .6) % 36; c.moveTo(i + o, H); c.lineTo(i + o + 16, H); c.lineTo(i + o + 16 + H, 0); c.lineTo(i + o + H, 0); c.fill(); } const id = CHARS[fin.id].id, x = (W < 500 ? W / 2 : Math.min(W * .3, 170)) - Math.max(0, 1 - fin.t / 12) * 200; spr(c, id, FR[id].win, x, H * .5 + 145, 1, { s:id === 'xanh' ? 1.75 : 1.85, alt:alt(fin.k) }); const tx = W < 500 ? W / 2 : W * .68, ty = W < 500 ? H * .16 : H * .34, mw = W < 500 ? W * .92 : W * .56; txt(fin.title || (fin.i < 0 ? 'Hoà kèo!' : cfg.names[fin.k] + ' thắng!'), tx, ty, 32, '#ffd21f', 'center', '#7d120e', mw); c.font = '15px "Be Vietnam Pro",sans-serif'; const tw = Math.min(mw, c.measureText(fin.q).width + 28), by = ty + 20; c.fillStyle = INK; c.fillRect(tx - tw / 2 - 3, by - 3, tw + 6, 40); c.fillStyle = '#fff8e4'; c.fillRect(tx - tw / 2, by, tw, 34); c.fillStyle = INK; c.textAlign = 'center'; c.fillText(fin.q, tx, by + 22, tw - 10); }

/* ---------- Trang chủ ---------- */
$('vs').innerHTML = CHARS.map((h, i) => `<article><canvas width="400" height="400" data-v="${h.id}"></canvas><div><h2>${h.name}</h2><p>${['Đời vả cho xanh mặt nhưng trong túi lúc nào cũng thủ sẵn cục gạch. Chọc nó điên lên là nó lăn ra ăn vạ ngay tại chỗ, đứng gần chỉ có nước ăn đòn theo.', 'Ăn đấm tới tấp mà mặt vẫn cười tươi như không có chuyện gì. Bình thường hay thả tim từ xa làm màu, tới lúc căng là réo cả làng kéo sang ủi phẳng sân.', 'Nhỏ con, chạy lẹ nhưng tay ngắn tũn. Khỏi cần né cho mệt — cứ giơ mặt ra hứng trọn đòn rồi vả ngược lại, đủ nộ thì xả nguyên tia sáng chân lý chói mù mắt.', 'Hoàng thượng hệ võ đài, mặt hầm hầm như sắp đòi nợ. Chuyên cúi người né đòn rồi móc thẳng vào cằm, mà lỡ dính cú đầu trong chuỗi 7 đấm thì cứ xác định ngồi xem phim.', 'Mặt ngơ ngơ tưởng hiền lắm, ai ngờ thò tay dài ngoằng lôi cổ từ đầu bên kia sàn. Lúc sung sức còn ôm nguyên con cá khổng lồ quay như chong chóng. (Vẽ theo sticker của tác giả rednote ID 873196841.)', 'Hệ "thôi xin đấy", ném gạch hay bắn tim tới cũng xua tay trả về nơi sản xuất hết. Không thích đấm đá tay chân, giàu thì cứ gọi mưa cọc tiền thả vỡ đầu đối thủ cho nhàn.', 'Đi hơi chậm vì nặng vía, nhưng đòn nào ra đòn nấy đau điếng. Hay quăng bánh cá nảy tưng tưng phá nhịp, tới lúc tức mình là cuộn tròn biến thành xe lu cán qua cán lại.', 'Năng lượng dư thừa không biết xả đâu, cứ nhảy xoay vòng phi thẳng vào mặt người ta. Nóng máu lên là nhảy lên lái hẳn con xe tải vàng ủi không phanh.', 'Mặt liệt như mất kết nối với thế giới, đứng từ xa chỉ tay một phát cũng dính đòn. Đừng thấy nó im ỉm mà áp sát — nó gồng lên nổ hào quang là bay màu cả khúc.', 'Mắt lác nhìn hai bên nhưng tông thì chưa bao giờ trượt. Lái xe trượt lao thẳng như mất phanh, còn khi đứt xích là hoá chó điên lao vào cắn không cho thở.', 'Mặt đúng kiểu chán chẳng buồn nói chuyện, chỉ thích giải quyết bằng bạt tai. Tát lẻ đã rát mà vào chuỗi vả liên hoàn thì đối thủ chỉ biết đứng im nghe tiếng gió.', 'Ngồi mài dao cả ngày mà mặt tỉnh bơ, hỏi gì cũng im. Đứng xa thì chém gió bay tới tận nơi, còn khi nó bảo mài xong rồi đó thì chạy lẹ, không là ăn nguyên chuỗi dao phay.', 'Áo rách tả tơi, mặt mũi bất cần đời. Ném chiếc dép tổ ong bay ra rồi còn vòng về, né một lần chưa xong. Càng gần hết máu đánh càng đau, còn nó chìa bát ra xin là cả xóm quăng nồi niêu gạo mắm tới giúp.'][i]}</p></div></article>`).join('');
$('mapl').innerHTML = MAPS.map(m => `<li style="background-image:url(art/map-${m.id}.webp);--p:${m.p}">${m.name}</li>`).join('');
const moves = () => $('moves').innerHTML = LIST.map(([n, k], i) => `<tr><td>${i === 5 ? 'Chiêu riêng của từng meme (quăng gạch, bắn tim, phản đòn, dội đạn, lôi cổ…)' : typeof n === 'function' ? 'Xả tuyệt chiêu' : n}</td><td>${k.map(q => q === '+' ? ' + ' : `<kbd class="${q}">${(isT() ? TK : KEY)[q] || q}</kbd>`).join('')}</td></tr>`).join('');
$('nick').value = store.get('nick', '') || ['Tay mơ', 'Báo thủ', 'Dân chơi', 'Gà chiến'][Math.random() * 4 | 0] + ' ' + (10 + Math.random() * 89 | 0); $('nick').onchange = () => store.set('nick', nick()); $('lv').value = String(store.get('lv', 0)); $('lv').onchange = e => store.set('lv', e.target.value);
const local = k => () => { wake(); lob?.stop(); cfg.kind = k; select(); };
$('bBot').onclick = $('wBot').onclick = local('bot'); $('bTrain').onclick = local('train'); $('bBoss').onclick = local('boss'); $('bTwo').onclick = local('two');
$('bFind').onclick = () => { wake(); wmode = 'find'; since = Date.now(); go('wait'); if (lob && room?.mode !== 'p2p') lob.find(); waitUI(); };
$('bRoom').onclick = $('wRoomGo').onclick = () => { wake(); joinRoom(hex()); };
$('wX').onclick = home; $('wJoin').onsubmit = e => { e.preventDefault(); const k = $('inCode').value.trim().toLowerCase(); if (!/^[a-z0-9]{5}$/.test(k)) return toast('Mã phòng phải đủ 5 ký tự (chữ hoặc số) nha.'); $('inCode').value = ''; joinRoom(k); };
const copy = f => async () => { const s = f(); try { await navigator.clipboard.writeText(s); toast('Đã copy: ' + s); } catch { toast(s); } };
$('bCopy').onclick = copy(() => LINK + '?phong=' + $('code').textContent.toLowerCase()); $('bCopy2').onclick = copy(() => $('code').textContent);
const readRoomFromUrl = () => {
  try {
    const q = new URLSearchParams(location.search);
    const qp = (q.get('phong') || q.get('room') || '').trim().toLowerCase();
    if (/^[a-z0-9]{5}$/.test(qp)) return qp;
  } catch {}
  const m = /^#phong-([a-z0-9]{5})(?:[&?].*)?$/i.exec(location.hash);
  return m ? m[1].toLowerCase() : '';
};
const hash = () => { const code = readRoomFromUrl(); if (code && (scr === 'home' || scr === 'wait')) joinRoom(code); }; addEventListener('hashchange', hash);
$('again').onclick = () => { wake(); if (cfg.kind === 'net') { net = newSel(net.n + 1, { n:net.n, r:round, h:rb.packet() }); cfg.c[1 - cfg.side] = -1; select(); } else start(); }; $('swap').onclick = select; $('back').onclick = home; $('quit').onclick = () => cfg.kind === 'net' ? home() : select();
const mt = () => { $('mute').textContent = muted ? 'Bật tiếng' : 'Tắt tiếng'; $('mute').setAttribute('aria-pressed', muted); }; mt(); $('mute').onclick = e => { wake(); muted = !muted; store.set('mute', muted); mt(); e.currentTarget.blur(); };

/* ---------- Điều khiển ---------- */
const K1 = { KeyA:'l', KeyD:'r', KeyW:'u', KeyS:'d', KeyJ:'p', KeyK:'k', KeyL:'x' }, K2 = { ArrowLeft:'l', ArrowRight:'r', ArrowUp:'u', ArrowDown:'d', Comma:'p', Period:'k', Slash:'x', Numpad1:'p', Numpad2:'k', Numpad3:'x' };
const press = (i, k, on) => { if (on && !inp[i][k]) { edge[i][k] = 1; lat[i][k] = 'pkx'.includes(k) ? 3 : 1; if (!i) { hist.push(k); if (hist.length > 24) hist.shift(); } } inp[i][k] = on; };
addEventListener('keydown', e => { if (scr !== 'fight' || fin || e.metaKey || e.ctrlKey) return; const a = K1[e.code], b = K2[e.code]; if (!a && !b) return; e.preventDefault(); if (!e.repeat) press(b && cfg.kind === 'two' ? 1 : 0, a || b, true); });
addEventListener('keyup', e => { const a = K1[e.code], b = K2[e.code]; if (a || b) press(b && cfg.kind === 'two' ? 1 : 0, a || b, false); });
addEventListener('blur', () => { inp[0] = {}; inp[1] = {}; });
const touch = () => { if (!isT()) { document.body.classList.add('touch'); moves(); } }; if (matchMedia('(pointer:coarse)').matches) touch(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch(); }); moves();
const stick = $('stick'); let sid = null;
const mv = e => { if (e.pointerId !== sid) return; const r = stick.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y), a = Math.atan2(y, x), on = d > 16, q = Math.min(1, 42 / (d || 1)); $('nub').style.transform = `translate(${x * q}px,${y * q}px)`; const cs = Math.cos(a), sn = Math.sin(a); for (const [k, v] of [['r', cs > .42], ['l', cs < -.42], ['d', sn > .42], ['u', sn < -.55]]) press(0, k, on && v); };
const off = e => { if (e.pointerId !== sid) return; sid = null; $('nub').style.transform = ''; for (const k of 'lrud') press(0, k, false); };
stick.onpointerdown = e => { e.preventDefault(); sid = e.pointerId; stick.setPointerCapture(sid); mv(e); }; stick.onpointermove = mv; stick.onpointerup = stick.onpointercancel = off;
document.querySelectorAll('#btns button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); press(0, b.dataset.k, true); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => press(0, b.dataset.k, false); }); $('pad').oncontextmenu = e => e.preventDefault();

/* ---------- Nhịp chạy ---------- */
let last = performance.now(), acc = 0;
function pump() { const n = performance.now(); acc = Math.min(250, acc + n - last); last = n; while (acc >= 16.6) { acc -= 16.667; if (hold) continue; T++; netIn(); if (scr === 'fight' && w) { if (fin) fin.t++; else tick(); } netOut(); } }
function loop() { requestAnimationFrame(loop); pump(); if (scr === 'fight') { if (vsT > 0 !== loop.vs) $('tools').classList.toggle('off', loop.vs = vsT > 0); draw(); if (w) { const on = w.f[cfg.side].rage >= 100; if (on !== loop.on) $('bX').classList.toggle('rdy', loop.on = on); } } else if (scr === 'select' && T % 8 < 2) cards(); }
// Tab bị che thì trình duyệt ngừng vẽ; nhịp từ worker giữ trận online chạy tiếp cho đối thủ
try { const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)']))); wk.onmessage = () => { if (performance.now() - last > 40) pump(); }; } catch {}
requestAnimationFrame(loop); hash(); connect(); thumbs();
// Lúc rảnh thì tải sẵn các bộ hình vào bộ nhớ đệm của trình duyệt (chưa mở ảnh ra), để lúc chọn nhân vật hiện ngay
setTimeout(async () => { for (const id in SRC) { try { await fetch(`art/${SRC[id][0]}.webp`); } catch {} } }, 4000); document.fonts?.load('20px Bungee');
window.__t = { get w() { return w; }, get cfg() { return cfg; }, get rb() { return rb; }, get lob() { return lob; }, get net() { return net; }, get fin() { return fin; }, tick, press, draw, start, set hold(v) { hold = v; } };
}