// Luật đối kháng, không đụng DOM. 60 bước mỗi giây. Mặt đất y=0, lên trên là số âm.
const CHARS = [
  { id:'xanh', name:'Mặt Xanh', hp:100, spd:2.5, back:2.1, sp:'Quăng gạch', ult:'Gào khóc ăn vạ' },
  { id:'do', name:'Anh Đơ', hp:100, spd:2.8, back:2.3, sp:'Bắn tim', ult:'Cả làng ra đấm' },
  // q: đòn thường ra sớm hơn f khung, tầm và lực nhân theo rx, dmg
  { id:'meo', name:'Mèo Chói', hp:92, spd:3.3, back:2.8, sp:'Giơ mặt phản đòn', ult:'Tia sáng chân lý', q:{ f:2, rx:.9, dmg:1.05 } },
  { id:'cam', name:'Mèo Cam', hp:100, spd:3, back:2.6, sp:'Lách người móc hàm', ult:'Bảy cú vào mỏ', q:{ f:2, rx:1, dmg:1.08 } },
  { id:'ca', name:'Mèo Cá', hp:100, spd:2.7, back:2.3, sp:'Tay dài lôi cổ', ult:'Quẩy cá tơi bời' },
  { id:'ly', name:'Hải Ly', hp:105, spd:2.9, back:2.4, sp:'Thôi xin đấy', ult:'Đập tiền vào mặt' },
  { id:'u', name:'Mèo Ú', hp:102, spd:2.2, back:1.9, sp:'Quăng bánh cá', ult:'Xe lu mèo ú' },
  { id:'vang', name:'Thỏ Vàng', hp:106, spd:3.2, back:2.7, sp:'Phi thân xoay vòng', ult:'Xe tải mất phanh' },
  { id:'hong', name:'Thỏ Hồng', hp:103, spd:2.7, back:2.3, sp:'Chỉ mặt đặt tên', ult:'Hào quang cực gắt' },
  { id:'cho', name:'Chó Chi', hp:109, spd:3.2, back:2.7, sp:'Tông xe trượt', ult:'Chó điên mất xích' },
  { id:'gau', name:'Gấu Trúc', hp:110, spd:2.9, back:2.5, sp:'Bạt tai', ult:'Vả cho tỉnh ngủ', q:{ f:2, rx:1.05, dmg:1.08 } },
  { id:'vit', name:'Vịt Mài Dao', hp:105, spd:2.9, back:2.5, sp:'Chém gió', ult:'Mài xong rồi đó', q:{ f:1, rx:1.04, dmg:1.06 } },
  { id:'rach', name:'Chó Rách', hp:104, spd:2.8, back:2.4, sp:'Ném dép tổ ong', ult:'Cả xóm góp gạo' }, // dưới 30% máu thì đánh đau hơn 15%
];
// f: [đến khung, dáng]. on..off: khung gây sát thương. rx: tầm. hy: độ cao đòn. lv: low phải ngồi đỡ, high phải đứng đỡ.
// next: phím nối đòn, chỉ nối được khi đòn trước đã chạm đối thủ.
const MV = {
  p1:{ f:[[4,'pw'],[10,'punch'],[99,'pf']], on:5, off:8, end:17, dmg:4, rx:84, hy:-72, stun:18, kb:2.6, next:{ p:'p2', k:'k2' } },
  p2:{ f:[[4,'pw'],[10,'punch'],[99,'pf']], on:5, off:8, end:18, dmg:4, rx:88, hy:-72, stun:20, kb:2.6, next:{ p:'p3', k:'k3' } },
  p3:{ f:[[5,'crouch'],[20,'upper'],[99,'idle']], on:6, off:12, end:32, dmg:8, rx:74, hy:-80, stun:20, kb:1.6, lift:9.5, big:1 },
  k1:{ f:[[6,'pw'],[15,'kick'],[99,'idle']], on:7, off:11, end:25, dmg:7, rx:98, hy:-84, stun:21, kb:3.6, next:{ p:'p2', k:'sw' } },
  k2:{ f:[[5,'pw'],[14,'kick'],[99,'idle']], on:6, off:10, end:24, dmg:6, rx:98, hy:-76, stun:21, kb:3, next:{ p:'p3', k:'sw' } },
  k3:{ f:[[6,'pw'],[18,'kick'],[99,'idle']], on:7, off:11, end:29, dmg:9, rx:104, hy:-76, stun:22, kb:8, lift:5, big:1 },
  up:{ f:[[4,'crouch'],[20,'upper'],[99,'idle']], on:5, off:13, end:35, dmg:8, rx:70, hy:-95, tall:1, stun:20, kb:1.6, lift:9.5, big:1 },
  sw:{ f:[[6,'crouch'],[17,'sweep'],[99,'crouch']], on:7, off:11, end:28, dmg:6, rx:104, hy:-14, lv:'low', stun:18, kb:2.5, lift:4, duck:1 },
  jp:{ f:[[99,'punch']], on:4, off:14, end:99, dmg:6, rx:80, hy:-50, lv:'high', stun:20, kb:2.5, air:1 },
  jk:{ f:[[99,'kick']], on:5, off:16, end:99, dmg:7, rx:88, hy:-45, lv:'high', stun:21, kb:3, air:1 },
  fk:{ f:[[5,'crouch'],[99,'kick']], on:7, off:26, end:99, dmg:10, rx:86, hy:-55, stun:22, kb:6, lift:6, big:1, air:1, sp:1 },
  sp:{ f:[[13,'tw'],[27,'throw'],[99,'idle']], end:36, sp:1 },
  ult:{ end:110, sp:1 },
  slap:{ f:[[14,'slap'],[99,'idle']], on:2, off:8, end:26, dmg:14, rx:130, hy:-72, stun:24, kb:7, lift:6, big:1, sp:1 }, // tát trả sau khi Ăn trọn
};
// Combo đấm bốc của Mèo Cam, nhịp lấy theo GIF gốc (1 khung GIF = 4 bước). [bước, dáng, sát thương nếu là đòn]
const BOX = [[0, 'idle'], [8, 'duck'], [16, 'wind'], [26, 'hookR', 5], [36, 'wind'], [46, 'upper', 5], [55, 'wind'], [60, 'hookR', 5], [70, 'duck'], [76, 'hookL', 5], [84, 'duck'], [88, 'upper', 5], [96, 'wind'], [100, 'hookL', 5], [109, 'wind'], [116, 'hay', 12], [130, 'idle']];
// Mèo Cá: độ dài cánh tay ở bước t của chiêu Tay dài, và các bước con cá quét trúng khi Cá quay (mỗi vòng 12 bước)
const armL = t => t < 14 || t > 32 ? 0 : t <= 20 ? (t - 13) * 33 : t <= 23 ? 231 : (32 - t) * 25;
const SPIN = [20, 32, 44, 56, 68, 80, 92];
const LECH = [0, -34, 30, 0, 38, -26, 14, -38, 24, 0]; // Mưa tiền: cọc tiền thứ n rơi lệch bao nhiêu so với đối thủ
const MUA = p => p.k === 'man' || p.k === 'tien' || p.k === 'gao'; // vật bay thuộc tuyệt chiêu: không bị triệt tiêu, không dội được
const TUNE = {}; // bảng đòn đã chỉnh cho nhân vật có q, tính một lần
const mvOf = (c, k) => { const b = MV[k]; if (!c.q || !b.dmg || b.air || k === 'slap') return b; const t = TUNE[c.id] ||= {}; return t[k] ||= { ...b, on:Math.max(3, b.on - c.q.f), off:b.off - c.q.f, end:b.end - c.q.f * 3, rx:b.rx * c.q.rx, dmg:b.dmg * c.q.dmg }; };
// Nhân tay thay vì dùng luỹ thừa để mọi trình duyệt ra đúng một số (hai máy online phải tính giống hệt nhau)
const SCALE = [1]; for (let i = 1; i < 10; i++) SCALE.push(SCALE[i - 1] * .87);
const STAGE = 1000, G = .55;

