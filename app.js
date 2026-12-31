'use strict';

const W = 640;
const H = 480;
const TOP = 24;
const BOT = 456;
let ctx;
const games = [];

function add(name, hint, init, update, draw) {
  games.push({ name, hint, init, update, draw });
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function rr(a, b) { return a + Math.random() * (b - a); }
function hitRect(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function hitCirc(x1, y1, r1, x2, y2, r2) {
  const dx = x1 - x2, dy = y1 - y2;
  return dx * dx + dy * dy < (r1 + r2) * (r1 + r2);
}
function circRect(cx, cy, r, q) {
  const x = clamp(cx, q.x, q.x + q.w);
  const y = clamp(cy, q.y, q.y + q.h);
  const dx = cx - x, dy = cy - y;
  return dx * dx + dy * dy < r * r;
}
function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function circ(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function tri(x, y, d, s, color) {
  const p = [
    [[0, -1], [0.86, 0.78], [-0.86, 0.78]],
    [[1, 0], [-0.78, 0.86], [-0.78, -0.86]],
    [[0, 1], [-0.86, -0.78], [0.86, -0.78]],
    [[-1, 0], [0.78, -0.86], [0.78, 0.86]],
  ][d];
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + p[0][0] * s, y + p[0][1] * s);
  ctx.lineTo(x + p[1][0] * s, y + p[1][1] * s);
  ctx.lineTo(x + p[2][0] * s, y + p[2][1] * s);
  ctx.closePath();
  ctx.fill();
}
function poly(pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}
function board() {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#d5d5d5';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 20; x < W; x += 20) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
  }
  for (let y = 20; y < H; y += 20) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
  }
  ctx.stroke();
}
function fmtTime(n) {
  n = Math.max(0, Math.floor(n || 0));
  const m = Math.floor(n / 60);
  const sec = n % 60;
  return m + ':' + (sec < 10 ? '0' : '') + sec;
}
function stamp(s, dt) {
  s.t = (s.t || 0) + dt;
  s.note = fmtTime(s.t);
}
function clock(s, dt) {
  s.timed = true;
  stamp(s, dt);
  s.score = Math.floor(s.t);
}
const DIFF_NAME = ['Easy', 'Medium', 'Hard'];
function tier(s) { return s.diff == null ? 1 : s.diff; }
function drawMark(k, x, y, sz, color) {
  const c = color || (k === 0 ? '#fc2' : '#e44');
  if (k === 2) poly([[x, y + sz], [x + sz / 2, y], [x + sz, y + sz]], c);
  else if (k === 1) circ(x + sz / 2, y + sz / 2, sz / 2, c);
  else rect(x, y, sz, sz, c);
}
function underline(text, x, y, size, color) {
  label(text, x, y, size, color);
  ctx.font = (size || 14) + 'px sans-serif';
  const w = ctx.measureText(String(text)).width;
  ctx.strokeStyle = color || '#111';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + (size || 14) + 2);
  ctx.lineTo(x + w, y + (size || 14) + 2);
  ctx.stroke();
}
function keyDetail(key, detail, x, y, size, color) {
  ctx.fillStyle = color || '#111';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = 'bold ' + size + 'px sans-serif';
  ctx.fillText(key, x, y);
  const kw = ctx.measureText(key).width;
  ctx.strokeStyle = color || '#111';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y + size + 2);
  ctx.lineTo(x + kw, y + size + 2);
  ctx.stroke();
  ctx.font = size + 'px sans-serif';
  ctx.fillText(': ' + detail, x + kw, y);
}
function labeledKey(prefix, key, cx, y, size, color) {
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  ctx.font = size + 'px sans-serif';
  const pre = prefix + ' (';
  const post = ')';
  const pw = ctx.measureText(pre).width;
  const ow = ctx.measureText(post).width;
  ctx.font = 'bold ' + size + 'px sans-serif';
  const kw = ctx.measureText(key).width;
  const left = cx - (pw + kw + ow) / 2;
  ctx.textAlign = 'left';
  ctx.font = size + 'px sans-serif';
  ctx.fillText(pre, left, y);
  ctx.font = 'bold ' + size + 'px sans-serif';
  ctx.fillText(key, left + pw, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left + pw, y + size + 1);
  ctx.lineTo(left + pw + kw, y + size + 1);
  ctx.stroke();
  ctx.font = size + 'px sans-serif';
  ctx.fillText(post, left + pw + kw, y);
}
let audioCtx = null;
let soundOn = true;
function blip(freq, dur, type) {
  if (!soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.07, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}
function label(str, x, y, size, color, align, base) {
  ctx.fillStyle = color || '#111';
  ctx.font = (size || 14) + 'px sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = base || 'top';
  ctx.fillText(String(str), x, y);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}
function tapDir(tap) {
  if (tap.u) return [0, -1];
  if (tap.d) return [0, 1];
  if (tap.l) return [-1, 0];
  if (tap.r || tap.moveR) return [1, 0];
  return [0, 0];
}
function heldAxis(h) {
  return { x: (h.r ? 1 : 0) - (h.l ? 1 : 0), y: (h.d ? 1 : 0) - (h.u ? 1 : 0) };
}
function gridStep(s, h, tap, dt) {
  const td = tapDir(tap);
  if (td[0] || td[1]) { s._rep = 0.2; return td; }
  const a = heldAxis(h);
  if (!a.x && !a.y) return [0, 0];
  s._rep = (s._rep || 0) - dt;
  if (s._rep > 0) return [0, 0];
  s._rep = 0.11;
  if (a.x && a.y) return [a.x, 0];
  return [a.x, a.y];
}
function glide(s, h, dt, speed) {
  const a = heldAxis(h);
  s.x += a.x * speed * dt;
  s.y += a.y * speed * dt;
  s.x = clamp(s.x, 18, W - 18);
  s.y = clamp(s.y, TOP + 10, BOT - 10);
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(0, i);
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function carveMaze(cw, ch) {
  const w = cw * 2 + 1, h = ch * 2 + 1;
  const g = Array.from({ length: h }, () => Array(w).fill(1));
  function carve(x, y) {
    g[y][x] = 0;
    const dirs = [[0, -2], [0, 2], [-2, 0], [2, 0]];
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = ri(0, i);
      const t = dirs[i]; dirs[i] = dirs[j]; dirs[j] = t;
    }
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx > 0 && ny > 0 && nx < w && ny < h && g[ny][nx] === 1) {
        g[y + dy / 2][x + dx / 2] = 0;
        carve(nx, ny);
      }
    }
  }
  carve(1, 1);
  return g;
}
function openCells(g) {
  const a = [];
  for (let y = 0; y < g.length; y++) {
    for (let x = 0; x < g[0].length; x++) if (g[y][x] === 0) a.push([x, y]);
  }
  return a;
}
function randomPath(cols, rows, len) {
  let best = [];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let t = 0; t < 40; t++) {
    const seen = new Set();
    let x = ri(0, cols - 1), y = ri(0, rows - 1);
    const path = [[x, y]];
    seen.add(x + ',' + y);
    let guard = 0;
    while (path.length < len && guard++ < 300) {
      const opts = dirs.filter(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(nx + ',' + ny);
      });
      if (!opts.length) break;
      const d = opts[ri(0, opts.length - 1)];
      x += d[0]; y += d[1];
      seen.add(x + ',' + y);
      path.push([x, y]);
    }
    if (path.length > best.length) best = path;
    if (path.length >= len) return path;
  }
  return best.length ? best : [[0, 0], [1, 0]];
}
function iceSlide(g, x, y, dx, dy) {
  let nx = x, ny = y;
  while (true) {
    const tx = nx + dx, ty = ny + dy;
    if (tx < 0 || ty < 0 || ty >= g.length || tx >= g[0].length || g[ty][tx] === 1) break;
    nx = tx; ny = ty;
    if (g[ny][nx] === 2 || g[ny][nx] === 3) break;
  }
  return { x: nx, y: ny, goal: g[ny][nx] === 2, hole: g[ny][nx] === 3 };
}
function iceOk(g, sx, sy) {
  const q = [[sx, sy]];
  const seen = new Set([sx + ',' + sy]);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let guard = 0;
  while (q.length && guard++ < 800) {
    const [x, y] = q.shift();
    for (const [dx, dy] of dirs) {
      const r = iceSlide(g, x, y, dx, dy);
      if (r.x === x && r.y === y) continue;
      if (r.goal) return true;
      if (r.hole) continue;
      const k = r.x + ',' + r.y;
      if (!seen.has(k)) { seen.add(k); q.push([r.x, r.y]); }
    }
  }
  return false;
}
function iceMake() {
  const C = 13, R = 9;
  for (let attempt = 0; attempt < 40; attempt++) {
    const g = Array.from({ length: R }, () => Array(C).fill(0));
    for (let y = 0; y < R; y++) {
      for (let x = 0; x < C; x++) {
        if (x === 0 || y === 0 || x === C - 1 || y === R - 1) g[y][x] = 1;
        else if (Math.random() < 0.14) g[y][x] = 1;
      }
    }
    g[1][1] = 0;
    g[R - 2][C - 2] = 2;
    let holes = 0;
    for (let i = 0; i < 40 && holes < 3; i++) {
      const x = ri(1, C - 2), y = ri(1, R - 2);
      if (g[y][x] === 0 && !(x === 1 && y === 1)) { g[y][x] = 3; holes++; }
    }
    if (iceOk(g, 1, 1)) return { g, sx: 1, sy: 1 };
  }
  const g = Array.from({ length: R }, () => Array(C).fill(0));
  for (let y = 0; y < R; y++) {
    for (let x = 0; x < C; x++) {
      if (x === 0 || y === 0 || x === C - 1 || y === R - 1) g[y][x] = 1;
    }
  }
  g[R - 2][C - 2] = 2;
  return { g, sx: 1, sy: 1 };
}
function setLives(s, n) { s.lives = n; s.note = 'lives ' + n; }
function hurt(s) {
  s.lives--;
  s.note = 'lives ' + s.lives;
  if (s.lives <= 0) s.over = 'lose';
}

const SHAPES = [
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2]],
  [[1, 0], [1, 1], [1, 2], [0, 2]],
  [[0, 1], [1, 1], [1, 0], [2, 0]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
];
function turnCells(cells) { return cells.map(([x, y]) => [-y, x]); }
function occupy(grid, px, py, cells) {
  for (const [x, y] of cells) {
    const X = px + x, Y = py + y;
    if (X < 0 || X >= 10 || Y >= 18) return true;
    if (Y >= 0 && grid[Y][X]) return true;
  }
  return false;
}
function clearLines(grid) {
  const kept = [];
  let n = 0;
  for (let y = 0; y < grid.length; y++) {
    if (grid[y].every((v) => v)) n++;
    else kept.push(grid[y]);
  }
  while (kept.length < grid.length) kept.unshift(Array(grid[0].length).fill(0));
  for (let y = 0; y < grid.length; y++) grid[y] = kept[y];
  return n;
}
function rotCW(b) {
  const n = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) n[x][3 - y] = b[y][x];
  return n;
}
function slideLeft(b) {
  let add = 0;
  const n = b.map((row) => {
    const a = row.filter((v) => v);
    for (let i = 0; i < a.length - 1; i++) {
      if (a[i] === a[i + 1]) { a[i] *= 2; add += a[i]; a.splice(i + 1, 1); }
    }
    while (a.length < 4) a.push(0);
    return a.slice(0, 4);
  });
  return { n, add };
}
function mergeMove(b, dir) {
  let n = b.map((r) => r.slice());
  const times = [3, 2, 1, 0][dir];
  for (let i = 0; i < times; i++) n = rotCW(n);
  const sl = slideLeft(n);
  n = sl.n;
  for (let i = 0; i < (4 - times) % 4; i++) n = rotCW(n);
  return { n, add: sl.add };
}
function boardEq(a, b) {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (a[y][x] !== b[y][x]) return false;
  return true;
}
function spawnTile(b) {
  const empty = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (!b[y][x]) empty.push([x, y]);
  if (!empty.length) return;
  const [x, y] = empty[ri(0, empty.length - 1)];
  b[y][x] = Math.random() < 0.9 ? 2 : 4;
}
function hasMergeMove(b) {
  for (let d = 0; d < 4; d++) if (!boardEq(mergeMove(b, d).n, b)) return true;
  return false;
}

add('Snake', 'Steer. Eat apples.', (s) => {
  s.cs = 20; s.C = 28; s.R = 20;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const d = dirs[ri(0, 3)];
  s.body = [{ x: ri(3, s.C - 4), y: ri(3, s.R - 4) }];
  s.dir = { x: d[0], y: d[1] };
  s.q = { x: d[0], y: d[1] };
  s.apple = { x: 0, y: 0 };
  do {
    s.apple.x = ri(0, s.C - 1);
    s.apple.y = ri(0, s.R - 1);
  } while (s.apple.x === s.body[0].x && s.apple.y === s.body[0].y);
  s.acc = 0;
  s.ox = (W - s.C * s.cs) / 2;
  s.oy = 36;
}, (s, h, tap, dt) => {
  const d = tapDir(tap);
  if ((d[0] || d[1]) && (d[0] !== -s.dir.x || d[1] !== -s.dir.y) && (d[0] !== -s.q.x || d[1] !== -s.q.y)) {
    s.q = { x: d[0], y: d[1] };
  }
  s.acc += dt;
  if (s.acc < 0.12) return;
  s.acc = 0;
  s.dir = s.q;
  const head = { x: s.body[0].x + s.dir.x, y: s.body[0].y + s.dir.y };
  if (head.x < 0 || head.y < 0 || head.x >= s.C || head.y >= s.R || s.body.some((p) => p.x === head.x && p.y === head.y)) {
    s.over = 'lose'; return;
  }
  s.body.unshift(head);
  if (head.x === s.apple.x && head.y === s.apple.y) {
    s.score++;
    let guard = 0;
    do {
      s.apple.x = ri(0, s.C - 1);
      s.apple.y = ri(0, s.R - 1);
    } while (s.body.some((p) => p.x === s.apple.x && p.y === s.apple.y) && guard++ < 200);
  } else s.body.pop();
}, (s) => {
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 4;
  ctx.strokeRect(s.ox - 3, s.oy - 3, s.C * s.cs + 6, s.R * s.cs + 6);
  for (const p of s.body) rect(s.ox + p.x * s.cs, s.oy + p.y * s.cs, s.cs - 1, s.cs - 1, '#3c3');
  circ(s.ox + s.apple.x * s.cs + 9, s.oy + s.apple.y * s.cs + 9, 7, '#e44');
});

add('Dodge', 'Avoid the falling blocks.', (s) => {
  s.x = 320; s.y = 360; s.t = 0; s.bits = []; s.acc = 0;
}, (s, h, tap, dt) => {
  glide(s, h, dt, 230);
  clock(s, dt); s.acc += dt;
  const gap = [0.7, 0.45, 0.28][tier(s)];
  if (s.acc > gap) {
    s.acc = 0;
    const k = tier(s) === 0 ? 0 : tier(s) === 1 ? ri(0, 1) : ri(0, 2);
    s.bits.push({ x: ri(30, 580), y: -24, sz: ri(16, 28 + tier(s) * 6), v: rr(110, 180) * [1, 1.35, 1.8][tier(s)], k });
  }
  const me = { x: s.x - 10, y: s.y - 10, w: 20, h: 20 };
  for (const b of s.bits) {
    b.y += b.v * dt;
    if (hitRect(me, { x: b.x, y: b.y, w: b.sz, h: b.sz })) { s.over = 'lose'; return; }
  }
  s.bits = s.bits.filter((b) => b.y < H + 20);
}, (s) => {
  rect(s.x - 10, s.y - 10, 20, 20, '#4af');
  for (const b of s.bits) drawMark(b.k, b.x, b.y, b.sz, '#e44');
});

