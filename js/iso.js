// แผนที่ 3 มิติแบบ Isometric (วาดด้วย Canvas 2D) — ใช้ร่วมกันระหว่างหน้าจอเจ้าหน้าที่และใบนำทางผู้ป่วย
const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;

export const MOOD_EMOJI = { great: '😄', good: '🙂', meh: '😐', worried: '😟', angry: '😠' };

export const PAL_LIGHT = {
  ground: '#eef4f2',
  slabTop: '#ffffff',
  slabSide: '#d9e6e3',
  wallSide: '#e9eef0',
  wallTop: '#1f9e8f',
  innerTop: '#9fd8cf',
  corridor: '#f7f9fa',
  service: '#f3f6f8',
  counter: '#fdf1f6',
  waitLow: '#e3f4e6',
  waitMid: '#fbf0c9',
  waitHigh: '#fbdcd6',
  desk: '#f7f4ee',
  chair: '#2f74c8',
  bed: '#cfe6f7',
  staff: '#1f9e8f',
  skin: ['#f2c9a5', '#e9b48a', '#d9a077', '#f5d3b5'],
  clothes: ['#2f6fca', '#3b82d6', '#2a5fae', '#4a8fe0', '#2563b8'],
  route: '#e0479e',
  routeEdge: '#ffffff',
  pin: '#e0479e',
  pillBg: 'rgba(255,255,255,0.97)',
  pillFg: '#23323a',
  lawn0: '#e4f2e6',
  lawn1: '#d1e9d9',
  walkway: '#eef1f0',
  tileGrid: 'rgba(40,70,70,0.045)',
  wallBorder: 'rgba(31,158,143,0.22)',
};

export const PAL_DARK = {
  ground: '#0b1120',
  slabTop: '#1e293b',
  slabSide: '#0f172a',
  wallSide: '#334155',
  wallTop: '#0ea5e9',
  innerTop: '#38bdf8',
  corridor: '#111827',
  service: '#1e293b',
  counter: '#2a2238',
  waitLow: '#143026',
  waitMid: '#382e16',
  waitHigh: '#401e1e',
  desk: '#2d3748',
  chair: '#3b82f6',
  bed: '#1e3a5f',
  staff: '#38bdf8',
  skin: ['#f2c9a5', '#e9b48a', '#d9a077', '#f5d3b5'],
  clothes: ['#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#34d399'],
  route: '#f43f5e',
  routeEdge: '#0f172a',
  pin: '#f43f5e',
  pillBg: 'rgba(30,41,59,0.95)',
  pillFg: '#f1f5f9',
  lawn0: '#0f172a',
  lawn1: '#090d16',
  walkway: '#1e293b',
  tileGrid: 'rgba(255,255,255,0.04)',
  wallBorder: 'rgba(56,189,248,0.25)',
};

export let PAL = { ...PAL_LIGHT };

export function setTheme(mode) {
  const isDark = mode === 'dark';
  const target = isDark ? PAL_DARK : PAL_LIGHT;
  for (const k in target) {
    PAL[k] = target[k];
  }
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function shade(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  const m = (v) => Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f)));
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

const INK = 'rgba(67, 45, 110, 0.55)';
const INK_SOLID = '#43306e';
const SHADOW_TONE = '#8f7cc8';
const TREE_KINDS = [
  { lit: '#93d68b', dark: '#5ea67b', weight: 6 },
  { lit: '#f9b8d6', dark: '#d98ab8', weight: 4, blossom: true },
  { lit: '#f7dc72', dark: '#d6ae4f', weight: 2, blossom: true },
  { lit: '#86d68c', dark: '#4f9e72', weight: 0, palm: true },
];
const FLOWER_COLORS = ['#ffffff', '#f9a8cf', '#fde68a', '#e9d5ff'];
const PETAL_COLORS = ['#f9a8cf', '#fbcfe8', '#ffffff', '#fde68a'];
const CAR_PASTELS = ['#f9a8cf', '#c4b5fd', '#fde68a', '#ffffff', '#fca5a5', '#a5b4fc', '#fbcfe8'];