const mk = (c, x, face) => ({ c, x, y:0, vx:0, vy:0, face, hp:c.hp, rage:0, mv:null, t:0, did:0, stun:0, bs:0, down:0, fall:false, inv:0, combo:0, cdmg:0, jug:0, duck:false, dash:0, walk:0, tok:[], pv:{}, inp:{}, name:'' });
const world = (a, b, view = 640) => ({ t:0, stop:0, dark:0, f:[mk(a, STAGE/2 - 85, 1), mk(b, STAGE/2 + 85, -1)], pr:[], ev:[], time:60 * 60, over:false, view });
const ev = (w, t, o = {}) => w.ev.push({ t, ...o });
const idx = (w, f) => w.f.indexOf(f);
const bodyH = D => D.duck || D.bs && D.inp.d ? 74 : 112;

const ngheo = f => f.c.id === 'rach' && f.hp > 0 && f.hp < f.c.hp * .3; // Chó Rách: càng thảm càng đau
function land(w, A, D, m, o = {}) { // đòn chạm đối thủ
  if (D.inv > 0 || D.down > 0 || D.hp <= 0 || (D.fall && D.jug >= 5 && !o.ult)) return 0;
  if (D.mv === 'sp' && D.c.id === 'meo' && D.t >= 3 && D.t <= 21 && D.y === 0 && m.lv !== 'low' && !o.ult) { // Ăn trọn: nhận đòn không mất máu, được nộ, tát trả. Đòn thấp và tuyệt chiêu thì không ăn được
    D.rage = Math.min(100, D.rage + 22); D.inv = 18; w.stop = 10; ev(w, 'parry', { x:D.x, y:D.y - 80, who:idx(w, D) });
    if (o.proj) D.t = 26; else { D.face = Math.sign(A.x - D.x) || D.face; D.mv = 'slap'; D.t = 0; D.did = 0; }
    return 2;
  }
  const dir = o.dir || Math.sign(D.x - A.x) || A.face;
  const away = dir > 0 ? D.inp.r : D.inp.l, low = !!D.inp.d;
  if (D.y === 0 && !D.mv && !D.stun && away && !(m.lv === 'low' && !low) && !(m.lv === 'high' && low)) {
    D.bs = 13; D.duck = low; D.vx = dir * 3; D.rage = Math.min(100, D.rage + 2.5); A.rage = Math.min(100, A.rage + 2);
    if (m.sp || o.ult) D.hp = Math.max(1, D.hp - m.dmg * .18);
    if (!o.proj && !m.air) A.vx = -dir * 1.6;
    w.stop = 4; ev(w, 'block', { x:D.x - dir * 26, y:D.y - 72 }); return 2;
  }
  const hurtNow = D.stun > 0 || D.fall; if (!hurtNow) { D.combo = 0; D.cdmg = 0; D.jug = 0; }
  const counter = D.mv && !hurtNow;
  D.combo++; if (D.fall) D.jug++;
  let dmg = m.dmg * (o.ult ? 1 : Math.max(.4, SCALE[Math.min(9, D.combo - 1)])) * (counter ? 1.2 : 1) * (A.c.pow || 1) * (ngheo(A) ? 1.15 : 1); // pow: trùm đánh đau hơn
  D.hp = Math.max(0, D.hp - dmg); D.cdmg += dmg;
  if (!o.ult) A.rage = Math.min(100, A.rage + dmg * 1.05);
  D.rage = Math.min(100, D.rage + dmg * .95); // ăn đòn cũng tích nộ
  D.mv = null; D.dash = 0; D.stun = m.stun; D.vx = dir * m.kb;
  if (m.lift || D.fall || D.y < 0 || D.hp <= 0) { D.fall = true; D.vy = -(m.lift || 4.5) * (D.jug > 1 ? .8 : 1) - (D.hp <= 0 ? 2 : 0); D.y = Math.min(D.y, -1); }
  if (!o.proj && !m.air && (D.x < 60 || D.x > STAGE - 60)) A.vx = -dir * 4;
  w.stop = m.big ? 9 : 6;
  ev(w, 'hit', { x:D.x - dir * 16, y:Math.min(D.y - 30, o.y ?? A.y + (m.hy || -70)), big:!!m.big || dmg > 8, who:idx(w, D), combo:D.combo, counter });
  return 1;
}