add('Catch', 'Catch circles. Avoid squares.', (s) => {
  s.x = 320; s.y = 240; setLives(s, 3); s.items = [];
  const n = 5 + tier(s) * 2;
  const pace = [1, 1.25, 1.6][tier(s)];
  for (let i = 0; i < n; i++) {
    const good = Math.random() < [0.72, 0.55, 0.4][tier(s)];
    s.items.push({ x: ri(40, 600), y: ri(40, 200), vx: rr(-70, 70) * pace, vy: rr(40, 110) * pace, good, k: good ? 1 : (tier(s) === 0 ? 0 : ri(0, 2)) });
  }
}, (s, h, tap, dt) => {
  glide(s, h, dt, 220);
  for (const it of s.items) {
    it.x += it.vx * dt; it.y += it.vy * dt;
    if (it.x < 20 || it.x > W - 20) it.vx *= -1;
    if (it.y < 36 || it.y > BOT - 10) it.vy *= -1;
    if (hitCirc(s.x, s.y, 12, it.x, it.y, 10)) {
      if (it.good) s.score++;
      else hurt(s);
      it.x = ri(40, 600); it.y = 40;
      it.good = Math.random() < [0.72, 0.55, 0.4][tier(s)];
      it.k = it.good ? 1 : (tier(s) === 0 ? 0 : ri(0, 2));
      if (s.over) return;
    }
  }
}, (s) => {
  circ(s.x, s.y, 12, '#4af');
  for (const it of s.items) drawMark(it.k, it.x - 10, it.y - 10, 20, it.good ? '#3c3' : '#e44');
});

add('Pong', 'Up and down. First to 3.', (s) => {
  s.py = 200; s.ai = 200; s.me = 0; s.them = 0;
  s.b = { x: 320, y: 240, vx: rr(160, 240) * (Math.random() < 0.5 ? -1 : 1), vy: rr(-150, 150) };
}, (s, h, tap, dt) => {
  s.py = clamp(s.py + heldAxis(h).y * 280 * dt, 40, BOT - 80);
  const b = s.b;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.y < 36 || b.y > BOT) b.vy *= -1;
  s.ai += clamp(b.y - (s.ai + 35), -240 * dt, 240 * dt);
  s.ai = clamp(s.ai, 40, BOT - 80);
  if (b.x < 48 && b.y > s.py && b.y < s.py + 70 && b.vx < 0) {
    b.vx = Math.abs(b.vx) + 8; b.vy += (b.y - (s.py + 35)) * 3; b.x = 48;
  }
  if (b.x > W - 48 && b.y > s.ai && b.y < s.ai + 70 && b.vx > 0) {
    b.vx = -Math.abs(b.vx) - 8; b.vy += (b.y - (s.ai + 35)) * 3; b.x = W - 48;
  }
  if (b.x < 0) { s.them++; resetPong(s, -1); }
  if (b.x > W) { s.me++; s.score = s.me; resetPong(s, 1); }
  s.note = s.me + ' - ' + s.them;
  s.score = s.me;
}, (s) => {
  rect(30, s.py, 12, 70, '#4af');
  rect(W - 42, s.ai, 12, 70, '#e44');
  circ(s.b.x, s.b.y, 7, '#111');
});
function resetPong(s, dir) {
  s.b.x = 320; s.b.y = 240; s.b.vx = 220 * (dir || (Math.random() < 0.5 ? -1 : 1)); s.b.vy = rr(-160, 160);
}

add('Breakout', 'Clear the bricks.', (s) => {
  s.px = 280; setLives(s, 3);
  s.b = { x: 320, y: 340, vx: rr(140, 210) * (Math.random() < 0.5 ? -1 : 1), vy: -230, r: 7 };
  s.bricks = [];
  const colors = ['#e44', '#f84', '#fc2', '#3c3', '#4af'];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
    if (Math.random() < 0.18) continue;
    s.bricks.push({ x: 78 + x * 62, y: 48 + y * 24, w: 56, h: 18, on: 1, c: colors[ri(0, 4)] });
  }
  if (s.bricks.length < 12) s.bricks.push({ x: 78, y: 48, w: 56, h: 18, on: 1, c: colors[0] });
}, (s, h, tap, dt) => {
  s.px = clamp(s.px + heldAxis(h).x * 340 * dt, 20, W - 92);
  const b = s.b;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < 16 || b.x > W - 16) b.vx *= -1;
  if (b.y < 32) b.vy = Math.abs(b.vy);
  const pad = { x: s.px, y: 400, w: 72, h: 12 };
  if (b.vy > 0 && circRect(b.x, b.y, b.r, pad)) {
    const c = (b.x - (s.px + 36)) / 36;
    b.vy = -Math.abs(b.vy);
    b.vx = c * 240;
    b.y = 392;
  }
  for (const k of s.bricks) {
    if (!k.on) continue;
    if (circRect(b.x, b.y, b.r, k)) { k.on = 0; b.vy *= -1; s.score++; break; }
  }
  if (b.y > 470) {
    hurt(s);
    b.x = s.px + 36; b.y = 370; b.vx = 170; b.vy = -230;
    if (s.over) return;
  }
  if (s.bricks.every((k) => !k.on)) {
    s.bricks = [];
    const colors = ['#e44', '#f84', '#fc2', '#3c3', '#4af'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
      if (Math.random() < 0.18) continue;
      s.bricks.push({ x: 78 + x * 62, y: 48 + y * 24, w: 56, h: 18, on: 1, c: colors[ri(0, 4)] });
    }
    if (!s.bricks.length) s.bricks.push({ x: 78, y: 48, w: 56, h: 18, on: 1, c: '#e44' });
  }
}, (s) => {
  for (const k of s.bricks) if (k.on) rect(k.x, k.y, k.w, k.h, k.c);
  rect(s.px, 400, 72, 12, '#4af');
  circ(s.b.x, s.b.y, s.b.r, '#111');
});

add('Maze', 'Reach the green exit.', (s) => {
  s.g = carveMaze(ri(8, 11), ri(6, 8));
  s.px = 1; s.py = 1;
  s.ex = s.g[0].length - 2; s.ey = s.g.length - 2;
  s.g[s.ey][s.ex] = 0;
  s.cs = Math.min(24, Math.floor(600 / s.g[0].length), Math.floor(390 / s.g.length));
  s.ox = (W - s.g[0].length * s.cs) / 2;
  s.oy = 48;
}, (s, h, tap, dt) => {
  const [dx, dy] = gridStep(s, h, tap, dt);
  const nx = s.px + dx, ny = s.py + dy;
  if (dx || dy) {
    if (ny >= 0 && nx >= 0 && ny < s.g.length && nx < s.g[0].length && s.g[ny][nx] === 0) {
      s.px = nx; s.py = ny;
      s.score++;
    }
  }
  if (s.px === s.ex && s.py === s.ey) {
    s.score += 25;
    s.g = carveMaze(ri(8, 11), ri(6, 8));
    s.px = 1; s.py = 1;
    s.ex = s.g[0].length - 2; s.ey = s.g.length - 2;
    s.g[s.ey][s.ex] = 0;
    s.cs = Math.min(24, Math.floor(600 / s.g[0].length), Math.floor(390 / s.g.length));
    s.ox = (W - s.g[0].length * s.cs) / 2;
  }
}, (s) => {
  for (let y = 0; y < s.g.length; y++) for (let x = 0; x < s.g[0].length; x++) {
    const X = s.ox + x * s.cs, Y = s.oy + y * s.cs;
    if (s.g[y][x] === 1) rect(X, Y, s.cs, s.cs, '#444');
  }
  rect(s.ox + s.ex * s.cs + 3, s.oy + s.ey * s.cs + 3, s.cs - 6, s.cs - 6, '#3c3');
  circ(s.ox + s.px * s.cs + s.cs / 2, s.oy + s.py * s.cs + s.cs / 2, 7, '#4af');
});

add('Frogger', 'Cross the road twice.', (s) => {
  s.col = 4; s.row = 7; setLives(s, 3); s.cross = 0;
  s.cs = 40; s.ox = 120; s.oy = 48;
  s.cars = [];
  for (let row = 1; row <= 6; row++) {
    const dir = row % 2 ? 1 : -1;
    const speed = rr(70, 140);
    for (let i = 0; i < 2; i++) s.cars.push({ row, x: s.ox + i * 220, len: ri(70, 110), dir, speed });
  }
}, (s, h, tap, dt) => {
  const d = tapDir(tap);
  if (d[0] || d[1]) {
    s.col = clamp(s.col + d[0], 0, 9);
    s.row = clamp(s.row + d[1], 0, 7);
  }
  const py = s.oy + s.row * s.cs;
  const px = s.ox + s.col * s.cs;
  for (const c of s.cars) {
    c.x += c.dir * c.speed * dt;
    if (c.x > s.ox + 400) c.x = s.ox - c.len;
    if (c.x + c.len < s.ox) c.x = s.ox + 400;
    if (c.row === s.row && hitRect({ x: px + 6, y: py + 8, w: 28, h: 24 }, { x: c.x, y: py + 8, w: c.len, h: 24 })) {
      hurt(s); s.col = 4; s.row = 7; return;
    }
  }
  if (s.row === 0) {
    s.cross++; s.score = s.cross; s.col = 4; s.row = 7;
    s.score = s.cross;
  }
}, (s) => {
  rect(s.ox, s.oy, 400, 40, '#163');
  rect(s.ox, s.oy + 280, 400, 40, '#163');
  for (const c of s.cars) rect(c.x, s.oy + c.row * s.cs + 8, c.len, 24, '#e44');
  rect(s.ox + s.col * s.cs + 8, s.oy + s.row * s.cs + 6, 24, 28, '#3c3');
});

add('Simon', 'Repeat the arrow sequence.', (s) => {
  s.seq = []; s.phase = 'pause'; s.wait = 0.3; s.i = 0; s.show = 0;
}, (s, h, tap, dt) => {
  if (s.phase === 'pause') {
    s.wait -= dt;
    if (s.wait <= 0) {
      s.seq.push(ri(0, 3)); s.i = 0; s.phase = 'show'; s.show = 1; s.wait = 0.42;
    }
  } else if (s.phase === 'show') {
    s.wait -= dt;
    if (s.wait <= 0) {
      if (s.show) { s.show = 0; s.wait = 0.12; }
      else {
        s.i++;
        if (s.i >= s.seq.length) { s.phase = 'input'; s.i = 0; }
        else { s.show = 1; s.wait = 0.42; }
      }
    }
  } else {
    const d = tap.u ? 0 : tap.r ? 1 : tap.d ? 2 : tap.l ? 3 : -1;
    if (d < 0) return;
    if (d !== s.seq[s.i]) { s.over = 'lose'; return; }
    s.i++;
    if (s.i >= s.seq.length) {
      s.score = s.seq.length;
      s.phase = 'pause'; s.wait = 0.35;
    }
  }
}, (s) => {
  const pos = [[320, 150], [470, 250], [320, 350], [170, 250]];
  for (let i = 0; i < 4; i++) tri(pos[i][0], pos[i][1], i, 28, '#333');
  if (s.phase === 'show' && s.show) tri(pos[s.seq[s.i]][0], pos[s.seq[s.i]][1], s.seq[s.i], 36, '#111');
  if (s.phase === 'input') label('your turn', 320, 230, 16, '#aaa', 'center');
});

add('Flap', 'Tap up to flap.', (s) => {
  s.y = 200; s.vy = 0; s.pipes = []; s.acc = 0;
}, (s, h, tap, dt) => {
  stamp(s, dt);
  if (tap.u) s.vy = -280;
  s.vy += 780 * dt; s.y += s.vy * dt;
  s.acc += dt;
  if (s.acc > 1.35) {
    s.acc = 0;
    s.pipes.push({ x: 660, gapY: ri(90, 280), scored: 0 });
  }
  for (const p of s.pipes) {
    p.x -= 150 * dt;
    const top = { x: p.x, y: 24, w: 46, h: p.gapY - 24 };
    const bot = { x: p.x, y: p.gapY + 120, w: 46, h: H - (p.gapY + 120) };
    if (circRect(110, s.y, 11, top) || circRect(110, s.y, 11, bot)) { s.over = 'lose'; return; }
    if (!p.scored && p.x + 46 < 110) { p.scored = 1; s.score++; }
  }
  s.pipes = s.pipes.filter((p) => p.x > -60);
  if (s.y > 448 || s.y < 30) s.over = 'lose';
}, (s) => {
  for (const p of s.pipes) {
    rect(p.x, 24, 46, p.gapY - 24, '#3c3');
    rect(p.x, p.gapY + 120, 46, H - p.gapY - 120, '#3c3');
  }
  circ(110, s.y, 11, '#fc2');
});

add('Jumper', 'Jump and collect the coins.', (s) => {
  s.x = ri(24, 80); s.y = 400; s.vx = 0; s.vy = 0; s.ground = 0;
  s.plats = [{ x: 0, y: 440, w: 640, h: 20 }];
  s.coins = [];
  let px = ri(20, 80);
  for (const y of [360, 290, 230, 170, 110]) {
    const w = ri(110, 160);
    px = clamp(px + ri(-30, 170), 16, 620 - w);
    s.plats.push({ x: px, y, w, h: 14 });
    s.coins.push({ x: px + w / 2, y: y - 22 });
  }
  s.spikes = [
    { x: ri(170, 300), y: 424, w: ri(28, 46), h: 16 },
    { x: ri(360, 520), y: 424, w: ri(28, 46), h: 16 },
  ];
}, (s, h, tap, dt) => {
  s.vx = heldAxis(h).x * 200;
  if (tap.u && s.ground) { s.vy = -460; s.ground = 0; }
  s.vy += 980 * dt;
  const body = { x: s.x, y: s.y, w: 18, h: 18 };
  body.x += s.vx * dt;
  for (const q of s.plats) {
    if (hitRect(body, q)) body.x = s.vx > 0 ? q.x - 18 : q.x + q.w;
  }
  body.y += s.vy * dt;
  s.ground = 0;
  for (const q of s.plats) {
    if (hitRect(body, q)) {
      if (s.vy > 0) { body.y = q.y - 18; s.vy = 0; s.ground = 1; }
      else { body.y = q.y + q.h; s.vy = 0; }
    }
  }
  s.x = body.x; s.y = body.y;
  for (const sp of s.spikes) if (hitRect(body, sp)) { s.over = 'lose'; return; }
  if (s.y > 500) { s.over = 'lose'; return; }
  for (const c of s.coins) {
    if (!c.got && hitCirc(c.x, c.y, 8, s.x + 9, s.y + 9, 10)) { c.got = 1; s.score++; }
  }
  if (s.coins.length && s.coins.every((c) => c.got)) {
    let px = ri(20, 80);
    s.plats = [{ x: 0, y: 440, w: 640, h: 20 }];
    s.coins = [];
    for (const y of [360, 290, 230, 170, 110]) {
      const w = ri(110, 160);
      px = clamp(px + ri(-30, 170), 16, 620 - w);
      s.plats.push({ x: px, y, w, h: 14 });
      s.coins.push({ x: px + w / 2, y: y - 22 });
    }
    s.x = 40; s.y = 400; s.vy = 0;
  }
}, (s) => {
  for (const q of s.plats) rect(q.x, q.y, q.w, q.h, '#888');
  for (const sp of s.spikes) {
    poly([[sp.x, sp.y + sp.h], [sp.x + sp.w / 2, sp.y], [sp.x + sp.w, sp.y + sp.h]], '#e44');
  }
  for (const c of s.coins) if (!c.got) circ(c.x, c.y, 7, '#fc2');
  rect(s.x, s.y, 18, 18, '#4af');
});