function isHex6(c) { return /^#[0-9a-f]{6}$/i.test(c || ''); }
function mixHex(a, b, t) {
  if (!isHex6(a) || !isHex6(b)) return a;
  const x = hexToRgb(a), y = hexToRgb(b);
  const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(x[0] + (y[0] - x[0]) * t)}${h(x[1] + (y[1] - x[1]) * t)}${h(x[2] + (y[2] - x[2]) * t)}`;
}
function pastelHex(hex) { return isHex6(hex) ? mixHex(hex, '#ffffff', 0.30) : hex; }
function toonShade(color, light, isDark = false) {
  if (!isHex6(color)) return shade(color, 0.8 + 0.16 * light);
  const base = isDark ? mixHex(color, '#1e1b4b', 0.52) : color;
  if (light > 0.05) return mixHex(base, '#ffffff', isDark ? 0.08 : 0.08 + 0.08 * light);
  return mixHex(base, isDark ? '#0f172a' : SHADOW_TONE, 0.28 - 0.08 * light);
}
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rand(seed) { // ตัวสุ่มแบบกำหนดค่าได้
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
export function centroid(poly) {
  let x = 0, y = 0;
  for (const p of poly) { x += p[0]; y += p[1]; }
  return [x / poly.length, y / poly.length];
}
export function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function bbox(poly) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}
function signedArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const FONT = '"IBM Plex Sans Thai", "Noto Sans Thai", "Leelawadee UI", Tahoma, sans-serif';
function convexHull(points) {
  const pts = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const p of pts) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  upper.pop(); lower.pop();
  return lower.concat(upper);
}
const easeOutBack = (t) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function densityColor(ratio) {
  if (ratio >= 0.8) return PAL.waitHigh;
  if (ratio >= 0.45) return PAL.waitMid;
  return PAL.waitLow;
}
export function densityText(ratio) {
  if (ratio >= 0.8) return '#d94a3a';
  if (ratio >= 0.45) return '#c98a12';
  return '#2a9d5c';
}

// ระยะจากจุดถึงเส้นตรง (เมตร)
function segDist(x, y, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / L));
  return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy));
}

// รถวิ่งบนถนนของแผนที่ภาพรวม: สุ่มเลี้ยวที่ทางแยก ขับชิดซ้าย ชะลอเมื่อมีคันหน้า
// ถนนนอกรั้ว (road) วิ่งเร็ว ถนนในโรงพยาบาลวิ่งช้า · สุดถนนที่ขอบแผนที่ = ออกไปแล้วมีคันใหม่เข้ามา
class Traffic {
  constructor(doc, f) {
    const nodes = new Map(doc.nodes.filter((n) => n.floor_id === f.id).map((n) => [n.id, n]));
    this.nodes = nodes;
    this.adj = new Map();
    this.f = f;
    for (const e of doc.edges) {
      const a = nodes.get(e.node_a), b = nodes.get(e.node_b);
      if (!a || !b || e.kind === 'path' || a.kind === 'portal' || b.kind === 'portal') continue;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 0.5) continue;
      for (const [p, q] of [[a, b], [b, a]]) {
        if (!this.adj.has(p.id)) this.adj.set(p.id, []);
        this.adj.get(p.id).push({ to: q.id, len, road: e.kind === 'road' });
      }
    }
    const edgeOf = (n) => n.x < 1 || n.y < 1 || n.x > f.width - 1 || n.y > f.height - 1;
    this.entries = [...this.adj.keys()].filter((id) => this.adj.get(id).length === 1 && edgeOf(nodes.get(id)));
    this.rnd = rand(hash(f.id + 'traffic'));
    const all = [...this.adj.entries()].flatMap(([from, list]) => list.map((x) => ({ from, ...x })));
    this.cars = [];
    if (!all.length) return;
    const COLORS = ['#f5f6fa', '#c0392b', '#2c3e50', '#2e86de', '#95a5a6', '#e1b12c', '#27ae60', '#e8edf0', '#8e44ad'];
    const N = Math.min(26, Math.round(all.length * 0.3));
    for (let i = 0; i < N; i++) {
      const e = all[Math.floor(this.rnd() * all.length)];
      this.cars.push({ a: e.from, b: e.to, len: e.len, road: e.road, t: this.rnd() * e.len,
        lane: e.road ? (this.rnd() < 0.5 ? 1.8 : 5.0) : 1.5, v: 0,
        color: COLORS[Math.floor(this.rnd() * COLORS.length)], big: this.rnd() < 0.12 });
    }
  }

  _next(c) {
    const opts = this.adj.get(c.b) || [];
    if (opts.length === 1 && this.entries.includes(c.b) && this.entries.length > 1) {   // ออกจากแผนที่ → คันใหม่เข้ามาจากขอบอื่น
      const start = this.entries[Math.floor(this.rnd() * this.entries.length)];
      const e = this.adj.get(start)[0];
      Object.assign(c, { a: start, b: e.to, len: e.len, road: e.road, t: 0, lane: e.road ? (this.rnd() < 0.5 ? 1.8 : 5.0) : 1.5 });
      return;
    }
    let cand = opts.filter((o) => o.to !== c.a);
    if (!cand.length) cand = opts;                                   // ทางตัน → กลับรถ
    if (c.road) { const same = cand.filter((o) => o.road); if (same.length && this.rnd() < 0.85) cand = same; }  // รถบนถนนใหญ่ส่วนมากวิ่งตรงไป
    const o = cand[Math.floor(this.rnd() * cand.length)];
    const was = c.road;
    Object.assign(c, { a: c.b, b: o.to, len: o.len, road: o.road, t: 0 });
    if (was !== o.road) c.lane = o.road ? 1.8 : 1.5;
  }

  step(dt) {
    for (const c of this.cars) {
      const target = c.road ? 9 : 4.2;
      // คันหน้าในเลนเดียวกัน → ชะลอ
      let gap = Infinity;
      for (const o of this.cars) {
        if (o === c || o.a !== c.a || o.b !== c.b || Math.abs(o.lane - c.lane) > 1) continue;
        const d = o.t - c.t;
        if (d > 0 && d < gap) gap = d;
      }
      const want = gap < 7 ? 0 : gap < 16 ? target * (gap - 7) / 9 : target;
      c.v += (want - c.v) * Math.min(1, dt * 2.5);
      c.t += c.v * dt;
      let guard = 0;
      while (c.t >= c.len && guard++ < 4) { const over = c.t - c.len; this._next(c); c.t = over; }
    }
  }

  pose(c) {
    const a = this.nodes.get(c.a), b = this.nodes.get(c.b);
    const k = c.len ? Math.min(1, c.t / c.len) : 0;
    const dx = (b.x - a.x) / (c.len || 1), dy = (b.y - a.y) / (c.len || 1);
    return { x: a.x + (b.x - a.x) * k + dy * c.lane, y: a.y + (b.y - a.y) * k - dx * c.lane, dx, dy };   // ชิดซ้าย
  }
}

// ช่องจอดรถในลาน: แถวคู่ (ลึก 5 ม. กว้าง 2.6 ม.) คั่นด้วยทางวิ่ง 6 ม. — คืนค่าเส้นแบ่งช่องและตำแหน่งรถ
function parkingStalls(b) {
  const horiz = b.x2 - b.x1 >= b.y2 - b.y1;
  const L1 = horiz ? b.x1 : b.y1, L2 = horiz ? b.x2 : b.y2, D1 = horiz ? b.y1 : b.x1, D2 = horiz ? b.y2 : b.x2;
  const rows = [];
  let d = D1 + 1;
  for (;;) {                                 // ช่องจอด | ทางวิ่ง | ช่องจอด ... ซ้ำจนเต็มลาน
    if (d + 5 > D2 - 1) break;
    rows.push([d, d + 5]); d += 5;
    if (d + 6 + 5 > D2 - 1) break;
    d += 6; rows.push([d, d + 5]); d += 5;
  }
  const out = [];
  const pt = (l, dd) => (horiz ? [l, dd] : [dd, l]);
  const n = Math.floor((L2 - L1 - 2) / 2.6);
  rows.forEach(([r1, r2], ri) => {
    for (let i = 0; i <= n; i++) {
      const l = L1 + 1 + i * 2.6;
      out.push({ edge: [pt(l, r1), pt(l, r2)], car: i < n ? { l: l + 1.3, d: (r1 + r2) / 2, key: ri * 1000 + i } : null, horiz });
    }
  });
  return out;
}

export class IsoMap {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = { showLabels: true, showStaff: true, labelMode: 'all', ...opts };
    this.doc = null;
    this.floorId = null;
    this.angle = Math.PI / 4 * 0; // มุมหมุนปัจจุบัน
    this.targetAngle = this.angle;
    this.scale = 10;
    this.pan = [0, 0];
    this.center = [0, 0];
    this.persons = new Map();
    this.crowd = [];
    this.counts = {};
    this.route = null;
    this.highlightRoom = null;
    this.selected = null;
    this.showPlan = false;
    this.images = {};
    this.seatOwner = {};
    this.listeners = {};
    this.dirty = true;
    this.zMul = 0;          // ความสูงของวัตถุ (0→1 ตอนอาคารค่อย ๆ ยกขึ้น)
    this._rise = 0;
    this._countsVer = 0;
    this.hoverRoom = null;
    this.hoverVn = null;
    this._last = performance.now();
    this._dash = 0;
    this._pointers = new Map();
    this._theme = 'light';
    this._bindEvents();
    new ResizeObserver(() => this.resize()).observe(canvas);
    // แท็บถูกซ่อนนาน (เบราว์เซอร์หยุดแอนิเมชัน) → กลับมาแล้วให้คนที่เดินค้างอยู่ไปถึงปลายทางทันที
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this._hiddenAt = performance.now(); return; }
      if (this._hiddenAt && performance.now() - this._hiddenAt > 20000) {
        for (const pr of this.persons.values()) if (pr.path) pr.travel = 1e9;
      }
      this._hiddenAt = null;
      this._last = performance.now();
    });
    this.resize();
    requestAnimationFrame((t) => this._frame(t));
  }

  on(name, fn) { (this.listeners[name] ||= []).push(fn); }
  emit(name, ...a) { (this.listeners[name] || []).forEach((fn) => fn(...a)); }

  // ------------------------------------------------------------------ data
  setTheme(mode) {
    this._theme = mode;
    setTheme(mode);
    this._layerKey = null;
    this.dirty = true;
  }

  setTraffic(enabled) {
    this.opts.traffic = !!enabled;
    this._layerKey = null;
    this.dirty = true;
  }

  setEnhancedCampus(enabled) {
    this.opts.enhancedCampus = !!enabled;
    if (this.doc?.floors) {
      for (const f of this.doc.floors) this._buildFloor(f);
    }
    this._layerKey = null;
    this.dirty = true;
  }

  focusRoom(id) {
    const r = this.rooms?.[id];
    if (!r) return;
    if (r.floor_id && r.floor_id !== this.floorId) this.setFloor(r.floor_id);
    this.highlightRoom = id;
    this._focusTarget = centroid(r.polygon);
    const minScale = this.floors?.[this.floorId]?.style === 'campus' ? 3.8 : 10;
    if (this.scale < minScale) this._zoomAnim = { target: minScale };
    this.dirty = true;
  }

  setMap(doc) {
    this.doc = doc;
    this.rooms = Object.fromEntries(doc.rooms.map((r) => [r.id, r]));
    this.floors = Object.fromEntries(doc.floors.map((f) => [f.id, f]));
    this.static = {};
    this.seats = {};
    for (const f of doc.floors) {
      this._buildFloor(f);
      if (f.plan_image && !this.images[f.plan_image]) {
        const img = new Image();
        img.onload = () => { this._layerKey = null; this.dirty = true; };
        img.src = f.plan_image;
        this.images[f.plan_image] = img;
      }
    }
    if (!this.floorId || !this.floors[this.floorId]) this.setFloor(doc.floors[0]?.id);
    this.dirty = true;
  }

  setFloor(id) {
    if (!id || !this.floors[id]) return;
    const changed = this.floorId !== id;
    this.floorId = id;
    const f = this.floors[id];
    this.center = [f.width / 2, f.height / 2];
    if (changed) { this.fit(); this._rise = 0; this.zMul = 0; this._layerKey = null; }
    if (f.plan_image && !this.images[f.plan_image]) {
      const img = new Image();
      img.onload = () => { this.dirty = true; };
      img.src = f.plan_image;
      this.images[f.plan_image] = img;
    }
    this.dirty = true;
    this.emit('floor', id);
  }

  setCounts(counts) {
    const next = counts || {};
    if (JSON.stringify(next) !== JSON.stringify(this.counts)) this._countsVer++;
    this.counts = next;
    this.dirty = true;
  }

  setRoute(route) { this.route = route && route.points ? route : null; this.dirty = true; }

  setSelected(vn) { this.selected = vn; this.dirty = true; }

  // ผู้ป่วยนิรนาม (ใช้ในหน้าผู้ป่วย เพื่อแสดงความหนาแน่นโดยไม่เปิดเผยข้อมูลผู้อื่น)
  setCrowd(counts, excludeRoom) {
    this.crowd = [];
    for (const [rid, n] of Object.entries(counts || {})) {
      const room = this.rooms?.[rid];
      if (!room) continue;
      const k = Math.max(0, Math.min(n - (rid === excludeRoom ? 1 : 0), 60));
      const seats = this.seats[rid] || [];
      const r = rand(hash(rid));
      for (let i = 0; i < k; i++) {
        let pos;
        if (seats.length) pos = seats[(i * 7 + Math.floor(r() * seats.length)) % seats.length];
        else pos = this._randomPoint(room, hash(rid + i));
        this.crowd.push({ floor: room.floor_id, x: pos[0], y: pos[1], seated: !!seats.length, seed: hash(rid + ':' + i) });
      }
    }
    this.dirty = true;
  }

  // รายชื่อผู้ป่วยจาก snapshot: {vn, room, route, route_id, state, walking, service_room, label, q}
  setPatients(list, initial = false) {
    const seen = new Set();
    for (const p of list) {
      seen.add(p.vn);
      let person = this.persons.get(p.vn);
      const isNew = !person;
      if (!person) {
        person = { vn: p.vn, seed: hash(p.vn), path: null, x: 0, y: 0, floor: null, routeId: p.route_id, room: null, alpha: 1 };
        this.persons.set(p.vn, person);
      }
      person.data = p;
      const roomChanged = person.room !== p.room || person.inService !== (p.state === 'in_service');
      if (isNew) {
        const target = this._placement(person, p);
        if (p.route && (p.walking || p.state === 'finished') && !initial) {
          person.path = this._buildPath(p.route[0], p.route, target);
        } else if (p.route && p.walking && initial) {
          person.path = this._buildPath(p.route[0], p.route, target);
          person.travel = this._pathLength(person.path) * 0.4;
        } else if (target) {
          Object.assign(person, { x: target[1], y: target[2], floor: target[0] });
        } else if (p.state === 'finished') {
          this.persons.delete(p.vn);
          continue;
        }
        person.routeId = p.route_id;
      } else if (p.route_id !== person.routeId) {
        person.routeId = p.route_id;
        this._release(person);
        const target = this._placement(person, p);
        const start = person.floor ? [person.floor, person.x, person.y] : p.route?.[0];
        if (p.route) person.path = this._buildPath(start, p.route.slice(1), target);
        else if (target) person.path = this._buildPath(start, [], target);
        person.travel = 0;
      } else if (roomChanged) {
        this._release(person);
        const target = this._placement(person, p);
        if (target && person.floor) person.path = this._buildPath([person.floor, person.x, person.y], [], target);
        person.travel = 0;
      }
      person.room = p.room;
      person.inService = p.state === 'in_service';
      person.leaving = p.state === 'finished';
      person.mood = p.mood || null;
    }
    for (const [vn, person] of this.persons) {
      if (seen.has(vn)) continue;
      if (person.path && person.leaving) continue;   // กำลังเดินออกจากโรงพยาบาล: ให้เดินจนถึงประตูก่อน
      this._release(person);
      this.persons.delete(vn);
    }
    this.dirty = true;
  }

  personPosition(vn) {
    const p = this.persons.get(vn);
    return p && p.floor ? { floor: p.floor, x: p.x, y: p.y } : null;
  }

  _buildPath(start, points, target) {
    const path = [];
    if (start) path.push(start);
    for (const pt of points || []) path.push(pt);
    if (target) path.push(target);
    // ตัดจุดซ้ำ
    return path.filter((p, i) => i === 0 || p[0] !== path[i - 1][0] || dist([p[1], p[2]], [path[i - 1][1], path[i - 1][2]]) > 0.05);
  }

  _pathLength(path) {
    let len = 0;
    for (let i = 1; i < path.length; i++) len += path[i][0] !== path[i - 1][0] ? 6 : dist([path[i][1], path[i][2]], [path[i - 1][1], path[i - 1][2]]);
    return len;
  }

  _release(person) {
    if (person.seat) {
      const owners = this.seatOwner[person.seat.room];
      if (owners && owners[person.seat.i] === person.vn) delete owners[person.seat.i];
      person.seat = null;
    }
  }

  _placement(person, p) {
    const room = this.rooms?.[p.room];
    if (!room) return null;
    const seats = this.seats[room.id] || [];
    if (p.state === 'in_service' && room.kind !== 'waiting') {
      const spot = this._serviceSpot(room, person.seed);
      return [room.floor_id, spot[0], spot[1]];
    }
    if (seats.length) {
      const owners = (this.seatOwner[room.id] ||= {});
      let i = person.seed % seats.length;
      for (let k = 0; k < seats.length && owners[i]; k++) i = (i + 7) % seats.length;
      if (!owners[i]) { owners[i] = person.vn; person.seat = { room: room.id, i }; }
      return [room.floor_id, seats[i][0], seats[i][1]];
    }
    const pt = this._randomPoint(room, person.seed);
    return [room.floor_id, pt[0], pt[1]];
  }

  _serviceSpot(room, seed) {
    const b = bbox(room.polygon);
    const r = rand(seed);
    if (room.kind === 'window') {
      const f = this._windowFrame(room);
      return f.at(f.c0 + r() * (f.c1 - f.c0), -0.9);
    }
    const beds = this.beds?.[room.id];
    if (beds?.length) return beds[seed % beds.length];
    const desk = this._deskRect(room);
    if (desk) {
      const cx = (desk.x1 + desk.x2) / 2, cy = (desk.y1 + desk.y2) / 2;
      const along = (desk.x2 - desk.x1) > (desk.y2 - desk.y1);
      const spread = (along ? desk.x2 - desk.x1 : desk.y2 - desk.y1) * 0.8;
      const off = (r() - 0.5) * spread;
      const front = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] }[room.desk] || [0, 1];
      return [cx + (along ? off : 0) + front[0] * 0.9, cy + (along ? 0 : off) + front[1] * 0.9];
    }
    return [b.x1 + 1 + r() * Math.max(0.1, b.x2 - b.x1 - 2), b.y1 + 1 + r() * Math.max(0.1, b.y2 - b.y1 - 2)];
  }

  _randomPoint(room, seed) {
    const b = bbox(room.polygon);
    const r = rand(seed);
    for (let k = 0; k < 20; k++) {
      const x = b.x1 + 0.8 + r() * Math.max(0.1, b.x2 - b.x1 - 1.6);
      const y = b.y1 + 0.8 + r() * Math.max(0.1, b.y2 - b.y1 - 1.6);
      if (pointInPoly(x, y, room.polygon)) return [x, y];
    }
    return centroid(room.polygon);
  }

  // ------------------------------------------------------------------ static geometry
  _deskRect(room) {
    if (!room.desk || room.kind === 'window') return null;
    const b = bbox(room.polygon);
    const w = b.x2 - b.x1, h = b.y2 - b.y1;
    const small = room.kind === 'service';
    const across = room.desk === 'n' || room.desk === 's' ? h : w;
    const along = room.desk === 'n' || room.desk === 's' ? w : h;
    if (across < 1.0 || along < 1.0) return null;
    // ห้องเล็ก (เช่น จุดหลังตรวจ/ซักประวัติ) ย่อโต๊ะและระยะห่างจากผนังตามขนาดห้อง
    const inset = Math.min(1.1, across * 0.38);
    const depth = Math.min(0.7, across * 0.3);
    const len = small ? Math.min(2.4, along - 0.5) : Math.max(0.8, along - Math.min(1.6, along * 0.25));
    if (room.desk === 'n' || room.desk === 's') {
      const x1 = (b.x1 + b.x2) / 2 - len / 2;
      const y1 = room.desk === 'n' ? b.y1 + inset : b.y2 - inset - depth;
      return { x1, y1, x2: x1 + len, y2: y1 + depth, inset, depth };
    }
    const y1 = (b.y1 + b.y2) / 2 - len / 2;
    const x1 = room.desk === 'w' ? b.x1 + inset : b.x2 - inset - depth;
    return { x1, y1, x2: x1 + depth, y2: y1 + len, inset, depth };
  }

  // ลานจอดรถ (ผิวยาง + เส้นช่องจอด) และสนามฟุตบอล (หญ้าลายทาง + เส้นสนาม) วาดบนพื้น
  _drawCampusGround(ctx, f) {
    const isDark = this._theme === 'dark';
    const anime = this.opts.enhancedCampus !== false;
    const fill = (pts, color) => { this._polyPath(ctx, pts, 0); ctx.fillStyle = color; ctx.fill(); };
    const line = (pts, color, w) => {
      ctx.beginPath();
      pts.forEach((q, i) => { const [sx, sy] = this.project(q[0], q[1], 0); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
    };
    const o = this.project(0, 0), ux = this.project(1, 0);
    const ppm = Math.hypot(ux[0] - o[0], ux[1] - o[1]);

    // กอหญ้าและดอกไม้พาสเทลกระจายบนสนาม
    if (anime && this._campusDecor?.flowers && this.scale >= 1.0) {
      const s = this.scale;
      ctx.save();
      ctx.lineCap = 'round';
      for (const fl of this._campusDecor.flowers) {
        const p = this.project(fl.x, fl.y, 0.02);
        if (p[0] < -10 || p[1] < -10 || p[0] > this.w + 10 || p[1] > this.h + 10) continue;
        if (fl.tuft) {
          const t = Math.max(2, s * 0.55);
          ctx.strokeStyle = isDark ? '#4d7c6f' : '#7cc47a';
          ctx.lineWidth = Math.max(0.8, s * 0.12);
          ctx.beginPath();
          ctx.moveTo(p[0] - t * 0.5, p[1]); ctx.lineTo(p[0] - t * 0.7, p[1] - t);
          ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - t * 1.2);
          ctx.moveTo(p[0] + t * 0.5, p[1]); ctx.lineTo(p[0] + t * 0.7, p[1] - t);
          ctx.stroke();
        } else {
          const r = Math.max(1.1, s * 0.24);
          ctx.fillStyle = isDark ? mixHex(fl.color, '#312e81', 0.45) : fl.color;
          ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath(); ctx.arc(p[0], p[1], r * 0.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    for (const r of this.doc.rooms) {
      if (r.floor_id !== f.id || (r.decor !== 'parking' && r.decor !== 'field')) continue;
      const b = bbox(r.polygon);
      const box = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
      if (r.decor === 'parking') {
        fill(box(b.x1 - 0.7, b.y1 - 0.7, b.x2 + 0.7, b.y2 + 0.7), isDark ? '#334155' : '#efeaf8');
        fill(box(b.x1, b.y1, b.x2, b.y2), isDark ? '#474363' : (anime ? '#aaa6bd' : '#66737a'));
        for (const s of parkingStalls(b)) line(s.edge, isDark ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.85)', Math.max(0.6, 0.12 * ppm));
      } else {
        // สนามบาส/ลานกีฬาโทนส้มพาสเทล (เหมือนต้นฉบับ)
        fill(box(b.x1 - 1.2, b.y1 - 1.2, b.x2 + 1.2, b.y2 + 1.2), isDark ? '#6b4c57' : '#f2b38f');
        fill(box(b.x1, b.y1, b.x2, b.y2), isDark ? '#5c3f52' : '#e6967a');
        const horiz = b.x2 - b.x1 >= b.y2 - b.y1;
        const w = Math.max(0.8, 0.14 * ppm), white = 'rgba(255,255,255,0.92)', m = 1.5;
        const X1 = b.x1 + m, X2 = b.x2 - m, Y1 = b.y1 + m, Y2 = b.y2 - m, cx = (X1 + X2) / 2, cy = (Y1 + Y2) / 2;
        line([...box(X1, Y1, X2, Y2), [X1, Y1]], white, w);
        line(horiz ? [[cx, Y1], [cx, Y2]] : [[X1, cy], [X2, cy]], white, w);
        const cr = Math.min(X2 - X1, Y2 - Y1) * 0.16;
        line(Array.from({ length: 29 }, (_, i) => [cx + cr * Math.cos((i / 28) * Math.PI * 2), cy + cr * Math.sin((i / 28) * Math.PI * 2)]), white, w);
        const pd = (horiz ? X2 - X1 : Y2 - Y1) * 0.18, pw = (horiz ? Y2 - Y1 : X2 - X1) * 0.42;
        if (horiz) for (const [x0, dir] of [[X1, 1], [X2, -1]]) line([[x0, cy - pw / 2], [x0 + dir * pd, cy - pw / 2], [x0 + dir * pd, cy + pw / 2], [x0, cy + pw / 2]], white, w);
        else for (const [y0, dir] of [[Y1, 1], [Y2, -1]]) line([[cx - pw / 2, y0], [cx - pw / 2, y0 + dir * pd], [cx + pw / 2, y0 + dir * pd], [cx + pw / 2, y0]], white, w);
      }
    }
  }

  // ถนน / ทางเดินนอกอาคารบนแผนที่ภาพรวม วาดจากเส้นทางนำทางจริง (ทับภาพผัง ให้เห็นว่าระบบพาเดินทางไหน)
  _drawCampusRoads(ctx, f) {
    const nodes = new Map(this.doc.nodes.filter((n) => n.floor_id === f.id).map((n) => [n.id, n]));
    const roads = [], walks = [], mains = [];
    for (const e of this.doc.edges) {
      const a = nodes.get(e.node_a), b = nodes.get(e.node_b);
      if (!a || !b) continue;
      (e.kind === 'road' ? mains : e.kind === 'path' || a.kind === 'portal' || b.kind === 'portal' ? walks : roads).push([a, b]);
    }
    if (!roads.length && !walks.length && !mains.length) return;
    // พิกเซลต่อเมตรบนจอ (เฉลี่ยแกน x/y เพราะมุมมองไอโซเมตริกบีบแกนหนึ่ง)
    const o = this.project(0, 0), ux = this.project(1, 0), uy = this.project(0, 1);
    const ppm = (Math.hypot(ux[0] - o[0], ux[1] - o[1]) + Math.hypot(uy[0] - o[0], uy[1] - o[1])) / 2;
    const path = (segs) => {
      ctx.beginPath();
      for (const [a, b] of segs) {
        const p = this.project(a.x, a.y, 0), q = this.project(b.x, b.y, 0);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
    };
    const stroke = (segs, width, color, dash) => {
      path(segs);
      ctx.lineWidth = Math.max(1, width * ppm);
      ctx.strokeStyle = color;
      ctx.setLineDash(dash ? dash.map((d) => Math.max(1, d * ppm)) : []);
      ctx.stroke();
    };
    ctx.save();
    this._polyPath(ctx, [[0, 0], [f.width, 0], [f.width, f.height], [0, f.height]], 0);
    ctx.clip();                                               // ไม่ให้ปลายถนนล้นขอบแผนที่
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // ถนนทุกเส้นใช้แบบเดียวกัน (ตามภาพผัง): ทางเท้า → ขอบคันหิน → ผิวถนน → เส้นขอบทางขาว → เส้นประกลางขาว
    // ต่างกันแค่ความกว้าง: ถนนหลัก 14 ม. (มีเส้นแบ่งเลน) · ถนนในโรงพยาบาล 6.2 ม.
    const offset = (segs, off) => segs.map(([a, b]) => {
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (-(b.y - a.y) / len) * off, ny = ((b.x - a.x) / len) * off;
      return [{ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny }];
    });
    const ROAD = [[mains, 14], [roads, 6.2]].filter(([segs]) => segs.length);
    const layer = (fn) => { for (const [segs, w] of ROAD) fn(segs, w); };
    stroke(walks, 3.2, 'rgba(255,255,255,0.9)');                 // ทางเดินเท้าเข้าตึก
    stroke(walks, 2.2, 'rgba(226,214,188,0.95)');
    layer((segs, w) => stroke(segs, w + 3.4, 'rgba(60,70,60,0.10)'));    // เงาจาง ๆ
    layer((segs, w) => stroke(segs, w + 2.8, 'rgba(236,230,214,0.95)'));  // ทางเท้า
    layer((segs, w) => stroke(segs, w + 0.8, 'rgba(255,255,255,0.95)'));  // ขอบคันหิน
    layer((segs, w) => stroke(segs, w, '#57636a'));                       // ผิวถนน
    if (ppm > 0.9) {
      layer((segs, w) => stroke(segs, w - 1.0, 'rgba(255,255,255,0.8)'));  // เส้นขอบทาง
      layer((segs, w) => stroke(segs, w - 1.5, '#57636a'));
      layer((segs) => stroke(segs, 0.35, 'rgba(255,255,255,0.85)', [2.4, 2.4]));  // เส้นประกลางถนน
      if (mains.length) for (const off of [-3.4, 3.4]) stroke(offset(mains, off), 0.3, 'rgba(255,255,255,0.7)', [2.4, 2.4]);  // แบ่งเลน
    }
    ctx.setLineDash([]);
    // จุดหน้าประตูตึก
    for (const n of nodes.values()) {
      if (n.kind !== 'portal' && n.kind !== 'gate') continue;
      const [sx, sy] = this.project(n.x, n.y, 0);
      ctx.beginPath(); ctx.ellipse(sx, sy, Math.max(2.5, 1.8 * ppm), Math.max(1.4, 1.0 * ppm), 0, 0, Math.PI * 2);
      ctx.fillStyle = n.kind === 'gate' ? '#e05a9a' : '#1f9e8f'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    ctx.restore();
  }

  _buildFloor(f) {
    if (f.style === 'campus') return this._buildCampus(f);
    const items = [];
    const rooms = this.doc.rooms.filter((r) => r.floor_id === f.id);
    const nodes = this.doc.nodes.filter((n) => n.floor_id === f.id);
    const doors = nodes.filter((n) => n.kind === 'door' || n.kind === 'entrance' || n.kind === 'exit');
    const W = f.width, H = f.height;
    const wallKeys = new Set();

    const addWall = (a, b, h, top, thick, noDoors = false) => {
      const key = [a, b].map((p) => p.map((v) => v.toFixed(1)).join(',')).sort().join('|');
      if (wallKeys.has(key)) return;
      wallKeys.add(key);
      const len = dist(a, b);
      if (len < 0.05) return;
      // ช่องประตู
      const cuts = [];
      for (const d of noDoors ? [] : doors) {
        const t = ((d.x - a[0]) * (b[0] - a[0]) + (d.y - a[1]) * (b[1] - a[1])) / (len * len);
        if (t < -0.02 || t > 1.02) continue;
        const px = a[0] + t * (b[0] - a[0]), py = a[1] + t * (b[1] - a[1]);
        if (Math.hypot(px - d.x, py - d.y) < 0.9) {
          const half = (d.kind === 'entrance' || d.kind === 'exit' ? 2.2 : 0.85) / len;
          cuts.push([t - half, t + half]);
        }
      }
      cuts.sort((p, q) => p[0] - q[0]);
      let t0 = 0;
      const spans = [];
      for (const [c0, c1] of cuts) { if (c0 > t0) spans.push([t0, Math.min(1, c0)]); t0 = Math.max(t0, c1); }
      if (t0 < 1) spans.push([t0, 1]);
      for (const [s0, s1] of spans) {
        const segLen = (s1 - s0) * len;
        const n = Math.max(1, Math.ceil(segLen / 1.5));
        for (let i = 0; i < n; i++) {
          const u0 = s0 + ((s1 - s0) * i) / n, u1 = s0 + ((s1 - s0) * (i + 1)) / n;
          const p0 = [a[0] + u0 * (b[0] - a[0]), a[1] + u0 * (b[1] - a[1])];
          const p1 = [a[0] + u1 * (b[0] - a[0]), a[1] + u1 * (b[1] - a[1])];
          items.push({ type: 'prism', poly: this._thickLine(p0, p1, thick), z0: 0, z1: h, color: PAL.wallSide, top, cx: (p0[0] + p1[0]) / 2, cy: (p0[1] + p1[1]) / 2 });
        }
      }
    };

    // ผนังอาคาร
    const outer = [[0, 0], [W, 0], [W, H], [0, H]];
    for (let i = 0; i < 4; i++) addWall(outer[i], outer[(i + 1) % 4], 2.6, PAL.wallTop, 0.35);

    const onBoundary = (a, b) => (Math.abs(a[0] - b[0]) < 0.01 && (Math.abs(a[0]) < 0.3 || Math.abs(a[0] - W) < 0.3)) ||
      (Math.abs(a[1] - b[1]) < 0.01 && (Math.abs(a[1]) < 0.3 || Math.abs(a[1] - H) < 0.3));

    const seatsAll = {};
    for (const r of rooms) {
      const poly = r.polygon;
      if (r.kind === 'service') {
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          if (!onBoundary(a, b)) addWall(a, b, 2.1, PAL.innerTop, 0.18);
        }
      }
      if (r.kind === 'window') this._buildWindowRoom(r, items, addWall, onBoundary);
      const desk = this._deskRect(r);
      if (desk) {
        const long = Math.max(desk.x2 - desk.x1, desk.y2 - desk.y1);
        const n = Math.max(1, Math.ceil(long / 1.6));
        const horiz = desk.x2 - desk.x1 >= desk.y2 - desk.y1;
        for (let i = 0; i < n; i++) {
          const d = horiz ? { x1: desk.x1 + ((desk.x2 - desk.x1) * i) / n, x2: desk.x1 + ((desk.x2 - desk.x1) * (i + 1)) / n, y1: desk.y1, y2: desk.y2 }
            : { y1: desk.y1 + ((desk.y2 - desk.y1) * i) / n, y2: desk.y1 + ((desk.y2 - desk.y1) * (i + 1)) / n, x1: desk.x1, x2: desk.x2 };
          items.push({ type: 'prism', poly: [[d.x1, d.y1], [d.x2, d.y1], [d.x2, d.y2], [d.x1, d.y2]], z0: 0, z1: 0.95, color: PAL.desk, top: '#ffffff', cx: (d.x1 + d.x2) / 2, cy: (d.y1 + d.y2) / 2 });
        }
        // คอมพิวเตอร์บนโต๊ะ + เจ้าหน้าที่หลังโต๊ะ
        const k = (desk.depth + desk.inset) / 2; // เจ้าหน้าที่อยู่กึ่งกลางระหว่างโต๊ะกับผนัง
        const back = { n: [0, -k], s: [0, k], e: [k, 0], w: [-k, 0] }[r.desk] || [0, -k];
        const staffN = r.kind === 'service' ? 1 : Math.max(1, Math.floor(long / 3));
        for (let i = 0; i < staffN; i++) {
          const t = (i + 0.5) / staffN;
          const sx = horiz ? desk.x1 + (desk.x2 - desk.x1) * t : (desk.x1 + desk.x2) / 2;
          const sy = horiz ? (desk.y1 + desk.y2) / 2 : desk.y1 + (desk.y2 - desk.y1) * t;
          items.push({ type: 'prism', poly: this._rect(sx - 0.25, sy - 0.08, 0.5, 0.16), z0: 0.95, z1: 1.35, color: '#3b4a5a', top: '#2b3743', cx: sx, cy: sy });
          if (this.opts.showStaff) items.push({ type: 'staff', x: sx + back[0], y: sy + back[1], seed: hash(r.id + i), cx: sx + back[0], cy: sy + back[1] });
        }
        const rb = bbox(poly);
        if (r.kind === 'service' && r.decor === 'dental' && Math.min(rb.x2 - rb.x1, rb.y2 - rb.y1) >= 2.5) {
          // เก้าอี้ทำฟัน + โคมไฟ + ถาดเครื่องมือ (กลางห้อง)
          const [cx, cy] = centroid(poly);
          const along = rb.x2 - rb.x1 >= rb.y2 - rb.y1;
          const L = 1.9, W2 = 0.35;
          const base = along ? this._rect(cx - L / 2, cy - W2, L, W2 * 2) : this._rect(cx - W2, cy - L / 2, W2 * 2, L);
          items.push({ type: 'prism', poly: base, z0: 0, z1: 0.55, color: '#5fb3d9', top: '#8fd0ec', cx, cy });
          const hx = along ? cx - L / 2 + 0.3 : cx, hy = along ? cy : cy - L / 2 + 0.3;
          items.push({ type: 'prism', poly: this._rect(hx - 0.3, hy - 0.3, 0.6, 0.6), z0: 0.55, z1: 1.05, color: '#5fb3d9', top: '#8fd0ec', cx: hx, cy: hy });
          const lx = along ? cx : cx + 0.9, ly = along ? cy + 0.9 : cy;
          items.push({ type: 'prism', poly: this._rect(lx - 0.05, ly - 0.05, 0.1, 0.1), z0: 0, z1: 1.9, color: '#b0bec5', top: '#cfd8dc', cx: lx, cy: ly });
          items.push({ type: 'prism', poly: this._rect(lx - 0.25, ly - 0.2, 0.5, 0.4), z0: 1.9, z1: 2.05, color: '#eceff1', top: '#ffffff', cx: lx, cy: ly });
          const tx = along ? cx + 0.6 : cx - 0.8, ty = along ? cy - 0.8 : cy + 0.6;
          items.push({ type: 'prism', poly: this._rect(tx - 0.25, ty - 0.2, 0.5, 0.4), z0: 0, z1: 0.9, color: '#cfd8dc', top: '#f5f5f5', cx: tx, cy: ty });
        } else if (r.kind === 'service' && Math.min(rb.x2 - rb.x1, rb.y2 - rb.y1) >= 3) {
          // เตียงตรวจ
          const b = bbox(poly);
          const bx = r.desk === 'n' || r.desk === 's' ? b.x1 + 0.5 : (b.x1 + b.x2) / 2 - 0.4;
          const by = r.desk === 'n' ? b.y2 - 2.3 : r.desk === 's' ? b.y1 + 0.4 : b.y1 + 0.5;
          items.push({ type: 'prism', poly: this._rect(bx, by, 0.8, 1.9), z0: 0, z1: 0.6, color: PAL.bed, top: '#e8f4fc', cx: bx + 0.4, cy: by + 0.95 });
        }
      }
      if (r.decor === 'beds') this._buildBeds(r, items);
      if (r.seats) {
        const seats = [];
        const b = bbox(poly);
        const margin = Math.max(0.45, Math.min(1.3, Math.min(b.x2 - b.x1, b.y2 - b.y1) * 0.25));
        for (let y = b.y1 + margin; y <= b.y2 - Math.min(1.0, margin); y += 2.0) {
          let col = 0;
          const strip = [];
          for (let x = b.x1 + margin; x <= b.x2 - margin + 0.01; x += 0.62) {
            if (col > 0 && col % 6 === 0) { x += 1.1; }
            col++;
            if (!pointInPoly(x, y, poly)) continue;
            seats.push([x, y + 0.05]);
            strip.push(x);
          }
          // รวมเก้าอี้เป็นแถวยาว (แถวละไม่เกิน 3 ที่นั่ง) เพื่อให้วาดเร็ว
          for (let i = 0; i < strip.length;) {
            let j = i;
            while (j + 1 < strip.length && strip[j + 1] - strip[j] < 0.7 && j - i < 2) j++;
            const x1 = strip[i] - 0.27, x2 = strip[j] + 0.27;
            items.push({ type: 'prism', poly: [[x1, y - 0.22], [x2, y - 0.22], [x2, y + 0.28], [x1, y + 0.28]], z0: 0.15, z1: 0.45, color: PAL.chair, top: '#4b8ddc', cx: (x1 + x2) / 2, cy: y });
            items.push({ type: 'prism', poly: [[x1, y - 0.3], [x2, y - 0.3], [x2, y - 0.18], [x1, y - 0.18]], z0: 0.15, z1: 0.7, color: PAL.chair, top: '#4b8ddc', cx: (x1 + x2) / 2, cy: y - 0.24 });
            i = j + 1;
          }
        }
        seatsAll[r.id] = seats;
      }
    }

    // ลิฟต์ / บันได
    for (const n of nodes) {
      if (n.kind === 'elevator') {
        items.push({ type: 'prism', poly: this._rect(n.x - 1.3, n.y - 2.6, 2.6, 1.6), z0: 0, z1: 2.5, color: '#cfd8dc', top: '#90a4ae', cx: n.x, cy: n.y - 1.8, icon: 'ลิฟต์' });
      } else if (n.kind === 'stairs') {
        for (let i = 0; i < 5; i++) {
          items.push({ type: 'prism', poly: this._rect(n.x - 1.2, n.y - 3.2 + i * 0.4, 2.4, 0.4), z0: 0, z1: 0.25 + (4 - i) * 0.3, color: '#dfe6e9', top: '#f5f7f8', cx: n.x, cy: n.y - 3 + i * 0.4 });
        }
      }
    }

    // ต้นไม้รอบอาคาร
    const r = rand(hash(f.id));
    for (let x = 4; x < W; x += 7) {
      if (r() < 0.75) items.push({ type: 'tree', x: x + r() * 2, y: -3.5 - r() * 2, s: 0.8 + r() * 0.5 });
      if (r() < 0.5 && Math.abs(x - W / 2) > 9) items.push({ type: 'tree', x: x + r() * 2, y: H + 3.5 + r() * 2, s: 0.8 + r() * 0.5 });
    }
    for (let y = 4; y < H; y += 8) {
      if (r() < 0.7) items.push({ type: 'tree', x: -3.5 - r() * 2, y: y + r() * 2, s: 0.8 + r() * 0.5 });
      if (r() < 0.7) items.push({ type: 'tree', x: W + 3.5 + r() * 2, y: y + r() * 2, s: 0.8 + r() * 0.5 });
    }
    for (const it of items) if (it.type === 'tree') { it.cx = it.x; it.cy = it.y; }

    this.static[f.id] = items;
    (this.shadows ||= {})[f.id] = items
      .filter((it) => it.type === 'prism' && it.z0 < 0.3 && it.z1 - it.z0 >= 0.25)
      .map((it) => ({ poly: it.poly, h: Math.min(it.z1, 2.4) }));
    Object.assign(this.seats, seatsAll);
  }

  _rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }

  _buildCampus(f) {
    const items = [];
    const anime = this.opts.enhancedCampus !== false;
    for (const r of this.doc.rooms.filter((x) => x.floor_id === f.id && x.kind === 'building')) {
      const b = bbox(r.polygon);
      if (r.decor === 'pond' || r.decor === 'roundabout') {
        r._roofH = 0.2;
        continue;
      }
      if (r.decor === 'sign') {                           // ป้ายศูนย์การแพทย์ มหาวิทยาลัยแม่ฟ้าหลวง + พุ่มไม้ดอกด้านหน้า
        const horiz = b.x2 - b.x1 >= b.y2 - b.y1;
        const mid = horiz ? (b.y1 + b.y2) / 2 : (b.x1 + b.x2) / 2, t = 0.65;
        const L = horiz ? [b.x1, b.x2] : [b.y1, b.y2];
        const rect = (u1, u2, v1, v2) => (horiz ? this._rect(u1, v1, u2 - u1, v2 - v1) : this._rect(v1, u1, v2 - v1, u2 - u1));
        const poly = rect(L[0] + 0.4, L[1] - 0.4, mid - t, mid + t), c = centroid(poly);
        items.push({ type: 'sign', poly, horiz, mid, t, L: [L[0] + 0.4, L[1] - 0.4], z0: 0, z1: 3.6, text: r.short_name || r.name, cx: c[0], cy: c[1] + 0.01 });
        r._roofH = 3.6;
        continue;
      }
      if (r.decor === 'carport') {
        const horiz = b.x2 - b.x1 >= b.y2 - b.y1;
        const L1 = horiz ? b.x1 : b.y1, L2 = horiz ? b.x2 : b.y2, D1 = horiz ? b.y1 : b.x1, D2 = horiz ? b.y2 : b.x2;
        const pt = (l, d) => (horiz ? [l, d] : [d, l]);
        const rect = (l1, l2, d1, d2) => { const a = pt(l1, d1), c = pt(l2, d2); return this._rect(Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1])); };
        const rnd = rand(hash(r.id));
        const n = Math.floor((L2 - L1 - 1) / 2.7);
        for (let i = 0; i < n; i++) {
          if (rnd() > 0.7) continue;
          const l = L1 + 1 + i * 2.7 + 1.35, d = (D1 + D2) / 2, col = CAR_PASTELS[Math.floor(rnd() * CAR_PASTELS.length)];
          const poly = rect(l - 0.9, l + 0.9, d - 2.1, d + 2.1), cab = rect(l - 0.8, l + 0.8, d - 1.0, d + 1.1), c = centroid(poly);
          items.push({ type: 'prism', poly, z0: 0, z1: 0.75, color: col, top: mixHex(col, '#ffffff', 0.25), cx: c[0], cy: c[1], isCar: true });
          items.push({ type: 'prism', poly: cab, z0: 0.75, z1: 1.35, color: '#dfe8ff', top: mixHex(col, '#ffffff', 0.4), cx: c[0], cy: c[1] + 0.01, isCar: true });
        }
        for (let l = L1 + 0.3; l <= L2 - 0.3; l += Math.max(5, (L2 - L1 - 0.6) / Math.round((L2 - L1) / 7))) {
          for (const d of [D1 + 0.4, D2 - 0.4]) {
            const poly = rect(l - 0.15, l + 0.15, d - 0.15, d + 0.15), c = centroid(poly);
            items.push({ type: 'prism', poly, z0: 0, z1: 2.8, color: '#a5b4fc', top: '#e0e7ff', cx: c[0], cy: c[1] });
          }
        }
        const segN = Math.max(1, Math.ceil((L2 - L1) / 12));
        for (let i = 0; i < segN; i++) {
          const poly = rect(L1 + ((L2 - L1) * i) / segN, L1 + ((L2 - L1) * (i + 1)) / segN, D1, D2), c = centroid(poly);
          items.push({ type: 'prism', poly, z0: 2.8, z1: 3.05, color: '#c4b5fd', top: i % 2 ? '#ede9fe' : '#e0e7ff', cx: c[0], cy: c[1] + 0.5 });
        }
        r._roofH = 3.1;
        continue;
      }
      if (r.decor === 'parking' || r.decor === 'field') {
        r._roofH = 0.2;
        if (r.decor === 'parking') {
          const rnd = rand(hash(r.id));
          for (const s of parkingStalls(b)) {
            if (!s.car || rnd() > 0.48) continue;
            const c = s.car, col = anime ? CAR_PASTELS[Math.floor(rnd() * CAR_PASTELS.length)] : '#e8edf0';
            const [cx, cy] = s.horiz ? [c.l, c.d] : [c.d, c.l];
            const poly = s.horiz ? this._rect(cx - 0.9, cy - 2.0, 1.8, 4.0) : this._rect(cx - 2.0, cy - 0.9, 4.0, 1.8);
            const cabin = s.horiz ? this._rect(cx - 0.8, cy - 1.0, 1.6, 1.9) : this._rect(cx - 1.0, cy - 0.8, 1.9, 1.6);
            items.push({ type: 'prism', poly, z0: 0.05, z1: 0.8, color: col, top: mixHex(col, '#ffffff', 0.25), cx, cy, isCar: true });
            items.push({ type: 'prism', poly: cabin, z0: 0.8, z1: 1.38, color: '#dfe8ff', top: mixHex(col, '#ffffff', 0.4), cx, cy: cy + 0.01, isCar: true });
          }
          if (anime) items.push({ type: 'parkingSign', x: b.x2 - 1.2, y: b.y2 - 1.2, cx: b.x2 - 1.2, cy: b.y2 - 1.2 });
        } else {
          // แป้นบาส 2 ฝั่งบนลานกีฬา
          const horiz = b.x2 - b.x1 >= b.y2 - b.y1, cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
          for (const end of [0, 1]) {
            const hx = horiz ? (end ? b.x2 - 1.6 : b.x1 + 1.6) : cx;
            const hy = horiz ? cy : (end ? b.y2 - 1.6 : b.y1 + 1.6);
            const post = this._rect(hx - 0.15, hy - 0.15, 0.3, 0.3);
            items.push({ type: 'prism', poly: post, z0: 0, z1: 3.1, color: '#94a3b8', top: '#e2e8f0', cx: hx, cy: hy });
            const board = horiz ? this._rect(hx - 0.1, hy - 1.0, 0.2, 2.0) : this._rect(hx - 1.0, hy - 0.1, 2.0, 0.2);
            items.push({ type: 'prism', poly: board, z0: 2.3, z1: 3.3, color: '#ffffff', top: '#f97316', cx: hx, cy: hy + 0.01 });
          }
        }
        continue;
      }
      if (r.decor === 'buddha') {
        const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2, half = Math.min(b.x2 - b.x1, b.y2 - b.y1) / 2;
        const sq = (h) => this._rect(cx - h, cy - h, 2 * h, 2 * h);
        items.push({ type: 'prism', poly: sq(half * 0.9), z0: 0, z1: 0.45, color: '#f4f0e6', top: '#fffaf0', cx, cy: cy - 0.02 });
        items.push({ type: 'prism', poly: sq(half * 0.6), z0: 0.45, z1: 1.5, color: '#e9c46a', top: '#f6dc8c', cx, cy: cy - 0.01 });
        items.push({ type: 'buddha', poly: sq(half * 0.6), x: cx, y: cy, z: 1.5, cx, cy });
        r._roofH = 4.5;
        continue;
      }
      if (r.decor === 'flag') {
        const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2, rad = Math.min(b.x2 - b.x1, b.y2 - b.y1) / 2;
        const circle = (rr) => Array.from({ length: 28 }, (_, i) => [cx + rr * Math.cos((i / 28) * Math.PI * 2), cy + rr * Math.sin((i / 28) * Math.PI * 2)]);
        items.push({ type: 'prism', poly: circle(rad * 0.95), z0: 0, z1: 0.25, color: '#f4f0e6', top: '#fffaf0', cx, cy: cy - 0.03 });
        items.push({ type: 'prism', poly: circle(rad * 0.42), z0: 0.25, z1: 0.6, color: '#e2e8f0', top: '#ffffff', cx, cy: cy - 0.02 });
        items.push({ type: 'flag', poly: circle(0.3), x: cx, y: cy, z: 0.6, cx, cy });
        r._roofH = 11.5;
        (this._animFloors ||= new Set()).add(f.id);
        continue;
      }

      // ความสูงและจำนวนชั้น: อ่านจาก r.height / r.levels ที่ตั้งไว้ใน Builder ก่อนเสมอ
      let h = Number(r.height) > 0 ? Number(r.height) : (r.link_floor ? 6 : 4);
      let levels = Number(r.levels) > 0 ? Math.max(1, Math.round(Number(r.levels))) : 0;
      if (!Number(r.height)) {
        const id = String(r.id || '');
        if (id === 'c_ari') { h = 15.0; levels = levels || 7; }
        else if (id === 'c_flat6') { h = 8.5; levels = levels || 4; }
        else if (id === 'c_dial' || id === 'c_ipdf') { h = 6.5; levels = levels || 3; }
        else if (id === 'c_old' || id === 'c_fitness') { h = 5.2; levels = levels || 2; }
        else if (/^c_b_/.test(id) || id === 'c_laundry' || id === 'c_sew') { h = 3.4; levels = levels || 1; }
        else if (id === 'c_wc2' || id === 'c_o2') { h = 2.2; levels = levels || 1; }
      }
      if (!levels) levels = Math.max(1, Math.round(h / 2.6));
      if (!anime) { h = Math.min(h, r.link_floor ? 6.5 : 4.2); levels = 1; }

      r._roofH = h;
      const poly = (r.polygon && r.polygon.length >= 3) ? r.polygon : this._rect(b.x1, b.y1, b.x2 - b.x1, b.y2 - b.y1);
      const c = centroid(poly);
      const rawCol = isHex6(r.color) ? r.color : '#a5b4fc';
      const wallCol = anime ? pastelHex(rawCol) : '#f4f6f6';
      const roofCol = anime ? mixHex(wallCol, '#ffffff', 0.22) : rawCol;
      items.push({ type: 'prism', poly, z0: 0, z1: h, color: wallCol, top: roofCol, cx: c[0], cy: c[1], roomId: r.id, levels, isBuilding: true });
    }

    // สะพานเชื่อมลอยฟ้า 2 แนวระหว่างอาคารหลัก MCH (c_ari) กับอาคารบริการ (c_fitness) ข้ามถนนด้านหลัง
    const mchR = this.doc.rooms.find((r) => r.floor_id === f.id && r.id === 'c_ari');
    const svcR = this.doc.rooms.find((r) => r.floor_id === f.id && r.id === 'c_fitness');
    if (mchR?.polygon?.length >= 3 && svcR?.polygon?.length >= 3) {
      const ba = bbox(mchR.polygon), bf = bbox(svcR.polygon);
      const ox1 = Math.max(ba.x1, bf.x1), ox2 = Math.min(ba.x2, bf.x2);
      if (bf.y2 < ba.y1 && ox2 - ox1 >= 12) {
        const cyBridge = (bf.y2 + ba.y1) / 2;
        const y0 = bf.y2 - 0.5, y1 = ba.y1 + 0.5;
        for (const frac of [0.3, 0.7]) {
          const cxBridge = ox1 + (ox2 - ox1) * frac;
          const bPoly = this._rect(cxBridge - 2.25, y0, 4.5, y1 - y0);
          items.push({ type: 'prism', poly: bPoly, z0: 3.4, z1: 5.2, color: '#dce6ee', top: '#f8fafc', cx: cxBridge, cy: cyBridge, isBuilding: true });
        }
      }
    }

    // ต้นไม้ 2.5D Anime (ต้นไม้เขียว, ชมพูพันธุ์ทิพย์, ราชพฤกษ์ + ต้นมะพร้าวริมถนนหลัก) + ดอกไม้ + เมฆ
    const nodes = new Map(this.doc.nodes.filter((n) => n.floor_id === f.id).map((n) => [n.id, n]));
    const segs = this.doc.edges
      .map((e) => [nodes.get(e.node_a), nodes.get(e.node_b), e.kind === 'road' ? 9.5 : 5.2, e.kind])
      .filter(([a, b]) => a && b);
    const campusRooms = this.doc.rooms.filter((r) => r.floor_id === f.id && r.polygon?.length >= 3);
    const roomBoxes = campusRooms.map((r) => ({ poly: r.polygon, b: bbox(r.polygon) }));
    const clear = (x, y, pad = 2.8) => {
      if (x < 5 || y < 5 || x > f.width - 5 || y > f.height - 5) return false;
      for (const [a, b, w] of segs) if (segDist(x, y, a, b) < w + pad * 0.6) return false;
      for (const rb of roomBoxes) {
        if (x < rb.b.x1 - pad || x > rb.b.x2 + pad || y < rb.b.y1 - pad || y > rb.b.y2 + pad) continue;
        if (pointInPoly(x, y, rb.poly) || pointInPoly(x + pad, y, rb.poly) || pointInPoly(x - pad, y, rb.poly) ||
            pointInPoly(x, y + pad, rb.poly) || pointInPoly(x, y - pad, rb.poly)) return false;
      }
      return true;
    };

    const rt = rand(20251012);
    const weightSum = TREE_KINDS.reduce((s, k) => s + k.weight, 0);
    // 1) ต้นมะพร้าวและชมพูพันธุ์ทิพย์เรียงริมถนนหลัก (road)
    let avenue = 0;
    for (const [a, b, , kind] of segs) {
      if (kind !== 'road') continue;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 16) continue; // ข้ามเส้นสั้นในวงเวียน
      const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len, side = 10.2;
      for (let u = 7; u < len - 7; u += 13) {
        for (const dir of [-1, 1]) {
          const x = a.x + dx * u - dy * side * dir, y = a.y + dy * u + dx * side * dir;
          if (avenue >= 75 || !clear(x, y, 1.8)) continue;
          const tk = (avenue++ % 3) ? TREE_KINDS[3] : TREE_KINDS[1];
          items.push({
            type: 'tree', x, y, cx: x, cy: y,
            h: tk.palm ? 4.2 + rt() * 1.1 : 2.6 + rt() * 0.8,
            r: tk.palm ? 1.9 : 1.7 + rt() * 0.45,
            kind: tk, seed: rt() * 100, s: 0.95 + rt() * 0.35,
          });
        }
      }
    }
    // 2) ต้นไม้กระจายทั่วพื้นที่สีเขียวของมหาวิทยาลัย/รพ.
    const area = f.width * f.height;
    const treeStep = Math.max(16, Math.round(Math.sqrt(area / 380)));
    const maxTrees = Math.min(260, Math.round(area / 1300));
    let treeCount = 0;
    for (let gy = 8; gy < f.height - 6 && treeCount < maxTrees; gy += treeStep) {
      for (let gx = 8; gx < f.width - 6 && treeCount < maxTrees; gx += treeStep) {
        const x = gx + (rt() - 0.5) * 9, y = gy + (rt() - 0.5) * 9;
        if (rt() < 0.28 || !clear(x, y, 3.2)) continue;
        let roll = rt() * weightSum, tk = TREE_KINDS[0];
        for (const k of TREE_KINDS) { roll -= k.weight; if (roll <= 0) { tk = k; break; } }
        items.push({
          type: 'tree', x, y, cx: x, cy: y,
          h: 2.3 + rt() * 1.3, r: 1.55 + rt() * 0.75,
          kind: tk, seed: rt() * 100, s: 0.85 + rt() * 0.45,
        });
        treeCount++;
      }
    }
    // 3) ดอกไม้ & กอหญ้า + ก้อนเมฆ
    const flowers = [];
    const maxFlowers = Math.min(480, Math.round(area / 500));
    for (let i = 0; i < maxFlowers * 3 && flowers.length < maxFlowers; i++) {
      const fx = 5 + rt() * (f.width - 10), fy = 5 + rt() * (f.height - 10);
      if (!clear(fx, fy, 1.0)) continue;
      flowers.push({ x: fx, y: fy, color: FLOWER_COLORS[Math.floor(rt() * FLOWER_COLORS.length)], tuft: rt() < 0.55 });
    }
    const cloudCount = Math.max(6, Math.min(10, Math.round(area / 45000)));
    const clouds = Array.from({ length: cloudCount }, () => ({
      x: rt() * f.width, y: rt() * f.height,
      size: 7 + rt() * 6, speed: 1.4 + rt() * 1.5,
      puffs: 4 + Math.floor(rt() * 3), seed: rt() * 10,
    }));
    this._campusDecor = { flowers, clouds, w: f.width, h: f.height };
    this._petals ||= [];

    this.static[f.id] = items;
    (this.shadows ||= {})[f.id] = items.filter((it) => it.poly && it.z1 >= 0.8).map((it) => ({ poly: it.poly, h: it.z1, isCar: !!it.isCar }));
  }

  // วงเวียนและสระน้ำสไตล์ 2.5D Anime (ขอบหินอ่อน + แปลงหญ้าดอกไม้ + ผิวน้ำสะท้อนแสง)
  _drawCampusPondAndRoundabout(ctx, f) {
    const isDark = this._theme === 'dark';
    const circle = (cx, cy, r, n = 40) => Array.from({ length: n }, (_, i) => [
      cx + r * Math.cos((i / n) * Math.PI * 2),
      cy + r * Math.sin((i / n) * Math.PI * 2)
    ]);
    const fill = (pts, color, z = 0.06) => { this._polyPath(ctx, pts, z); ctx.fillStyle = color; ctx.fill(); };
    const stroke = (pts, color, w, z = 0.06) => {
      this._polyPath(ctx, pts, z);
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
    };

    const pondRooms = this.doc.rooms.filter((r) => r.floor_id === f.id && (r.decor === 'pond' || r.decor === 'roundabout'));
    for (const r of pondRooms) {
      const [cx, cy] = centroid(r.polygon);
      const b = bbox(r.polygon);
      const rad = Math.min(b.x2 - b.x1, b.y2 - b.y1) / 2;
      const isPond = r.decor === 'pond';

      // ขอบคันหินรอบวงเวียน + สวนหญ้า
      fill(circle(cx, cy, rad), isDark ? '#475569' : '#fffaf0', 0.08);
      stroke(circle(cx, cy, rad), INK, 1.4, 0.08);
      fill(circle(cx, cy, rad * 0.90), isDark ? '#285e4b' : '#8fd682', 0.12);

      if (isPond) {
        // สระน้ำสีฟ้าพาสเทลสดใส + เงาสะท้อนน้ำ
        fill(circle(cx, cy, rad * 0.74), isDark ? '#0369a1' : '#7dd3fc', 0.14);
        fill(circle(cx - rad * 0.06, cy - rad * 0.06, rad * 0.56), isDark ? '#0284c7' : '#bae6fd', 0.15);
        stroke(circle(cx, cy, rad * 0.74), isDark ? '#38bdf8' : '#ffffff', 1.5, 0.15);
      } else {
        // พุ่มไม้/ดอกไม้กลางวงเวียนเล็ก
        fill(circle(cx, cy, rad * 0.55), isDark ? '#3f6212' : '#bef264', 0.16);
      }

      // ดอกไม้รอบขอบวงเวียน
      if (this.scale >= 1.1) {
        const cnt = Math.max(8, Math.round(rad * 1.1));
        for (let i = 0; i < cnt; i++) {
          const ang = (i / cnt) * Math.PI * 2;
          const fr = rad * 0.82;
          const [fx, fy] = this.project(cx + Math.cos(ang) * fr, cy + Math.sin(ang) * fr, 0.18);
          ctx.fillStyle = i % 2 ? '#f9a8cf' : '#ffffff';
          ctx.beginPath(); ctx.arc(fx, fy, Math.max(1.2, this.scale * 0.25), 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  // พื้นที่เตียงรักษา (เช่น เตียงกายภาพ): เตียงเรียงเป็นแถว มีม่านกั้นระหว่างเตียง
  _buildBeds(r, items) {
    const b = bbox(r.polygon);
    const w = b.x2 - b.x1, h = b.y2 - b.y1;
    const tall = h >= w;               // แถวเตียงเรียงตามด้านยาวของห้อง
    const across = tall ? w : h, along = tall ? h : w;
    const L = 2.0, Wd = 0.95, gap = 1.8;
    const cols = across >= 11 ? [0.6, across / 2 - L / 2, across - 0.6 - L] : across >= 6 ? [0.6, across - 0.6 - L] : [across / 2 - L / 2];
    const beds = [];
    const at = (u, v) => (tall ? [b.x1 + u, b.y1 + v] : [b.x1 + v, b.y1 + u]);
    const box = (u1, u2, v1, v2) => { const p = [at(u1, v1), at(u2, v1), at(u2, v2), at(u1, v2)]; return p; };
    const push = (poly, z0, z1, color, top) => {
      const cx = poly.reduce((s, p) => s + p[0], 0) / 4, cy = poly.reduce((s, p) => s + p[1], 0) / 4;
      items.push({ type: 'prism', poly, z0, z1, color, top, cx, cy });
    };
    for (const u of cols) {
      for (let v = 1.2; v + Wd <= along - 0.8; v += gap) {
        push(box(u, u + L, v, v + Wd), 0, 0.55, '#bbdefb', '#f3f8fd');
        const headAtStart = u < across / 2;
        const pu = headAtStart ? u + 0.08 : u + L - 0.45;
        push(box(pu, pu + 0.37, v + 0.15, v + Wd - 0.15), 0.55, 0.66, '#ffffff', '#ffffff');   // หมอน
        push(box(u, u + L, v + Wd + 0.35, v + Wd + 0.4), 0, 1.25, '#e1d8f0', '#f3eefa');    // ม่านกั้น
        beds.push(at(u + L / 2, v + Wd / 2));
      }
    }
    (this.beds ||= {})[r.id] = beds;
  }

  // ระบบพิกัดของห้องแบบช่องบริการ: u = ตามแนวผนังด้านช่องบริการ, v = ลึกเข้าไปในห้อง
  _windowFrame(room) {
    const b = bbox(room.polygon);
    const side = room.desk || 'w';
    const vertical = side === 'w' || side === 'e';
    const L = vertical ? b.y2 - b.y1 : b.x2 - b.x1;
    const D = vertical ? b.x2 - b.x1 : b.y2 - b.y1;
    const at = (u, v) => ({ w: [b.x1 + v, b.y1 + u], e: [b.x2 - v, b.y1 + u], n: [b.x1 + u, b.y1 + v], s: [b.x1 + u, b.y2 - v] }[side]);
    const box = (u1, u2, v1, v2) => [at(u1, v1), at(u2, v1), at(u2, v2), at(u1, v2)];
    const margin = Math.min(1.2, L * 0.12);
    return { side, L, D, at, box, c0: margin, c1: L - margin, b };
  }

  _buildWindowRoom(r, items, addWall, onBoundary) {
    const f = this._windowFrame(r);
    const { b, side, L, D, at, box } = f;
    const poly = r.polygon;
    const isFront = (a, c) => ({
      w: Math.abs(a[0] - b.x1) < 0.05 && Math.abs(c[0] - b.x1) < 0.05,
      e: Math.abs(a[0] - b.x2) < 0.05 && Math.abs(c[0] - b.x2) < 0.05,
      n: Math.abs(a[1] - b.y1) < 0.05 && Math.abs(c[1] - b.y1) < 0.05,
      s: Math.abs(a[1] - b.y2) < 0.05 && Math.abs(c[1] - b.y2) < 0.05,
    }[side]);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], c = poly[(i + 1) % poly.length];
      if (isFront(a, c)) {
        // ผนังสองข้างช่องบริการ
        addWall(at(0, 0), at(f.c0, 0), 2.1, PAL.innerTop, 0.18, true);
        addWall(at(f.c1, 0), at(L, 0), 2.1, PAL.innerTop, 0.18, true);
      } else if (!onBoundary(a, c)) addWall(a, c, 2.1, PAL.innerTop, 0.18);
    }
    const push = (pts, z0, z1, color, top) => {
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      items.push({ type: 'prism', poly: pts, z0, z1, color, top, cx, cy });
    };
    const span = f.c1 - f.c0;
    const segs = Math.max(1, Math.ceil(span / 1.5));
    for (let i = 0; i < segs; i++) {
      const u1 = f.c0 + (span * i) / segs, u2 = f.c0 + (span * (i + 1)) / segs;
      push(box(u1, u2, -0.15, 0.4), 0, 1.05, '#ece6da', '#ffffff');           // เคาน์เตอร์
      push(box(u1, u2, -0.09, 0.09), 1.85, 2.1, PAL.wallSide, PAL.innerTop);  // คานบนช่องบริการ
    }
    // เสากรอบช่อง + เจ้าหน้าที่ + จอคอมพิวเตอร์
    const windows = Math.max(1, Math.round(span / 2.6));
    for (let i = 0; i <= windows; i++) {
      const u = f.c0 + (span * i) / windows;
      push(box(u - 0.06, u + 0.06, -0.06, 0.06), 1.05, 1.85, '#cfd8dc', '#eceff1');
    }
    for (let i = 0; i < windows; i++) {
      const u = f.c0 + (span * (i + 0.5)) / windows;
      push(box(u - 0.25, u + 0.25, 0.15, 0.3), 1.05, 1.42, '#3b4a5a', '#2b3743');
      if (this.opts.showStaff) {
        const [x, y] = at(u, 0.95);
        items.push({ type: 'staff', x, y, seed: hash(r.id + 'w' + i), cx: x, cy: y });
      }
    }
    // ของตกแต่งภายใน
    const shelf = (u1, u2, v1, v2, h) => {
      const n = Math.max(1, Math.ceil((u2 - u1) / 1.5));
      for (let i = 0; i < n; i++) {
        const a = u1 + ((u2 - u1) * i) / n, c = u1 + ((u2 - u1) * (i + 1)) / n;
        push(box(a, c, v1, v2), 0, h, '#e9e2d3', '#fbf8f2');
        // กล่องยาหลากสีบนชั้น
        const rr = rand(hash(r.id + a.toFixed(1) + v1.toFixed(1)));
        const colors = ['#e0479e', '#17b6d8', '#79d27c', '#f2b84b', '#8e7cc3'];
        for (let k = 0; k < 3; k++) {
          const s0 = a + (c - a) * (k / 3) + 0.05, s1 = a + (c - a) * ((k + 1) / 3) - 0.05;
          push(box(s0, s1, v1 + 0.05, v2 - 0.05), h, h + 0.12 + rr() * 0.1, colors[Math.floor(rr() * colors.length)], '#ffffff');
        }
      }
    };
    if (r.decor === 'pharmacy') {
      shelf(0.4, L - 0.4, D - 0.75, D - 0.3, 1.9);                     // ชั้นวางยาชิดผนังด้านหลัง
      if (D >= 5) {
        for (const v of [D * 0.45, D * 0.68]) shelf(L * 0.2, L * 0.8, v, v + 0.5, 1.5);  // ชั้นวางกลางห้อง
      }
      if (D >= 3.5) push(box(L * 0.35, L * 0.65, 1.7, 2.3), 0, 0.9, '#f7f4ee', '#ffffff'); // โต๊ะจัดยา
    } else if (r.decor === 'cashier') {
      push(box(0.4, L - 0.4, D - 0.7, D - 0.3), 0, 1.3, '#d7ccc8', '#efebe9');   // ตู้เอกสาร
      push(box(L - 1.2, L - 0.5, D - 1.5, D - 0.8), 0, 0.75, '#455a64', '#607d8b'); // ตู้เซฟ
      if (D >= 3.5) push(box(L * 0.3, L * 0.7, 1.6, 2.2), 0, 0.9, '#f7f4ee', '#ffffff');
    }
  }
  _thickLine(a, b, t) {
    const len = dist(a, b) || 1;
    const nx = (-(b[1] - a[1]) / len) * (t / 2), ny = ((b[0] - a[0]) / len) * (t / 2);
    return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
  }

  // ------------------------------------------------------------------ camera
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.dpr = dpr;
    this.w = w; this.h = h;
    if (!this._fitted) this.fit();
    this.dirty = true;
  }

  fit(padding = 30) {
    const f = this.floors?.[this.floorId];
    if (!f || !this.w) return;
    this._fitted = true;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    const pts = [];
    if (f.style === 'campus' && this.doc) {
      for (const r of this.doc.rooms || []) {
        if (r.floor_id !== f.id || !r.polygon?.length) continue;
        const z = r.kind === 'building' ? (Number(r.height) || 6) + 2 : 0;
        for (const p of r.polygon) {
          pts.push([p[0], p[1], 0]);
          if (z > 0) pts.push([p[0], p[1], z]);
        }
      }
    }
    if (pts.length) {
      for (const [x, y, z] of pts) {
        const [xr, yr] = this._rot(x, y, this.targetAngle);
        const sx = (xr - yr) * COS30, sy = (xr + yr) * SIN30 - z;
        minX = Math.min(minX, sx); maxX = Math.max(maxX, sx); minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
      }
      minX -= 40; maxX += 40; minY -= 20; maxY += 42;
    } else {
      const corners = [[-4, -4], [f.width + 4, -4], [f.width + 4, f.height + 4], [-4, f.height + 4]];
      for (const [x, y] of corners) {
        const [xr, yr] = this._rot(x, y, this.targetAngle);
        const sx = (xr - yr) * COS30, sy = (xr + yr) * SIN30;
        minX = Math.min(minX, sx); maxX = Math.max(maxX, sx); minY = Math.min(minY, sy); maxY = Math.max(maxY, sy - 3);
      }
    }
    const top = this.opts.padTop || 0, bottom = this.opts.padBottom || 0;
    const availH = this.h - top - bottom - padding * 2;
    const s = Math.min((this.w - padding * 2) / (maxX - minX), availH / (maxY - minY));
    this.scale = Math.max(0.5, s);
    const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
    this.pan = [-midX * this.scale, -midY * this.scale + (top - bottom) / 2];
    this.dirty = true;
  }

  zoomBy(f, sx = this.w / 2, sy = this.h / 2) {
    const ns = Math.max(0.5, Math.min(80, this.scale * f));
    const k = ns / this.scale;
    const cx = this.w / 2 + this.pan[0], cy = this.h / 2 + this.pan[1];
    this.pan[0] += (sx - cx) * (1 - k);
    this.pan[1] += (sy - cy) * (1 - k);
    this.scale = ns;
    this.dirty = true;
  }

  zoomSmooth(f) { this._zoomAnim = { target: Math.max(0.5, Math.min(80, this.scale * f)) }; this.dirty = true; }

  rotate(dir) { this.targetAngle += (dir * Math.PI) / 2; this.dirty = true; }

  focus(x, y, zoom) {
    if (zoom) this.scale = Math.max(this.scale, zoom);
    this._focusTarget = [x, y];
    this.dirty = true;
  }

  resetView() {
    this.targetAngle = Math.round(this.angle / (Math.PI * 2)) * Math.PI * 2;
    this._focusTarget = null;
    this.fit();
  }

  _rot(x, y, a = this.angle) {
    const dx = x - this.center[0], dy = y - this.center[1];
    const c = Math.cos(a), s = Math.sin(a);
    return [dx * c - dy * s, dx * s + dy * c];
  }

  project(x, y, z = 0) {
    const [xr, yr] = this._rot(x, y);
    return [this.w / 2 + this.pan[0] + (xr - yr) * COS30 * this.scale, this.h / 2 + this.pan[1] + ((xr + yr) * SIN30 - z * this.zMul) * this.scale];
  }

  depth(x, y) { const [xr, yr] = this._rot(x, y); return xr + yr; }

  unproject(sx, sy, z = 0) {
    const u = (sx - this.w / 2 - this.pan[0]) / (COS30 * this.scale);
    const v = (sy - this.h / 2 - this.pan[1] + z * this.zMul * this.scale) / (SIN30 * this.scale);
    const xr = (u + v) / 2, yr = (v - u) / 2;
    const c = Math.cos(-this.angle), s = Math.sin(-this.angle);
    return [xr * c - yr * s + this.center[0], xr * s + yr * c + this.center[1]];
  }

  // ------------------------------------------------------------------ input
  _bindEvents() {
    const c = this.canvas;
    c.style.touchAction = 'none';
    let downAt = null, moved = 0, pinch = null;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this._pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
      downAt = [e.offsetX, e.offsetY]; moved = 0;
      if (this._pointers.size === 2) {
        const [a, b] = [...this._pointers.values()];
        pinch = { d: dist(a, b), s: this.scale };
      }
    });
    c.addEventListener('pointermove', (e) => {
      const prev = this._pointers.get(e.pointerId);
      if (!prev) { if (e.pointerType === 'mouse') this._hover(e.offsetX, e.offsetY); return; }
      const cur = [e.offsetX, e.offsetY];
      this._pointers.set(e.pointerId, cur);
      if (this._pointers.size === 2 && pinch) {
        const [a, b] = [...this._pointers.values()];
        const target = pinch.s * (dist(a, b) / pinch.d);
        this.zoomBy(target / this.scale, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        moved += 10;
        return;
      }
      this.pan[0] += cur[0] - prev[0];
      this.pan[1] += cur[1] - prev[1];
      moved += Math.abs(cur[0] - prev[0]) + Math.abs(cur[1] - prev[1]);
      this._focusTarget = null;
      this.dirty = true;
    });
    const up = (e) => {
      this._pointers.delete(e.pointerId);
      if (this._pointers.size < 2) pinch = null;
      if (downAt && moved < 6 && this._pointers.size === 0) this._click(e.offsetX, e.offsetY);
      if (this._pointers.size === 0) downAt = null;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointerleave', () => { this.hoverRoom = null; this.hoverVn = null; c.style.cursor = ''; this.dirty = true; });
    c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoomBy(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY);
    }, { passive: false });
  }

  _findRoom(sx, sy) {
    if (!this.doc) return null;
    const rooms = this.doc.rooms.filter((r) => r.floor_id === this.floorId);
    // ตรวจสอบจากบนหลังคาลงมาพื้น (สำหรับตึกที่มีความสูง 3D)
    for (let i = rooms.length - 1; i >= 0; i--) {
      const r = rooms[i];
      if (r.kind === 'corridor' || r.decor === 'pond' || r.decor === 'roundabout') continue;
      const h = r.kind === 'building' ? (r.link_floor ? 6 : 4) : 0;
      if (h > 0) {
        const [rx, ry] = this.unproject(sx, sy, h);
        if (pointInPoly(rx, ry, r.polygon)) return r;
      }
      const [gx, gy] = this.unproject(sx, sy, 0);
      if (pointInPoly(gx, gy, r.polygon)) return r;
    }
    return null;
  }

  _hover(sx, sy) {
    let vn = null, bd = 16;
    for (const hit of this._hits || []) {
      const d = Math.hypot(hit.sx - sx, hit.sy - sy);
      if (d < bd) { bd = d; vn = hit.vn; }
    }
    let room = null;
    if (!vn && this.doc) {
      room = this._findRoom(sx, sy)?.id || null;
    }
    if (vn !== this.hoverVn || room !== this.hoverRoom) {
      this.hoverVn = vn; this.hoverRoom = room; this.dirty = true;
      this.canvas.style.cursor = vn || room ? 'pointer' : '';
      this.emit('hover', { vn, room });
    }
  }

  _click(sx, sy) {
    let best = null, bd = 18;
    for (const hit of this._hits || []) {
      const d = Math.hypot(hit.sx - sx, hit.sy - sy);
      if (d < bd) { bd = d; best = hit; }
    }
    if (best) return this.emit('person', best.vn);
    const room = this._findRoom(sx, sy);
    if (room && this.floorId === 'flr_campus' && room.link_floor && this.floors[room.link_floor]) {
      this.setFloor(room.link_floor);
    }
    this.emit('room', room ? room.id : null);
    if (room) this.emit('roomclick', room);
  }

  // ------------------------------------------------------------------ animation + render
  _frame(t) {
    const dt = Math.min(0.1, (t - this._last) / 1000);
    this._last = t;
    let animating = false;
    if (this.zMul < 1) {
      this._rise = Math.min(1, this._rise + dt / 0.9);
      this.zMul = this._rise >= 1 ? 1 : Math.max(0, easeOutBack(this._rise));
      animating = true;
    }
    if (this._zoomAnim) {
      const k = Math.min(1, dt * 9);
      const next = this.scale + (this._zoomAnim.target - this.scale) * k;
      this.zoomBy(next / this.scale);
      if (Math.abs(this._zoomAnim.target - this.scale) < 0.01) this._zoomAnim = null;
      animating = true;
    }
    // หมุนแบบนุ่มนวล
    if (Math.abs(this.targetAngle - this.angle) > 0.001) {
      this.angle += (this.targetAngle - this.angle) * Math.min(1, dt * 8);
      if (Math.abs(this.targetAngle - this.angle) < 0.002) this.angle = this.targetAngle;
      animating = true;
    }
    if (this._focusTarget) {
      const [x, y] = this._focusTarget;
      const [sx, sy] = this.project(x, y, 0);
      const dx = this.w / 2 - sx, dy = (this.h - (this.opts.padBottom || 0) + (this.opts.padTop || 0)) / 2 - sy;
      this.pan[0] += dx * Math.min(1, dt * 6);
      this.pan[1] += dy * Math.min(1, dt * 6);
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) this._focusTarget = null;
      animating = true;
    }
    // เดินตามเส้นทาง
    const speed = this.opts.walkSpeed || 3.2; // เมตร/วินาที (ภาพ)
    for (const [vn, p] of this.persons) {
      if (!p.path || p.path.length < 1) continue;
      animating = true;
      p.travel = (p.travel || 0) + speed * dt;
      let remain = p.travel;
      let placed = false;
      for (let i = 1; i < p.path.length; i++) {
        const a = p.path[i - 1], b = p.path[i];
        const cross = a[0] !== b[0];
        const len = cross ? 6 : dist([a[1], a[2]], [b[1], b[2]]);
        if (remain <= len) {
          if (cross) { p.floor = null; p.x = b[1]; p.y = b[2]; } // อยู่ในลิฟต์/บันได
          else { const k = len ? remain / len : 1; p.floor = a[0]; p.x = a[1] + (b[1] - a[1]) * k; p.y = a[2] + (b[2] - a[2]) * k; p.dir = Math.atan2(b[2] - a[2], b[1] - a[1]); }
          placed = true;
          break;
        }
        remain -= len;
      }
      if (!placed) {
        const end = p.path[p.path.length - 1];
        p.floor = end[0]; p.x = end[1]; p.y = end[2];
        p.path = null; p.travel = 0;
        if (p.leaving) { this.persons.delete(vn); }
      }
    }
    if (this.route) { this._dash = (this._dash + dt * 14) % 1000; animating = true; }
    if (this.selected || this.hoverVn || this.crowdedPulse) animating = true;
    const fl = this.floors?.[this.floorId];
    if (fl?.style === 'campus' && this.opts.traffic !== false) {
      if (!this.traffic || this.traffic.f !== fl || this.traffic.doc !== this.doc) { this.traffic = new Traffic(this.doc, fl); this.traffic.doc = this.doc; }
      this.traffic.step(dt);
    }
    if ((this._animFloors?.has(this.floorId) || fl?.style === 'campus') && t - (this._decorT || 0) > 33) { this._decorT = t; animating = true; }
    if (animating || this.dirty) this.render();
    this.dirty = false;
    requestAnimationFrame((tt) => this._frame(tt));
  }

  render() {
    const ctx = this.ctx;
    const f = this.floors?.[this.floorId];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!f) return;
    const S = this.scale;
    const now = performance.now();
    const rooms = this.doc.rooms.filter((r) => r.floor_id === f.id);

    // ชั้นพื้น (สนามหญ้า ทางเดิน พื้นห้อง เงา) — แคชไว้ วาดใหม่เฉพาะเมื่อกล้องหรือข้อมูลเปลี่ยน
    ctx.drawImage(this._floorLayer(f, rooms), 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // ไฮไลต์ห้องที่ชี้เมาส์ / ห้องที่เลือก / ห้องแออัด (กะพริบ)
    let crowded = false;
    for (const r of rooms) {
      if (r.kind === 'corridor') continue;
      const ratio = (this.counts[r.id] || 0) / Math.max(1, r.capacity || 20);
      if (r.id === this.highlightRoom || r.id === this.hoverRoom) {
        if (f.style !== 'campus') {
          const isDark = this._theme === 'dark';
          const strokeColor = isDark ? '#38bdf8' : '#0284c7';
          const shadowColor = isDark ? 'rgba(56, 189, 248, 0.65)' : 'rgba(2, 132, 199, 0.65)';
          this._polyPath(ctx, r.polygon, r.kind === 'building' ? (r.link_floor ? 6 : 4) : 0.02);
          ctx.save();
          ctx.shadowColor = shadowColor; ctx.shadowBlur = 14;
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = r.id === this.highlightRoom ? 3 : 2;
          ctx.stroke();
          ctx.restore();
        }
      } else if (ratio >= 0.8 && (r.kind === 'waiting' || r.kind === 'counter') && f.style !== 'campus') {
        crowded = true;
        const a = 0.25 + 0.25 * Math.sin(now / 420);
        this._polyPath(ctx, r.polygon, 0.02);
        ctx.strokeStyle = `rgba(217,74,58,${a})`; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }

    this.crowdedPulse = crowded;
    if (this.route) this._drawRoute(ctx, now);

    // วัตถุ 3 มิติ เรียงตามความลึก
    const showTraffic = this.opts.traffic !== false;
    const draw = [];
    for (const it of this.static[f.id] || []) {
      if (!showTraffic && it.type === 'staff') continue;
      draw.push({ d: this.depth(it.cx, it.cy) + (it.type === 'parkingSign' ? 2 : 0), it });
    }
    const hits = [];
    for (const p of this.persons.values()) {
      if (p.floor !== f.id) continue;
      draw.push({ d: this.depth(p.x, p.y) + 0.3, it: { type: 'person', p } });
    }
    if (f.style === 'campus' && showTraffic && this.traffic?.f === f) {
      for (const c of this.traffic.cars) { const q = this.traffic.pose(c); draw.push({ d: this.depth(q.x, q.y) + 0.2, it: { type: 'car', p: q, c } }); }
    }
    if (showTraffic) {
      for (const c of this.crowd) if (c.floor === f.id) draw.push({ d: this.depth(c.x, c.y) + 0.3, it: { type: 'crowd', c } });
    }
    draw.sort((a, b) => a.d - b.d);
    const campusDots = [];
    const moods = [];
    for (const { it } of draw) {
      if (it.type === 'prism') {
        const isHi = Boolean(it.roomId && (it.roomId === this.highlightRoom || it.roomId === this.hoverRoom));
        this._prism(ctx, it.poly, it.z0, it.z1, it.color, it.top, isHi, it);
      }
      else if (it.type === 'sign') this._sign(ctx, it);
      else if (it.type === 'parkingSign') this._parkingSign(ctx, it);
      else if (it.type === 'car') this._car(ctx, it.p, it.c);
      else if (it.type === 'buddha') this._buddha(ctx, it);
      else if (it.type === 'flag') this._flag(ctx, it, now);
      else if (it.type === 'tree') this._tree(ctx, it, now);
      else if (it.type === 'staff') this._figure(ctx, it.x, it.y, it.seed, { clothes: PAL.staff, now, idle: true });
      else if (it.type === 'crowd') this._figure(ctx, it.c.x, it.c.y, it.c.seed, { seated: it.c.seated, now });
      else if (it.type === 'person') {
        const p = it.p;
        const seated = !p.path && p.seat;
        const sel = this.selected === p.vn;
        p.alpha = Math.min(1, (p.alpha ?? 0) + 0.06);
        if (f.style === 'campus') { campusDots.push({ p, sel }); continue; }  // วาดทับภายหลัง ไม่ให้ตึกบัง
        this._figure(ctx, p.x, p.y, p.seed, {
          seated, selected: sel, hover: this.hoverVn === p.vn, me: p.me, now,
          walk: p.path ? p.travel || 0 : null, alpha: p.alpha * (this.selected && !sel && this.opts.dimOthers ? 0.45 : 1),
        });
        const [sx, sy] = this.project(p.x, p.y, seated ? 1.1 : 1.5);
        hits.push({ vn: p.vn, sx, sy });
        if (this.opts.showMood && p.mood && !p.leaving && MOOD_EMOJI[p.mood]) moods.push({ p, seated });
      }
    }
    // ความรู้สึกของผู้ป่วย (อีโมจิลอยเหนือหัว) วาดทับบนสุดให้เห็นชัด
    for (const { p, seated } of moods) {
      const [ex, ey] = this.project(p.x, p.y, (seated ? 1.1 : 1.5) + 1.1);
      const size = Math.max(15, Math.min(30, S * 0.95));
      const bob = Math.sin(now / 500 + p.seed) * size * 0.06;
      ctx.save();
      ctx.globalAlpha = p.alpha ?? 1;
      ctx.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
      ctx.fillText(MOOD_EMOJI[p.mood], ex, ey + bob);
      ctx.restore();
    }
    // แผนที่ภาพรวม: คนเล็กเกินจะมองเห็น → วาดเป็นจุดสีทับบนสุด (ชมพู = เลือกอยู่, เขียว = กำลังกลับบ้าน)
    for (const { p, sel } of campusDots) {
      const [sx, sy] = this.project(p.x, p.y, 0);
      const r = Math.max(4.5, S * 0.7) * (sel ? 1.4 : 1);
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 5;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, sy - r, r + 2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = sel || p.me ? PAL.route : (p.leaving ? '#2a9d5c' : '#2f6fca');
      ctx.beginPath(); ctx.arc(sx, sy - r, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      hits.push({ vn: p.vn, sx, sy: sy - r });
    }
    this._hits = hits;

    // ไฮไลต์กรอบอาคาร/ห้องที่ชี้เมาส์บนวัตถุ 3 มิติ
    if (this.highlightRoom || this.hoverRoom) {
      const targetId = this.highlightRoom || this.hoverRoom;
      const r = rooms.find((x) => x.id === targetId);
      if (r && r.kind !== 'corridor') {
        const isDark = this._theme === 'dark';
        const strokeColor = isDark ? '#f5c542' : '#9e1b32';
        const hz = r.kind === 'building' ? (r._roofH ?? (r.link_floor ? 6 : 4)) * this.zMul : 0.02;
        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(245, 197, 66, 0.55)' : 'rgba(158, 27, 50, 0.45)';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 3;
        this._polyPath(ctx, r.polygon, hz);
        ctx.stroke();
        ctx.restore();
      }
    }

    // เอฟเฟกต์บรรยากาศ 2.5D Anime บนหน้าภาพรวม (เมฆปุยฝ้าย กลีบดอกไม้ปลิว / หิ่งห้อยตอนกลางคืน)
    if (f.style === 'campus' && this.opts.enhancedCampus !== false && this._campusDecor) {
      this._drawCampusAmbientOver(ctx, now);
    }

    // ป้ายชื่อห้อง (ค่อย ๆ ปรากฏตามการซูมและแอนิเมชันอาคาร)
    const labelAlpha = (f.style === 'campus' ? 1 : Math.min(1, Math.max(0, (S - 4) / 3))) * Math.min(1, this.zMul * 1.4);
    if (this.opts.showLabels && labelAlpha > 0.02) {
      ctx.save(); ctx.globalAlpha = labelAlpha; this._labels(ctx, rooms); ctx.restore();
    }
    const sel = this.selected && this.persons.get(this.selected);
    if (sel && sel.floor === f.id) {
      const [sx, sy] = this.project(sel.x, sel.y, 2.4);
      const text = sel.data ? `${sel.data.q} · ${sel.data.label}` : '';
      this._pill(ctx, sx, sy - 10 + Math.sin(now / 400) * 2, text, { bg: PAL.route, fg: '#fff', bold: true, arrow: true });
    } else if (this.hoverVn && this.persons.get(this.hoverVn)?.floor === f.id) {
      const h = this.persons.get(this.hoverVn);
      const [sx, sy] = this.project(h.x, h.y, 2.2);
      if (h.data) this._pill(ctx, sx, sy - 6, `${h.data.q} · ${h.data.label}`, { arrow: true, dark: true });
    }
    if (this.route && this.route.dest && this.route.dest[0] === f.id) this._pin(ctx, this.route.dest[1], this.route.dest[2], now);
  }

  _drawCampusAmbientOver(ctx, now) {
    const d = this._campusDecor;
    const isDark = this._theme === 'dark';
    const t = now / 1000;
    const S = this.scale;
    const w = this.w || this.canvas.width / (this.dpr || 1);
    const h = this.h || this.canvas.height / (this.dpr || 1);

    // หิ่งห้อยเรืองแสงรอบต้นไม้ตอนกลางคืน
    if (isDark) {
      const trees = (this.static[this.floorId] || []).filter((x) => x.type === 'tree');
      ctx.save();
      for (let i = 0; i < trees.length && i < 60; i += 2) {
        const tr = trees[i];
        const fx = tr.x + Math.sin(t * 0.7 + (tr.seed || i)) * 2.5;
        const fy = tr.y + Math.cos(t * 0.9 + (tr.seed || i) * 1.3) * 2.5;
        const [px, py] = this.project(fx, fy, 1.2 + Math.sin(t * 1.2 + i) * 0.6);
        const glow = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.4 + i * 2.1));
        ctx.fillStyle = `rgba(253, 246, 160, ${(0.2 * glow).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(254, 249, 195, ${glow.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(px, py, 1.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // ก้อนเมฆลอยช้า ๆ เหนือพื้นที่ (จางหายอัตโนมัติเมื่อซูมเข้าใกล้ตึก)
    const fade = Math.max(0, Math.min(1, (4.2 - S) / 1.8));
    if (fade > 0.02 && d.clouds) {
      ctx.save();
      ctx.globalAlpha = (isDark ? 0.25 : 0.58) * fade;
      for (const cl of d.clouds) {
        const cx = (cl.x + t * cl.speed) % (d.w + 60) - 30;
        const cy = (cl.y + t * cl.speed * 0.35) % (d.h + 60) - 30;
        const cp = this.project(cx, cy, 24);
        const R = cl.size * S * 0.52;
        const puffs = [];
        for (let k = 0; k < cl.puffs; k++) {
          const u = k / (cl.puffs - 1) - 0.5;
          puffs.push([cp[0] + u * R * 2.5, cp[1] - Math.cos(u * Math.PI) * R * 0.45, R * (0.55 + 0.4 * Math.cos(u * Math.PI))]);
        }
        ctx.beginPath();
        puffs.forEach((q) => { ctx.moveTo(q[0] + q[2], q[1] + q[2] * 0.24); ctx.arc(q[0], q[1] + q[2] * 0.24, q[2], 0, Math.PI * 2); });
        ctx.fillStyle = isDark ? '#3b3466' : '#dcd3f7';
        ctx.fill();
        ctx.beginPath();
        puffs.forEach((q) => { ctx.moveTo(q[0] + q[2] * 0.92, q[1]); ctx.arc(q[0], q[1], q[2] * 0.92, 0, Math.PI * 2); });
        ctx.fillStyle = isDark ? '#4c4580' : '#ffffff';
        ctx.fill();
      }
      ctx.restore();
    }

    // กลีบดอกไม้สีชมพูพาสเทลปลิวตามลมในเวลากลางวัน
    if (!isDark && this.opts.traffic !== false) {
      const petals = (this._petals ||= []);
      const want = Math.min(22, Math.max(8, Math.round(w / 60)));
      while (petals.length < want) {
        petals.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: 15 + Math.random() * 18, vy: 14 + Math.random() * 16,
          seed: Math.random() * 6, size: 2.0 + Math.random() * 1.6,
          color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
        });
      }
      ctx.save();
      for (const pt of petals) {
        const px = (pt.x + t * pt.vx + Math.sin(t * 1.7 + pt.seed) * 14) % (w + 24) - 12;
        const py = (pt.y + t * pt.vy) % (h + 24) - 12;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 1.8 + pt.seed);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t * 2.8 + pt.seed)));
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.ellipse(0, 0, pt.size, pt.size * 0.62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------ ชั้นพื้น (แคช)
  _floorLayer(f, rooms) {
    const key = [f.id, this.angle.toFixed(4), this.scale.toFixed(3), this.pan[0].toFixed(1), this.pan[1].toFixed(1),
      this.canvas.width, this.canvas.height, this.zMul.toFixed(3), this._countsVer, this.showPlan,
      this._theme, this.opts.enhancedCampus, this.opts.traffic !== false, this.images[f.plan_image]?.complete].join('|');
    if (this._layerKey === key && this._layer) return this._layer;
    this._layerKey = key;
    const c = (this._layer ||= document.createElement('canvas'));
    if (c.width !== this.canvas.width || c.height !== this.canvas.height) { c.width = this.canvas.width; c.height = this.canvas.height; }
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const W = f.width, H = f.height;
    const campusImg = f.style === 'campus' && this.images[f.plan_image];
    if (f.style === 'campus') {
      const isDark = this._theme === 'dark';
      const anime = this.opts.enhancedCampus !== false;
      // แผ่นเกาะพื้นหญ้า 3 มิติพร้อมขอบดินเหมือนโมเดลจำลอง (2.5D Anime Island Slab)
      const slabPoly = [[0, 0], [W, 0], [W, H], [0, H]];
      this._prism(
        ctx, slabPoly, -4.2, 0,
        isDark ? '#3b2e4a' : (anime ? '#c0916a' : '#8fb08a'),
        isDark ? '#1c2b3a' : (anime ? '#c3e8ad' : '#cfe3cf'),
        false, { isIsland: true }
      );
      if (campusImg?.complete && campusImg.naturalWidth) {
        const IH = Math.min(H, (W * campusImg.height) / campusImg.width);   // ภาพผังคงสัดส่วน วางชิดบน
        const o = this.project(0, 0), ex = this.project(W, 0), ey = this.project(0, IH);
        ctx.save();
        ctx.setTransform(this.dpr * (ex[0] - o[0]) / campusImg.width, this.dpr * (ex[1] - o[1]) / campusImg.width,
          this.dpr * (ey[0] - o[0]) / campusImg.height, this.dpr * (ey[1] - o[1]) / campusImg.height, this.dpr * o[0], this.dpr * o[1]);
        ctx.drawImage(campusImg, 0, 0);
        ctx.restore();
        // ทำภาพให้อ่อนลงเล็กน้อย ตึก 3 มิติจะเด่นขึ้น
        this._polyPath(ctx, [[0, 0], [W, 0], [W, IH], [0, IH]], 0);
        ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
      }
      this._drawCampusGround(ctx, f);
      this._drawCampusRoads(ctx, f);
      this._drawCampusPondAndRoundabout(ctx, f);
      ctx.beginPath();
      for (const s of this.shadows?.[f.id] || []) {
        const dx = s.h * 0.45 * this.zMul, dy = s.h * 0.3 * this.zMul;
        const pts = [];
        for (const q of s.poly) { pts.push([q[0], q[1]]); pts.push([q[0] + dx, q[1] + dy]); }
        convexHull(pts).forEach((q, i) => { const [sx, sy] = this.project(q[0], q[1], 0); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
        ctx.closePath();
      }
      ctx.fillStyle = this._theme === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(59, 42, 102, 0.16)';
      ctx.fill('nonzero');
      return c;
    }

    // สนามหญ้า + ทางเท้ารอบอาคาร
    const M = 18;
    const lawn = [[-M, -M], [W + M, -M], [W + M, H + M], [-M, H + M]];
    const top = this.project(W / 2, -M), bottom = this.project(W / 2, H + M);
    const g = ctx.createLinearGradient(0, Math.min(top[1], bottom[1]), 0, Math.max(top[1], bottom[1]) + 1);
    g.addColorStop(0, PAL.lawn0); g.addColorStop(1, PAL.lawn1);
    this._polyPath(ctx, lawn, 0); ctx.fillStyle = g; ctx.fill();
    // ลายหญ้าจาง ๆ
    ctx.fillStyle = this._theme === 'dark' ? 'rgba(56,189,248,0.05)' : 'rgba(80,150,100,0.08)';
    const rr = rand(hash(f.id + 'grass'));
    ctx.beginPath();
    for (let i = 0; i < 260; i++) {
      const gx = -M + rr() * (W + 2 * M), gy = -M + rr() * (H + 2 * M);
      if (gx > -3 && gx < W + 3 && gy > -3 && gy < H + 3) continue;
      const [sx, sy] = this.project(gx, gy, 0);
      ctx.moveTo(sx + 2.2, sy); ctx.ellipse(sx, sy, 2.2, 1.1, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    this._polyPath(ctx, [[-2.6, -2.6], [W + 2.6, -2.6], [W + 2.6, H + 2.6], [-2.6, H + 2.6]], 0);
    ctx.fillStyle = PAL.walkway; ctx.fill();
    ctx.strokeStyle = this._theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(120,140,135,0.18)'; ctx.lineWidth = 1; ctx.stroke();
    // ทางเดินจากประตูทางเข้า-ออก
    for (const n of this.doc.nodes) {
      if (n.floor_id !== f.id || (n.kind !== 'entrance' && n.kind !== 'exit')) continue;
      const dl = n.x, dr = W - n.x, dt = n.y, db = H - n.y;
      const mn = Math.min(dl, dr, dt, db);
      const L = M - 1, hw = 1.7;
      let poly;
      if (mn === dl) poly = [[n.x, n.y - hw], [n.x - L, n.y - hw], [n.x - L, n.y + hw], [n.x, n.y + hw]];
      else if (mn === dr) poly = [[n.x, n.y - hw], [n.x + L, n.y - hw], [n.x + L, n.y + hw], [n.x, n.y + hw]];
      else if (mn === dt) poly = [[n.x - hw, n.y], [n.x - hw, n.y - L], [n.x + hw, n.y - L], [n.x + hw, n.y]];
      else poly = [[n.x - hw, n.y], [n.x - hw, n.y + L], [n.x + hw, n.y + L], [n.x + hw, n.y]];
      this._polyPath(ctx, poly, 0); ctx.fillStyle = PAL.walkway; ctx.fill();
      ctx.strokeStyle = PAL.wallBorder; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    }

    // ฐานอาคาร
    this._prism(ctx, [[0, 0], [W, 0], [W, H], [0, H]], -0.6, 0, PAL.slabSide, PAL.slabTop);
    // ลายกระเบื้องพื้น
    ctx.beginPath();
    for (let x = 2; x < W; x += 2) { const a = this.project(x, 0), b = this.project(x, H); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    for (let y = 2; y < H; y += 2) { const a = this.project(0, y), b = this.project(W, y); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.strokeStyle = PAL.tileGrid; ctx.lineWidth = 1; ctx.stroke();

    // พื้นห้อง (ไล่เฉดอ่อน ๆ ให้มีมิติ)
    const order = { corridor: 0, waiting: 1, other: 1, counter: 2, service: 3, window: 3 };
    for (const r of [...rooms].sort((a, b) => (order[a.kind] ?? 1) - (order[b.kind] ?? 1))) {
      const ratio = (this.counts[r.id] || 0) / Math.max(1, r.capacity || 20);
      let fill = r.color || (r.kind === 'corridor' ? PAL.corridor : (r.kind === 'service' || r.kind === 'window') ? PAL.service : r.kind === 'counter' ? PAL.counter : PAL.waitLow);
      if (!r.color && (r.kind === 'waiting' || r.kind === 'counter') && this.opts.density !== false) fill = densityColor(ratio);
      this._polyPath(ctx, r.polygon, 0);
      if (r.kind === 'corridor') { ctx.fillStyle = fill; ctx.fill(); continue; }
      const b0 = bbox(r.polygon);
      const p0 = this.project(b0.x1, b0.y1), p1 = this.project(b0.x2, b0.y2);
      const gr = ctx.createLinearGradient(p0[0], p0[1], p1[0] + 0.1, p1[1] + 0.1);
      gr.addColorStop(0, shade(fill, 1.05)); gr.addColorStop(1, shade(fill, 0.97));
      ctx.fillStyle = gr; ctx.fill();
      ctx.strokeStyle = 'rgba(31,158,143,0.22)'; ctx.lineWidth = 1; ctx.stroke();
    }

    if (this.showPlan && f.plan_image && this.images[f.plan_image]?.complete) {
      const img = this.images[f.plan_image];
      const o = this.project(0, 0), ex = this.project(W, 0), ey = this.project(0, H);
      ctx.save();
      ctx.globalAlpha = f.plan_opacity ?? 0.5;
      ctx.setTransform(this.dpr * (ex[0] - o[0]) / img.width, this.dpr * (ex[1] - o[1]) / img.width,
        this.dpr * (ey[0] - o[0]) / img.height, this.dpr * (ey[1] - o[1]) / img.height, this.dpr * o[0], this.dpr * o[1]);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }

    // เงาผนังและเฟอร์นิเจอร์ (แสงจากทิศตะวันตกเฉียงเหนือ) — วาดรวมเป็นเส้นทางเดียว เงาไม่ซ้อนเข้ม
    const k = this.zMul;
    ctx.beginPath();
    for (const s of this.shadows?.[f.id] || []) {
      const dx = s.h * 0.45 * k, dy = s.h * 0.3 * k;
      // เงา = รูปทรงที่ครอบฐานกับตำแหน่งที่เลื่อนไป (convex hull แบบง่ายของสี่เหลี่ยม 2 ชิ้น)
      const pts = [];
      for (const q of s.poly) { pts.push([q[0], q[1]]); pts.push([q[0] + dx, q[1] + dy]); }
      const hull = convexHull(pts);
      hull.forEach((q, i) => { const [sx, sy] = this.project(q[0], q[1], 0); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
      ctx.closePath();
    }
    ctx.fillStyle = 'rgba(30,60,60,0.075)';
    ctx.fill('nonzero');
    return c;
  }

  _polyPath(ctx, poly, z) {
    ctx.beginPath();
    poly.forEach((p, i) => { const [sx, sy] = this.project(p[0], p[1], z); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
    ctx.closePath();
  }

  _labels(ctx, rooms) {
    const placed = [];
    const isCampus = this.floors?.[this.floorId]?.style === 'campus';
    const anime = this.opts.enhancedCampus !== false;
    for (const r of rooms) {
      const isHi = this.highlightRoom === r.id || this.hoverRoom === r.id;
      if (r.kind === 'corridor' || r.decor === 'sign' || r.decor === 'pond' || r.decor === 'roundabout') continue;
      if (isCampus && !isHi && (r.decor === 'quiet' || r.decor === 'parking' || r.decor === 'field' || r.decor === 'flag' || r.decor === 'buddha')) continue;
      const n = this.counts[r.id] || 0;
      const [cx, cy] = centroid(r.polygon);
      const roofZ = r.kind === 'building' ? (r._roofH || 6) * this.zMul : 2.6;
      const lz = r.decor === 'flag' ? 12.5 : r.decor === 'buddha' ? 5.2 : r.kind === 'building' ? roofZ + 1.1 : 2.6;
      const [sx, sy] = this.project(cx, cy, lz);
      const name = r.short_name || r.name;
      const showCount = this.opts.labelMode !== 'names' && (r.kind === 'waiting' || r.kind === 'counter' || (r.kind === 'building' && r.link_floor && n > 0));
      const ratio = n / Math.max(1, r.capacity || 20);
      const w = this._pillWidth(ctx, name + (showCount ? ` ${n} คน` : '')) + (showCount ? 12 : 0);
      const hit = (y) => placed.some((p) => Math.abs(p[0] - sx) < (p[2] + w) / 2 + 2 && Math.abs(p[1] - y) < 26);
      const dy = [0, -28, 28, -56, 56, -84].find((d) => !hit(sy + d));
      if (dy === undefined && !isHi) continue;
      const ly = sy + (dy ?? 0);
      placed.push([sx, ly, w]);
      if (isCampus && r.kind === 'building') {
        const [, roofY] = this.project(cx, cy, roofZ);
        ctx.strokeStyle = isHi ? (this._theme === 'dark' ? '#f5c542' : '#9e1b32') : (this._theme === 'dark' ? 'rgba(229, 184, 75, 0.5)' : 'rgba(201, 151, 0, 0.55)');
        ctx.lineWidth = isHi ? 1.6 : 1.1;
        ctx.beginPath(); ctx.moveTo(sx, ly); ctx.lineTo(sx, roofY); ctx.stroke();
      } else if (dy) {
        ctx.strokeStyle = 'rgba(31,45,51,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx, dy < 0 ? ly : ly - 25); ctx.lineTo(sx, sy - 6); ctx.stroke();
        ctx.fillStyle = 'rgba(31,45,51,0.4)';
        ctx.beginPath(); ctx.arc(sx, sy - 4, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      this._pill(ctx, sx, ly, name, {
        count: showCount ? `${n} คน` : null, countColor: densityText(ratio), dot: showCount ? densityText(ratio) : null,
        highlight: isHi, animeCampus: isCampus && anime,
      });
    }
  }

  _pillWidth(ctx, text) {
    const fs = 12 * (this.opts.labelScale || 1);
    ctx.font = `600 ${fs}px ${FONT}`;
    return ctx.measureText(text).width + 22 * (this.opts.labelScale || 1);
  }

  _pill(ctx, x, y, text, o = {}) {
    if (!text) return;
    const ls = this.opts.labelScale || 1;
    const fs = (o.animeCampus ? 11.5 : 12) * ls;
    ctx.font = `${(o.bold || o.animeCampus) ? 700 : 600} ${fs}px ${FONT}`;
    const tw = ctx.measureText(text).width;
    let cw = 0;
    if (o.count) { ctx.font = `700 ${fs}px ${FONT}`; cw = ctx.measureText(o.count).width + 8; }
    const dotW = o.dot ? 12 : 0;
    const w = tw + cw + dotW + (o.animeCampus ? 18 : 20) * ls, h = (o.animeCampus ? 23 : 25) * ls;
    const x0 = x - w / 2, y0 = y - h;
    const isDark = this._theme === 'dark';
    const rad = o.animeCampus ? 8.5 : 12.5;
    ctx.save();
    ctx.shadowColor = o.bg ? 'rgba(158,27,50,0.35)' : o.highlight ? 'rgba(158,27,50,0.42)' : 'rgba(60,20,28,0.14)';
    ctx.shadowBlur = (o.bg || o.highlight) ? 12 : 8;
    ctx.shadowOffsetY = 2;
    if (o.bg) {
      const g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
      g.addColorStop(0, shade(o.bg, 1.12)); g.addColorStop(1, shade(o.bg, 0.88));
      ctx.fillStyle = g;
    } else if (o.animeCampus) {
      ctx.fillStyle = o.highlight ? '#9e1b32' : (isDark ? 'rgba(28, 16, 21, 0.94)' : 'rgba(255, 253, 249, 0.96)');
    } else if (o.highlight) {
      ctx.fillStyle = isDark ? '#0b1120' : '#ffffff';
    } else ctx.fillStyle = o.dark ? 'rgba(31,45,51,0.92)' : PAL.pillBg;
    this._roundRect(ctx, x0, y0, w, h, rad);
    ctx.fill();
    ctx.restore();
    if (o.animeCampus) {
      ctx.strokeStyle = o.highlight ? '#f5c542' : (isDark ? 'rgba(229, 184, 75, 0.48)' : 'rgba(201, 151, 0, 0.55)');
      ctx.lineWidth = 1.1;
      this._roundRect(ctx, x0, y0, w, h, rad);
      ctx.stroke();
    } else if (o.highlight && !o.bg) {
      ctx.strokeStyle = isDark ? '#38bdf8' : '#0284c7';
      ctx.lineWidth = 2;
      this._roundRect(ctx, x0, y0, w, h, rad);
      ctx.stroke();
    }
    if (o.arrow) {
      ctx.fillStyle = o.bg ? shade(o.bg, 0.92) : o.dark ? 'rgba(31,45,51,0.92)' : o.highlight ? (isDark ? '#0b1120' : '#ffffff') : (isDark ? '#1e293b' : '#fff');
      ctx.beginPath(); ctx.moveTo(x - 6, y - 0.5); ctx.lineTo(x + 6, y - 0.5); ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fill();
    }
    let tx = x0 + (o.animeCampus ? 9 : 10);
    if (o.dot) {
      ctx.fillStyle = o.dot;
      ctx.beginPath(); ctx.arc(tx + 3.5, y0 + h / 2, 3.5, 0, Math.PI * 2); ctx.fill();
      tx += dotW;
    }
    if (o.animeCampus) {
      ctx.fillStyle = o.highlight ? '#ffffff' : (isDark ? '#fde8c8' : '#7a1226');
    } else if (o.highlight) {
      ctx.fillStyle = isDark ? '#ffffff' : '#000000';
    } else {
      ctx.fillStyle = o.fg || (o.dark ? '#fff' : PAL.pillFg);
    }
    ctx.textBaseline = 'middle';
    ctx.font = `${(o.bold || o.highlight || o.animeCampus) ? 700 : 600} ${fs}px ${FONT}`;
    ctx.fillText(text, tx, y0 + h / 2 + 0.5);
    if (o.count) {
      ctx.font = `700 ${fs}px ${FONT}`;
      ctx.fillStyle = o.countColor;
      ctx.fillText(o.count, tx + tw + 8, y0 + h / 2 + 0.5);
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  _poly(ctx, poly, z, fill) {
    this._polyPath(ctx, poly, z);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  _car(ctx, p, c) {
    const L = c.big ? 3.6 : 2.1, W = c.big ? 1.2 : 0.9;
    const box = (l1, l2, w) => [[l1, -w], [l2, -w], [l2, w], [l1, w]].map(([u, v]) => [p.x + p.dx * u - p.dy * v, p.y + p.dy * u + p.dx * v]);
    if (c.big) {                                         // รถตู้/รถบัส: กล่องสูงสีเดียว
      this._prism(ctx, box(-L, L, W), 0, 2.2, c.color, '#f4f6f7');
      return;
    }
    this._prism(ctx, box(-L, L, W), 0.15, 0.75, c.color, c.color);
    this._prism(ctx, box(-1.0, 0.9, W * 0.85), 0.75, 1.3, '#5d7480', c.color);
  }

  // องค์พระประทับนั่ง (ปางสมาธิ) สีทอง มีรัศมีเรือง ๆ
  _buddha(ctx, it) {
    const S = this.scale, k = this.zMul;
    const [bx, by] = this.project(it.x, it.y, it.z * k);
    const u = S * 1.3;                                    // ขนาดองค์พระ ≈ 2u (≈ 2.6 ม.)
    const gold = (y0, y1) => {
      const g = ctx.createLinearGradient(bx - u, y0, bx + u, y1);
      g.addColorStop(0, '#fff1b0'); g.addColorStop(0.45, '#f2c230'); g.addColorStop(1, '#b8860b');
      return g;
    };
    ctx.save();
    const glow = ctx.createRadialGradient(bx, by - 2.2 * u * k, 0, bx, by - 2.2 * u * k, 2.6 * u);
    glow.addColorStop(0, 'rgba(255,214,90,0.55)'); glow.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(bx, by - 2.2 * u * k, 2.6 * u, 0, Math.PI * 2); ctx.fill();
    // ฐานบัว
    ctx.fillStyle = '#d9a521';
    ctx.beginPath(); ctx.ellipse(bx, by - 0.15 * u, 1.25 * u, 0.42 * u, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.ellipse(bx + i * 0.36 * u, by - 0.3 * u, 0.2 * u, 0.32 * u, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#f3c94e' : '#e0ae2c'; ctx.fill();
    }
    // ตัก + องค์ + ศีรษะ + พระเกตุมาลา
    const lapY = by - 0.65 * u * k, bodyY = by - 1.45 * u * k, headY = by - 2.45 * u * k;
    ctx.fillStyle = gold(lapY - u, lapY + u);
    ctx.beginPath(); ctx.ellipse(bx, lapY, 1.05 * u, 0.42 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - 0.7 * u, lapY - 0.1 * u);
    ctx.quadraticCurveTo(bx - 0.78 * u, bodyY - 0.55 * u * k, bx - 0.32 * u, headY + 0.35 * u * k);
    ctx.lineTo(bx + 0.32 * u, headY + 0.35 * u * k);
    ctx.quadraticCurveTo(bx + 0.78 * u, bodyY - 0.55 * u * k, bx + 0.7 * u, lapY - 0.1 * u);
    ctx.closePath(); ctx.fillStyle = gold(bodyY - u, bodyY + u); ctx.fill();
    ctx.strokeStyle = 'rgba(150,100,10,0.45)'; ctx.lineWidth = Math.max(0.6, 0.04 * u);
    ctx.beginPath(); ctx.moveTo(bx - 0.25 * u, headY + 0.5 * u * k); ctx.quadraticCurveTo(bx + 0.1 * u, bodyY, bx + 0.5 * u, lapY - 0.2 * u); ctx.stroke();  // จีวรเฉียง
    ctx.beginPath(); ctx.arc(bx, headY, 0.36 * u, 0, Math.PI * 2); ctx.fillStyle = gold(headY - u, headY + u); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bx, headY - 0.33 * u, 0.2 * u, 0.14 * u, 0, 0, Math.PI * 2); ctx.fillStyle = '#e0ae2c'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - 0.08 * u, headY - 0.42 * u); ctx.quadraticCurveTo(bx, headY - 0.95 * u, bx + 0.08 * u, headY - 0.42 * u);
    ctx.fillStyle = '#f7d35c'; ctx.fill();                // พระรัศมีเปลว
    ctx.restore();
  }

  // เสาธง + ธงชาติไทย (แดง ขาว น้ำเงิน ขาว แดง) โบกตามลม
  _flag(ctx, it, now) {
    const k = this.zMul, top = 11 * k, H = 1.8, L = 2.7;
    const base = this.project(it.x, it.y, it.z), tip = this.project(it.x, it.y, top + 0.35);
    const S = this.scale;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8e999e'; ctx.lineWidth = Math.max(1.6, 0.16 * S);
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(0.6, 0.05 * S);
    ctx.beginPath(); ctx.moveTo(base[0] - 0.03 * S, base[1]); ctx.lineTo(tip[0] - 0.03 * S, tip[1]); ctx.stroke();
    ctx.fillStyle = '#e8b93a'; ctx.beginPath(); ctx.arc(tip[0], tip[1], Math.max(1.8, 0.2 * S), 0, Math.PI * 2); ctx.fill();
    // ผืนธง: แบ่งตามความยาวเป็นช่วง ๆ ให้เป็นคลื่น
    const N = 14, t = now / 380;
    const at = (uu, zz) => {
      const wave = Math.sin(t - uu * 4.2) * 0.28 * uu;
      return this.project(it.x + uu * L, it.y + wave, zz - Math.abs(wave) * 0.15);
    };
    const bands = [[0, 1, '#d62839'], [1, 2, '#ffffff'], [2, 4, '#2a3f8f'], [4, 5, '#ffffff'], [5, 6, '#d62839']];
    for (const [a, b, col] of bands) {
      const z0 = top - (H * a) / 6, z1 = top - (H * b) / 6;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const p = at(i / N, z0); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      for (let i = N; i >= 0; i--) { const p = at(i / N, z1); ctx.lineTo(p[0], p[1]); }
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    }
    // แสงเงาตามคลื่นผ้า
    for (let i = 0; i < N; i++) {
      const sh = Math.cos(t - (i / N) * 4.2) * 0.12;
      const p1 = at(i / N, top), p2 = at((i + 1) / N, top), p3 = at((i + 1) / N, top - H), p4 = at(i / N, top - H);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.closePath();
      ctx.fillStyle = sh > 0 ? `rgba(255,255,255,${sh})` : `rgba(0,0,0,${-sh})`; ctx.fill();
    }
    ctx.restore();
  }

  _parkingSign(ctx, it) {
    if (this.scale < 1.1) return;
    const z = 3.0 * this.zMul;
    const foot = this.project(it.x, it.y, 0), top = this.project(it.x, it.y, z);
    ctx.save();
    ctx.strokeStyle = '#e5e1ef'; ctx.lineWidth = Math.max(1.2, this.scale * 0.22);
    ctx.beginPath(); ctx.moveTo(foot[0], foot[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
    const sz = Math.max(10, Math.min(24, this.scale * 2.2));
    this._roundRect(ctx, top[0] - sz / 2, top[1] - sz, sz, sz, sz * 0.22);
    ctx.fillStyle = '#5b6fd8'; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = `800 ${Math.round(sz * 0.7)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('P', top[0], top[1] - sz / 2 + 0.5);
    ctx.restore();
  }

  // ป้ายศูนย์การแพทย์ มหาวิทยาลัยแม่ฟ้าหลวง (แท่นสีเขียวมรกต + ตัวอักษรนูนสีขาว + พุ่มไม้ดอกด้านหน้า)
  _sign(ctx, it) {
    const { horiz, mid, t, L, z0, z1 } = it;
    const pt = (u, v) => (horiz ? [u, v] : [v, u]);
    const isDark = this._theme === 'dark';
    const poly = [pt(L[0], mid - t), pt(L[1], mid - t), pt(L[1], mid + t), pt(L[0], mid + t)];
    this._prism(ctx, poly, z0, z1, '#0d6844', '#178559', false, { isBuilding: true });
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    const flowerColors = ['#ffffff', '#fef08a', '#e2f7c5'];
    for (const side of [-1, 1]) {
      const n = horiz ? [0, side] : [side, 0];
      if (n[0] * c - n[1] * s + (n[0] * s + n[1] * c) <= 0.0001) continue;
      const v = mid + side * t * 1.02;
      let a = this.project(...pt(L[0], v), z1), b = this.project(...pt(L[1], v), z1), d = this.project(...pt(L[0], v), z0);
      if (b[0] < a[0]) { a = this.project(...pt(L[1], v), z1); b = this.project(...pt(L[0], v), z1); d = this.project(...pt(L[1], v), z0); }
      if (Math.abs(b[0] - a[0]) >= 16) {
        const W = 280, H = 82;
        ctx.save();
        ctx.transform((b[0] - a[0]) / W, (b[1] - a[1]) / W, (d[0] - a[0]) / H, (d[1] - a[1]) / H, a[0], a[1]);
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#0c6341'); bg.addColorStop(0.5, '#127850'); bg.addColorStop(1, '#0b5b3b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        if (isDark) {
          const up = ctx.createLinearGradient(0, H, 0, 0);
          up.addColorStop(0, 'rgba(254, 240, 138, 0.24)'); up.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = up;
          ctx.fillRect(0, 0, W, H);
        }
        // ตราสัญลักษณ์ มฟล. ทรงยอดแหลมสีขาวด้านซ้าย
        const cx = 30;
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'; ctx.shadowBlur = 2; ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 1.5;
        ctx.fillStyle = '#f4f7f5';
        ctx.strokeStyle = 'rgba(200, 210, 205, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, 14);
        ctx.bezierCurveTo(cx + 9, 30, cx + 15, 42, cx + 13, 55);
        ctx.quadraticCurveTo(cx + 10, 66, cx, 66);
        ctx.quadraticCurveTo(cx - 10, 66, cx - 13, 55);
        ctx.bezierCurveTo(cx - 15, 42, cx - 9, 30, cx, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        // ลวดลายภายในตรา มฟล. (สีแดง-ทอง)
        ctx.strokeStyle = '#9e1b32'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, 50, 6.2, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#c99700';
        ctx.beginPath(); ctx.arc(cx, 50, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c99700'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(cx, 25); ctx.lineTo(cx, 41); ctx.stroke();
        // ข้อความตัวนูนสีขาว/เงิน 3 บรรทัด
        const tx = 160, mw = 210;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'; ctx.shadowBlur = 2; ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 1.5;
        ctx.fillStyle = '#f4f7f5';
        ctx.font = `800 27px "IBM Plex Sans Thai", "Noto Sans Thai", sans-serif`;
        ctx.fillText('ศูนย์การแพทย์', tx, 26, mw);
        ctx.fillStyle = '#e9efeb';
        ctx.font = `700 13.5px "IBM Plex Sans Thai", "Noto Sans Thai", sans-serif`;
        ctx.fillText('มหาวิทยาลัยแม่ฟ้าหลวง', tx, 50, mw);
        ctx.fillStyle = '#eef3f0';
        ctx.font = '800 13px sans-serif';
        ctx.fillText('MFU MEDICAL CENTER', tx, 66, mw);
        ctx.restore();
      }
      // พุ่มไม้ตัดแต่งสีเขียว + ดอกไม้ขาว-เหลืองอ่อนหน้าป้าย
      const bedV = mid + side * (t + 0.85);
      const bedPoly = [pt(L[0], bedV - 0.55), pt(L[1], bedV - 0.55), pt(L[1], bedV + 0.55), pt(L[0], bedV + 0.55)];
      this._prism(ctx, bedPoly, 0, 0.55, '#2f6e31', '#4d9444');
      if (this.scale >= 1.5) {
        for (let k = 0; k < 14; k++) {
          const u = L[0] + ((k + 0.5) / 14) * (L[1] - L[0]);
          const dv = ((k % 3) - 1) * 0.22;
          const [fx, fy] = this.project(...pt(u, bedV + dv), 0.58);
          ctx.fillStyle = flowerColors[k % flowerColors.length];
          ctx.beginPath(); ctx.arc(fx, fy, Math.max(0.9, this.scale * 0.18), 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  _prism(ctx, poly, z0, z1, side, top, highlight = false, opts = {}) {
    const isDark = this._theme === 'dark';
    const anime = this.opts.enhancedCampus !== false;
    const highlightColor = isDark ? '#f5c542' : '#9e1b32';
    const ccw = signedArea(poly) > 0;
    const n = poly.length;
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    const levels = opts.levels || 1;
    const isBuilding = opts.isBuilding && anime;

    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      let nx = b[1] - a[1], ny = -(b[0] - a[0]);
      if (!ccw) { nx = -nx; ny = -ny; }
      const rx = nx * c - ny * s, ry = nx * s + ny * c;
      if (rx + ry <= 0.0001) continue;
      const len = Math.hypot(rx, ry) || 1;
      const lightNorm = (ry - rx) / len;
      const light = 0.8 + 0.16 * (rx / len);
      const p1 = this.project(a[0], a[1], z0), p2 = this.project(b[0], b[1], z0), p3 = this.project(b[0], b[1], z1), p4 = this.project(a[0], a[1], z1);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.closePath();
      ctx.fillStyle = (isBuilding || opts.isIsland) && anime ? toonShade(side, -lightNorm, isDark) : shade(side, light);
      ctx.fill();

      if (opts.isIsland) {
        ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
      } else if (isBuilding) {
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.35)' : INK;
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // เส้นแบ่งชั้นอาคาร
        if (levels > 1) {
          for (let lv = 1; lv < levels; lv++) {
            const zl = z0 + (z1 - z0) * (lv / levels);
            const q1 = this.project(a[0], a[1], zl), q2 = this.project(b[0], b[1], zl);
            ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]);
            ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.3)' : 'rgba(255, 255, 255, 0.75)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }

        // หน้าต่างกระจก (กลางวันมีแสงสะท้อนเฉียง · กลางคืนเปิดไฟสีเหลืองอบอุ่นเป็นบางห้อง)
        if (z1 - z0 >= 2.6 && this.scale >= 1.5) {
          const wallLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const cols = Math.max(1, Math.floor(wallLen / 3.3));
          for (let lv = 0; lv < levels; lv++) {
            const wz0 = z0 + (z1 - z0) * (lv + 0.28) / levels;
            const wz1 = z0 + (z1 - z0) * (lv + 0.72) / levels;
            for (let k = 0; k < cols; k++) {
              const u0 = (k + 0.26) / cols, u1 = (k + 0.74) / cols;
              const q0 = [a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0];
              const q1 = [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1];
              const wp1 = this.project(q0[0], q0[1], wz0), wp2 = this.project(q1[0], q1[1], wz0);
              const wp3 = this.project(q1[0], q1[1], wz1), wp4 = this.project(q0[0], q0[1], wz1);
              ctx.beginPath();
              ctx.moveTo(wp1[0], wp1[1]); ctx.lineTo(wp2[0], wp2[1]); ctx.lineTo(wp3[0], wp3[1]); ctx.lineTo(wp4[0], wp4[1]);
              ctx.closePath();
              if (isDark) {
                const litWin = (hash(`${opts.roomId || 'b'}:${i}:${lv}:${k}`) % 100) < 34;
                ctx.fillStyle = litWin ? '#fde68a' : 'rgba(30, 41, 59, 0.88)';
              } else {
                ctx.fillStyle = rx > 0 ? '#e3edff' : '#c4c9f0';
              }
              ctx.fill();
              ctx.strokeStyle = isDark ? 'rgba(15,23,42,0.5)' : INK;
              ctx.lineWidth = 0.65;
              ctx.stroke();
              if (!isDark && this.scale >= 2.8) {
                ctx.beginPath();
                ctx.moveTo(wp1[0] + (wp4[0] - wp1[0]) * 0.25 + (wp2[0] - wp1[0]) * 0.2, wp1[1] + (wp4[1] - wp1[1]) * 0.25 + (wp2[1] - wp1[1]) * 0.2);
                ctx.lineTo(wp1[0] + (wp4[0] - wp1[0]) * 0.75 + (wp2[0] - wp1[0]) * 0.45, wp1[1] + (wp4[1] - wp1[1]) * 0.75 + (wp2[1] - wp1[1]) * 0.45);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                ctx.lineWidth = 1.1;
                ctx.stroke();
              }
            }
          }
        }
      }
    }
    const roofFill = (isBuilding && isDark && isHex6(top)) ? mixHex(top, '#1e1b4b', 0.48) : (top || side);
    this._poly(ctx, poly, z1, highlight && isHex6(roofFill) ? mixHex(roofFill, '#ffffff', 0.22) : roofFill);

    if (opts.isIsland) {
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    } else if (isBuilding) {
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.45)' : INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    if (highlight) {
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(245, 197, 66, 0.75)' : 'rgba(158, 27, 50, 0.65)';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = highlightColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    } else if (z1 - z0 >= 1.5 && !isBuilding) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();  // ขอบบนผนังสว่าง
    }
  }

  _figure(ctx, x, y, seed, o = {}) {
    const S = this.scale;
    const r = rand(seed);
    const clothes = o.clothes || PAL.clothes[Math.floor(r() * PAL.clothes.length)];
    const skin = PAL.skin[Math.floor(r() * PAL.skin.length)];
    const hair = r() < 0.5 ? '#3a2a20' : '#5b4636';
    const pants = r() < 0.5 ? '#34495e' : '#4a4e69';
    const [bx, by] = this.project(x, y, 0);
    const walking = o.walk != null;
    const phase = walking ? o.walk * 3.2 : 0;
    const bob = walking ? Math.abs(Math.sin(phase)) * 0.05 * S : (o.idle ? Math.sin((o.now || 0) / 900 + seed) * 0.012 * S : 0);
    const bodyW = 0.42 * S;
    const seatZ = o.seated ? 0.45 * S : 0;
    ctx.save();
    if (o.alpha != null && o.alpha < 1) ctx.globalAlpha = o.alpha;
    // เงาใต้เท้า
    ctx.fillStyle = 'rgba(20,40,40,0.16)';
    ctx.beginPath(); ctx.ellipse(bx + 0.06 * S, by + 0.02 * S, bodyW * 0.8, bodyW * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    if (o.selected || o.me || o.hover) {
      const pulse = 1 + 0.22 * Math.sin((o.now || 0) / 250);
      ctx.strokeStyle = o.hover && !o.selected && !o.me ? 'rgba(224,71,158,0.6)' : PAL.route;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(bx, by, bodyW * 1.5 * pulse, bodyW * 0.75 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      if (o.selected || o.me) {
        ctx.fillStyle = 'rgba(224,71,158,0.12)';
        ctx.beginPath(); ctx.ellipse(bx, by, bodyW * 1.5 * pulse, bodyW * 0.75 * pulse, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    const main = o.selected || o.me ? PAL.route : clothes;
    // ขา (ยืน/เดินสลับขา)
    const legH = 0.48 * S, legW = 0.13 * S;
    if (!o.seated) {
      const sw = walking ? Math.sin(phase) * 0.09 * S : 0;
      ctx.fillStyle = pants;
      this._roundRect(ctx, bx - 0.11 * S - legW / 2 + sw, by - legH - bob, legW, legH - Math.max(0, sw) * 0.3, legW / 2); ctx.fill();
      this._roundRect(ctx, bx + 0.11 * S - legW / 2 - sw, by - legH - bob, legW, legH - Math.max(0, -sw) * 0.3, legW / 2); ctx.fill();
    }
    // ลำตัว (ไล่เฉด)
    const torsoH = 0.62 * S;
    const torsoBottom = by - (o.seated ? seatZ : legH * 0.92) - bob;
    const top = torsoBottom - torsoH;
    const tg = ctx.createLinearGradient(bx - bodyW / 2, top, bx + bodyW / 2, torsoBottom);
    tg.addColorStop(0, shade(main, 1.12)); tg.addColorStop(1, shade(main, 0.88));
    ctx.fillStyle = tg;
    this._roundRect(ctx, bx - bodyW / 2, top, bodyW, torsoH + (o.seated ? seatZ * 0.25 : 0), bodyW * 0.42);
    ctx.fill();
    // แขนแกว่งตอนเดิน
    if (!o.seated) {
      const aw = walking ? Math.sin(phase) * 0.08 * S : 0;
      ctx.fillStyle = shade(main, 0.82);
      this._roundRect(ctx, bx - bodyW / 2 - 0.07 * S - aw * 0.4, top + 0.06 * S, 0.1 * S, torsoH * 0.82, 0.05 * S); ctx.fill();
      this._roundRect(ctx, bx + bodyW / 2 - 0.03 * S + aw * 0.4, top + 0.06 * S, 0.1 * S, torsoH * 0.82, 0.05 * S); ctx.fill();
    }
    // ศีรษะ + ผม
    const hr = 0.165 * S;
    const hy = top - hr * 0.55;
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(bx, hy, hr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(bx, hy - hr * 0.2, hr * 0.98, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.restore();
  }

  _tree(ctx, t, now) {
    const S = this.scale;
    const k = Math.max(0.25, this.zMul);
    const [x, y] = this.project(t.x, t.y, 0);
    const isDark = this._theme === 'dark';
    const anime = this.opts.enhancedCampus !== false && t.kind;
    if (!anime) {
      const sway = Math.sin(now / 1600 + t.x) * 0.06 * S;
      ctx.fillStyle = 'rgba(30,70,50,0.13)';
      ctx.beginPath(); ctx.ellipse(x + 0.9 * S * (t.s || 1) * k, y + 0.15 * S, 1.5 * S * (t.s || 1), 0.7 * S * (t.s || 1), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8d6e52';
      ctx.fillRect(x - 0.12 * S, y - 1.6 * S * (t.s || 1) * k, 0.24 * S, 1.6 * S * (t.s || 1) * k);
      const cy = y - 2.6 * S * (t.s || 1) * k, rr = 1.25 * S * (t.s || 1) * k;
      ctx.fillStyle = isDark ? '#2d6a4f' : '#5cc26c';
      ctx.beginPath(); ctx.arc(x + sway, cy, rr, 0, Math.PI * 2); ctx.fill();
      return;
    }

    const time = now / 1000;
    const gust = 0.5 + 1.05 * Math.max(0, Math.sin(time * 0.45 - t.x * 0.035 - t.y * 0.02));
    const stem = (t.h || 2.6) * S * 0.75 * k;
    const r = (t.r || 1.6) * S * 0.92 * k;
    const sway = Math.sin(time * 1.6 + (t.seed || 0)) * r * 0.08 * gust;
    const lit = isDark ? mixHex(t.kind.lit, '#1d1645', 0.52) : t.kind.lit;
    const dark = isDark ? mixHex(t.kind.dark, '#1d1645', 0.52) : t.kind.dark;

    if (t.kind.palm) {
      const H = (t.h || 4.4) * S * 1.35 * k;
      const tx = x + r * 0.35 + sway * 1.5, ty = y - H;
      ctx.fillStyle = 'rgba(59, 42, 102, 0.15)';
      ctx.beginPath(); ctx.ellipse(x + r * 0.55, y + r * 0.1, r * 1.05, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK_SOLID; ctx.lineWidth = Math.max(2.0, r * 0.28);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - r * 0.15, y - H * 0.55, tx, ty); ctx.stroke();
      ctx.strokeStyle = isDark ? '#6b5560' : '#c9a079'; ctx.lineWidth = Math.max(1.1, r * 0.18);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - r * 0.15, y - H * 0.55, tx, ty); ctx.stroke();
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.55 + (i > 3 ? 0.25 : -0.25);
          const flap = Math.sin(time * 2.8 + (t.seed || 0) + i) * 0.11 * gust;
          const len = r * (1.65 + (i % 2) * 0.28), droop = len * 0.55;
          const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.55 + droop * (0.6 + flap);
          const mx = tx + Math.cos(a) * len * 0.5, my = ty + Math.sin(a) * len * 0.5 - len * 0.12;
          ctx.strokeStyle = pass ? (i % 2 ? lit : dark) : INK_SOLID;
          ctx.lineWidth = pass ? Math.max(1.4, r * 0.3) : Math.max(2.3, r * 0.44);
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    if (r < 2.2) {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(x, y - stem, Math.max(1.4, r), 0, Math.PI * 2); ctx.fill();
      return;
    }
    const cx = x + sway, cy = y - stem - r * 0.48;
    ctx.fillStyle = 'rgba(59, 42, 102, 0.16)';
    ctx.beginPath(); ctx.ellipse(x + r * 0.35, y + r * 0.08, r * 1.0, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isDark ? '#5a4057' : '#a8754f';
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.8, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.14, y); ctx.lineTo(x - r * 0.1 + sway * 0.4, cy + r * 0.3);
    ctx.lineTo(x + r * 0.1 + sway * 0.4, cy + r * 0.3); ctx.lineTo(x + r * 0.14, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    const blobs = [[-0.48, 0.12, 0.62], [0.48, 0.12, 0.62], [0, -0.32, 0.74], [0, 0.22, 0.6]];
    ctx.beginPath();
    for (const b of blobs) {
      const bx0 = cx + b[0] * r, by0 = cy + b[1] * r, br = b[2] * r;
      ctx.moveTo(bx0 + br, by0); ctx.arc(bx0, by0, br, 0, Math.PI * 2);
    }
    ctx.lineWidth = Math.max(1.3, r * 0.14); ctx.strokeStyle = INK_SOLID; ctx.stroke();
    ctx.fillStyle = dark; ctx.fill();

    ctx.beginPath();
    for (const b of blobs) {
      const bx0 = cx + b[0] * r - r * 0.09, by0 = cy + b[1] * r - r * 0.11, br = b[2] * r * 0.78;
      ctx.moveTo(bx0 + br, by0); ctx.arc(bx0, by0, br, 0, Math.PI * 2);
    }
    ctx.fillStyle = lit; ctx.fill();

    if (t.kind.blossom && r > 4.5) {
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.82)';
      for (let i = 0; i < 5; i++) {
        const a = (t.seed || 0) + i * 2.1, d = r * (0.24 + (i % 3) * 0.19);
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy - r * 0.1 + Math.sin(a) * d * 0.8, Math.max(0.8, r * 0.07), 0, Math.PI * 2); ctx.fill();
      }
    }
    if (!isDark) {
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath(); ctx.ellipse(cx - r * 0.28, cy - r * 0.52, r * 0.22, r * 0.11, -0.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  _drawRoute(ctx, now) {
    const pts = this.route.points;
    const f = this.floorId;
    const segs = [];
    let cur = [];
    for (const p of pts) {
      if (p[0] === f) cur.push(p);
      else if (cur.length) { segs.push(cur); cur = []; }
    }
    if (cur.length) segs.push(cur);
    const S = this.scale;
    for (const seg of segs) {
      if (seg.length < 2) continue;
      const scr = seg.map((p) => this.project(p[1], p[2], 0.05));
      const path = () => { ctx.beginPath(); scr.forEach(([sx, sy], i) => (i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy))); };
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.save();
      ctx.shadowColor = 'rgba(224,71,158,0.55)'; ctx.shadowBlur = 16;
      path(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(7, S * 0.8); ctx.stroke();
      ctx.restore();
      path(); ctx.strokeStyle = PAL.route; ctx.lineWidth = Math.max(4, S * 0.5); ctx.stroke();
      // ลูกศรไหลตามทิศทางการเดิน
      const spacing = Math.max(26, S * 1.6);
      const shift = ((now / 1000) * 40) % spacing;
      const sz = Math.max(3.2, S * 0.2);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      let walked = 0;
      for (let i = 1; i < scr.length; i++) {
        const [ax, ay] = scr[i - 1], [bx2, by2] = scr[i];
        const L = Math.hypot(bx2 - ax, by2 - ay);
        if (L < 1) continue;
        const ux = (bx2 - ax) / L, uy = (by2 - ay) / L;
        // ตำแหน่งลูกศรถัดไปบนเส้นรวม: shift, shift+spacing, ...
        let t = shift + Math.ceil((walked - shift) / spacing) * spacing - walked;
        for (; t < L; t += spacing) {
          if (t < 0) continue;
          const cx = ax + ux * t, cy = ay + uy * t;
          ctx.beginPath();
          ctx.moveTo(cx + ux * sz, cy + uy * sz);
          ctx.lineTo(cx - ux * sz - uy * sz * 0.9, cy - uy * sz + ux * sz * 0.9);
          ctx.lineTo(cx - ux * sz * 0.35, cy - uy * sz * 0.35);
          ctx.lineTo(cx - ux * sz + uy * sz * 0.9, cy - uy * sz - ux * sz * 0.9);
          ctx.closePath(); ctx.fill();
        }
        walked += L;
      }
    }
    // จุดเริ่ม (คลื่นกระจาย)
    const s0 = pts[0];
    if (s0 && s0[0] === f) {
      const [sx, sy] = this.project(s0[1], s0[2], 0.05);
      const k = (now % 1600) / 1600;
      ctx.strokeStyle = `rgba(224,71,158,${0.5 * (1 - k)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sx, sy, 8 + k * 18, (8 + k * 18) * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.route; ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // จุดเปลี่ยนชั้น
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][0] !== pts[i - 1][0]) {
        const here = pts[i - 1][0] === f ? pts[i - 1] : pts[i][0] === f ? pts[i] : null;
        if (here) {
          const other = this.floors[pts[i - 1][0] === f ? pts[i][0] : pts[i - 1][0]];
          const [sx, sy] = this.project(here[1], here[2], 3);
          this._pill(ctx, sx, sy, `ไป${other?.name || 'ชั้นอื่น'}`, { bg: '#1f9e8f', fg: '#fff', bold: true, arrow: true });
        }
      }
    }
  }

  _pin(ctx, x, y, now) {
    const [sx, sy] = this.project(x, y, 0);
    const bob = Math.sin(now / 300) * 3;
    const k = (now % 1800) / 1800;
    ctx.strokeStyle = `rgba(224,71,158,${0.55 * (1 - k)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(sx, sy, 6 + k * 22, (6 + k * 22) * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(sx, sy, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    const top = sy - 36 + bob;
    ctx.save();
    ctx.shadowColor = 'rgba(224,71,158,0.5)'; ctx.shadowBlur = 12;
    const g = ctx.createLinearGradient(sx - 12, top - 12, sx + 12, top + 14);
    g.addColorStop(0, '#f06ab4'); g.addColorStop(1, '#c93d8f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, top, 12, Math.PI * 0.85, Math.PI * 0.15);
    ctx.lineTo(sx, sy - 4 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(sx, top, 5, 0, Math.PI * 2); ctx.fill();
  }

}