function start(w, A, k) { A.mv = k; A.t = 0; A.did = 0; A.duck = !!MV[k].duck; ev(w, 'move', { k, who:idx(w, A) }); }
const seq = (A, w, a, b, n) => { const q = A.tok, y = q.at(-1), x = q.at(-2); return x && y && x.k === a && y.k === b && w.t - x.t < n; };

// ↓ rồi → trong 28 khung, cho phép bấm hơi lố tay
const qcf = (A, w) => { let i = A.tok.length; while (i-- && w.t - A.tok[i].t < 28) if (A.tok[i].k === 'D') return A.tok.slice(i + 1).some(z => z.k === 'F'); return false; };
// Đọc phím thành chiêu. Trả về tên đòn hoặc null
function command(w, A, e) {
  if (A.y < 0) return e.k ? 'jk' : e.p ? 'jp' : null;
  if ((e.x || (e.p && A.inp.k) || (e.k && A.inp.p)) && A.rage >= 100) return 'ult';
  if (e.p && qcf(A, w) && !w.pr.some(p => p.o === A && !MUA(p))) return 'sp';
  if (e.k && seq(A, w, 'F', 'F', 24)) return 'fk';
  if (e.p) return A.inp.d ? 'up' : 'p1';
  if (e.k) return A.inp.d ? 'sw' : 'k1';
  return null;
}