function makeSokoban(s) {
  const C = 9, R = 8;
  const cell = Array.from({ length: R }, () => Array(C).fill(0));
  const box = Array.from({ length: R }, () => Array(C).fill(0));
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
    if (x === 0 || y === 0 || x === C - 1 || y === R - 1) cell[y][x] = 1;
  }
  for (let i = 0; i < 3; i++) cell[ri(2, R - 3)][ri(2, C - 3)] = 1;
  const open = [];
  for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) if (!cell[y][x]) open.push([x, y]);
  shuffle(open);
  for (let i = 0; i < 3; i++) {
    cell[open[i][1]][open[i][0]] = 2;
    box[open[i][1]][open[i][0]] = 1;
  }
  let px = open[3][0], py = open[3][1];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i < 50; i++) {
    const d = dirs[ri(0, 3)];
    const nx = px + d[0], ny = py + d[1];
    if (!cell[ny] || cell[ny][nx] === 1 || box[ny][nx]) continue;
    const bx = px - d[0], by = py - d[1];
    if (box[by] && box[by][bx]) {
      box[by][bx] = 0;
      box[py][px] = 1;
    }
    px = nx; py = ny;
  }
  s.cell = cell; s.box = box; s.px = px; s.py = py;
  s.cs = 46; s.ox = Math.floor((W - C * s.cs) / 2); s.oy = 48;
}
add('Sokoban', 'Push boxes onto the dots.', (s) => {
  makeSokoban(s);
}, (s, h, tap, dt) => {
  const [dx, dy] = gridStep(s, h, tap, dt);
  if (!dx && !dy) return;
  const nx = s.px + dx, ny = s.py + dy;
  if (!s.cell[ny] || s.cell[ny][nx] === 1) return;
  if (s.box[ny][nx]) {
    const bx = nx + dx, by = ny + dy;
    if (!s.cell[by] || s.cell[by][bx] === 1 || s.box[by][bx]) return;
    s.box[by][bx] = 1; s.box[ny][nx] = 0;
  }
  s.px = nx; s.py = ny;
  for (let y = 0; y < s.cell.length; y++) for (let x = 0; x < s.cell[0].length; x++) {
    if (s.cell[y][x] === 2 && !s.box[y][x]) return;
  }
  s.score++;
  makeSokoban(s);
}, (s) => {
  for (let y = 0; y < s.cell.length; y++) for (let x = 0; x < s.cell[0].length; x++) {
    const X = s.ox + x * s.cs, Y = s.oy + y * s.cs;
    if (s.cell[y][x] === 1) rect(X, Y, s.cs, s.cs, '#555');
    if (s.cell[y][x] === 2) circ(X + s.cs / 2, Y + s.cs / 2, 6, '#363');
    if (s.box[y][x]) rect(X + 8, Y + 8, s.cs - 16, s.cs - 16, s.cell[y][x] === 2 ? '#3c3' : '#f84');
  }
  circ(s.ox + s.px * s.cs + s.cs / 2, s.oy + s.py * s.cs + s.cs / 2, 10, '#4af');
});

add('Chomp', 'Eat every dot.', (s) => {
  s.C = 13; s.R = 9; s.cs = 32;
  s.ox = (W - s.C * s.cs) / 2; s.oy = 70;
  s.wall = Array.from({ length: s.R }, (_, y) => Array.from({ length: s.C }, (_, x) => {
    if (x === 0 || y === 0 || x === s.C - 1 || y === s.R - 1) return 1;
    if (x % 2 === 0 && y % 2 === 0 && Math.random() < 0.72) return 1;
    if (Math.random() < 0.05) return 1;
    return 0;
  }));
  s.wall[1][1] = s.wall[1][2] = s.wall[2][1] = 0;
  s.dot = s.wall.map((row) => row.map((w) => (w ? 0 : 1)));
  s.px = 1; s.py = 1; s.dot[1][1] = 0;
  const spots = [];
  for (let y = 1; y < s.R - 1; y++) for (let x = 1; x < s.C - 1; x++) if (!s.wall[y][x] && (x !== 1 || y !== 1)) spots.push([x, y]);
  if (!spots.length) { s.wall[3][3] = 0; spots.push([3, 3]); }
  const g = spots[ri(0, spots.length - 1)];
  s.gx = g[0]; s.gy = g[1]; s.acc = 0; s.left = s.dot.flat().reduce((a, b) => a + b, 0);
}, (s, h, tap, dt) => {
  const [dx, dy] = gridStep(s, h, tap, dt);
  if ((dx || dy) && !s.wall[s.py + dy][s.px + dx]) {
    s.px += dx; s.py += dy;
    if (s.dot[s.py][s.px]) { s.dot[s.py][s.px] = 0; s.left--; s.score++; }
  }
  if (s.left <= 0) {
    s.wall = Array.from({ length: s.R }, (_, y) => Array.from({ length: s.C }, (_, x) => {
      if (x === 0 || y === 0 || x === s.C - 1 || y === s.R - 1) return 1;
      if (x % 2 === 0 && y % 2 === 0 && Math.random() < 0.72) return 1;
      return 0;
    }));
    s.wall[1][1] = s.wall[1][2] = s.wall[2][1] = 0;
    s.dot = s.wall.map((row) => row.map((w) => (w ? 0 : 1)));
    s.px = 1; s.py = 1; s.dot[1][1] = 0;
    s.gx = 5; s.gy = 4; s.left = s.dot.flat().reduce((a, b) => a + b, 0);
    return;
  }
  s.acc += dt;
  if (s.acc > 0.28) {
    s.acc = 0;
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([x, y]) => !s.wall[s.gy + y][s.gx + x]);
    if (opts.length) {
      opts.sort((a, b) => (Math.abs(s.gx + a[0] - s.px) + Math.abs(s.gy + a[1] - s.py)) - (Math.abs(s.gx + b[0] - s.px) + Math.abs(s.gy + b[1] - s.py)));
      const c = Math.random() < 0.75 ? opts[0] : opts[ri(0, opts.length - 1)];
      s.gx += c[0]; s.gy += c[1];
    }
  }
  if (s.gx === s.px && s.gy === s.py) s.over = 'lose';
}, (s) => {
  for (let y = 0; y < s.R; y++) for (let x = 0; x < s.C; x++) {
    const X = s.ox + x * s.cs, Y = s.oy + y * s.cs;
    if (s.wall[y][x]) rect(X, Y, s.cs, s.cs, '#246');
    else if (s.dot[y][x]) circ(X + 16, Y + 16, 3, '#222');
  }
  circ(s.ox + s.px * s.cs + 16, s.oy + s.py * s.cs + 16, 10, '#fc2');
  circ(s.ox + s.gx * s.cs + 16, s.oy + s.gy * s.cs + 16, 10, '#e44');
});

add('Blocks', 'Shift slow, space drops fast, up rotates.', (s) => {
  s.grid = Array.from({ length: 18 }, () => Array(10).fill(0));
  s.colors = ['#4af', '#e44', '#3c3', '#fc2', '#c4f', '#f84', '#4ff'];
  s.acc = 0; s.drop = 0; s.lines = 0;
  spawnPiece(s);
}, (s, h, tap, dt) => {
  if (tap.l) { tryMove(s, -1, 0); s.slide = 0.16; }
  else if (tap.r) { tryMove(s, 1, 0); s.slide = 0.16; }
  else if (h.l || h.r) {
    s.slide = (s.slide || 0) - dt;
    if (s.slide <= 0) { tryMove(s, h.l ? -1 : 1, 0); s.slide = 0.07; }
  }
  if (tap.u) {
    const n = turnCells(s.cells);
    const kicks = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]];
    for (const [kx, ky] of kicks) {
      if (!occupy(s.grid, s.px + kx, s.py + ky, n)) { s.cells = n; s.px += kx; s.py += ky; break; }
    }
  }
  s.acc += dt;
  let step = 0.55;
  if (h.shift) step = 1.35;
  if (h.space) step = 0.035;
  if (s.acc >= step) {
    s.acc = 0;
    if (!occupy(s.grid, s.px, s.py + 1, s.cells)) s.py++;
    else lockPiece(s);
  }
}, (s) => {
  const ox = 200, oy = 36, cs = 22;
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.strokeRect(ox - 2, oy - 2, 10 * cs + 4, 18 * cs + 4);
  for (let y = 0; y < 18; y++) for (let x = 0; x < 10; x++) {
    if (s.grid[y][x]) rect(ox + x * cs, oy + y * cs, cs - 1, cs - 1, s.colors[s.grid[y][x] - 1]);
  }
  if (!s.over) {
    for (const [x, y] of s.cells) {
      const Y = s.py + y;
      if (Y >= 0) rect(ox + (s.px + x) * cs, oy + Y * cs, cs - 1, cs - 1, s.colors[s.pid]);
    }
  }
});
function spawnPiece(s) {
  s.pid = ri(0, 6);
  s.cells = SHAPES[s.pid].map((p) => p.slice());
  s.px = 3; s.py = 0;
  if (occupy(s.grid, s.px, s.py, s.cells)) s.over = 'lose';
}
function tryMove(s, dx) {
  if (!occupy(s.grid, s.px + dx, s.py, s.cells)) s.px += dx;
}
function lockPiece(s) {
  for (const [x, y] of s.cells) {
    const Y = s.py + y, X = s.px + x;
    if (Y < 0) { s.over = 'lose'; return; }
    s.grid[Y][X] = s.pid + 1;
  }
  s.lines += clearLines(s.grid);
  s.score = s.lines;
  spawnPiece(s);
}

add('Drive', 'Left and right steer.', (s) => {
  s.x = 320; s.t = 0; s.cars = []; s.acc = 0.4;
}, (s, h, tap, dt) => {
  s.x = clamp(s.x + heldAxis(h).x * 260 * dt, 170, 470);
  stamp(s, dt); s.score += 120 * dt;
  const speed = 170 + s.t * 12;
  s.acc += dt;
  if (s.acc > Math.max(0.35, 0.9 - s.t * 0.04)) {
    s.acc = 0;
    s.cars.push({ x: ri(165, 430), y: -70, w: 40, h: 64 });
  }
  const me = { x: s.x - 18, y: 360, w: 36, h: 58 };
  for (const c of s.cars) {
    c.y += speed * dt;
    if (hitRect(me, { x: c.x, y: c.y, w: c.w, h: c.h })) { s.over = 'lose'; return; }
  }
  s.cars = s.cars.filter((c) => c.y < 520);
}, (s) => {
  rect(150, 24, 340, 432, '#efefef');
  rect(150, 24, 8, 432, '#111');
  rect(482, 24, 8, 432, '#111');
  for (const c of s.cars) rect(c.x, c.y, c.w, c.h, '#e44');
  rect(s.x - 18, 360, 36, 58, '#4af');
});

add('Blaster', 'Move. Shots fire upward.', (s) => {
  s.x = 320; s.y = 420; s.shots = []; s.foes = []; s.acc = 0; s.shot = 0;
}, (s, h, tap, dt) => {
  const a = heldAxis(h);
  s.x = clamp(s.x + a.x * 240 * dt, 30, W - 30);
  s.y = clamp(s.y + a.y * 240 * dt, 340, 440);
  s.shot += dt; s.acc += dt;
  if (s.shot > 0.28) { s.shot = 0; s.shots.push({ x: s.x, y: s.y - 16 }); }
  if (s.acc > 0.75) { s.acc = 0; s.foes.push({ x: ri(40, 600), y: 30, w: 28, h: 20 }); }
  for (const b of s.shots) b.y -= 320 * dt;
  for (const f of s.foes) f.y += 80 * dt;
  for (const b of s.shots) {
    for (const f of s.foes) {
      if (!f.dead && !b.dead && circRect(b.x, b.y, 3, f)) { f.dead = b.dead = 1; s.score++; }
    }
  }
  const me = { x: s.x - 14, y: s.y - 10, w: 28, h: 20 };
  for (const f of s.foes) if (!f.dead && hitRect(me, f)) { s.over = 'lose'; return; }
  s.shots = s.shots.filter((b) => !b.dead && b.y > 0);
  s.foes = s.foes.filter((f) => !f.dead && f.y < H);
}, (s) => {
  rect(s.x - 14, s.y - 10, 28, 20, '#4af');
  for (const b of s.shots) circ(b.x, b.y, 3, '#111');
  for (const f of s.foes) if (!f.dead) rect(f.x, f.y, f.w, f.h, '#e44');
});

add('Cave', 'Up and down through the gaps.', (s) => {
  s.y = 220; s.walls = []; s.nx = 700;
}, (s, h, tap, dt) => {
  stamp(s, dt);
  s.y = clamp(s.y + heldAxis(h).y * 190 * dt, 40, 440);
  if (!s.walls.length || s.walls[s.walls.length - 1].x < 380) {
    s.walls.push({ x: s.nx, gapY: ri(80, 260), scored: 0 });
    s.nx = 700;
  }
  for (const w of s.walls) {
    w.x -= 155 * dt;
    const top = { x: w.x, y: 24, w: 42, h: w.gapY - 24 };
    const bot = { x: w.x, y: w.gapY + 130, w: 42, h: 440 - w.gapY };
    if (circRect(110, s.y, 10, top) || circRect(110, s.y, 10, bot)) { s.over = 'lose'; return; }
    if (!w.scored && w.x + 42 < 110) { w.scored = 1; s.score++;  }
  }
  s.walls = s.walls.filter((w) => w.x > -50);
}, (s) => {
  for (const w of s.walls) {
    rect(w.x, 24, 42, Math.max(0, w.gapY - 24), '#888');
    rect(w.x, w.gapY + 130, 42, Math.max(0, 440 - w.gapY), '#888');
  }
  circ(110, s.y, 10, '#4af');
});

add('Cycle', 'Do not hit the trail.', (s) => {
  s.C = 32; s.R = 20; s.cs = 18;
  s.ox = (W - s.C * s.cs) / 2; s.oy = 40;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const d = dirs[ri(0, 3)];
  const x = ri(2, s.C - 3), y = ri(2, s.R - 3);
  s.body = [{ x, y }];
  s.dir = { x: d[0], y: d[1] }; s.q = { x: d[0], y: d[1] };
  s.seen = new Set([x + ',' + y]); s.acc = 0; s.t = 0;
}, (s, h, tap, dt) => {
  const d = tapDir(tap);
  if ((d[0] || d[1]) && (d[0] !== -s.dir.x || d[1] !== -s.dir.y)) s.q = { x: d[0], y: d[1] };
  clock(s, dt); s.acc += dt;
  if (s.acc < Math.max(0.07, 0.13 - s.t * 0.004)) return;
  s.acc = 0; s.dir = s.q;
  const head = { x: s.body[0].x + s.dir.x, y: s.body[0].y + s.dir.y };
  const k = head.x + ',' + head.y;
  if (head.x < 0 || head.y < 0 || head.x >= s.C || head.y >= s.R || s.seen.has(k)) { s.over = 'lose'; return; }
  s.seen.add(k); s.body.unshift(head);
}, (s) => {
  for (const p of s.body) rect(s.ox + p.x * s.cs, s.oy + p.y * s.cs, s.cs - 1, s.cs - 1, '#4af');
});

add('Sprint', 'Collect coins. Avoid spikes.', (s) => {
  s.x = 80; s.y = 240; s.left = 25;
  s.coins = Array.from({ length: 6 }, () => ({ x: ri(60, 580), y: ri(50, 420), got: 0 }));
  s.spikes = Array.from({ length: 5 + tier(s) * 2 }, () => ({ x: ri(140, 560), y: ri(60, 400), k: tier(s) === 0 ? 2 : ri(0, 2) }));
}, (s, h, tap, dt) => {
  glide(s, h, dt, 210);
  stamp(s, dt);
  for (const sp of s.spikes) if (hitCirc(s.x, s.y, 10, sp.x, sp.y, 12)) { s.over = 'lose'; return; }
  for (const c of s.coins) if (!c.got && hitCirc(s.x, s.y, 10, c.x, c.y, 8)) { c.got = 1; s.score++; }
  if (s.coins.every((c) => c.got)) s.coins = Array.from({ length: 6 }, () => ({ x: ri(60, 580), y: ri(50, 420), got: 0 }));
}, (s) => {
  for (const sp of s.spikes) drawMark(sp.k == null ? 2 : sp.k, sp.x - 12, sp.y - 12, 24, '#e44');
  for (const c of s.coins) if (!c.got) circ(c.x, c.y, 8, '#fc2');
  circ(s.x, s.y, 10, '#4af');
});

add('Smash', 'Touch the flashing blocks.', (s) => {
  s.x = 320; s.y = 240; s.moles = []; s.acc = 0; s.t = 0;
}, (s, h, tap, dt) => {
  glide(s, h, dt, 240);
  stamp(s, dt); s.acc += dt;
  if (s.acc > [0.55, 0.4, 0.24][tier(s)] && s.moles.length < 3 + tier(s)) {
    s.acc = 0;
    s.moles.push({ x: ri(40, 580), y: ri(40, 420), t: rr(0.7, 1.2), k: ri(0, 2) });
  }
  const me = { x: s.x - 14, y: s.y - 14, w: 28, h: 28 };
  for (const m of s.moles) {
    m.t -= dt;
    if (hitRect(me, { x: m.x, y: m.y, w: 26, h: 26 })) { m.t = -1; s.score++; }
  }
  s.moles = s.moles.filter((m) => m.t > 0);
}, (s) => {
  rect(s.x - 14, s.y - 14, 28, 28, '#4af');
  for (const m of s.moles) drawMark(m.k, m.x, m.y, 26, '#fc2');
});

add('Fifteen', 'Arrows move the marked gap.', (s) => {
  s.a = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
  for (let i = 0; i < 180; i++) {
    const z = s.a.indexOf(0);
    const x = z % 4, y = (z / 4) | 0;
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < 4 && y + dy < 4);
    const d = opts[ri(0, opts.length - 1)];
    const j = (y + d[1]) * 4 + (x + d[0]);
    s.a[z] = s.a[j]; s.a[j] = 0;
  }
}, (s, h, tap, dt) => {
  const [dx, dy] = gridStep(s, h, tap, dt);
  if (!dx && !dy) return;
  const z = s.a.indexOf(0);
  const x = z % 4, y = (z / 4) | 0;
  const nx = x + dx, ny = y + dy;
  if (nx < 0 || ny < 0 || nx > 3 || ny > 3) return;
  const j = ny * 4 + nx;
  s.a[z] = s.a[j]; s.a[j] = 0;
  if (s.a.every((v, i) => v === (i === 15 ? 0 : i + 1))) {
    s.score++;
    s.a = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
    for (let i = 0; i < 180; i++) {
      const z2 = s.a.indexOf(0);
      const x2 = z2 % 4, y2 = (z2 / 4) | 0;
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx2, dy2]) => x2 + dx2 >= 0 && y2 + dy2 >= 0 && x2 + dx2 < 4 && y2 + dy2 < 4);
      const d2 = opts[ri(0, opts.length - 1)];
      const j2 = (y2 + d2[1]) * 4 + (x2 + d2[0]);
      s.a[z2] = s.a[j2]; s.a[j2] = 0;
    }
  }
}, (s) => {
  const cs = 78, ox = (W - cs * 4) / 2, oy = 70;
  for (let i = 0; i < 16; i++) {
    const x = ox + (i % 4) * cs, y = oy + ((i / 4) | 0) * cs;
    if (!s.a[i]) {
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 10, y + 10, cs - 20, cs - 20);
      circ(x + cs / 2, y + cs / 2, 6, '#111');
      continue;
    }
    rect(x + 3, y + 3, cs - 6, cs - 6, '#4af');
    label(s.a[i], x + cs / 2, y + cs / 2, 24, '#fff', 'center', 'middle');
  }
});

add('Merge', 'Combine tiles. Reach 64.', (s) => {
  s.b = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
  spawnTile(s.b); spawnTile(s.b);
}, (s, h, tap, dt) => {
  const d = tap.u ? 0 : tap.r ? 1 : tap.d ? 2 : tap.l ? 3 : -1;
  if (d < 0) return;
  const moved = mergeMove(s.b, d);
  if (boardEq(moved.n, s.b)) return;
  s.b = moved.n; s.score += moved.add; spawnTile(s.b);
  let best = 0;
  for (const row of s.b) for (const v of row) if (v > best) best = v;
  if (best < 0) return;
  if (!hasMergeMove(s.b)) s.over = 'lose';
}, (s) => {
  const cs = 78, ox = (W - cs * 4) / 2, oy = 80;
  const cols = { 2: '#246', 4: '#267', 8: '#285', 16: '#463', 32: '#a62', 64: '#e44', 128: '#e4e' };
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const v = s.b[y][x];
    rect(ox + x * cs + 4, oy + y * cs + 4, cs - 8, cs - 8, cols[v] || '#e8e8e8');
    if (v) label(v, ox + x * cs + cs / 2, oy + y * cs + cs / 2, 22, '#fff', 'center', 'middle');
  }
});

add('Lasers', 'Dodge the beams.', (s) => {
  s.x = 320; s.y = 240; s.beams = []; s.acc = 0.4; s.t = 0;
}, (s, h, tap, dt) => {
  glide(s, h, dt, 230);
  clock(s, dt);
  s.acc += dt;
  if (s.acc > [1.35, 1, 0.62][tier(s)]) {
    s.acc = 0;
    const hor = Math.random() < 0.5;
    s.beams.push({ hor, pos: hor ? s.y : s.x, warn: 0.55, hot: 0, life: 0 });
  }
  for (const b of s.beams) {
    if (b.warn > 0) b.warn -= dt;
    else if (b.hot <= 0 && b.life <= 0) b.hot = 0.22;
    else b.life += dt;
    if (b.hot > 0 || (b.life > 0 && b.life < 0.22)) {
      if (b.hor && Math.abs(s.y - b.pos) < 12) { s.over = 'lose'; return; }
      if (!b.hor && Math.abs(s.x - b.pos) < 12) { s.over = 'lose'; return; }
    }
  }
  s.beams = s.beams.filter((b) => b.life < 0.22);
}, (s) => {
  for (const b of s.beams) {
    const hot = b.warn <= 0;
    if (b.hor) rect(0, b.pos - (hot ? 4 : 1), W, hot ? 8 : 2, hot ? '#e44' : '#633');
    else rect(b.pos - (hot ? 4 : 1), 24, hot ? 8 : 2, BOT - 24, hot ? '#e44' : '#633');
  }
  circ(s.x, s.y, 8, '#4af');
});

add('Blob', 'Eat smaller circles.', (s) => {
  s.x = 200; s.y = 240; s.r = 12;
  s.food = Array.from({ length: 14 }, () => ({ x: ri(30, 610), y: ri(40, 430), r: 4 }));
  s.bots = Array.from({ length: 6 }, () => ({ x: ri(80, 600), y: ri(60, 420), r: rr(8, 26), vx: rr(-50, 50), vy: rr(-50, 50) }));
}, (s, h, tap, dt) => {
  const a = heldAxis(h);
  const sp = 170;
  s.x = clamp(s.x + a.x * sp * dt, s.r, W - s.r);
  s.y = clamp(s.y + a.y * sp * dt, TOP + s.r, BOT - s.r);
  for (const f of s.food) {
    if (hitCirc(s.x, s.y, s.r, f.x, f.y, f.r)) {
      s.r += 0.7; s.score++; f.x = ri(30, 610); f.y = ri(40, 430);
    }
  }
  for (const b of s.bots) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < b.r || b.x > W - b.r) b.vx *= -1;
    if (b.y < 30 + b.r || b.y > BOT - b.r) b.vy *= -1;
    if (hitCirc(s.x, s.y, s.r, b.x, b.y, b.r)) {
      if (b.r < s.r * 0.92) { s.r += b.r * 0.15; s.score += 3; b.r = rr(8, 20); b.x = ri(80, 600); b.y = ri(60, 420); }
      else { s.over = 'lose'; return; }
    }
  }
  s.score = Math.floor(s.r);
}, (s) => {
  for (const f of s.food) circ(f.x, f.y, f.r, '#3c3');
  for (const b of s.bots) circ(b.x, b.y, b.r, b.r < s.r ? '#fc2' : '#e44');
  circ(s.x, s.y, s.r, '#4af');
});

add('Keepup', 'Keep the ball in play.', (s) => {
  s.px = 280; s.b = { x: 320, y: 200, vx: 140, vy: 200, r: 8 }; s.hits = 0;
}, (s, h, tap, dt) => {
  stamp(s, dt);
  s.px = clamp(s.px + heldAxis(h).x * 360 * dt, 10, W - 82);
  const b = s.b;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < 12 || b.x > W - 12) b.vx *= -1;
  if (b.y < 30) b.vy = Math.abs(b.vy);
  if (b.vy > 0 && circRect(b.x, b.y, b.r, { x: s.px, y: 410, w: 72, h: 12 })) {
    b.vy = -(260 + s.hits * 6);
    b.vx = ((b.x - (s.px + 36)) / 36) * 220;
    b.y = 400;
    s.hits++; s.score = s.hits;
  }
  if (b.y > 470) s.over = 'lose';
}, (s) => {
  rect(s.px, 410, 72, 12, '#4af');
  circ(s.b.x, s.b.y, s.b.r, '#111');
});

add('Gaps', 'Tap up to jump the holes.', (s) => {
  s.x = 0; s.y = 360; s.vy = 0; s.ground = 1; s.holes = [];
  let x = 520;
  while (x < 2800) { s.holes.push({ x, w: ri(54, 86) }); x += ri(240, 360); }
}, (s, h, tap, dt) => {
  stamp(s, dt);
  s.x += 200 * dt;
  if (tap.u && s.ground) { s.vy = -440; s.ground = 0; }
  s.vy += (h.d ? 1600 : 1100) * dt;
  s.y += s.vy * dt;
  const foot = s.x + 16;
  const hole = s.holes.some((o) => foot > o.x && foot < o.x + o.w);
  if (!hole && s.y >= 360 && s.vy >= 0) { s.y = 360; s.vy = 0; s.ground = 1; }
  if (s.y > 470) { s.over = 'lose'; return; }
  s.score = Math.floor(s.x / 10);
  const lastHole = s.holes.length ? s.holes[s.holes.length - 1].x : 400;
  if (lastHole < s.x + 900) s.holes.push({ x: lastHole + ri(240, 360), w: ri(54, 86) });
}, (s) => {
  const cam = s.x - 120;
  let prev = 0;
  const marks = s.holes.slice().sort((a, b) => a.x - b.x);
  for (const o of marks) {
    const x1 = prev - cam, x2 = o.x - cam;
    if (x2 > 0 && x1 < W) rect(Math.max(0, x1), 378, Math.min(W, x2) - Math.max(0, x1), 70, '#888');
    prev = o.x + o.w;
  }
  const x1 = prev - cam;
  if (x1 < W) rect(Math.max(0, x1), 378, W - Math.max(0, x1), 70, '#888');
  rect(120, s.y, 18, 18, '#4af');
});

add('Tower', 'Tap up to drop the slab.', (s) => {
  s.x = ri(40, 360); s.w = ri(100, 150); s.dir = Math.random() < 0.5 ? -1 : 1; s.layers = []; s.dropLock = 0;
}, (s, h, tap, dt) => {
  s.x += s.dir * 200 * dt;
  if (s.x < 40 || s.x + s.w > 600) s.dir *= -1;
  if (tap.u && !s.dropLock) {
    let nx = s.x, nw = s.w;
    if (s.layers.length) {
      const p = s.layers[s.layers.length - 1];
      const left = Math.max(s.x, p.x), right = Math.min(s.x + s.w, p.x + p.w);
      nw = right - left; nx = left;
      if (nw < 18) { s.over = 'lose'; return; }
    }
    s.layers.push({ x: nx, w: nw });
    s.x = nx; s.w = nw;     s.score = s.layers.length;
  }
}, (s) => {
  s.layers.forEach((L, i) => rect(L.x, 430 - (i + 1) * 22, L.w, 20, i % 2 ? '#4af' : '#48a'));
  rect(s.x, 430 - (s.layers.length + 1) * 22, s.w, 20, '#111');
});

add('Match', 'Run to the matching color.', (s) => {
  s.x = 320; s.y = 240; setLives(s, 3); s.target = ri(0, 3); s.lock = 0;
  s.colors = ['#e44', '#3c3', '#4af', '#fc2'];
  s.zones = [
    { x: 36, y: 40, w: 120, h: 80, c: 0 },
    { x: 484, y: 40, w: 120, h: 80, c: 1 },
    { x: 36, y: 360, w: 120, h: 80, c: 2 },
    { x: 484, y: 360, w: 120, h: 80, c: 3 },
  ];
}, (s, h, tap, dt) => {
  glide(s, h, dt, 230);
  const zone = s.zones.find((z) => s.x > z.x && s.x < z.x + z.w && s.y > z.y && s.y < z.y + z.h);
  if (!zone) { s.lock = 0; return; }
  if (s.lock) return;
  s.lock = 1;
  if (zone.c === s.target) {
    s.score++;
    s.target = ri(0, 3);
    s.x = 320; s.y = 240;
  } else {
    hurt(s); s.x = 320; s.y = 240;
  }
}, (s) => {
  for (const z of s.zones) rect(z.x, z.y, z.w, z.h, s.colors[z.c]);
  circ(s.x, s.y, 12, s.colors[s.target]);
});

add('Orbit', 'Left right spin. Up down radius.', (s) => {
  s.a = 0; s.r = 90; s.stars = []; s.mines = [];
  s.px = 410; s.py = 240;
  for (let i = 0; i < 3; i++) s.stars.push(orbitItem());
  for (let i = 0; i < 7; i++) s.mines.push(orbitItem());
}, (s, h, tap, dt) => {
  s.a += (h.r - h.l) * 2.4 * dt;
  s.r = clamp(s.r + (h.d - h.u) * 90 * dt, 36, 168);
  const x = 320 + Math.cos(s.a) * s.r;
  const y = 240 + Math.sin(s.a) * s.r;
  s.px = x; s.py = y;
  for (const st of s.stars) {
    if (hitCirc(x, y, 8, st.x, st.y, 8)) {
      s.score++;
      const n = orbitItem();
      st.x = n.x; st.y = n.y;
    }
  }
  for (const m of s.mines) if (hitCirc(x, y, 8, m.x, m.y, 10)) { s.over = 'lose'; return; }
}, (s) => {
  circ(320, 240, 8, '#888');
  for (const st of s.stars) circ(st.x, st.y, 7, '#fc2');
  for (const m of s.mines) circ(m.x, m.y, 10, '#e44');
  circ(s.px, s.py, 8, '#4af');
});
function orbitItem() {
  for (let i = 0; i < 12; i++) {
    const a = rr(0, Math.PI * 2), r = rr(40, 160);
    const x = 320 + Math.cos(a) * r, y = 240 + Math.sin(a) * r;
    if ((x - 410) * (x - 410) + (y - 240) * (y - 240) > 900) return { x, y };
  }
  return { x: 320, y: 100 };
}

add('Mines', 'Open every safe cell.', (s) => {
  s.c = 8; s.r = 8; s.cs = 42;
  s.ox = (W - 8 * 42) / 2; s.oy = 70;
  s.mine = Array.from({ length: 8 }, () => Array(8).fill(0));
  s.seen = Array.from({ length: 8 }, () => Array(8).fill(0));
  s.num = Array.from({ length: 8 }, () => Array(8).fill(0));
  s.px = 0; s.py = 0; s.placed = 0; s.open = 0; s.mc = 8;
}, (s, h, tap, dt) => {
  const [dx, dy] = gridStep(s, h, tap, dt);
  if (!dx && !dy) return;
  const nx = clamp(s.px + dx, 0, 7), ny = clamp(s.py + dy, 0, 7);
  if (nx === s.px && ny === s.py) return;
  s.px = nx; s.py = ny;
  if (!s.placed) {
    let left = s.mc, guard = 0;
    while (left && guard++ < 500) {
      const x = ri(0, 7), y = ri(0, 7);
      if (Math.abs(x - nx) <= 1 && Math.abs(y - ny) <= 1) continue;
      if (s.mine[y][x]) continue;
      s.mine[y][x] = 1; left--;
    }
    s.placed = 1;
  }
  if (!s.seen[ny][nx]) floodMine(s, nx, ny);
  if (s.over) return;
  if (s.placed && s.open >= s.c * s.r - s.mc) {
    s.score += 20;
    s.mine = Array.from({ length: 8 }, () => Array(8).fill(0));
    s.seen = Array.from({ length: 8 }, () => Array(8).fill(0));
    s.num = Array.from({ length: 8 }, () => Array(8).fill(0));
    s.open = 0; s.placed = 0; s.px = 0; s.py = 0;
  }
}, (s) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const X = s.ox + x * s.cs, Y = s.oy + y * s.cs;
    rect(X + 1, Y + 1, s.cs - 2, s.cs - 2, s.seen[y][x] ? '#f7f7f7' : '#cfcfcf');
    if (s.seen[y][x] && s.num[y][x]) label(s.num[y][x], X + s.cs / 2, Y + s.cs / 2, 16, '#111', 'center', 'middle');
    if (s.boom && s.mine[y][x]) circ(X + s.cs / 2, Y + s.cs / 2, 8, '#e44');
  }
  rect(s.ox + s.px * s.cs + 12, s.oy + s.py * s.cs + 12, 18, 18, '#4af');
});
function mineCount(s, x, y) {
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const X = x + dx, Y = y + dy;
    if (X >= 0 && Y >= 0 && X < 8 && Y < 8 && s.mine[Y][X]) n++;
  }
  return n;
}
function floodMine(s, x, y) {
  if (x < 0 || y < 0 || x > 7 || y > 7 || s.seen[y][x]) return;
  s.seen[y][x] = 1;
  if (s.mine[y][x]) { s.over = 'lose'; s.boom = 1; return; }
  s.open++;
  const n = mineCount(s, x, y);
  s.num[y][x] = n;
  if (n === 0) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) floodMine(s, x + dx, y + dy);
}