const lan = f => f.c.id === 'u' && f.mv === 'ult' && f.t > 14 && f.t < 122 && f.n < 5; // đang lăn thì đi xuyên qua đối thủ
const dung = (A, D) => { if (A.did === 1 && D.hp > 0) { D.y = 0; D.vy = 0; D.fall = false; } }; // giữ đối thủ đứng để dính trọn chuỗi
const het = (A, k, m) => { // bước kết thúc đòn
  if (k !== 'ult') return m.end; const id = A.c.id, d = A.did;
  return id === 'cam' ? (d === 1 ? 136 : 58) : id === 'u' ? (A.n > 4 ? Math.min(126, A.ht + 24) : 126) : id === 'vang' ? (d === 1 ? 112 : d === 2 ? A.ht + 22 : 72) : id === 'hong' ? 94 : id === 'rach' ? 118 : id === 'vit' ? (d === 1 ? 128 : 68) : id === 'cho' || id === 'gau' ? (d === 1 ? 116 : 56) : m.end;
};
function lao(w, A, D, t, dx) {
  const bark = A.c.id === 'cho' ? 'bark' : 'swing'; if (t === 14) ev(w, bark); if (t >= 16 && t <= 30 && !A.did && dx > 52) A.vx = A.face * 10;
  if (!A.did && t >= 19 && t <= 32 && dx > -14 && dx < 92 && D.y > -80) A.did = land(w, A, D, { dmg:5, stun:30, kb:0, sp:1, hy:-50 }, { ult:1 });
  if (A.did === 1) {
    A.inv = Math.max(A.inv, 2); if (D.hp > 0 && t < 100) A.vx = Math.max(-9, Math.min(9, (dx - 60) * .3)) * A.face;
    if (t === 100 || t >= 36 && t <= 92 && (t - 36) % 8 === 0) { const last = t === 100; dung(A, D); if (!last && t % 16 === 4) ev(w, bark); land(w, A, D, { dmg:last ? 10 : 2.8, stun:30, kb:last ? 10 : .5, lift:last ? 9 : 0, big:last, sp:1, hy:-50 }, { ult:1 }); }
  }
}
function act(w, A, D, e) {
  const m = mvOf(A.c, A.mv), t = ++A.t, k = A.mv, dx = (D.x - A.x) * A.face;
  if (k === 'sp') {
    A.vx *= .7;
    if (A.c.id === 'meo') { if (t === 2) ev(w, 'taunt'); }
    else if (A.c.id === 'cam') { // cúi né (không trúng đòn), rồi lao vào móc
      A.duck = t < 10; if (t >= 2 && t <= 15) A.inv = Math.max(A.inv, 1); if (t === 9) ev(w, 'dash', { x:A.x });
      if (t >= 9 && t <= 17 && !A.did) A.vx = A.face * 7.5;
      if (!A.did && t >= 11 && t <= 18 && dx > -14 && dx < 84 && D.y > -70) A.did = land(w, A, D, { dmg:9, stun:24, kb:6, lift:5, big:1, sp:1, hy:-62 });
    }
    else if (A.c.id === 'ly') { // xua tay: dội ngược gạch và tim, đẩy lùi người đứng gần
      if (t === 9) ev(w, 'palm', { x:A.x + A.face * 58, y:-72 });
      if (t >= 5 && t <= 22) for (const p of w.pr) if (p.o === D && !MUA(p) && !p.did && (p.x - A.x) * A.face > -20 && (p.x - A.x) * A.face < 92) { p.o = A; p.d = A.face; p.n = 0; p.vx = A.face * 8; p.y = -76; p.vy = p.g ? -1.6 : 0; p.life = 120; ev(w, 'parry', { x:p.x, y:p.y, who:idx(w, A) }); }
      if (!A.did && t >= 9 && t <= 14 && dx > -14 && dx < 100 && -74 > D.y - bodyH(D) - 10 && -74 < D.y + 14) A.did = land(w, A, D, { dmg:8, stun:24, kb:11, big:1, sp:1, hy:-74 });
    }
    else if (A.c.id === 'u') { if (t === 14) { w.pr.push({ k:'banh', o:A, x:A.x + A.face * 44, y:-58, vx:A.face * 5, vy:-3, g:.3, r:14, life:130, m:{ dmg:8, stun:24, kb:4, big:1, sp:1 } }); ev(w, 'throw'); } } // bánh cá nảy trên sàn
    else if (A.c.id === 'rach') { if (t === 14) { w.pr.push({ k:'dep', o:A, d:A.face, n:0, x:A.x + A.face * 50, y:-66, vx:A.face * 8.4, vy:0, g:0, r:15, life:140, m:{ dmg:6, stun:22, kb:3, big:1, sp:1 } }); ev(w, 'throw'); } } // dép bay ra rồi quay về, mỗi lượt trúng được một lần
    else if (A.c.id === 'vit') { if (t === 14) { w.pr.push({ k:'gio', o:A, x:A.x + A.face * 58, y:-62, vx:A.face * 6.5, vy:0, g:0, r:18, life:90, m:{ dmg:8, stun:24, kb:4, big:1, sp:1 } }); ev(w, 'swing'); } } // luồng gió bay nhanh nhưng không hết màn
    else if (A.c.id === 'vang') { // nhảy xoay tới trước: qua được đòn thấp, ngồi xuống là né được
      if (t === 6) { A.vy = -7.5; A.y = -1; ev(w, 'jump', { x:A.x }); } if (t >= 6 && A.y < 0) A.vx = A.face * 4.6;
      if (!A.did && t >= 8 && t <= 26 && dx > -20 && dx < 82 && A.y - 50 > D.y - bodyH(D) - 10 && A.y - 50 < D.y + 14) A.did = land(w, A, D, { dmg:9, stun:24, kb:6, lift:5, big:1, sp:1, hy:-55 });
    }
    else if (A.c.id === 'hong') { // chỉ tay: trúng rất xa, phải đứng đỡ hoặc nhảy qua
      if (t === 13) ev(w, 'point', { x:A.x });
      if (!A.did && t >= 14 && t <= 17 && dx > -14 && dx < 250 && D.y > -46) A.did = land(w, A, D, { dmg:8, stun:22, kb:5, big:1, sp:1, lv:'high', hy:-60 });
    }
    else if (A.c.id === 'gau') { // bước tới vả một phát thật đau, ra đòn chậm
      if (t === 10) ev(w, 'swing'); if (t >= 6 && t <= 12) A.vx = A.face * 3.6;
      if (!A.did && t >= 12 && t <= 17 && dx > -14 && dx < 104 && D.y > -70) A.did = land(w, A, D, { dmg:11, stun:26, kb:8, lift:4, big:1, sp:1, hy:-74 });
    }
    else if (A.c.id === 'cho') { // lướt xe trượt tông thẳng
      if (t === 7) ev(w, 'dash', { x:A.x }); if (t >= 7 && t <= 25 && !A.did) A.vx = A.face * 8.6;
      if (!A.did && t >= 8 && t <= 25 && dx > -14 && dx < 76 && D.y > -58) A.did = land(w, A, D, { dmg:8, stun:24, kb:7, lift:5, big:1, sp:1, hy:-40 });
    }
    else if (A.c.id === 'ca') { // tay dài: trúng thì kéo đối thủ lại sát mình; ngồi xuống là né được
      if (t === 14) ev(w, 'arm');
      if (!A.did && t >= 14 && t <= 23 && dx > -14 && dx < armL(t) + 30 && -84 > D.y - bodyH(D) && -84 < D.y + 14) { A.did = land(w, A, D, { dmg:7, stun:27, kb:0, sp:1, hy:-78 }); if (A.did === 1) D.vx = -A.face * Math.max(0, dx - 68) * .14; }
    }
    else if (t === 14) { w.pr.push(A.c.id === 'xanh' ? { k:'brick', o:A, x:A.x + A.face*34, y:-92, vx:A.face*6, vy:-3.6, g:.2, r:13, life:120, m:{ dmg:8, stun:24, kb:4, big:1, sp:1 } } : { k:'heart', o:A, x:A.x + A.face*62, y:-78, vx:A.face*5, vy:0, g:0, r:16, life:150, m:{ dmg:8, stun:24, kb:4, big:1, sp:1 } }); ev(w, A.c.id === 'xanh' ? 'throw' : 'heart'); }
  } else if (k === 'ult') {
    A.vx = 0; A.inv = Math.max(A.inv, t < 14 ? 2 : 0);
    if (A.c.id === 'xanh') {
      if (t === 16) ev(w, 'wail');
      if (t >= 18 && t <= 90 && (t - 18) % 8 === 0 && Math.abs(dx) < 235) { const last = t >= 90; land(w, A, D, { dmg:last ? 6 : 3.4, stun:22, kb:last ? 9 : 1.2, lift:last ? 9 : 0, big:last }, { ult:1, y:D.y - 70 }); }
    } else if (A.c.id === 'cam') { // đòn đầu trúng thì ra cả chuỗi; bị đỡ hoặc hụt thì dừng
      if (t === 16) ev(w, 'dash', { x:A.x });
      if (t >= 16 && t <= 28 && !A.did && dx > 58) A.vx = A.face * 9.5;
      if (!A.did && t >= 26 && t <= 30 && dx > -14 && dx < 96 && D.y > -110) A.did = land(w, A, D, { dmg:5, stun:30, kb:1, sp:1, hy:-70 }, { ult:1 });
      if (A.did === 1) {
        A.inv = Math.max(A.inv, 2); if (D.hp > 0 && t < 118) A.vx = Math.max(-9, Math.min(9, (dx - 62) * .3)) * A.face;
        const b = t > 30 && BOX.find(q => q[0] === t && q[2]);
        if (b) { const last = b[1] === 'hay'; if (D.hp > 0) { D.y = 0; D.vy = 0; D.fall = false; } land(w, A, D, { dmg:b[2], stun:30, kb:last ? 10 : 1, lift:last ? 9 : 0, big:last || b[1] === 'upper', sp:1, hy:b[1] === 'upper' ? -96 : -70 }, { ult:1 }); }
      }
    } else if (A.c.id === 'rach') { // ngồi chìa bát, cả xóm phía sau quăng đồ tới chỗ đối thủ: chạy hoặc đỡ
      if (t === 6) ev(w, 'call');
      if (t >= 20 && t <= 92 && (t - 20) % 8 === 0) { const n = (t - 20) / 8, last = n === 9; w.pr.push({ k:'gao', o:A, n, x:D.x - A.face * 150, y:-260, vx:A.face * 5, vy:2, g:.3, r:last ? 30 : 18, life:90, m:{ dmg:last ? 9 : 3, stun:28, kb:last ? 8 : .4, lift:last ? 9 : 0, big:last } }); if (n % 2 === 0) ev(w, 'swing'); }
    } else if (A.c.id === 'ly') { // cọc tiền rơi từ trên trời theo chỗ đối thủ đang đứng: chạy hoặc đỡ
      if (t === 10) ev(w, 'cash');
      if (t >= 16 && t <= 88 && (t - 16) % 8 === 0) { const n = (t - 16) / 8, last = n === 9; w.pr.push({ k:'tien', o:A, n, x:D.x + LECH[n], y:-330, vx:0, vy:7, g:.25, r:last ? 34 : 20, life:90, m:{ dmg:last ? 9 : 3, stun:28, kb:last ? 8 : .4, lift:last ? 9 : 0, big:last } }); }
    } else if (A.c.id === 'u') { // cuộn tròn lăn qua lăn lại, lượt trúng thứ năm hất tung. Nhảy qua là né được, đỡ được thì dừng
      if (t === 1) { A.rd = A.face; A.n = 0; A.ht = -99; } if (t === 14) ev(w, 'roll');
      if (lan(A)) {
        const s = (D.x - A.x) * A.rd; if (s < -84 || (A.rd > 0 ? A.x > STAGE - 40 : A.x < 40)) { A.rd = -A.rd; ev(w, 'dash', { x:A.x }); }
        A.vx = A.rd * 10;
        if (t - A.ht > 12 && Math.abs(dx) < 58 && D.y > -72) { const last = A.n === 4; dung(A, D); const z = land(w, A, D, { dmg:last ? 10 : 6.5, stun:30, kb:last ? 10 : 0, lift:last ? 11 : 0, big:1, sp:1 }, { ult:1, dir:A.rd, y:D.y - 50 }); if (z) { A.ht = t; A.n = z === 2 ? 5 : A.n + 1; A.did = z; } }
      }
      if (A.did === 1) A.inv = Math.max(A.inv, 2);
    } else if (A.c.id === 'vang') { // lái xe tải tông, trúng thì ủi đối thủ đi rồi hất tung
      if (t === 1) A.ht = 0; if (t === 12) ev(w, 'horn');
      if (t >= 18 && t < (A.did === 1 ? 92 : 62) && A.did !== 2) A.vx = A.face * (A.did === 1 ? 6 : 11);
      if (!A.did && t >= 18 && t < 62 && dx > -14 && dx < 98 && D.y > -84) { A.did = land(w, A, D, { dmg:8, stun:30, kb:0, big:1, sp:1 }, { ult:1, y:D.y - 60 }); A.ht = t; }
      if (A.did === 1) {
        A.inv = Math.max(A.inv, 2); if (t <= 92 && D.hp > 0) { D.x += (A.x + A.face * 86 - D.x) * .5; D.vx = 0; }
        if (t > A.ht && (t === 92 || t < 88 && (t - A.ht) % 10 === 0)) { const last = t === 92; dung(A, D); land(w, A, D, { dmg:last ? 10 : 3, stun:30, kb:last ? 11 : 0, lift:last ? 10 : 0, big:last, sp:1 }, { ult:1, y:D.y - 50 }); }
      }
    } else if (A.c.id === 'hong') { // tụ rồi nổ bốn đợt quanh người: lùi ra xa hoặc đỡ
      A.inv = Math.max(A.inv, t < 34 || A.did === 1 ? 2 : 0); if (t === 14) ev(w, 'charge');
      if (t >= 36 && t <= 72 && (t - 36) % 12 === 0) { const last = t === 72; ev(w, 'boom', { x:A.x }); if (Math.abs(dx) < 205) { dung(A, D); const z = land(w, A, D, { dmg:last ? 13 : 8, stun:26, kb:last ? 11 : .6, lift:last ? 10 : 0, big:1, sp:1 }, { ult:1, y:D.y - 60 }); if (z) A.did = z; } }
    } else if (A.c.id === 'cho' || A.c.id === 'gau' || A.c.id === 'vit') { // lao vào cắn (hoặc vả, chém), trúng cú đầu thì dính liên tục. Vịt ngồi mài dao thêm 12 bước rồi mới lao
      const vit = A.c.id === 'vit'; if (vit) { if (t < 26) A.inv = Math.max(A.inv, 2); if (t === 3 || t === 10 || t === 17) ev(w, 'mai', { x:A.x + A.face * 34 }); } lao(w, A, D, vit ? t - 12 : t, dx);
    } else if (A.c.id === 'ca') { // cầm con cá to xoay vòng, vừa xoay vừa lấn tới: trúng cả hai bên, nhảy cao hoặc lùi xa là né được
      if (t > 14 && t < 92) { A.vx = Math.abs(dx) > 70 ? Math.sign(D.x - A.x) * 2.6 : 0; if ((t - 14) % 12 === 1) ev(w, 'swing'); }
      if (A.did === 1) A.inv = Math.max(A.inv, 2);
      if (SPIN.includes(t) && Math.abs(dx) < 138 && D.y > -92) { const last = t === 92; if (A.did === 1 && D.hp > 0 && D.y > -40) { D.y = 0; D.vy = 0; D.fall = false; } const z = land(w, A, D, { dmg:last ? 10 : 4.5, stun:24, kb:last ? 12 : .8, lift:last ? 10 : 0, big:last, sp:1 }, { ult:1, y:D.y - 60 }); if (z) A.did = z; }
    } else if (A.c.id === 'meo') { // tia sáng ngang tầm đầu, dài hết màn hình: ngồi xuống hoặc nhảy cao là né được
      if (t === 16) ev(w, 'beam');
      if (t >= 20 && t <= 80 && (t - 20) % 10 === 0 && dx > 0 && D.y - bodyH(D) < -88 && D.y > -96) { const last = t >= 80; land(w, A, D, { dmg:last ? 10 : 5, stun:22, kb:last ? 9 : 1.2, lift:last ? 9 : 0, big:last, sp:1 }, { ult:1, y:D.y - 80 }); }
    } else {
      if (t === 8) ev(w, 'call');
      if (t >= 14 && t <= 84 && (t - 14) % 10 === 0) { const n = (t - 14) / 10; w.pr.push({ k:'man', o:A, n, x:A.x - A.face * 190, y:-70, vx:A.face*9, vy:0, g:0, r:20, life:110, m:{ dmg:n === 7 ? 7 : 4, stun:26, kb:n === 7 ? 9 : 1, lift:n === 7 ? 9 : 0, big:n === 7 } }); }
    }
  } else {
    if (k === 'fk') { if (t === 6) { A.vy = -5.2; A.y = -1; } if (t > 5) A.vx = A.face * 7.2; }
    else if (!m.air) { A.vx *= .82; if (t === m.on - 1) A.vx += A.face * (m.big ? 3 : 1.8); }
    const h = A.y + m.hy;
    if (!A.did && t >= m.on && t <= m.off && dx > -14 && dx < m.rx && h > D.y - bodyH(D) - (m.tall ? 70 : 10) && h < D.y + 14) { A.did = land(w, A, D, m); A.hitT = t; }
    if (A.did && !m.air) { // huỷ đòn: nối combo hoặc chuyển sang chiêu
      const c = command(w, A, e);
      if (c && MV[c].sp && k !== 'p3' && k !== 'up' || c === 'ult') { fire(w, A, c); return; } // chiêu và nộ huỷ được đòn thường
      const n = m.next && (e.p && !A.inp.d ? m.next.p : e.k ? m.next.k : null); if (n) { start(w, A, n); return; }
    }
  }
  if (m.air && k !== 'fk' ? A.y >= 0 : k === 'fk' ? t > 8 && A.y >= 0 : t >= het(A, k, m)) { A.mv = null; A.duck = false; if (k === 'fk') { A.vx = 0; A.bsl = 0; A.rec = A.did === 1 ? 4 : 14; } }
}
function fire(w, A, c) {
  start(w, A, c);
  if (c === 'ult') { A.rage = 0; A.vx = 0; w.stop = 46; w.dark = 46; ev(w, 'ult', { who:idx(w, A) }); }
}