add('Balance', 'Keep the ball on the beam.', (s) => {
  s.ang = 0; s.bx = 0; s.bvx = 30; s.t = 0;
}, (s, h, tap, dt) => {
  s.ang = clamp(s.ang + (h.r - h.l) * 1.5 * dt, -0.7, 0.7);
  s.bvx += Math.sin(s.ang) * 680 * dt;
  s.bx += s.bvx * dt;
  clock(s, dt);
  if (Math.abs(s.bx) > 150) s.over = 'lose';
}, (s) => {
  ctx.save();
  ctx.translate(W / 2, H / 2 + 20);
  ctx.rotate(s.ang);
  rect(-150, -6, 300, 12, '#ccc');
  circ(s.bx, -16, 10, '#e44');
  ctx.restore();
});

add('Barrage', 'Dodge the side shots.', (s) => {
  s.x = 320; s.y = 240; s.shots = []; s.acc = 0; s.t = 0;
}, (s, h, tap, dt) => {
  glide(s, h, dt, 230);
  clock(s, dt); s.acc += dt;
  if (s.acc > [0.42, 0.28, 0.16][tier(s)]) {
    s.acc = 0;
    const left = Math.random() < 0.5;
    const k = tier(s) === 0 ? 0 : ri(0, 2);
    s.shots.push({ x: left ? -10 : W + 10, y: ri(40, 430), v: (left ? 1 : -1) * rr(120, 200) * [1, 1.3, 1.7][tier(s)], sz: ri(14, 22), k });
  }
  for (const b of s.shots) {
    b.x += b.v * dt;
    if (hitRect({ x: s.x - 8, y: s.y - 8, w: 16, h: 16 }, { x: b.x, y: b.y, w: b.sz, h: b.sz })) { s.over = 'lose'; return; }
  }
  s.shots = s.shots.filter((b) => b.x > -40 && b.x < W + 40);
}, (s) => {
  rect(s.x - 8, s.y - 8, 16, 16, '#4af');
  for (const b of s.shots) drawMark(b.k, b.x, b.y, b.sz, '#e44');
});

add('Flip', 'Up and down flip gravity.', (s) => {
  s.x = 40; s.y = 384; s.vy = 0; s.g = 1;
  s.gapA = ri(150, 270);
  s.gapB = s.gapA + ri(48, 76);
  s.safeA = Math.max(24, s.gapA - ri(16, 46));
  s.safeB = Math.min(560, s.gapB + ri(24, 64));
}, (s, h, tap, dt) => {
  if (tap.u) s.g = -1;
  if (tap.d) s.g = 1;
  s.x = clamp(s.x + heldAxis(h).x * 200 * dt, 0, W - 16);
  s.vy += s.g * 900 * dt;
  s.y += s.vy * dt;
  if (s.g > 0 && s.y >= 384) {
    s.y = 384; s.vy = 0;
    if (s.x > s.gapA && s.x < s.gapB) { s.over = 'lose'; return; }
  }
  if (s.g < 0 && s.y <= 70) {
    s.y = 70; s.vy = 0;
    if (s.x < s.safeA || s.x > s.safeB) { s.over = 'lose'; return; }
  }
  if (s.x > 590 && s.g > 0 && s.y >= 384) {
    s.score++;
    s.x = 40; s.y = 384; s.vy = 0; s.g = 1;
    s.gapA = ri(150, 270);
    s.gapB = s.gapA + ri(48, 76);
    s.safeA = Math.max(24, s.gapA - ri(16, 46));
    s.safeB = Math.min(560, s.gapB + ri(24, 64));
  }
}, (s) => {
  rect(0, 400, s.gapA, 16, '#888');
  rect(s.gapB, 400, W - s.gapB, 16, '#888');
  poly([[s.gapA, 416], [(s.gapA + s.gapB) / 2, 400], [s.gapB, 416]], '#e44');
  rect(s.safeA, 64, s.safeB - s.safeA, 16, '#888');
  for (let x = 0; x < s.safeA; x += 20) poly([[x, 64], [x + 10, 80], [x + 20, 64]], '#e44');
  for (let x = s.safeB; x < 640; x += 20) poly([[x, 64], [x + 10, 80], [x + 20, 64]], '#e44');
  rect(600, 360, 24, 40, '#3c3');
  rect(s.x, s.y, 16, 16, '#4af');
});

add('Rail', 'Stay on the path.', (s) => {
  s.path = randomPath(14, 10, 28);
  s.set = new Set(s.path.map((p) => p[0] + ',' + p[1]));
  s.px = s.path[0][0]; s.py = s.path[0][1];
  s.ex = s.path[s.path.length - 1][0]; s.ey = s.path[s.path.length - 1][1];
  s.cs = 28; s.ox = (W - 14 * 28) / 2; s.oy = 60; s.t = 0;
}, (s, h, tap, dt) => {
  stamp(s, dt);
  const [dx, dy] = gridStep(s, h, tap, dt);
  if (!dx && !dy) return;
  const nx = s.px + dx, ny = s.py + dy;
  if (!s.set.has(nx + ',' + ny)) { s.over = 'lose'; return; }
  s.px = nx; s.py = ny;
  if (s.px === s.ex && s.py === s.ey) {
    s.score++;
    s.path = randomPath(14, 10, ri(16, 30));
    s.set = new Set(s.path.map((p) => p[0] + ',' + p[1]));
    s.px = s.path[0][0]; s.py = s.path[0][1];
    s.ex = s.path[s.path.length - 1][0]; s.ey = s.path[s.path.length - 1][1];
  }
}, (s) => {
  for (const [x, y] of s.path) rect(s.ox + x * s.cs + 4, s.oy + y * s.cs + 4, s.cs - 8, s.cs - 8, '#333');
  rect(s.ox + s.ex * s.cs + 6, s.oy + s.ey * s.cs + 6, s.cs - 12, s.cs - 12, '#3c3');
  circ(s.ox + s.px * s.cs + s.cs / 2, s.oy + s.py * s.cs + s.cs / 2, 8, '#4af');
});

add('Bomber', 'Leave a cell to drop a bomb.', (s) => {
  s.C = 11; s.R = 9; s.cs = 36;
  s.ox = (W - 11 * 36) / 2; s.oy = 52;
  s.g = Array.from({ length: s.R }, (_, y) => Array.from({ length: s.C }, (_, x) => {
    if (x === 0 || y === 0 || x === s.C - 1 || y === s.R - 1 || (x % 2 === 0 && y % 2 === 0)) return 1;
    return 0;
  }));
  s.px = 1; s.py = 1;
  s.g[1][1] = s.g[1][2] = s.g[2][1] = 0;
  const crates = [];
  for (let y = 1; y < s.R - 1; y++) for (let x = 1; x < s.C - 1; x++) {
    if (s.g[y][x] === 0 && !(x <= 2 && y <= 2) && Math.random() < 0.62) { s.g[y][x] = 2; crates.push([x, y]); }
  }
  if (crates.length) { const e = crates[ri(0, crates.length - 1)]; s.ex = e[0]; s.ey = e[1]; }
  else { s.ex = s.C - 2; s.ey = s.R - 2; s.g[s.ey][s.ex] = 4; }
  s.bombs = []; s.flames = []; s.cool = 0;
}, (s, h, tap, dt) => {
  s.cool -= dt;
  for (const f of s.flames) f.t -= dt;
  s.flames = s.flames.filter((f) => f.t > 0);
  if (s.flames.some((f) => f.x === s.px && f.y === s.py)) { s.over = 'lose'; return; }
  for (let i = s.bombs.length - 1; i >= 0; i--) {
    s.bombs[i].t -= dt;
    if (s.bombs[i].t <= 0) { const b = s.bombs.splice(i, 1)[0]; boom(s, b.x, b.y); }
  }
  if (s.over) return;
  const [dx, dy] = gridStep(s, h, tap, dt);
  if (!dx && !dy) return;
  const nx = s.px + dx, ny = s.py + dy;
  const dest = s.g[ny][nx];
  if (dest === 1 || dest === 2) return;
  if (s.bombs.some((b) => b.x === nx && b.y === ny)) return;
  if (s.cool <= 0 && !s.bombs.some((b) => b.x === s.px && b.y === s.py)) {
    s.bombs.push({ x: s.px, y: s.py, t: 1.15 });
    s.cool = 0.7;
  }
  s.px = nx; s.py = ny;
  if (s.g[s.py][s.px] === 4) {
    s.score++;
    s.px = 1; s.py = 1; s.bombs = []; s.flames = []; s.cool = 0.6;
    for (let y = 0; y < s.R; y++) for (let x = 0; x < s.C; x++) {
      s.g[y][x] = (x === 0 || y === 0 || x === s.C - 1 || y === s.R - 1 || (x % 2 === 0 && y % 2 === 0)) ? 1 : 0;
    }
    s.g[1][1] = s.g[1][2] = s.g[2][1] = 0;
    const crates = [];
    for (let y = 1; y < s.R - 1; y++) for (let x = 1; x < s.C - 1; x++) {
      if (s.g[y][x] === 0 && !(x <= 2 && y <= 2) && Math.random() < 0.62) { s.g[y][x] = 2; crates.push([x, y]); }
    }
    if (crates.length) { const e = crates[ri(0, crates.length - 1)]; s.ex = e[0]; s.ey = e[1]; }
    else { s.ex = s.C - 2; s.ey = s.R - 2; s.g[s.ey][s.ex] = 4; }
    return;
  }
  if (s.flames.some((f) => f.x === s.px && f.y === s.py)) s.over = 'lose';
}, (s) => {
  for (let y = 0; y < s.R; y++) for (let x = 0; x < s.C; x++) {
    const X = s.ox + x * s.cs, Y = s.oy + y * s.cs;
    const v = s.g[y][x];
    if (v === 1) rect(X, Y, s.cs, s.cs, '#555');
    if (v === 2) rect(X + 4, Y + 4, s.cs - 8, s.cs - 8, '#a63');
    if (v === 4) tri(X + s.cs / 2, Y + s.cs / 2, 0, 10, '#3c3');
  }
  for (const b of s.bombs) circ(s.ox + b.x * s.cs + 18, s.oy + b.y * s.cs + 18, 8, '#e44');
  for (const f of s.flames) rect(s.ox + f.x * s.cs + 8, s.oy + f.y * s.cs + 8, 20, 20, '#f84');
  circ(s.ox + s.px * s.cs + 18, s.oy + s.py * s.cs + 18, 8, '#4af');
});
function boom(s, x, y) {
  ignite(s, x, y);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let i = 1; i <= 2; i++) {
      const nx = x + dx * i, ny = y + dy * i;
      if (nx < 0 || ny < 0 || nx >= s.C || ny >= s.R) break;
      const v = s.g[ny][nx];
      if (v === 1) break;
      if (v === 2) {
        s.g[ny][nx] = (nx === s.ex && ny === s.ey) ? 4 : 0;
        ignite(s, nx, ny);
        break;
      }
      ignite(s, nx, ny);
      const bi = s.bombs.findIndex((b) => b.x === nx && b.y === ny);
      if (bi >= 0) { const b = s.bombs.splice(bi, 1)[0]; boom(s, b.x, b.y); }
    }
  }
  if (s.flames.some((f) => f.x === s.px && f.y === s.py)) s.over = 'lose';
}
function ignite(s, x, y) { s.flames.push({ x, y, t: 0.32 }); }

add('Rocks', 'Left right turn. Up thrusts.', (s) => {
  s.x = 320; s.y = 240; s.vx = 0; s.vy = 0; s.ang = 0; s.t = 0;
  const pace = [1, 1.3, 1.7][tier(s)];
  s.rocks = Array.from({ length: 3 + tier(s) * 2 }, () => ({
    x: ri(40, 600), y: ri(40, 160), r: ri(12, 22 + tier(s) * 4), k: ri(0, 2),
    vx: rr(-70, 70) * pace, vy: rr(30, 90) * pace,
  })).filter((r) => !hitCirc(r.x, r.y, r.r, 320, 240, 40));
}, (s, h, tap, dt) => {
  s.ang += (h.r - h.l) * 3 * dt;
  if (h.u) { s.vx += Math.cos(s.ang) * 90 * dt; s.vy += Math.sin(s.ang) * 90 * dt; }
  s.vx *= 1 - dt * 0.4; s.vy *= 1 - dt * 0.4;
  const sp = Math.hypot(s.vx, s.vy);
  if (sp > 160) { s.vx = s.vx / sp * 160; s.vy = s.vy / sp * 160; }
  s.x = clamp(s.x + s.vx * dt, 20, W - 20);
  s.y = clamp(s.y + s.vy * dt, 36, BOT - 10);
  clock(s, dt);
  for (const r of s.rocks) {
    r.x += r.vx * dt; r.y += r.vy * dt;
    if (r.x < r.r || r.x > W - r.r) r.vx *= -1;
    if (r.y < 30 + r.r || r.y > BOT - r.r) r.vy *= -1;
    if (hitCirc(s.x, s.y, 10, r.x, r.y, r.r)) { s.over = 'lose'; return; }
  }
}, (s) => {
  for (const r of s.rocks) drawMark(r.k, r.x - r.r, r.y - r.r, r.r * 2, '#888');
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.ang);
  tri(0, 0, 1, 12, '#4af');
  ctx.restore();
});

add('Sort', 'Drop each shape on its color.', (s) => {
  s.colors = ['#e44', '#3c3', '#4af', '#fc2'];
  s.slot = 1; s.col = ri(0, 3); s.y = 50; setLives(s, 3);
}, (s, h, tap, dt) => {
  if (tap.l) s.slot = clamp(s.slot - 1, 0, 3);
  if (tap.r) s.slot = clamp(s.slot + 1, 0, 3);
  s.y += (h.d ? 260 : 100) * dt;
  if (s.y >= 390) {
    if (s.slot === s.col) s.score++;
    else hurt(s);
    s.y = 50; s.col = ri(0, 3);
  }
}, (s) => {
  for (let i = 0; i < 4; i++) rect(90 + i * 130, 400, 90, 40, s.colors[i]);
  circ(135 + s.slot * 130, s.y, 16, s.colors[s.col]);
});

add('Shapes', 'Catch circles only.', (s) => {
  s.px = 280; setLives(s, 3); s.items = []; s.acc = 0;
}, (s, h, tap, dt) => {
  s.px = clamp(s.px + heldAxis(h).x * 320 * dt, 10, W - 90);
  s.acc += dt;
  if (s.acc > [0.9, 0.7, 0.45][tier(s)]) {
    s.acc = 0;
    const kind = Math.random() < [0.55, 0.4, 0.25][tier(s)] ? 0 : (Math.random() < 0.5 ? 1 : 2);
    s.items.push({ x: ri(30, 600), y: -10, kind, v: rr(80, 130) * [1, 1.3, 1.7][tier(s)] });
  }
  for (const it of s.items) {
    it.y += it.v * dt;
    const onPad = it.y > 400 && it.y < 430 && it.x > s.px && it.x < s.px + 80;
    if (onPad) {
      if (it.kind === 0) s.score++;
      else hurt(s);
      it.y = 999;
    } else if (it.y > 460 && it.kind === 0) { hurt(s); it.y = 999; }
  }
  s.items = s.items.filter((it) => it.y < 500);
}, (s) => {
  rect(s.px, 414, 80, 12, '#ccc');
  for (const it of s.items) {
    if (it.kind === 0) circ(it.x, it.y, 10, '#3c3');
    else if (it.kind === 1) rect(it.x - 10, it.y - 10, 20, 20, '#e44');
    else tri(it.x, it.y, 0, 12, '#f84');
  }
});

add('Shrink', 'Stay inside. Avoid the hunter.', (s) => {
  s.x = 250; s.y = 240; s.ex = 430; s.ey = 240; s.evx = 100; s.evy = 80; s.t = 0; s.rad = 200;
}, (s, h, tap, dt) => {
  const a = heldAxis(h);
  s.x += a.x * 180 * dt; s.y += a.y * 180 * dt;
  clock(s, dt);
  s.rad = Math.max(70, 200 - s.t * 7);
  s.ex += s.evx * dt; s.ey += s.evy * dt;
  const dx = s.ex - 320, dy = s.ey - 240, d = Math.hypot(dx, dy) || 1;
  if (d > s.rad - 16) {
    s.ex = 320 + dx / d * (s.rad - 16);
    s.ey = 240 + dy / d * (s.rad - 16);
    s.evx *= -1; s.evy *= -1;
  }
  const pdx = s.x - 320, pdy = s.y - 240;
  if (Math.hypot(pdx, pdy) + 8 > s.rad) { s.over = 'lose'; return; }
  if (hitCirc(s.x, s.y, 8, s.ex, s.ey, 10)) { s.over = 'lose'; return; }
}, (s) => {
  ctx.beginPath();
  ctx.arc(320, 240, s.rad, 0, Math.PI * 2);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.stroke();
  circ(s.ex, s.ey, 10, '#e44');
  circ(s.x, s.y, 8, '#4af');
});

add('Tag', 'Do not get caught.', (s) => {
  s.x = 80; s.y = 240; s.t = 0;
  const n = 1 + tier(s);
  const pace = [1, 1.25, 1.55][tier(s)];
  s.foes = [];
  for (let i = 0; i < n; i++) s.foes.push({ x: ri(420, 580), y: ri(60, 400), k: i % 3, v: 100 * pace });
}, (s, h, tap, dt) => {
  glide(s, h, dt, 175);
  clock(s, dt);
  for (const f of s.foes) {
    const dx = s.x - f.x, dy = s.y - f.y, L = Math.hypot(dx, dy) || 1;
    f.x += dx / L * f.v * dt; f.y += dy / L * f.v * dt;
    if (hitCirc(s.x, s.y, 10, f.x, f.y, 12)) { s.over = 'lose'; return; }
  }
}, (s) => {
  circ(s.x, s.y, 10, '#4af');
  for (const f of s.foes) drawMark(f.k, f.x - 12, f.y - 12, 24, '#e44');
});

add('Lights', 'Countdown. Shut squares. Avoid spikes.', (s) => {
  const d = tier(s);
  s.x = 320; s.y = 240; s.bits = []; s.acc = 0;
  s.left = [180, 120, 60][d];
  s.pace = [2, 2, 3][d];
  s.cap = [8, 6, 4][d];
  s.note = fmtTime(s.left) + '  ' + DIFF_NAME[d];
}, (s, h, tap, dt) => {
  glide(s, h, dt, 180 + s.pace * 15);
  s.left -= dt;
  s.note = fmtTime(Math.max(0, s.left)) + '  ' + DIFF_NAME[tier(s)];
  if (s.left <= 0) { s.over = 'win'; return; }
  s.acc += dt * s.pace;
  if (s.acc > [1.1, 0.85, 0.55][tier(s)]) {
    s.acc = 0;
    const roll = Math.random();
    const k = roll < [0.75, 0.55, 0.4][tier(s)] ? 0 : roll < 0.75 ? 1 : 2;
    const sp = rr(20, 50) * s.pace;
    const ang = rr(0, Math.PI * 2);
    s.bits.push({ x: ri(36, 580), y: ri(40, 400), k, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp });
    if (s.bits.filter((b) => b.k === 0).length >= s.cap) { s.over = 'lose'; return; }
  }
  for (const b of s.bits) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < 20 || b.x > W - 40) b.vx *= -1;
    if (b.y < 30 || b.y > BOT - 20) b.vy *= -1;
  }
  const keep = [];
  for (const b of s.bits) {
    if (!hitCirc(s.x, s.y, 12, b.x + 9, b.y + 9, 10)) { keep.push(b); continue; }
    if (b.k === 0) s.score++;
    else { s.over = 'lose'; return; }
  }
  s.bits = keep;
}, (s) => {
  rect(s.x - 10, s.y - 10, 20, 20, '#4af');
  for (const b of s.bits) drawMark(b.k, b.x, b.y, 18, b.k === 0 ? '#fc2' : '#e44');
});

add('Dance', 'Press the matching arrow.', (s) => {
  s.notes = []; s.acc = 0; s.miss = 0;
}, (s, h, tap, dt) => {
  s.acc += dt;
  if (s.acc > 0.62) { s.acc = 0; s.notes.push({ d: ri(0, 3), y: 30 }); }
  for (const n of s.notes) n.y += 150 * dt;
  const dirs = [tap.u, tap.r, tap.d, tap.l];
  for (let d = 0; d < 4; d++) {
    if (!dirs[d]) continue;
    const hit = s.notes.find((n) => n.d === d && n.y > 370 && n.y < 430);
    if (hit) { hit.dead = 1; s.score++; }
    else { s.miss++; s.note = 'miss ' + s.miss; }
  }
  for (const n of s.notes) if (!n.dead && n.y > 445) { n.dead = 1; s.miss++; s.note = 'miss ' + s.miss; }
  s.notes = s.notes.filter((n) => !n.dead);
  if (s.miss >= 6) s.over = 'lose';
}, (s) => {
  for (let i = 0; i < 4; i++) rect(150 + i * 100, 388, 50, 36, '#ddd');
  for (const n of s.notes) tri(175 + n.d * 100, n.y, n.d, 16, '#111');
});

add('Ice', 'Slide to the green cell.', (s) => {
  const m = iceMake();
  s.g = m.g; s.px = m.sx; s.py = m.sy;
  s.cs = 32; s.ox = (W - m.g[0].length * 32) / 2; s.oy = 80;
}, (s, h, tap, dt) => {
  const [dx, dy] = tapDir(tap);
  if (!dx && !dy) return;
  const r = iceSlide(s.g, s.px, s.py, dx, dy);
  s.px = r.x; s.py = r.y;
  if (r.hole) s.over = 'lose';
  if (r.goal) {
    s.score++;
    const m = iceMake();
    s.g = m.g; s.px = m.sx; s.py = m.sy;
  }
}, (s) => {
  for (let y = 0; y < s.g.length; y++) for (let x = 0; x < s.g[0].length; x++) {
    const X = s.ox + x * s.cs, Y = s.oy + y * s.cs;
    const v = s.g[y][x];
    if (v === 1) rect(X, Y, s.cs, s.cs, '#666');
    if (v === 3) circ(X + 16, Y + 16, 8, '#e44');
    if (v === 2) rect(X + 6, Y + 6, 20, 20, '#3c3');
  }
  circ(s.ox + s.px * s.cs + 16, s.oy + s.py * s.cs + 16, 8, '#4af');
});

add('Buttons', 'Step on every button.', (s) => {
  s.g = carveMaze(6, 4);
  const cells = shuffle(openCells(s.g));
  s.px = cells[0][0]; s.py = cells[0][1];
  s.btns = cells.slice(1, 7).map(([x, y]) => ({ x, y, on: 0 }));
  s.cs = 36;
  s.ox = (W - s.g[0].length * s.cs) / 2;
  s.oy = 70;
}, (s, h, tap, dt) => {
  const [dx, dy] = gridStep(s, h, tap, dt);
  const nx = s.px + dx, ny = s.py + dy;
  if ((dx || dy) && s.g[ny] && s.g[ny][nx] === 0) { s.px = nx; s.py = ny; }
  for (const b of s.btns) if (b.x === s.px && b.y === s.py && !b.on) { b.on = 1; s.score++; }
  if (s.btns.length && s.btns.every((b) => b.on)) {
    s.g = carveMaze(6, 4);
    const cells = shuffle(openCells(s.g));
    s.px = cells[0][0]; s.py = cells[0][1];
    s.btns = cells.slice(1, 7).map(([x, y]) => ({ x, y, on: 0 }));
  }
}, (s) => {
  drawGrid(s, '#666');
  for (const b of s.btns) circ(s.ox + b.x * s.cs + s.cs / 2, s.oy + b.y * s.cs + s.cs / 2, 8, b.on ? '#3c3' : '#a22');
  circ(s.ox + s.px * s.cs + s.cs / 2, s.oy + s.py * s.cs + s.cs / 2, 7, '#4af');
});

add('Paint', 'Paint every open tile.', (s) => {
  s.g = carveMaze(5, 4);
  s.paint = s.g.map((row) => row.map(() => 0));
  s.px = 1; s.py = 1; s.paint[1][1] = 1; s.t = 0;
  s.need = openCells(s.g).length;
  s.cs = 36; s.ox = (W - s.g[0].length * 36) / 2; s.oy = 60;
  s.score = 1;
}, (s, h, tap, dt) => {
  stamp(s, dt);
  const [dx, dy] = gridStep(s, h, tap, dt);
  const nx = s.px + dx, ny = s.py + dy;
  if ((dx || dy) && s.g[ny] && s.g[ny][nx] === 0) {
    s.px = nx; s.py = ny;
    if (!s.paint[ny][nx]) { s.paint[ny][nx] = 1; s.score++; }
  }
  let left = 0;
  for (let y = 0; y < s.g.length; y++) for (let x = 0; x < s.g[0].length; x++) if (s.g[y][x] === 0 && !s.paint[y][x]) left++;
  if (left === 0) {
    s.g = carveMaze(5, 4);
    s.paint = s.g.map((row) => row.map(() => 0));
    s.px = 1; s.py = 1; s.paint[1][1] = 1;
    s.cs = 36; s.ox = (W - s.g[0].length * 36) / 2;
  }
}, (s) => {
  for (let y = 0; y < s.g.length; y++) for (let x = 0; x < s.g[0].length; x++) {
    const X = s.ox + x * s.cs, Y = s.oy + y * s.cs;
    if (s.g[y][x] === 1) rect(X, Y, s.cs, s.cs, '#555');
    else if (s.paint[y][x]) rect(X, Y, s.cs - 1, s.cs - 1, '#c9ebc9');
  }
  circ(s.ox + s.px * s.cs + s.cs / 2, s.oy + s.py * s.cs + s.cs / 2, 8, '#4af');
});

add('Courier', 'Pick up the box and deliver it.', (s) => {
  s.g = carveMaze(6, 4);
  const cells = shuffle(openCells(s.g));
  s.px = cells[0][0]; s.py = cells[0][1];
  s.jobs = [];
  for (let i = 0; i < 2; i++) s.jobs.push({ p: cells[1 + i * 2], d: cells[2 + i * 2], done: 0 });
  s.carry = 0; s.job = 0;
  s.cs = 36; s.ox = (W - s.g[0].length * 36) / 2; s.oy = 70;
}, (s, h, tap, dt) => {
  const [dx, dy] = gridStep(s, h, tap, dt);
  const nx = s.px + dx, ny = s.py + dy;
  if ((dx || dy) && s.g[ny] && s.g[ny][nx] === 0) { s.px = nx; s.py = ny; }
  const job = s.jobs[s.job];
  if (!job) return;
  if (!s.carry && s.px === job.p[0] && s.py === job.p[1]) s.carry = 1;
  if (s.carry && s.px === job.d[0] && s.py === job.d[1]) {
    s.carry = 0; job.done = 1; s.job++; s.score++;
    if (s.job >= s.jobs.length) {
      const cells = shuffle(openCells(s.g));
      s.jobs = [];
      for (let i = 0; i < 2; i++) s.jobs.push({ p: cells[1 + i * 2], d: cells[2 + i * 2], done: 0 });
      s.job = 0; s.carry = 0;
      s.px = cells[0][0]; s.py = cells[0][1];
    }
  }
}, (s) => {
  drawGrid(s, '#666');
  const job = s.jobs[s.job];
  if (job && !s.carry) rect(s.ox + job.p[0] * s.cs + 10, s.oy + job.p[1] * s.cs + 10, 16, 16, '#f84');
  if (job) tri(s.ox + job.d[0] * s.cs + s.cs / 2, s.oy + job.d[1] * s.cs + s.cs / 2, 0, 10, '#3c3');
  circ(s.ox + s.px * s.cs + s.cs / 2, s.oy + s.py * s.cs + s.cs / 2, 8, '#4af');
  if (s.carry) rect(s.ox + s.px * s.cs + 12, s.oy + s.py * s.cs + 4, 10, 10, '#f84');
});
function drawGrid(s, wall) {
  for (let y = 0; y < s.g.length; y++) for (let x = 0; x < s.g[0].length; x++) {
    const X = s.ox + x * s.cs, Y = s.oy + y * s.cs;
    if (s.g[y][x] === 1) rect(X, Y, s.cs, s.cs, wall);
  }
}

add('Kite', 'Collect coins. Avoid the chaser.', (s) => {
  s.x = ri(40, 110); s.y = ri(160, 320); s.cx = ri(500, 590); s.cy = ri(50, 140);
  s.obs = [];
  for (let i = 0; i < 3; i++) s.obs.push({ x: ri(150, 430), y: ri(50, 260), w: ri(28, 48), h: ri(70, 150) });
  s.coins = [];
  for (let i = 0; i < 6; i++) {
    let x = ri(40, 600), y = ri(48, 420), guard = 0;
    while (guard++ < 12 && (hitCirc(x, y, 12, s.x, s.y, 28) || s.obs.some((o) => circRect(x, y, 8, o)))) {
      x = ri(40, 600); y = ri(48, 420);
    }
    s.coins.push({ x, y });
  }
}, (s, h, tap, dt) => {
  const a = heldAxis(h);
  const nx = s.x + a.x * 180 * dt, ny = s.y + a.y * 180 * dt;
  if (!s.obs.some((o) => circRect(nx, s.y, 8, o))) s.x = clamp(nx, 20, W - 20);
  if (!s.obs.some((o) => circRect(s.x, ny, 8, o))) s.y = clamp(ny, 36, BOT - 10);
  const dx = s.x - s.cx, dy = s.y - s.cy, L = Math.hypot(dx, dy) || 1;
  const tx = s.cx + dx / L * 145 * dt, ty = s.cy + dy / L * 145 * dt;
  if (!s.obs.some((o) => circRect(tx, s.cy, 10, o))) s.cx = tx;
  if (!s.obs.some((o) => circRect(s.cx, ty, 10, o))) s.cy = ty;
  if (hitCirc(s.x, s.y, 8, s.cx, s.cy, 10)) { s.over = 'lose'; return; }
  for (const c of s.coins) if (!c.got && hitCirc(s.x, s.y, 10, c.x, c.y, 8)) { c.got = 1; s.score++; }
  if (s.coins.length && s.coins.every((c) => c.got)) {
    s.obs = [];
    for (let i = 0; i < 3; i++) s.obs.push({ x: ri(150, 430), y: ri(50, 260), w: ri(28, 48), h: ri(70, 150) });
    s.coins = Array.from({ length: 6 }, () => ({ x: ri(40, 600), y: ri(48, 420) }));
  }
}, (s) => {
  for (const o of s.obs) rect(o.x, o.y, o.w, o.h, '#555');
  for (const c of s.coins) if (!c.got) circ(c.x, c.y, 7, '#fc2');
  circ(s.cx, s.cy, 10, '#e44');
  circ(s.x, s.y, 8, '#4af');
});