// Đọc phím cả khi hình đang khựng, nếu không phím bấm nhanh sẽ bị nuốt. Phím đòn bấm sớm xếp hàng tối đa 14 khung.
function read(w, A, raw) {
  const p = A.pv, on = k => raw[k] && (!p[k] || raw.E?.[k]); A.inp = raw; A.pv = raw; A.q ||= [];
  const F = A.face > 0 ? 'r' : 'l', B = A.face > 0 ? 'l' : 'r';
  for (const [k, n] of [['d', 'D'], ['u', 'U'], [F, 'F'], [B, 'B']]) if (on(k)) A.tok.push({ k:n, t:w.t }); if (A.tok.length > 6) A.tok.shift();
  for (const k of ['p', 'k', 'x']) if (on(k) && A.q.length < 4) A.q.push({ k, n:14 });
  if (on('u')) A.ju = 3;
  A.edge = { F:on(F), B:on(B) };
}
function stepF(w, A, D, raw) {
  read(w, A, raw); const F = A.face > 0 ? 'r' : 'l', B = A.face > 0 ? 'l' : 'r', e = {}, had = A.edge;
  for (const z of A.q) z.n--; A.q = A.q.filter(z => z.n > 0); if (A.q.length) e[A.q[0].k] = true; if (A.ju > 0) { A.ju--; e.u = true; }
  if (A.inv > 0) A.inv--; if (A.rec > 0) A.rec--;
  const alive = A.hp > 0 && !w.over, was = A.mv;
  if (A.down > 0) { A.vx *= .85; if (A.hp > 0 && --A.down === 0) A.inv = 16; }
  else if (A.stun > 0 || A.fall) { if (A.stun > 0) A.stun--; }
  else if (A.bs > 0) { A.bs--; }
  else if (A.mv) act(w, A, D, e);
  else if (alive) {
    if (A.y === 0) {
      A.combo = 0; A.face = D.x >= A.x ? 1 : -1; A.duck = !!raw.d;
      const c = A.rec > 0 ? null : command(w, A, e);
      if (c) fire(w, A, c);
      else if (e.u && !A.rec) { A.vy = -10.2; A.y = -1; A.vx = ((raw.r ? 1 : 0) - (raw.l ? 1 : 0)) * 3.2; A.duck = false; ev(w, 'jump', { x:A.x }); }
      else {
        if (had.F && seq(A, w, 'F', 'F', 15)) { A.dash = 13; ev(w, 'dash', { x:A.x }); }
        if (had.B && seq(A, w, 'B', 'B', 15)) { A.dash = -13; A.inv = 8; ev(w, 'dash', { x:A.x }); }
        const dir = (raw.r ? 1 : 0) - (raw.l ? 1 : 0), fw = dir * A.face;
        let v = A.duck || A.rec > 0 ? 0 : dir * (fw > 0 ? A.c.spd : A.c.back);
        if (A.dash > 0) { A.dash--; v = A.face * 6.4; } else if (A.dash < 0) { A.dash++; v = -A.face * 5.6; }
        A.vx += (v - A.vx) * .5; if (dir && !A.duck) A.walk += .13 * fw;
      }
    } else { const c = command(w, A, e); if (c) start(w, A, c); }
  }
  if (A.mv && A.mv !== was) A.q = A.mv === 'ult' ? [] : A.q.slice(1);
  A.x += A.vx; if (A.y < 0 || A.vy < 0) { A.y += A.vy; A.vy += G; }
  if (A.y >= 0) { const f = A.fall; A.y = 0; A.vy = 0; if (f) { A.fall = false; A.stun = 0; A.down = A.hp > 0 ? 34 : 999; A.vx *= .5; ev(w, 'thud', { x:A.x }); } }
  if (A.stun || A.bs || !alive) A.vx *= .86;
}