add('Rebound', 'Pocket the ball.', (s) => {
  s.px = 280; s.py = 400; setLives(s, 3);
  s.b = { x: 320, y: 220, vx: 160, vy: 180, r: 8 };
}, (s, h, tap, dt) => {
  const a = heldAxis(h);
  s.px = clamp(s.px + a.x * 280 * dt, 10, W - 80);
  s.py = clamp(s.py + a.y * 280 * dt, 280, 440);
  const b = s.b;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < 14 || b.x > W - 14) b.vx *= -1;
  if (b.y < 28) {
    if (b.x > 270 && b.x < 370) {
      s.score++;
      b.x = 320; b.y = 200; b.vx = rr(-180, 180); b.vy = 200;
    } else b.vy = Math.abs(b.vy);
  }
  const pad = { x: s.px, y: s.py, w: 70, h: 12 };
  if (circRect(b.x, b.y, b.r, pad)) {
    b.vy = -Math.abs(b.vy) - 10;
    b.vx = ((b.x - (s.px + 35)) / 35) * 220;
    b.y = s.py - 10;
  }
  if (b.y > 468) {
    hurt(s);
    b.x = 320; b.y = 200; b.vx = rr(-160, 160); b.vy = 180;
  }
}, (s) => {
  rect(270, 24, 100, 10, '#3c3');
  rect(s.px, s.py, 70, 12, '#4af');
  circ(s.b.x, s.b.y, s.b.r, '#111');
});

add('Memory', 'Replay the lit path.', (s) => {
  s.path = randomPath(6, 6, 6);
  s.phase = 'show'; s.i = 0; s.wait = 0.4; s.step = 0; s.lit = 1;
  s.px = s.path[0][0]; s.py = s.path[0][1];
  s.cs = 48; s.ox = (W - 6 * 48) / 2; s.oy = 90;
}, (s, h, tap, dt) => {
  if (s.phase === 'show') {
    s.wait -= dt;
    if (s.wait <= 0) {
      if (s.lit) { s.lit = 0; s.wait = 0.12; }
      else {
        s.i++;
        if (s.i >= s.path.length) { s.phase = 'play'; s.step = 1; }
        else { s.lit = 1; s.wait = 0.35; }
      }
    }
    return;
  }
  const [dx, dy] = tapDir(tap);
  if (!dx && !dy) return;
  const nx = s.px + dx, ny = s.py + dy;
  const target = s.path[s.step];
  if (!target) return;
  if (nx !== target[0] || ny !== target[1]) { s.over = 'lose'; return; }
  s.px = nx; s.py = ny; s.step++; s.score = s.step - 1;
  if (s.step >= s.path.length) {
    s.path = randomPath(6, 6, 6);
    s.phase = 'show'; s.i = 0; s.wait = 0.4; s.step = 0; s.lit = 1;
    s.px = s.path[0][0]; s.py = s.path[0][1];
  }
}, (s) => {
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) rect(s.ox + x * s.cs + 2, s.oy + y * s.cs + 2, s.cs - 4, s.cs - 4, '#eee');
  if (s.phase === 'show' && s.lit) {
    const p = s.path[s.i];
    rect(s.ox + p[0] * s.cs + 8, s.oy + p[1] * s.cs + 8, s.cs - 16, s.cs - 16, '#111');
  }
  circ(s.ox + s.px * s.cs + s.cs / 2, s.oy + s.py * s.cs + s.cs / 2, 10, '#4af');
});

add('Gates', 'Enter the lit door.', (s) => {
  s.x = 320; s.y = 240; s.need = ri(0, 3); s.armed = 0;
  s.doors = [
    { x: 270, y: 28, w: 100, h: 26, d: 0 },
    { x: 586, y: 190, w: 26, h: 100, d: 1 },
    { x: 270, y: 420, w: 100, h: 26, d: 2 },
    { x: 28, y: 190, w: 26, h: 100, d: 3 },
  ];
}, (s, h, tap, dt) => {
  const a = heldAxis(h);
  s.x = clamp(s.x + a.x * 190 * dt, 40, 600);
  s.y = clamp(s.y + a.y * 190 * dt, 40, 430);
  if (!s.armed && Math.hypot(s.x - 320, s.y - 240) > 60) s.armed = 1;
  if (!s.armed) return;
  for (const d of s.doors) {
    if (circRect(s.x, s.y, 8, d)) {
      if (d.d !== s.need) { s.over = 'lose'; return; }
      s.score++;
      s.x = 320; s.y = 240; s.armed = 0; s.need = ri(0, 3);
      return;
    }
  }
}, (s) => {
  for (const d of s.doors) rect(d.x, d.y, d.w, d.h, d.d === s.need ? '#111' : '#ccc');
  tri(320, 230, s.need, 22, '#fc2');
  circ(s.x, s.y, 8, '#4af');
});

add('Duel', 'Score on the top goal. First to 2.', (s) => {
  s.px = 290; s.py = 400; s.ai = 290; s.me = 0; s.them = 0;
  s.b = { x: 320, y: 240, vx: 150, vy: -180, r: 8 };
}, (s, h, tap, dt) => {
  const a = heldAxis(h);
  s.px = clamp(s.px + a.x * 280 * dt, 16, W - 86);
  s.py = clamp(s.py + a.y * 280 * dt, 270, 440);
  s.ai += clamp(s.b.x - (s.ai + 35), -170 * dt, 170 * dt);
  s.ai = clamp(s.ai, 16, W - 86);
  const b = s.b;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < 14 || b.x > W - 14) b.vx *= -1;
  if (b.y < 26) {
    if (b.x > 250 && b.x < 390) { pointDuel(s, 1); return; }
    b.vy = Math.abs(b.vy);
  }
  if (b.y > H - 20) {
    if (b.x > 250 && b.x < 390) { pointDuel(s, 0); return; }
    b.vy = -Math.abs(b.vy);
  }
  bouncePad(b, { x: s.px, y: s.py, w: 70, h: 12 }, 1);
  bouncePad(b, { x: s.ai, y: 64, w: 70, h: 12 }, -1);
  s.note = s.me + ' - ' + s.them;
  s.score = s.me;
}, (s) => {
  rect(250, 22, 140, 8, '#3c3');
  rect(250, H - 28, 140, 8, '#e44');
  rect(s.px, s.py, 70, 12, '#4af');
  rect(s.ai, 64, 70, 12, '#e44');
  circ(s.b.x, s.b.y, 8, '#111');
});
function bouncePad(b, pad, dir) {
  if (!circRect(b.x, b.y, b.r, pad)) return;
  if (dir > 0 && b.vy < 0) return;
  if (dir < 0 && b.vy > 0) return;
  b.vy = dir > 0 ? -Math.abs(b.vy) - 8 : Math.abs(b.vy) + 8;
  b.vx += ((b.x - (pad.x + pad.w / 2)) / (pad.w / 2)) * 80;
  b.y = dir > 0 ? pad.y - 10 : pad.y + pad.h + 10;
}
function pointDuel(s, me) {
  if (me) { s.me++; s.score = s.me; }
  else { s.them++; if (s.them >= 2) s.over = 'lose'; }
  s.b.x = 320; s.b.y = 240; s.b.vx = rr(-160, 160); s.b.vy = me ? 180 : -180;
  s.note = s.me + ' - ' + s.them;
}

function setCtx(c) { ctx = c; }
let player = null;
function loadBoards() {
  try { return JSON.parse(localStorage.getItem('mgboards') || '{}') || {}; } catch (e) { return {}; }
}
function saveBoards(all) {
  try { localStorage.setItem('mgboards', JSON.stringify(all)); } catch (e) {}
}
function cleanName(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 16);
}
function cleanCode(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}
function nameKey(name) { return cleanName(name).toLowerCase(); }
function codeForName(name) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h = 2166136261;
  const s = nameKey(name);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let code = '';
  let x = h >>> 0;
  for (let i = 0; i < 6; i++) {
    code += alphabet[x % alphabet.length];
    x = Math.imul(x ^ (i + 0x9e3779b9), 16777619) >>> 0;
  }
  return code;
}
function scoreSlot(game, diff) { return game + ':' + diff; }
function takeScores(bag, src) {
  if (!src) return;
  Object.keys(src).forEach((k) => {
    const n = Number(src[k]) || 0;
    if (n > (Number(bag[k]) || 0)) bag[k] = n;
  });
}
function ensurePerson(name) {
  const code = codeForName(name);
  const all = loadBoards();
  const existing = all[code];
  if (existing && existing.name && nameKey(existing.name) !== nameKey(name) && existing.scores) {
    return { error: 'That code belongs to another name.' };
  }
  const bag = {};
  if (existing && existing.scores && (!existing.name || nameKey(existing.name) === nameKey(name))) takeScores(bag, existing.scores);
  Object.keys(all).forEach((old) => {
    const b = all[old];
    if (!b || !b.players) return;
    const hit = Object.keys(b.players).find((n) => nameKey(n) === nameKey(name));
    if (!hit) return;
    takeScores(bag, b.players[hit]);
    delete b.players[hit];
    if (!Object.keys(b.players).length) delete all[old];
  });
  const someone = Object.keys(all).some((k) => {
    const b = all[k];
    return b && (b.scores || (b.players && Object.keys(b.players).length));
  });
  if (!Object.keys(bag).length && !someone) importOldScores(bag);
  const display = existing && existing.name && nameKey(existing.name) === nameKey(name) ? existing.name : cleanName(name);
  all[code] = { name: display, scores: bag };
  saveBoards(all);
  return { name: display, code: code };
}
function loadPlayer() {
  try {
    const w = JSON.parse(localStorage.getItem('mgwho') || 'null');
    if (!w || !cleanName(w.name)) return null;
    const made = ensurePerson(w.name);
    if (made.error) return null;
    const p = { name: made.name, code: made.code };
    remember(p);
    return p;
  } catch (e) { return null; }
}
function remember(p) {
  player = p;
  try { localStorage.setItem('mgwho', JSON.stringify(p)); } catch (e) {}
}
function importOldScores(bag) {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k.indexOf('mgbest:') !== 0) continue;
      const rest = k.slice(7);
      const cut = rest.lastIndexOf(':');
      if (cut < 0) continue;
      const n = Number(localStorage.getItem(k)) || 0;
      const key = rest.slice(0, cut) + ':' + rest.slice(cut + 1);
      if (n > (Number(bag[key]) || 0)) bag[key] = n;
    }
  } catch (e) {}
}
function newPlayer(name) {
  const made = ensurePerson(name);
  if (made.error) return made.error;
  remember({ name: made.name, code: made.code });
  return '';
}
function joinCode(name, code) {
  if (cleanCode(code) !== codeForName(name)) return 'That code is not for this name.';
  return newPlayer(name);
}
function myBest(game, diff) {
  if (!player) return 0;
  const b = loadBoards()[player.code];
  if (!b || !b.scores || nameKey(b.name) !== nameKey(player.name)) return 0;
  return Number(b.scores[scoreSlot(game, diff)]) || 0;
}
function roomBest(game, diff) {
  return { n: myBest(game, diff), name: player ? player.name : '' };
}
function readBest(name, diff) { return roomBest(name, diff).n; }
function writeBest(name, n, diff) {
  if (!player) return;
  const all = loadBoards();
  const b = all[player.code];
  if (!b || nameKey(b.name) !== nameKey(player.name)) return;
  if (!b.scores) b.scores = {};
  const k = scoreSlot(name, diff);
  if (n > (Number(b.scores[k]) || 0)) {
    b.scores[k] = n;
    saveBoards(all);
  }
}
function scoreRows() {
  if (!player) return [];
  const b = loadBoards()[player.code];
  if (!b || !b.scores || nameKey(b.name) !== nameKey(player.name)) return [];
  const rows = [];
  games.forEach((g, i) => {
    for (let d = 0; d < 3; d++) {
      const n = Number(b.scores[scoreSlot(g.name, d)]) || 0;
      if (n > 0) rows.push({ i: i, game: g.name, d: d, n: n, name: b.name });
    }
  });
  return rows;
}
try { player = loadPlayer(); } catch (e) { player = null; }