function step(w, i0, i1) {
  if (w.dark > 0) w.dark--; if (w.stop > 0) { w.stop--; read(w, w.f[0], i0); read(w, w.f[1], i1); return; }
  w.t++; if (!w.over) w.time--;
  const [A, B] = w.f;
  if (w.t % 2) { stepF(w, A, B, i0); stepF(w, B, A, i1); } else { stepF(w, B, A, i1); stepF(w, A, B, i0); }
  const gap = B.x - A.x, s = Math.sign(gap) || 1, min = 54;
  if (Math.abs(gap) < min && Math.abs(A.y - B.y) < 80 && !lan(A) && !lan(B) && !A.down && !B.down) { const q = (min - Math.abs(gap)) / 2 * s; A.x -= q; B.x += q; }
  const far = Math.min(w.view - 100, 560); // hai bên không ra khỏi màn hình, như game thùng
  if (Math.abs(B.x - A.x) > far) { const q = (Math.abs(B.x - A.x) - far) / 2 * Math.sign(B.x - A.x); A.x += q; B.x -= q; }
  for (const f of w.f) f.x = Math.max(36, Math.min(STAGE - 36, f.x));
  for (const p of w.pr) {
    const D = p.o === A ? B : A; p.life--; p.x += p.vx; p.y += p.vy; p.vy += p.g;
    if (p.k === 'banh' && p.y > -14) { p.y = -14; p.vy = -4.8; }
    if (p.k === 'dep') { const cu = p.vx * p.d; p.vx -= p.d * .19; if (cu > 0 && p.vx * p.d <= 0) { p.did = 0; p.n = 1; p.m = { ...p.m, dmg:4 }; } if (p.n && (p.x - p.o.x) * p.d < 14) { p.life = 0; continue; } } // tới đầu đường thì quay lại tay chủ
    if ((p.k === 'brick' || p.k === 'tien' || p.k === 'gao') && p.y > -8) { p.life = 0; ev(w, 'crack', { x:p.x }); continue; }
    if (!p.did && Math.abs(D.x - p.x) < p.r + 24 && p.y + p.r > D.y - bodyH(D) && p.y - p.r < D.y) {
      const r = land(w, p.o, D, p.m, { proj:1, ult:MUA(p), dir:p.k === 'dep' ? p.d : Math.sign(p.vx), y:p.y }); if (r) { p.did = 1; if (p.k !== 'man' && p.k !== 'dep') p.life = 0; }
    }
  }
  const sh = w.pr.filter(p => !MUA(p) && p.life > 0); // hai chiêu chạm nhau thì triệt tiêu
  if (sh.length > 1 && sh[0].o !== sh[1].o && Math.abs(sh[0].x - sh[1].x) < 26 && Math.abs(sh[0].y - sh[1].y) < 40) { sh[0].life = sh[1].life = 0; ev(w, 'block', { x:sh[0].x, y:sh[0].y }); }
  w.pr = w.pr.filter(p => p.life > 0 && p.x > -260 && p.x < STAGE + 260);
  if (!w.over && (A.hp <= 0 || B.hp <= 0 || w.time <= 0)) { w.over = true; w.win = Math.abs(A.hp - B.hp) < .01 ? -1 : A.hp > B.hp ? 0 : 1; ev(w, 'ko', { win:w.win, time:A.hp > 0 && B.hp > 0 }); }
}

function pose(w, f) { // dáng cần vẽ
  if (f.down || (f.hp <= 0 && f.y === 0)) return 'ko'; if (f.fall || f.stun) return 'hurt'; if (f.bs) return 'block';
  if (f.mv === 'ult') switch (f.c.id) {
    case 'u': return f.t <= 14 ? 'crouch' : lan(f) ? 'ball' : 'idle';
    case 'vang': return f.t < 12 ? 'win' : 'throw';
    case 'hong': return f.t < 34 ? 'crouch' : 'win';
    case 'gau': return f.t < 15 ? 'tw' : f.did === 1 ? (f.t < 104 ? (f.t >> 2 & 1 ? 'slap' : 'punch') : 'win') : f.t < 34 ? 'slap' : 'idle';
    case 'rach': return 'xin';
    case 'vit': return f.t < 24 ? 'mai' : f.t < 27 ? 'tw' : f.did === 1 ? (f.t < 116 ? (f.t >> 2 & 1 ? 'throw' : f.t >> 3 & 1 ? 'upper' : 'tw') : 'win') : f.t < 46 ? 'throw' : 'idle';
    case 'cho': return f.t < 15 ? 'tw' : f.did === 1 ? (f.t < 104 ? 'mad' : 'idle') : f.t < 34 ? 'mad' : 'crouch';
  }
  if (f.mv === 'sp') switch (f.c.id) {
    case 'vang': return f.t < 6 ? 'crouch' : f.y < 0 ? 'spin' : 'crouch';
    case 'hong': return f.t < 12 ? 'tw' : f.t < 28 ? 'point' : 'idle';
    case 'gau': return f.t < 12 ? 'tw' : f.t < 27 ? 'slap' : 'idle';
    case 'cho': return f.t < 6 ? 'crouch' : f.t < 28 ? 'scoot' : 'idle';
  }
  if (f.mv === 'ult' && f.c.id !== 'cam') return f.c.id === 'xanh' ? (f.t < 16 || f.t > 98 ? 'breath' : 'ult') : 'ult';
  if (f.c.id === 'meo') { if (f.mv === 'sp') return f.t <= 24 ? 'meme' : 'idle'; if (f.mv === 'fk' && f.t > 5) return 'pounce'; }
  if (f.c.id === 'ly' && f.mv === 'sp') return f.t < 5 ? 'tw' : f.t < 28 ? 'throw' : 'idle';
  if (f.c.id === 'cam') {
    if (f.mv === 'ult') { if (f.t > 38 && f.did !== 1) return 'duck'; let p = 'idle'; for (const q of BOX) if (f.t >= q[0]) p = q[1]; return p; }
    if (f.mv === 'sp') return f.t < 9 ? 'duck' : f.t < 11 ? 'wind' : f.t < 26 ? 'hookR' : 'idle';
    if (f.mv === 'p2' && f.t > 4 && f.t <= 10) return 'hookL';
  }
  if (f.mv) return MV[f.mv].f.find(([n]) => f.t <= n)[1];
  if (w.over && w.win === idx(w, f)) return 'win'; if (f.y < 0) return 'jump'; if (f.duck) return 'crouch';
  if (f.dash > 0) return 'dash'; if (Math.abs(f.vx) > .8) return 'walk'; return 'idle';
}