function boot() {
  const canvas = document.getElementById('c');
  ctx = canvas.getContext('2d');
  canvas.tabIndex = 1;
  canvas.focus();
  const down = { ArrowUp: 0, ArrowDown: 0, ArrowLeft: 0, ArrowRight: 0, Escape: 0, r: 0, n: 0, d: 0, s: 0, t: 0, m: 0, w: 0, a: 0, lvl: 0, Enter: 0, Shift: 0, ' ': 0 };
  const edge = { ArrowUp: 0, ArrowDown: 0, ArrowLeft: 0, ArrowRight: 0, Escape: 0, r: 0, n: 0, d: 0, s: 0, t: 0, m: 0, w: 0, a: 0, lvl: 0, Enter: 0, Shift: 0, ' ': 0 };
  const RETRY = { x: W - 86, y: 1, w: 34, h: 18 };
  const RAND = { x: W - 92, y: 16, w: 72, h: 22 };
  const DIFB = { x: W - 250, y: 16, w: 150, h: 22 };
  const STARTB = { x: 170, y: 136, w: 300, h: 46 };
  const SETB = { x: 170, y: 190, w: 300, h: 46 };
  const CHANGE = { x: 168, y: 70, w: 84, h: 22 };
  const SETCHANGE = { x: 312, y: 348, w: 120, h: 28 };
  let clickRetry = false;
  let clickRand = false;
  let clickDiff = false;
  let clickStart = false;
  let clickSet = false;
  let diff = 1;
  let localOnly = true;
  function keyName(e) {
    if (e.code === 'KeyR' || e.key === 'r' || e.key === 'R') return 'r';
    if (e.code === 'KeyN' || e.key === 'n' || e.key === 'N') return 'n';
    if (e.code === 'KeyD' || e.key === 'd' || e.key === 'D') return 'd';
    if (e.code === 'KeyW' || e.key === 'w' || e.key === 'W') return 'w';
    if (e.code === 'KeyA' || e.key === 'a' || e.key === 'A') return 'a';
    if (e.code === 'KeyL' || e.key === 'l' || e.key === 'L') return 'lvl';
    if (e.code === 'KeyS' || e.key === 's' || e.key === 'S') return 's';
    if (e.code === 'KeyT' || e.key === 't' || e.key === 'T') return 't';
    if (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') return 'm';
    if (e.key === 'Enter') return 'Enter';
    if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') return 'Shift';
    if (e.code === 'Space' || e.key === ' ') return ' ';
    return e.key;
  }
  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.closest && e.target.closest('#who')) return;
    const key = keyName(e);
    if (!(key in down)) return;
    e.preventDefault();
    if (!down[key]) edge[key] = 1;
    down[key] = 1;
  }, true);
  window.addEventListener('keyup', (e) => {
    const key = keyName(e);
    if (key in down) down[key] = 0;
  }, true);
  window.addEventListener('blur', () => { for (const k in down) down[k] = 0; });
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus();
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) * (W / box.width);
    const y = (e.clientY - box.top) * (H / box.height);
    if (screen === 'play' && x >= RETRY.x && x <= RETRY.x + RETRY.w && y >= RETRY.y && y <= RETRY.y + RETRY.h) clickRetry = true;
    if (screen === 'menu' && x >= RAND.x && x <= RAND.x + RAND.w && y >= RAND.y && y <= RAND.y + RAND.h) clickRand = true;
    if (screen === 'menu' && x >= DIFB.x && x <= DIFB.x + DIFB.w && y >= DIFB.y && y <= DIFB.y + DIFB.h) clickDiff = true;
    if (screen === 'title' && x >= STARTB.x && y >= STARTB.y && x <= STARTB.x + STARTB.w && y <= STARTB.y + STARTB.h) clickStart = true;
    if (screen === 'title' && x >= SETB.x && y >= SETB.y && x <= SETB.x + SETB.w && y <= SETB.y + SETB.h) clickSet = true;
    if (screen === 'settings' && x >= 180 && y >= 400 && x <= 460 && y <= 448) clickSet = true;
    if (!askName && screen === 'title' && x >= CHANGE.x && x <= CHANGE.x + CHANGE.w && y >= CHANGE.y && y <= CHANGE.y + CHANGE.h) askName = true;
    if (!askName && screen === 'settings' && x >= SETCHANGE.x && x <= SETCHANGE.x + SETCHANGE.w && y >= SETCHANGE.y && y <= SETCHANGE.y + SETCHANGE.h) askName = true;
  });

  let askName = !player;
  let introT = 0;
  let introOn = true;
  let screen = 'title';
  let titlePick = 0;
  let settingsBack = 'title';
  let sel = 0;
  let idx = 0;
  let state = null;
  let menuRep = 0;
  let last = 0;

  function takeTap() {
    const t = {
      u: edge.ArrowUp || edge.w,
      d: edge.ArrowDown || edge.s,
      l: edge.ArrowLeft || edge.a,
      r: edge.ArrowRight,
      moveR: edge.d,
      esc: edge.Escape, retry: edge.r, rand: edge.n, dif: edge.lvl, settings: edge.t, mute: edge.m, enter: edge.Enter
    };
    edge.ArrowUp = edge.ArrowDown = edge.ArrowLeft = edge.ArrowRight = edge.Escape = edge.r = edge.n = edge.d = edge.s = edge.t = edge.m = edge.w = edge.a = edge.lvl = edge.Enter = 0;
    return t;
  }
  function held() {
    return {
      u: down.ArrowUp || down.w,
      d: down.ArrowDown || down.s,
      l: down.ArrowLeft || down.a,
      r: down.ArrowRight || down.d,
      shift: down.Shift,
      space: down[' ']
    };
  }
  function startGame(i) {
    idx = i;
    const room = roomBest(games[i].name, diff);
    const mine = myBest(games[i].name, diff);
    state = { score: 0, over: null, note: '', _rep: 0.25, goal: room.n, best: mine, beaten: false, diff: diff };
    games[i].init(state);
    state.goal = room.n;
    state.best = mine;
    state.beaten = false;
    screen = 'play';
  }
  function drawMenu() {
    label('50 MINI GAMES', 24, 18, 22, '#111');
    label('W S choose.   Right plays.', 24, 48, 13, '#444');
    rect(DIFB.x, DIFB.y, DIFB.w, DIFB.h, '#111');
    labeledKey(DIFF_NAME[diff], 'L', DIFB.x + DIFB.w / 2, DIFB.y + 3, 14, '#fff');
    rect(RAND.x, RAND.y, RAND.w, RAND.h, '#111');
    labeledKey('Rnd', 'N', RAND.x + RAND.w / 2, RAND.y + 3, 14, '#fff');
    const vis = 14;
    let start = sel - 6;
    if (start < 0) start = 0;
    if (start > games.length - vis) start = Math.max(0, games.length - vis);
    for (let i = 0; i < vis; i++) {
      const gi = start + i;
      if (gi >= games.length) break;
      const y = 84 + i * 24;
      if (gi === sel) rect(20, y - 2, 280, 22, '#111');
      const num = String(gi + 1).padStart(2, '0');
      label(num + '  ' + games[gi].name, 28, y, 16, gi === sel ? '#fff' : '#222');
    }
    underline(games[sel].hint, 24, H - 32, 14, '#111');
  }
  function drawBrandAt(x, y, size) {
    ctx.fillStyle = '#111';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'bold ' + size + 'px sans-serif';
    ctx.fillText('Anti-boredom Games', x, y);
    ctx.fillStyle = '#222';
    ctx.font = 'bold ' + Math.max(12, size * 0.78) + 'px sans-serif';
    ctx.fillText('by BOSSFLASH', x, y + size + 2);
  }
  function drawBrand() {
    drawBrandAt(24, 6, 16);
  }
  function drawIntro(p) {
    const ease = p >= 1 ? 1 : 1 - Math.pow(1 - p, 3);
    const size = 44 + (16 - 44) * ease;
    ctx.font = 'bold ' + size + 'px sans-serif';
    const w = ctx.measureText('Anti-boredom Games').width;
    const fromX = (W - w) / 2;
    const fromY = (H - (size + size * 0.78 + 2)) / 2;
    drawBrandAt(fromX + (24 - fromX) * ease, fromY + (6 - fromY) * ease, size);
  }
  function drawTitle() {
    drawBrand();
    if (player) {
      label(player.name, 24, 50, 16, '#111');
      label('Code ' + player.code, 24, 72, 14, '#333');
      rect(CHANGE.x, CHANGE.y, CHANGE.w, CHANGE.h, '#fff');
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2;
      ctx.strokeRect(CHANGE.x, CHANGE.y, CHANGE.w, CHANGE.h);
      label('Change', CHANGE.x + 10, CHANGE.y + 3, 13, '#111');
    } else label('Type a name first.', 24, 58, 14, '#444');
    label('W A S D move.   Right plays.', 24, 108, 14, '#444');
    const on = titlePick === 0;
    rect(STARTB.x, STARTB.y, STARTB.w, STARTB.h, on ? '#111' : '#fff');
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.strokeRect(STARTB.x, STARTB.y, STARTB.w, STARTB.h);
    labeledKey('Start', 'Right', STARTB.x + STARTB.w / 2, STARTB.y + 12, 20, on ? '#fff' : '#111');
    const on2 = titlePick === 1;
    rect(SETB.x, SETB.y, SETB.w, SETB.h, on2 ? '#111' : '#fff');
    ctx.strokeRect(SETB.x, SETB.y, SETB.w, SETB.h);
    labeledKey('Settings', 'T', SETB.x + SETB.w / 2, SETB.y + 12, 20, on2 ? '#fff' : '#111');
  }
  function drawSettings() {
    drawBrand();
    label('Settings', 24, 46, 18, '#111');
    const rows = [
      ['W', 'Move up'],
      ['A', 'Move left'],
      ['S', 'Move down'],
      ['D', 'Move right'],
      ['Right', 'Play highlighted'],
      ['T', 'This list'],
      ['N', 'Random game'],
      ['L', 'Difficulty'],
      ['R', 'Retry'],
      ['Esc', 'Back to the list'],
      ['Shift', 'Slow fall'],
      ['Space', 'Fast drop'],
      ['M', 'Sound ' + (soundOn ? 'on' : 'off')],
    ];
    rows.forEach((row, i) => keyDetail(row[0], row[1], 24, 70 + i * 17, 13, '#111'));
    underline('One code stays with this name.', 24, 312, 13, '#222');
    underline('Same code on your other devices.', 24, 332, 13, '#222');
    rect(SETCHANGE.x, SETCHANGE.y, SETCHANGE.w, SETCHANGE.h, '#fff');
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.strokeRect(SETCHANGE.x, SETCHANGE.y, SETCHANGE.w, SETCHANGE.h);
    label('Change', SETCHANGE.x + 28, SETCHANGE.y + 6, 14, '#111');
    rect(180, 400, 280, 48, '#111');
    labeledKey('Back', 'Esc', 320, 414, 18, '#fff');
  }
  function drawHud(g, s) {
    label((idx + 1) + ' ' + g.name, 8, 3, 14, '#111');
    const goalText = s.timed ? fmtTime(s.goal) : String(s.goal || 0);
    const scoreText = s.timed ? fmtTime(s.score) : String(Math.floor(s.score || 0));
    label(s.beaten ? ('beaten ' + goalText) : ('to beat ' + goalText), 210, 3, 14, s.beaten ? '#168016' : '#333');
    label(scoreText, W - 96, 3, 14, '#111', 'right');
    rect(RETRY.x, RETRY.y, RETRY.w, RETRY.h, '#111');
    label('R', RETRY.x + RETRY.w / 2, RETRY.y + 2, 13, '#fff', 'center');
    let msg = g.hint;
    if (s.note) msg += '   ' + s.note;
    if (s.over === 'lose' && s.beaten) msg = 'High score beaten.   R retries.   Left or Esc for the menu.';
    else if (s.over === 'lose') msg = 'To beat ' + goalText + '.   R retries.   Left or Esc for the menu.';
    else if (s.over === 'win' && s.beaten) msg = 'High score beaten.   R retries.   Left or Esc for the menu.';
    else if (s.over === 'win') msg = 'To beat ' + goalText + '.   R retries.   Left or Esc for the menu.';
    else msg += '   R retries   Esc menu';
    if (!s.over) underline(g.hint, 8, H - 18, 12, '#111');
    else label(msg, 8, H - 16, 12, '#222');
    if (s.over) {
      rect(W / 2 - 60, H / 2 - 16, 120, 32, '#fff');
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 60, H / 2 - 16, 120, 32);
      label(s.over === 'win' ? 'WIN' : 'LOSE', W / 2, H / 2 - 10, 18, '#000', 'center');
    }
  }
  function placeScores() {
    const pane = document.getElementById('scores');
    const list = document.getElementById('scorelist');
    const head = document.getElementById('scorehead');
    if (!pane || !list || !head) return;
    const show = !introOn && !askName && (screen === 'title' || screen === 'settings');
    pane.classList.toggle('show', show);
    if (!show) return;
    const box = screen === 'settings'
      ? { x: 308, y: 46, w: 312, h: 290 }
      : { x: 24, y: 248, w: 300, h: 214 };
    const canvas = document.getElementById('c');
    const board = document.getElementById('board');
    const cr = canvas.getBoundingClientRect();
    const br = board.getBoundingClientRect();
    const sx = cr.width / W;
    const sy = cr.height / H;
    pane.style.left = (cr.left - br.left + box.x * sx) + 'px';
    pane.style.top = (cr.top - br.top + box.y * sy) + 'px';
    pane.style.width = (box.w * sx) + 'px';
    pane.style.height = (box.h * sy) + 'px';
    const rows = scoreRows();
    const sig = rows.map((r) => r.i + ':' + r.d + ':' + r.n + ':' + r.name).join('|');
    if (list.dataset.sig === sig) return;
    list.dataset.sig = sig;
    list.textContent = '';
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'None yet.';
      list.appendChild(empty);
      return;
    }
    rows.forEach((r) => {
      const line = document.createElement('p');
      const left = document.createElement('span');
      const right = document.createElement('span');
      left.textContent = String(r.i + 1).padStart(2, '0') + '  ' + r.game;
      right.textContent = DIFF_NAME[r.d] + '  ' + r.n;
      line.appendChild(left);
      line.appendChild(right);
      list.appendChild(line);
    });
  }
  function loop(t) {
    if (!last) last = t;
    const dt = Math.min(0.033, (t - last) / 1000);
    last = t;
    const tap = takeTap();
    const h = held();
    const wantRetry = tap.retry || clickRetry;
    const wantRand = tap.rand || clickRand;
    if ((tap.dif || clickDiff) && screen === 'menu') diff = (diff + 1) % 3;
    clickRetry = false;
    clickRand = false;
    clickDiff = false;
    board();
    if (introOn) {
      introT += dt;
      if (introT > 1.5) introOn = false;
      clickStart = false;
      clickSet = false;
    } else if (askName) {
      clickStart = false;
      clickSet = false;
    } else if (screen === 'menu') {
      if (tap.u || tap.d) {
        if (tap.u) sel = (sel + games.length - 1) % games.length;
        if (tap.d) sel = (sel + 1) % games.length;
        menuRep = 0.28;
      } else if (h.u || h.d) {
        menuRep -= dt;
        if (menuRep <= 0) {
          sel = (sel + (h.u ? games.length - 1 : 1)) % games.length;
          menuRep = 0.09;
        }
      } else menuRep = 0;
      if (tap.u || tap.d) blip(440, 0.04);
      if (wantRand) { blip(660, 0.08); startGame(ri(0, games.length - 1)); }
      else if (tap.r || tap.enter) { blip(660, 0.08); startGame(sel); }
      else if (tap.settings) { settingsBack = 'menu'; screen = 'settings'; }
      else if (tap.esc) screen = 'title';
    } else if (screen === 'title') {
      if (tap.u || tap.d) { titlePick = titlePick ? 0 : 1; blip(440, 0.04); }
      if (clickStart || ((tap.r || tap.enter) && titlePick === 0)) { blip(523, 0.08); screen = 'menu'; }
      if (clickSet || tap.settings || ((tap.r || tap.enter) && titlePick === 1)) { blip(392, 0.06); settingsBack = 'title'; screen = 'settings'; }
    } else if (screen === 'settings') {
      if (tap.mute) { soundOn = !soundOn; blip(500, 0.05); }
      if (clickSet || tap.esc) { blip(392, 0.05); screen = settingsBack || 'title'; }
      localOnly = true;
    } else {
      const g = games[idx];
      if (wantRetry) { blip(523, 0.08); startGame(idx); }
      else if (tap.settings) { settingsBack = 'play'; screen = 'settings'; }
      else if (state.over) {
        if (tap.l || tap.esc) screen = 'menu';
      } else if (tap.esc) screen = 'menu';
      else g.update(state, h, tap, dt);
      if (screen === 'play' && state) {
        const sc = Math.floor(state.score || 0);
        if (sc > state.best) {
          state.best = sc;
          if (sc > state.goal) state.beaten = true;
          if (localOnly) writeBest(g.name, sc, state.diff || 0);
        }
        if (!state.timed && sc > (state._heard || 0)) { blip(880, 0.05); state._heard = sc; }
      }
    }
    clickStart = false;
    clickSet = false;
    if (state && state.over && state.over !== state._overHeard) {
      state._overHeard = state.over;
      blip(state.over === 'win' ? 660 : 110, state.over === 'win' ? 0.15 : 0.32, state.over === 'win' ? 'square' : 'sawtooth');
    }
    placeScores();
    const qrbox = document.getElementById('qrbox');
    if (qrbox) qrbox.classList.toggle('show', screen === 'title' && !askName && !introOn);
    const whoForm = document.getElementById('who');
    if (whoForm) {
      const was = whoForm.classList.contains('show');
      whoForm.classList.toggle('show', askName && !introOn);
      const cancel = document.getElementById('whocancel');
      if (cancel) cancel.hidden = !player;
      if (askName && !was) {
        const nameInput = document.getElementById('pname');
        if (nameInput) {
          if (player) nameInput.value = player.name;
          nameInput.focus();
        }
      }
    }
    if (introOn) {
      const p = introT <= 0.65 ? 0 : Math.min(1, (introT - 0.65) / 0.85);
      drawIntro(p);
    } else if (screen === 'title') drawTitle();
    else if (screen === 'settings') drawSettings();
    else if (screen === 'menu') drawMenu();
    else {
      games[idx].draw(state);
      drawHud(games[idx], state);
    }
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
    requestAnimationFrame(loop);
  }
  const whoForm = document.getElementById('who');
  const pname = document.getElementById('pname');
  const pcode = document.getElementById('pcode');
  const coderow = document.getElementById('coderow');
  const whoerr = document.getElementById('whoerr');
  if (whoForm && pname && pcode && coderow && whoerr) {
    whoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = cleanName(pname.value);
      if (!name) { whoerr.textContent = 'Type a name.'; return; }
      const err = newPlayer(name);
      if (err) { whoerr.textContent = err; return; }
      whoerr.textContent = '';
      coderow.hidden = true;
      askName = false;
    });
    document.getElementById('hascode').addEventListener('click', () => {
      coderow.hidden = false;
      whoerr.textContent = '';
      pcode.focus();
    });
    document.getElementById('join').addEventListener('click', () => {
      const name = cleanName(pname.value);
      const code = cleanCode(pcode.value);
      if (!name) { whoerr.textContent = 'Type a name.'; return; }
      if (!code) { whoerr.textContent = 'Type the code.'; return; }
      const err = joinCode(name, code);
      whoerr.textContent = err;
      if (!err) { coderow.hidden = true; askName = false; }
    });
    pcode.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('join').click();
      }
    });
    document.getElementById('whocancel').addEventListener('click', () => {
      if (player) askName = false;
    });
  }
  requestAnimationFrame(loop);
}

if (typeof document !== 'undefined') boot();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { games, setCtx, mergeMove, iceMake, iceOk, clearLines };
}