// Máy: xếp hàng một chuỗi phím như người chơi. lv 0 dễ, 1 vừa, 2 khó
function bot(lv, rnd = Math.random) {
  let q = [], wait = 0; const T = [24, 12, 5][lv], aggr = [.4, .7, .92][lv], grd = [.18, .5, .8][lv];
  const tap = (k, n = 8, o = {}) => [[2, { ...o, [k]:1 }], [n, { ...o }]];
  return (w, me) => {
    const A = w.f[me], D = w.f[1 - me], F = A.face > 0 ? 'r' : 'l', B = A.face > 0 ? 'l' : 'r', d = Math.abs(D.x - A.x);
    const cat = A.c.id === 'meo', dodge = cat || A.c.id === 'cam' || A.c.id === 'ly', near = dodge || ['vang', 'hong', 'cho', 'gau'].includes(A.c.id); // Mèo Chói không có đòn bắn xa: chiêu ↓→đấm của nó là phản đòn
    const out = o => { const r = {}; for (const k in o) r[k === 'F' ? F : k === 'B' ? B : k] = o[k]; return r; };
    if (A.stun || A.fall || A.down) q = [];
    if (!q.length && wait-- <= 0) {
      wait = rnd() * T | 0; const r = rnd();
      const shot = w.pr.some(p => p.o === D && Math.abs(p.x - A.x) < 150), dmv = D.mv && MV[D.mv];
      const ball = [[3, { d:1 }], [3, { F:1 }], [2, { F:1, p:1 }], [18, {}]];
      if ((shot || (dmv && d < 125) || D.mv === 'ult') && rnd() < grd) q = dodge && shot && D.mv !== 'ult' ? ball : D.mv === 'ult' || !shot || rnd() < .6 ? [[D.mv === 'ult' ? 40 : 14, { B:1, ...(dmv?.lv === 'low' ? { d:1 } : {}) }]] : [[3, { u:1, F:1 }], [20, {}]];
      else if (A.rage >= 100 && r < aggr * .6 && d < 200) q = [[2, { x:1 }], [10, {}]];
      else if (D.y < -30 && d < 90 && r < aggr) q = [[2, { d:1 }], [2, { d:1, p:1 }], [20, {}]];
      else if (A.c.id === 'ca' && d > 110 && d < 245 && !D.duck && r < aggr * .35) q = ball;
      else if (A.c.id === 'ly' && d < 96 && r > 1 - aggr * .12) q = ball;
      else if (A.c.id === 'vang' && d > 70 && d < 150 && !D.duck && r < aggr * .28) q = ball;
      else if (A.c.id === 'hong' && d > 100 && d < 245 && r < aggr * .32) q = ball;
      else if (A.c.id === 'gau' && d > 40 && d < 104 && r < aggr * .4) q = ball;
      else if (A.c.id === 'cho' && d > 80 && d < 190 && r < aggr * .28) q = ball;
      else if (A.c.id === 'cam' && d > 80 && d < 150 && r < aggr * .3) q = ball;
      else if (cat && d < 130 && !D.mv && r > 1 - grd * .2) q = ball;
      else if (d < (cat ? 76 : 88) && r < aggr) {
        const c = rnd();
        q = c < .25 ? [...tap('p'), ...tap('p'), ...tap('p', 20)] : c < .45 ? [...tap('p'), ...tap('p'), ...tap('k', 18)] : c < .6 ? [...tap('k', 10), ...tap('k', 16)]
          : c < .75 && lv && !cat ? [...tap('p'), ...tap('p', 4), ...ball] : c < .88 ? [[3, { d:1 }], [2, { d:1, k:1 }], [20, {}]] : [...tap('p', 14)];
      }
      else if (d > 170 && r < aggr * .45) q = near ? [[2, { F:1 }], [2, {}], [2, { F:1 }], [2, { F:1, k:1 }], [20, {}]] : ball;
      else if (d > 110 && d < 230 && r < aggr * .3) q = [[2, { F:1 }], [2, {}], [2, { F:1 }], [2, { F:1, k:1 }], [20, {}]];
      else if (d < 190 && r < aggr * .4) q = [[3, { u:1, F:1 }], [16, { F:1 }], [2, { k:1 }], [12, {}]];
      else if (cat && d < 100) q = [[4, { F:1 }]]; // tay ngắn nên phải áp sát thêm
      else q = [[8 + rnd() * 14 | 0, rnd() < .74 ? { F:1 } : { B:1 }]];
    }
    if (!q.length) return {}; const o = q[0][1]; if (--q[0][0] <= 0) q.shift(); return out(o);
  };
}
// Trùm thứ n (tính từ 0) của chế độ đánh boss: nhân vật k nhưng trâu hơn và đánh đau hơn, càng về sau càng gắt
const trum = (k, n) => ({ ...CHARS[k], name:'Trùm ' + CHARS[k].name, hp:Math.min(400, 140 + n * 20), pow:Math.min(1.8, 1 + n * .06), lv:Math.min(2, n / 3 | 0), boss:1 }); // lv: độ khôn của máy cầm trùm
if (typeof module !== 'undefined') module.exports = { CHARS, MV, world, step, bot, pose, trum };
