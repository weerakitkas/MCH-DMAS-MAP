// Map Builder 2.0: ทาบภาพดาวเทียม Google Maps + พรีวิว 3D Anime สดคู่กัน + ปรับตึก/ความสูง/หมุน/วาดถนนง่าย ๆ
import { $, api, esc, toast } from './common.js';
import { IsoMap, centroid, bbox } from './iso.js';

const svg = $('#svg');
const KIND_LABEL = {
  building: 'อาคาร / สิ่งปลูกสร้าง (หน้าภาพรวม)',
  service: 'ห้องบริการ (มีผนัง)',
  window: 'ห้องมีช่องบริการ (ห้องยา/การเงิน)',
  counter: 'เคาน์เตอร์บริการ (เปิดโล่ง)',
  waiting: 'พื้นที่นั่งรอ',
  corridor: 'ทางเดิน/โถง',
  other: 'อื่น ๆ',
};
const ROOM_FILL = {
  service: '#dbeafe', window: '#fef3c7', building: '#f07ab8',
  counter: '#fce7f3', waiting: '#dcfce7', corridor: '#f7f9fa', other: '#eef2f6',
};
const PASTEL_SWATCHES = [
  ['#f07ab8', 'ชมพูพาสเทล'],
  ['#a78bdb', 'ม่วงลาเวนเดอร์'],
  ['#4a90d9', 'ฟ้าสดใส'],
  ['#5cc26c', 'เขียวมินต์'],
  ['#f2d14b', 'เหลืองพาสเทล'],
  ['#f5a35c', 'ส้มพีช'],
  ['#60a5fa', 'ฟ้าน้ำทะเล'],
  ['#b0bec5', 'เทาอมฟ้า'],
];
const NODE_KIND = {
  junction: 'ทางแยกถนน/ทางเดิน', corridor: 'จุดผ่านทางเดิน', portal: 'ทางเข้าหน้าตึก',
  gate: 'ทางเชื่อมถนนภายนอก', door: 'ประตูห้อง', entrance: 'ทางเข้าอาคาร',
  exit: 'ทางออกอาคาร', elevator: 'ลิฟต์', stairs: 'บันได', ramp: 'ทางลาด',
};
const NODE_COLOR = {
  corridor: '#64748b', junction: '#0f766e', door: '#e0479e', entrance: '#c0392b',
  exit: '#7b1fa2', portal: '#b02a72', gate: '#dc2626', elevator: '#2563eb', stairs: '#7c3aed', ramp: '#d97706',
};
const STAGES = { register: 'ลงทะเบียน', screening: 'คัดกรอง', doctor: 'พบแพทย์', lab: 'LAB', xray: 'X-ray', finance: 'การเงิน', pharmacy: 'รับยา', other: 'อื่น ๆ' };

const DEFAULT_MCH_OVERLAY = {
  src: 'img/mch_satellite.png',
  x: -175,
  y: 522,
  scale: 0.93,
  rot: -90,
  opacity: 0.55,
  visible: true,
};

let doc = null;
let floorId = null;
let tool = 'select';
let sel = null; // {type, id}
let roadChainNode = null; // จุดล่าสุดขณะลากเส้นถนนต่อเนื่อง
let nodeKind = 'corridor';
let snap = true;
let dirty = false;
let tab = 'props';
let view = { x: -5, y: -5, w: 80, h: 60 };
let drag = null;
let draft = null;
let testRoute = null;
let hosxpDeps = null;
let split3D = true;
let previewMap = null;
let syncTimer = 0;
const undoStack = [];

const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const round = (v) => Math.round(v * 100) / 100;
const snapV = (v) => (snap ? Math.round(v * 2) / 2 : round(v));
const floor = () => doc?.floors.find((f) => f.id === floorId);
const roomById = (id) => doc?.rooms.find((r) => r.id === id);
const nodeById = (id) => doc?.nodes.find((n) => n.id === id);

function pushUndo() {
  if (!doc) return;
  const snapStr = JSON.stringify(doc);
  if (undoStack[undoStack.length - 1] === snapStr) return;
  undoStack.push(snapStr);
  if (undoStack.length > 25) undoStack.shift();
  $('#undoBtn').disabled = undoStack.length === 0;
}

function undo() {
  if (!undoStack.length) return;
  doc = JSON.parse(undoStack.pop());
  $('#undoBtn').disabled = undoStack.length === 0;
  if (sel?.type === 'room' && !roomById(sel.id)) sel = null;
  if (sel?.type === 'node' && !nodeById(sel.id)) sel = null;
  if (sel?.type === 'edge' && !doc.edges.some((e) => e.id === sel.id)) sel = null;
  markDirty();
  fillSelectors();
  render();
  renderPanel();
  toast('ย้อนกลับแล้ว');
}

function markDirty() {
  dirty = true;
  $('#dirtyMark').textContent = '● มีการแก้ไขที่ยังไม่บันทึก';
}
window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

function ensureOverlay(f) {
  if (!f) return null;
  if (!f.overlay) {
    f.overlay = f.id === 'flr_campus'
      ? { ...DEFAULT_MCH_OVERLAY }
      : { src: f.plan_image || '', x: 0, y: 0, scale: 1, rot: 0, opacity: f.plan_opacity ?? 0.5, visible: !!f.plan_image };
  }
  return f.overlay;
}

// ------------------------------------------------------------------ Live 3D Preview
function initPreview3D() {
  const canvas = $('#isoPreview');
  if (!canvas) return;
  previewMap = new IsoMap(canvas, { traffic: true });
  previewMap.on('roomclick', (room) => {
    if (room && room.floor_id === floorId) {
      select('room', room.id);
    }
  });
  $('#p3RotL').onclick = () => { previewMap.targetAngle -= Math.PI / 2; };
  $('#p3RotR').onclick = () => { previewMap.targetAngle += Math.PI / 2; };
  $('#p3Fit').onclick = () => { previewMap.targetAngle = 0; previewMap.fit(); };
}

function sync3D(resetCam = false) {
  if (!previewMap || !doc || !split3D) return;
  if (syncTimer) cancelAnimationFrame(syncTimer);
  syncTimer = requestAnimationFrame(() => {
    syncTimer = 0;
    const keepScale = previewMap.scale;
    const keepPan = [...previewMap.pan];
    const keepAngle = previewMap.angle;
    const keepTarget = previewMap.targetAngle;
    const hadFloor = previewMap.floorId === floorId;

    previewMap.doc = doc;
    previewMap.rooms = Object.fromEntries(doc.rooms.map((r) => [r.id, r]));
    previewMap.floors = Object.fromEntries(doc.floors.map((f) => [f.id, f]));
    previewMap.static = {};
    previewMap.seats = {};
    for (const f of doc.floors) previewMap._buildFloor(f);

    if (!hadFloor || resetCam) {
      previewMap.floorId = null;
      previewMap.setFloor(floorId);
    } else {
      const f = previewMap.floors[floorId];
      if (f) previewMap.center = [f.width / 2, f.height / 2];
      previewMap.scale = keepScale;
      previewMap.pan = keepPan;
      previewMap.angle = keepAngle;
      previewMap.targetAngle = keepTarget;
      previewMap.zMul = 1;
      previewMap._rise = 1;
    }
    previewMap.highlightRoom = sel?.type === 'room' ? sel.id : null;
    previewMap._layerKey = null;
    previewMap.dirty = true;
    previewMap.resize();
  });
}

// ------------------------------------------------------------------ โหลด / บันทึก
async function load() {
  const cfg = await api('/api/config');
  $('#hospital').textContent = cfg.hospital;
  const data = await api('/api/admin/map');
  doc = data.draft;
  if (data.localDraft && confirm('พบร่างที่บันทึกค้างไว้ในเบราว์เซอร์ ต้องการโหลดร่างล่าสุดมาทำต่อหรือไม่?')) {
    doc = data.localDraft;
  }
  for (const r of doc.rooms) r.seats = !!r.seats;
  // ให้ทุก edge มี id เสมอเพื่อคลิกเลือก/ลบได้ทุกเส้น
  doc.edges.forEach((e, i) => { if (!e.id) e.id = `e_auto_${i}`; });
  floorId = doc.floors.some((f) => f.id === 'flr_campus') ? 'flr_campus' : doc.floors[0]?.id;
  ensureOverlay(floor());
  dirty = false;
  $('#dirtyMark').textContent = '';
  fillSelectors();
  updateHeaderButtons();
  fitView();
  render(true);
  renderPanel();
}

async function save() {
  try {
    const r = await api('/api/admin/map', { method: 'PUT', body: JSON.stringify(doc) });
    dirty = false;
    $('#dirtyMark').textContent = r.savedToDisk ? '✓ บันทึกลง map.json แล้ว' : '✓ บันทึกร่างแล้ว';
    toast(r.message || 'บันทึกแผนที่เรียบร้อย');
  } catch (err) { toast('บันทึกไม่สำเร็จ: ' + err.message, 5000); }
}

async function exportJson() {
  try {
    await api('/api/admin/publish', { method: 'POST', body: JSON.stringify({ doc }) });
    toast('ดาวน์โหลดไฟล์ map.json เรียบร้อยแล้ว');
  } catch (err) { toast('ส่งออกไม่สำเร็จ: ' + err.message, 5000); }
}

$('#saveBtn').onclick = save;
$('#pubBtn').onclick = exportJson;
$('#undoBtn').onclick = undo;

$('#satToggleBtn').onclick = () => {
  const ov = ensureOverlay(floor());
  if (!ov) return;
  ov.visible = !ov.visible;
  if (ov.visible && !ov.src && floor().id === 'flr_campus') Object.assign(ov, DEFAULT_MCH_OVERLAY, { visible: true });
  updateHeaderButtons();
  render();
  if (tab === 'floor') renderPanel();
};

$('#splitToggleBtn').onclick = () => {
  split3D = !split3D;
  $('#workarea').classList.toggle('no-3d', !split3D);
  updateHeaderButtons();
  fitView();
  if (split3D) sync3D(true);
};

function updateHeaderButtons() {
  const ov = ensureOverlay(floor());
  $('#satToggleBtn').classList.toggle('on', !!(ov && ov.visible && ov.src));
  $('#splitToggleBtn').classList.toggle('on', split3D);
}

// ------------------------------------------------------------------ อาคาร / ชั้น
function fillSelectors() {
  const f = floor();
  $('#bSel').innerHTML = doc.buildings.map((b) => `<option value="${esc(b.id)}" ${f?.building_id === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
  const bid = $('#bSel').value;
  $('#fSel').innerHTML = doc.floors.filter((x) => x.building_id === bid).sort((a, b) => a.level - b.level)
    .map((x) => `<option value="${esc(x.id)}" ${x.id === floorId ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
}
$('#bSel').onchange = () => {
  const first = doc.floors.filter((x) => x.building_id === $('#bSel').value).sort((a, b) => a.level - b.level)[0];
  floorId = first?.id || null;
  sel = null; roadChainNode = null; ensureOverlay(floor()); updateHeaderButtons();
  fillSelectors(); fitView(); render(true); renderPanel();
};
$('#fSel').onchange = () => {
  floorId = $('#fSel').value;
  sel = null; roadChainNode = null; testRoute = null; ensureOverlay(floor()); updateHeaderButtons();
  fitView(); render(true); renderPanel();
};

// ------------------------------------------------------------------ มุมมอง 2D SVG
function fitView() {
  const f = floor();
  if (!f) return;
  const rect = svg.getBoundingClientRect();
  const aspect = rect.width / Math.max(1, rect.height) || 1.3;
  let w = f.width + 12, h = f.height + 12;
  if (w / h < aspect) w = h * aspect; else h = w / aspect;
  view = { x: f.width / 2 - w / 2, y: f.height / 2 - h / 2, w, h };
  applyView();
}
function applyView() { svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`); }
function toWorld(e) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return [0, 0];
  const p = pt.matrixTransform(ctm.inverse());
  return [p.x, p.y];
}
new ResizeObserver(() => {
  if (!doc) return;
  const rect = svg.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0 && view.w > 0) {
    view.h = view.w * (rect.height / rect.width);
    applyView();
  }
}).observe(svg);

const ovDimsCache = new Map([['img/mch_satellite.png', { w: 720, h: 873 }]]);
function getOverlayDims(src) {
  if (!src) return { w: 720, h: 873 };
  if (ovDimsCache.has(src)) return ovDimsCache.get(src);
  const placeholder = { w: 800, h: 600 };
  ovDimsCache.set(src, placeholder);
  const img = new Image();
  img.onload = () => {
    if (img.naturalWidth && img.naturalHeight) {
      ovDimsCache.set(src, { w: img.naturalWidth, h: img.naturalHeight });
      render();
    }
  };
  img.src = src;
  return placeholder;
}

// ------------------------------------------------------------------ วาด 2D SVG + ซิงก์ 3D
function render(reset3DCam = false) {
  const f = floor();
  if (!f) { svg.innerHTML = ''; return; }
  const ov = ensureOverlay(f);
  const rooms = doc.rooms.filter((r) => r.floor_id === f.id);
  const nodes = doc.nodes.filter((n) => n.floor_id === f.id);
  const nodeSet = new Set(nodes.map((n) => n.id));
  const edges = doc.edges.filter((e) => nodeSet.has(e.node_a) && nodeSet.has(e.node_b));
  const selRoom = sel?.type === 'room' ? roomById(sel.id) : null;
  const doors = new Set(rooms.map((r) => r.door_node_id).filter(Boolean));
  const hasOverlay = !!(ov && ov.visible && ov.src);

  let out = `<defs>
    <pattern id="g1" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M2 0H0V2" fill="none" stroke="rgba(31,158,143,0.10)" stroke-width="0.05"/></pattern>
    <pattern id="g10" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="url(#g1)"/><path d="M10 0H0V10" fill="none" stroke="rgba(31,158,143,0.22)" stroke-width="0.1"/></pattern>
    <clipPath id="floorClip"><rect x="0" y="0" width="${f.width}" height="${f.height}"/></clipPath>
  </defs>
  <rect x="0" y="0" width="${f.width}" height="${f.height}" fill="${f.style === 'campus' ? '#eef8ea' : '#ffffff'}" stroke="#1f9e8f" stroke-width="0.5"/>`;

  if (hasOverlay) {
    const dims = getOverlayDims(ov.src);
    out += `<g clip-path="url(#floorClip)" opacity="${ov.opacity ?? 0.55}" style="pointer-events:none">
      <g transform="translate(${ov.x || 0}, ${ov.y || 0}) rotate(${ov.rot || 0}) scale(${ov.scale || 1})">
        <image href="${esc(ov.src)}" x="0" y="0" width="${dims.w}" height="${dims.h}" preserveAspectRatio="none"/>
      </g>
    </g>`;
  }

  out += `<rect x="0" y="0" width="${f.width}" height="${f.height}" fill="url(#g10)" style="pointer-events:none"/>`;

  // วาดถนนบนแผนที่ภาพรวมก่อนตึก เพื่อให้เห็นความกว้างถนนจริงเทียบกับภาพดาวเทียม
  const drawRoadEdgesFirst = f.style === 'campus';
  const renderEdges = () => {
    let eo = '';
    for (const e of edges) {
      const a = nodeById(e.node_a), b = nodeById(e.node_b);
      if (!a || !b) continue;
      const isSel = sel?.type === 'edge' && sel.id === e.id;
      if (f.style === 'campus') {
        const wMeters = e.kind === 'road' ? 11 : e.kind === 'path' ? 3 : 6.2;
        const strokeCol = isSel ? '#e0479e' : e.kind === 'road' ? 'rgba(71,85,105,0.72)' : e.kind === 'path' ? 'rgba(217,119,6,0.68)' : 'rgba(100,116,139,0.68)';
        eo += `<line data-edge="${esc(e.id)}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${strokeCol}" stroke-width="${wMeters}" stroke-linecap="round"/>`;
        if (e.kind === 'road') {
          eo += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="rgba(255,255,255,0.85)" stroke-width="0.45" stroke-dasharray="2.5 2.5" style="pointer-events:none"/>`;
        }
      } else {
        const color = e.kind === 'stairs' ? '#8e5cc4' : e.kind === 'ramp' ? '#d08a12' : '#1f9e8f';
        eo += `<line data-edge="${esc(e.id)}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="transparent" stroke-width="12" vector-effect="non-scaling-stroke"/>`;
        eo += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${isSel ? '#e0479e' : color}" stroke-width="${isSel ? 5 : 3}" ${e.accessible === false || e.kind === 'stairs' ? 'stroke-dasharray="6 4"' : ''} vector-effect="non-scaling-stroke" style="pointer-events:none"/>`;
      }
    }
    return eo;
  };

  if (drawRoadEdgesFirst) out += renderEdges();

  const order = { corridor: 0, waiting: 1, other: 1, counter: 2, service: 3, window: 3, building: 4 };
  for (const r of [...rooms].sort((a, b) => (order[a.kind] ?? 1) - (order[b.kind] ?? 1))) {
    const isSel = selRoom?.id === r.id;
    if (r.decor === 'pond' || r.decor === 'roundabout') {
      const [cx, cy] = centroid(r.polygon);
      const b = bbox(r.polygon);
      const rad = Math.min(b.x2 - b.x1, b.y2 - b.y1) / 2;
      const radInner = rad * 0.72;
      out += `<circle data-room="${esc(r.id)}" cx="${cx}" cy="${cy}" r="${rad}" fill="rgba(134, 239, 172, 0.5)" stroke="${isSel ? '#e0479e' : '#16a34a'}" stroke-width="${isSel ? 3 : 1.5}" vector-effect="non-scaling-stroke"/>`;
      out += `<circle cx="${cx}" cy="${cy}" r="${radInner}" fill="${r.decor === 'pond' ? 'rgba(56, 189, 248, 0.65)' : 'rgba(190, 242, 100, 0.65)'}" style="pointer-events:none"/>`;
      continue;
    }
    const pts = r.polygon.map((p) => p.join(',')).join(' ');
    const fillCol = r.color || ROOM_FILL[r.kind] || '#e2e8f0';
    out += `<polygon data-room="${esc(r.id)}" points="${pts}" fill="${esc(fillCol)}" fill-opacity="${hasOverlay ? 0.72 : 0.92}"
      stroke="${isSel ? '#e0479e' : '#43306e'}" stroke-width="${isSel ? 3 : 1.3}" vector-effect="non-scaling-stroke"/>`;
  }

  for (const r of rooms) {
    const [cx, cy] = centroid(r.polygon);
    const b = bbox(r.polygon);
    const fs = f.style === 'campus' ? Math.max(2.2, Math.min(4.2, (b.x2 - b.x1) * 0.14)) : 0.95;
    const hBadge = f.style === 'campus' && r.height >= 2 ? ` (${r.height}ม.)` : '';
    out += `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" font-weight="700" fill="#1e1b2e" stroke="#ffffff" stroke-width="${fs * 0.22}" paint-order="stroke" style="pointer-events:none">${esc((r.short_name || r.name) + hBadge)}</text>`;
  }

  if (!drawRoadEdgesFirst) out += renderEdges();

  if (testRoute?.ok) {
    let seg = [];
    const segs = [];
    for (const p of testRoute.points) { if (p[0] === f.id) seg.push(p); else if (seg.length) { segs.push(seg); seg = []; } }
    if (seg.length) segs.push(seg);
    for (const s of segs) out += `<polyline points="${s.map((p) => `${p[1]},${p[2]}`).join(' ')}" fill="none" stroke="#e0479e" stroke-width="6" stroke-opacity="0.85" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" style="pointer-events:none"/>`;
  }

  const nodeR = f.style === 'campus' ? 1.8 : 0.55;
  for (const n of nodes) {
    const isSel = (sel?.type === 'node' && sel.id === n.id) || roadChainNode === n.id;
    const isDoorOfSel = selRoom && selRoom.door_node_id === n.id;
    if (isSel || isDoorOfSel) out += `<circle cx="${n.x}" cy="${n.y}" r="${nodeR * 1.7}" fill="none" stroke="#e0479e" stroke-width="2.5" vector-effect="non-scaling-stroke" style="pointer-events:none"/>`;
    out += `<circle data-node="${esc(n.id)}" cx="${n.x}" cy="${n.y}" r="${nodeR}" fill="${NODE_COLOR[n.kind] || '#64748b'}" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
    if (doors.has(n.id)) out += `<circle cx="${n.x}" cy="${n.y}" r="${nodeR * 0.35}" fill="#fff" style="pointer-events:none"/>`;
  }

  // จุดจับปรับขนาดตึก: มุมสีขาวขอบชมพู (ลากมุม) + จุดกึ่งกลางขอบสีเขียว (ดึงยืด/หดด้านนั้นตรง ๆ!)
  if (selRoom && tool === 'select') {
    const hs = Math.max(0.45, view.w * 0.008);
    const P = selRoom.polygon;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      out += `<circle data-mid="${i}" cx="${mx}" cy="${my}" r="${hs * 0.85}" fill="#10b981" stroke="#ffffff" stroke-width="1.8" vector-effect="non-scaling-stroke" style="cursor:grab"/>`;
    }
    P.forEach((p, i) => {
      out += `<rect data-vertex="${i}" x="${p[0] - hs}" y="${p[1] - hs}" width="${hs * 2}" height="${hs * 2}" rx="${hs * 0.3}" fill="#ffffff" stroke="#e0479e" stroke-width="2.2" vector-effect="non-scaling-stroke" style="cursor:nwse-resize"/>`;
    });
  }

  if (draft?.type === 'rect' && draft.b) {
    const x = Math.min(draft.a[0], draft.b[0]), y = Math.min(draft.a[1], draft.b[1]);
    const w = Math.abs(draft.b[0] - draft.a[0]), h = Math.abs(draft.b[1] - draft.a[1]);
    const fs = Math.max(1.0, view.w * 0.018);
    out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgba(224,71,158,.18)" stroke="#e0479e" stroke-width="2.2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>
      <text x="${x + w / 2}" y="${y - fs * 0.5}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#b02a72">${round(w)} × ${round(h)} ม.</text>`;
  }
  if (draft?.type === 'poly' && draft.pts.length) {
    const pts = [...draft.pts, draft.hover].filter(Boolean).map((p) => p.join(',')).join(' ');
    out += `<polyline points="${pts}" fill="rgba(224,71,158,.15)" stroke="#e0479e" stroke-width="2.2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`;
  }
  if ((roadChainNode || (tool === 'node' && sel?.type === 'node')) && draft?.hover) {
    const startId = roadChainNode || sel?.id;
    const a = nodeById(startId);
    if (a && a.floor_id === f.id) {
      const rw = tool === 'road_main' ? 11 : tool === 'road_inner' ? 6.2 : 3;
      out += `<line x1="${a.x}" y1="${a.y}" x2="${draft.hover[0]}" y2="${draft.hover[1]}" stroke="rgba(224,71,158,0.55)" stroke-width="${f.style === 'campus' ? rw : 2.5}" stroke-linecap="round" stroke-dasharray="5 4" style="pointer-events:none"/>`;
    }
  }

  svg.innerHTML = out;
  sync3D(reset3DCam);
}

// ------------------------------------------------------------------ เครื่องมือ
const HINTS = {
  select: 'คลิกตึกเพื่อแก้ขนาด/ความสูง/สี · ลากจุดกลมสีเขียวเพื่อดึงขยายด้านตึก · ลากจุดสี่เหลี่ยมเพื่อดึงมุม',
  rect: 'คลิกค้างแล้วลากเพื่อวาดตึกสี่เหลี่ยมใหม่ตามภาพดาวเทียม',
  poly: 'คลิกทีละมุมเพื่อวาดตึกรูปตัว L / หลายเหลี่ยม · ดับเบิลคลิกหรือกด Enter เพื่อจบ',
  road_main: '🛣️ โหมดถนนหลัก: คลิกไล่ตามแนวถนนใหญ่ไปเรื่อย ๆ (ดูดติดจุดแยกอัตโนมัติ) · คลิกขวาหรือกด Esc เพื่อจบเส้น',
  road_inner: '🚗 โหมดถนนภายใน รพ.: คลิกไล่ตามแนวถนนรอบอาคาร · คลิกขวาหรือกด Esc เพื่อจบเส้น',
  road_path: '🚶 โหมดทางเดินเท้า: คลิกเชื่อมจากถนนเข้าหน้าอาคาร · คลิกขวาหรือกด Esc เพื่อจบเส้น',
  node: 'คลิกปักจุดนำทางในอาคาร (เชื่อมต่อเนื่องอัตโนมัติ) · กด Esc เพื่อหยุดเชื่อม',
  door: 'คลิกเลือกห้อง แล้วคลิกจุดนำทางที่เป็นประตูห้อง',
};

function setTool(t) {
  tool = t;
  draft = null;
  roadChainNode = null;
  document.querySelectorAll('.tools [data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
  $('#stage').className = `stage tool-${t}`;
  $('#hint').textContent = HINTS[t] || '';
  render();
  if (tab === 'props') renderPanel();
}
document.querySelectorAll('.tools [data-tool]').forEach((b) => { b.onclick = () => setTool(b.dataset.tool); });
$('#delBtn').onclick = deleteSelected;
$('#fitBtn').onclick = fitView;

function select(type, id) {
  sel = type ? { type, id } : null;
  render();
  if (tab !== 'props') switchTab('props'); else renderPanel();
}

function addEdge(a, b, kind = 'walk') {
  if (!a || !b || a === b) return null;
  const existing = doc.edges.find((e) => (e.node_a === a && e.node_b === b) || (e.node_a === b && e.node_b === a));
  if (existing) {
    existing.kind = kind;
    return existing;
  }
  const edge = { id: uid('e'), node_a: a, node_b: b, kind, accessible: kind !== 'stairs' };
  doc.edges.push(edge);
  markDirty();
  return edge;
}

function findOrCreateRoadNode(pt, clickedNodeId, edgeKind) {
  if (clickedNodeId && nodeById(clickedNodeId)?.floor_id === floorId) return clickedNodeId;
  const snapDist = floor()?.style === 'campus' ? 4.0 : 0.9;
  let best = null, bd = snapDist;
  for (const n of doc.nodes) {
    if (n.floor_id !== floorId) continue;
    const d = Math.hypot(n.x - pt[0], n.y - pt[1]);
    if (d < bd) { bd = d; best = n; }
  }
  if (best) return best.id;
  const n = {
    id: uid('n'),
    floor_id: floorId,
    kind: edgeKind === 'path' ? 'portal' : 'junction',
    x: pt[0],
    y: pt[1],
    name: null,
    link_group: null,
  };
  doc.nodes.push(n);
  markDirty();
  return n.id;
}

function deleteSelected() {
  if (!sel) return;
  pushUndo();
  if (sel.type === 'room') {
    doc.rooms = doc.rooms.filter((r) => r.id !== sel.id);
    doc.mapping.forEach((m) => { if (m.room_id === sel.id) m.room_id = null; if (m.wait_room_id === sel.id) m.wait_room_id = null; });
  } else if (sel.type === 'node') {
    doc.nodes = doc.nodes.filter((n) => n.id !== sel.id);
    doc.edges = doc.edges.filter((e) => e.node_a !== sel.id && e.node_b !== sel.id);
    doc.rooms.forEach((r) => { if (r.door_node_id === sel.id) r.door_node_id = null; });
  } else if (sel.type === 'edge') {
    doc.edges = doc.edges.filter((e) => e.id !== sel.id);
  }
  sel = null;
  roadChainNode = null;
  markDirty();
  render();
  renderPanel();
}

// ------------------------------------------------------------------ การปรับรูปทรงตึก (กว้าง/ยาว/หมุน/คัดลอก)
function scaleRoomBox(r, newW, newH) {
  const b = bbox(r.polygon);
  const curW = Math.max(0.5, b.x2 - b.x1);
  const curH = Math.max(0.5, b.y2 - b.y1);
  const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
  const sx = Math.max(1, newW) / curW, sy = Math.max(1, newH) / curH;
  r.polygon = r.polygon.map((p) => [round(cx + (p[0] - cx) * sx), round(cy + (p[1] - cy) * sy)]);
}

function rotateRoom(r, deg) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad), s = Math.sin(rad);
  const [cx, cy] = centroid(r.polygon);
  r.polygon = r.polygon.map(([x, y]) => {
    const dx = x - cx, dy = y - cy;
    return [round(cx + dx * c - dy * s), round(cy + dx * s + dy * c)];
  });
}

function duplicateRoom(r) {
  pushUndo();
  const copy = JSON.parse(JSON.stringify(r));
  copy.id = uid(r.kind === 'building' ? 'c' : 'r');
  copy.name = `${r.name} (สำเนา)`;
  copy.link_floor = null;
  copy.door_node_id = null;
  copy.polygon = r.polygon.map(([x, y]) => [round(x + 8), round(y + 8)]);
  doc.rooms.push(copy);
  markDirty();
  select('room', copy.id);
  toast('คัดลอกอาคารเรียบร้อย ลากไปวางตำแหน่งที่ต้องการได้เลย');
}

// ------------------------------------------------------------------ เมาส์บน 2D SVG
svg.addEventListener('pointerdown', (e) => {
  if (!floor()) return;
  if (e.button === 2 && (roadChainNode || draft)) {
    roadChainNode = null; draft = null; render(); return;
  }
  const p = toWorld(e);
  const sp = [snapV(p[0]), snapV(p[1])];
  const t = e.target.dataset || {};
  svg.setPointerCapture(e.pointerId);

  if (e.button === 1 || e.button === 2 || (e.button === 0 && e.shiftKey && tool !== 'select')) {
    drag = { type: 'pan', start: [e.clientX, e.clientY], view: { ...view } };
    return;
  }

  if (tool === 'select') {
    if (t.vertex !== undefined && sel?.type === 'room') {
      pushUndo();
      drag = { type: 'vertex', i: Number(t.vertex) };
      return;
    }
    if (t.mid !== undefined && sel?.type === 'room') {
      pushUndo();
      const P = roomById(sel.id).polygon;
      const i = Number(t.mid), j = (i + 1) % P.length;
      drag = { type: 'mid', i, j, start: p, origA: [...P[i]], origB: [...P[j]] };
      return;
    }
    if (t.node) {
      pushUndo();
      select('node', t.node);
      drag = { type: 'node', id: t.node, moved: false };
      return;
    }
    if (t.edge) { select('edge', t.edge); return; }
    if (t.room) {
      pushUndo();
      select('room', t.room);
      drag = { type: 'room', id: t.room, start: sp, orig: roomById(t.room).polygon.map((q) => [...q]), moved: false };
      return;
    }
    if (sel) select(null);
    drag = { type: 'pan', start: [e.clientX, e.clientY], view: { ...view } };
  } else if (tool === 'rect') {
    draft = { type: 'rect', a: sp, b: null };
  } else if (tool === 'poly') {
    if (!draft) draft = { type: 'poly', pts: [] };
    const last = draft.pts[draft.pts.length - 1];
    if (!last || last[0] !== sp[0] || last[1] !== sp[1]) draft.pts.push(sp);
    render();
  } else if (tool === 'road_main' || tool === 'road_inner' || tool === 'road_path') {
    pushUndo();
    const edgeKind = tool === 'road_main' ? 'road' : tool === 'road_inner' ? 'walk' : 'path';
    const nid = findOrCreateRoadNode(sp, t.node, edgeKind);
    if (roadChainNode && roadChainNode !== nid) {
      addEdge(roadChainNode, nid, edgeKind);
    }
    roadChainNode = nid;
    sel = { type: 'node', id: nid };
    render();
    renderPanel();
  } else if (tool === 'node') {
    pushUndo();
    if (t.node) {
      if (sel?.type === 'node' && sel.id !== t.node) addEdge(sel.id, t.node, 'walk');
      select('node', t.node);
      return;
    }
    const n = { id: uid('n'), floor_id: floorId, kind: nodeKind, x: sp[0], y: sp[1], name: null, link_group: null };
    doc.nodes.push(n);
    if (sel?.type === 'node' && nodeById(sel.id)?.floor_id === floorId) addEdge(sel.id, n.id, 'walk');
    markDirty();
    select('node', n.id);
  } else if (tool === 'door') {
    if (t.room) { select('room', t.room); $('#hint').textContent = 'คลิกจุดนำทางที่เป็นประตูของห้องนี้'; return; }
    if (t.node && sel?.type === 'room') {
      pushUndo();
      roomById(sel.id).door_node_id = t.node;
      const n = nodeById(t.node);
      if (n.kind === 'corridor' || n.kind === 'junction') n.kind = floor()?.style === 'campus' ? 'portal' : 'door';
      markDirty(); render(); renderPanel();
      toast('ผูกจุดทางเข้าเรียบร้อยแล้ว');
    }
  }
});

svg.addEventListener('pointermove', (e) => {
  if (!floor()) return;
  const p = toWorld(e);
  const sp = [snapV(p[0]), snapV(p[1])];
  $('#coords').textContent = `${sp[0]}, ${sp[1]} ม.`;
  if (drag?.type === 'pan') {
    const k = view.w / Math.max(1, svg.clientWidth);
    view.x = drag.view.x - (e.clientX - drag.start[0]) * k;
    view.y = drag.view.y - (e.clientY - drag.start[1]) * k;
    applyView();
    return;
  }
  if (drag?.type === 'node') {
    const n = nodeById(drag.id);
    if (n && (n.x !== sp[0] || n.y !== sp[1])) { n.x = sp[0]; n.y = sp[1]; drag.moved = true; markDirty(); render(); }
    return;
  }
  if (drag?.type === 'room') {
    const dx = sp[0] - drag.start[0], dy = sp[1] - drag.start[1];
    if (dx || dy || drag.moved) {
      roomById(drag.id).polygon = drag.orig.map((q) => [round(q[0] + dx), round(q[1] + dy)]);
      drag.moved = true; markDirty(); render();
    }
    return;
  }
  if (drag?.type === 'mid') {
    // ดึงด้านของตึกออกตามแนวตั้งฉากของด้านนั้น (ใช้งานง่ายมากทั้งตึกตรงและตึกเอียง!)
    const P = roomById(sel.id).polygon;
    const ex = drag.origB[0] - drag.origA[0], ey = drag.origB[1] - drag.origA[1];
    const len = Math.hypot(ex, ey) || 1;
    const nx = -ey / len, ny = ex / len;
    const dist = (p[0] - drag.start[0]) * nx + (p[1] - drag.start[1]) * ny;
    const snappedDist = snap ? Math.round(dist * 2) / 2 : round(dist);
    P[drag.i] = [round(drag.origA[0] + nx * snappedDist), round(drag.origA[1] + ny * snappedDist)];
    P[drag.j] = [round(drag.origB[0] + nx * snappedDist), round(drag.origB[1] + ny * snappedDist)];
    markDirty(); render();
    return;
  }
  if (drag?.type === 'vertex') {
    const P = roomById(sel.id).polygon;
    const i = drag.i;
    const old = [...P[i]];
    const axisAligned = P.length === 4 && P.every((pt0, k) => { const q = P[(k + 1) % 4]; return pt0[0] === q[0] || pt0[1] === q[1]; });
    if (axisAligned) {
      for (const j of [(i + 3) % 4, (i + 1) % 4]) {
        if (P[j][0] === old[0]) P[j][0] = sp[0];
        else if (P[j][1] === old[1]) P[j][1] = sp[1];
      }
    }
    P[i] = sp;
    markDirty(); render();
    return;
  }
  if (draft?.type === 'rect' && draft.a) { draft.b = sp; render(); return; }
  if (draft?.type === 'poly' || roadChainNode || (tool === 'node' && sel?.type === 'node')) {
    draft = draft || { type: 'hover' };
    draft.hover = sp;
    render();
  }
});

svg.addEventListener('pointerup', () => {
  if (drag && (drag.type === 'mid' || drag.type === 'vertex' || (drag.type === 'room' && drag.moved))) {
    if (tab === 'props') renderPanel();
  }
  if (draft?.type === 'rect' && draft.b) {
    const x1 = Math.min(draft.a[0], draft.b[0]), y1 = Math.min(draft.a[1], draft.b[1]);
    const x2 = Math.max(draft.a[0], draft.b[0]), y2 = Math.max(draft.a[1], draft.b[1]);
    if (x2 - x1 >= 1 && y2 - y1 >= 1) newRoom([[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);
    draft = null;
    render();
  } else if (draft?.type === 'rect') draft = null;
  drag = null;
});
svg.addEventListener('dblclick', () => { if (tool === 'poly') finishPoly(); });
svg.addEventListener('contextmenu', (e) => e.preventDefault());
svg.addEventListener('wheel', (e) => {
  e.preventDefault();
  const [mx, my] = toWorld(e);
  const k = Math.exp(e.deltaY * 0.0015);
  const nw = Math.max(5, Math.min(500, view.w * k));
  const f = nw / view.w;
  view = { x: mx - (mx - view.x) * f, y: my - (my - view.y) * f, w: nw, h: view.h * f };
  applyView();
}, { passive: false });

function finishPoly() {
  if (draft?.type === 'poly') {
    const pts = draft.pts.filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
    if (pts.length >= 3) newRoom(pts);
  }
  draft = null;
  render();
}

function newRoom(poly, preset = {}) {
  pushUndo();
  const isCampus = floor()?.style === 'campus';
  const n = doc.rooms.filter((r) => r.floor_id === floorId).length + 1;
  const r = {
    id: uid(isCampus ? 'c' : 'r'),
    floor_id: floorId,
    code: isCampus ? `B${n}` : `RM${n}`,
    name: preset.name || (isCampus ? `อาคารใหม่ ${n}` : `ห้องใหม่ ${n}`),
    short_name: preset.short_name || null,
    kind: preset.kind || (isCampus ? 'building' : 'service'),
    polygon: poly,
    door_node_id: null,
    color: preset.color ?? (isCampus ? PASTEL_SWATCHES[n % 6][0] : null),
    height: preset.height ?? (isCampus ? 6.5 : undefined),
    levels: preset.levels ?? (isCampus ? 3 : undefined),
    decor: preset.decor ?? null,
    capacity: 20,
    seats: false,
    desk: null,
  };
  doc.rooms.push(r);
  markDirty();
  setTool('select');
  select('room', r.id);
  toast(`สร้าง "${r.name}" แล้ว — ปรับขนาด/ความสูง/สีทางขวาได้เลย`);
}

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  const mod = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();
  if (mod && k === 's') { e.preventDefault(); save(); return; }
  if (mod && k === 'z') { e.preventDefault(); undo(); return; }
  if (mod && k === 'd' && sel?.type === 'room') { e.preventDefault(); duplicateRoom(roomById(sel.id)); return; }
  if (k === 'delete' || k === 'backspace') { e.preventDefault(); deleteSelected(); }
  else if (k === 'escape') {
    if (draft || roadChainNode) { draft = null; roadChainNode = null; render(); }
    else select(null);
  } else if (k === 'enter') {
    if (tool === 'poly') finishPoly();
    else if (roadChainNode) { roadChainNode = null; draft = null; render(); }
  } else if ({ v: 'select', r: 'rect', p: 'poly', '1': 'road_main', '2': 'road_inner', '3': 'road_path', n: 'node', d: 'door' }[k]) {
    setTool({ v: 'select', r: 'rect', p: 'poly', '1': 'road_main', '2': 'road_inner', '3': 'road_path', n: 'node', d: 'door' }[k]);
  } else if (k === 'f') fitView();
});

// ------------------------------------------------------------------ แผงด้านขวา (Inspector)
document.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => switchTab(b.dataset.tab); });
function switchTab(t) {
  tab = t;
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
  renderPanel();
}

function renderPanel() {
  if (!doc) return;
  const body = $('#pbody');
  if (tab === 'props') body.innerHTML = propsHtml();
  else if (tab === 'mapping') body.innerHTML = mappingHtml();
  else if (tab === 'route') body.innerHTML = routeHtml();
  else body.innerHTML = floorHtml();
  bindPanel(body);
}

const opt = (v, label, cur) => `<option value="${esc(v)}" ${String(cur ?? '') === String(v) ? 'selected' : ''}>${esc(label)}</option>`;
const roomOptions = (cur, blank = '— ไม่ระบุ —') => opt('', blank, cur) + doc.floors.map((f) =>
  `<optgroup label="${esc(f.name)}">${doc.rooms.filter((r) => r.floor_id === f.id && r.kind !== 'corridor').map((r) => opt(r.id, r.name, cur)).join('')}</optgroup>`).join('');

function propsHtml() {
  let h = '';
  const f = floor();
  const isCampus = f?.style === 'campus';
  const r = sel?.type === 'room' ? roomById(sel.id) : null;
  const n = sel?.type === 'node' ? nodeById(sel.id) : null;
  const e = sel?.type === 'edge' ? doc.edges.find((x) => x.id === sel.id) : null;

  if (r) {
    const b = bbox(r.polygon);
    const curW = round(b.x2 - b.x1), curL = round(b.y2 - b.y1);
    const curH = r.height ?? (r.link_floor ? 6 : 4);
    const curLv = r.levels ?? Math.max(1, Math.round(curH / 2.6));
    const door = nodeById(r.door_node_id);

    h += `<div class="ptitle">
        <span>${r.kind === 'building' ? '🏢 ตั้งค่าอาคาร / พื้นที่' : '🚪 ตั้งค่าห้อง'}</span>
        <div style="display:flex;gap:4px">
          <button class="btn" data-act="dup" title="คัดลอก (Ctrl+D)">คัดลอก</button>
          <button class="btn ghost" data-act="del" style="color:#dc2626">ลบ</button>
        </div>
      </div>
      <label class="field"><span>ชื่อเต็ม</span><input data-room="name" value="${esc(r.name)}"></label>
      <div class="grid2">
        <label class="field"><span>ป้ายชื่อย่อบนแผนที่</span><input data-room="short_name" value="${esc(r.short_name || '')}" placeholder="${esc(r.name)}"></label>
        <label class="field"><span>รหัส</span><input data-room="code" value="${esc(r.code || '')}"></label>
      </div>`;

    // ส่วนปรับขนาด กว้าง × ยาว + หมุนองศา
    h += `<div class="ptitle" style="font-size:13.5px;margin-top:8px">📐 ขนาดกว้าง × ยาว และมุมหมุน</div>
      <div class="grid2">
        <label class="field"><span>กว้างแนวนอน X (ม.)</span><input type="number" step="0.5" min="1" id="dimW" value="${curW}"></label>
        <label class="field"><span>ยาวแนวตั้ง Y (ม.)</span><input type="number" step="0.5" min="1" id="dimL" value="${curL}"></label>
      </div>
      <div class="mini-btns">
        <button type="button" data-rot="-45">↺ -45°</button>
        <button type="button" data-rot="-15">↺ -15°</button>
        <button type="button" data-rot="-5">-5°</button>
        <button type="button" data-rot="5">+5°</button>
        <button type="button" data-rot="15">↻ +15°</button>
        <button type="button" data-rot="90">↻ 90°</button>
      </div>`;

    // ส่วนปรับความสูง 3D และจำนวนชั้นหน้าต่าง
    if (r.kind === 'building') {
      h += `<div class="ptitle" style="font-size:13.5px">🏗️ ความสูงตึก 3D และจำนวนชั้น</div>
        <label class="field"><span>ความสูงตึก (เมตร)</span>
          <div class="range-row">
            <input type="range" min="0.5" max="32" step="0.5" data-room-num="height" value="${curH}">
            <input type="number" min="0.5" max="50" step="0.5" data-room-num="height" value="${curH}">
          </div>
        </label>
        <label class="field"><span>จำนวนชั้นหน้าต่าง (ชั้น)</span>
          <div class="range-row">
            <input type="range" min="1" max="16" step="1" data-room-num="levels" value="${curLv}">
            <input type="number" min="1" max="30" step="1" data-room-num="levels" value="${curLv}">
          </div>
        </label>`;
    }

    // จานสีพาสเทล 2.5D Anime
    h += `<div class="field"><span>🎨 สีพาสเทล (2.5D Anime)</span>
        <div class="swatches">
          ${PASTEL_SWATCHES.map(([col, lbl]) => `<button type="button" class="swatch ${String(r.color || '').toLowerCase() === col ? 'on' : ''}" data-swatch="${col}" title="${lbl}" style="background:${col}"></button>`).join('')}
          <input type="color" data-room="color" value="${esc(r.color || ROOM_FILL[r.kind] || '#f07ab8')}" style="width:32px;height:26px;padding:1px;border-radius:8px;cursor:pointer" title="เลือกสีเอง">
        </div>
      </div>`;

    h += `<label class="field"><span>รูปแบบพิเศษ / ของตกแต่ง</span><select data-room="decor">
        ${opt('', 'อาคารปกติ (มีหน้าต่างและป้ายชื่อ)', r.decor)}
        ${opt('quiet', 'อาคารย่อย/โกดัง (ซ่อนป้ายชื่อเมื่อซูมออก)', r.decor)}
        ${opt('parking', '🅿️ ลานจอดรถ (ตีช่องจอด + รถพาสเทล)', r.decor)}
        ${opt('pond', '💧 วงเวียนสระน้ำ', r.decor)}
        ${opt('roundabout', '🌿 วงเวียนต้นไม้', r.decor)}
        ${opt('field', '🏀 ลานกีฬา / สนามบาส', r.decor)}
        ${opt('carport', '🚘 โรงจอดรถมีหลังคา', r.decor)}
        ${opt('sign', '🪧 ป้ายชื่อโรงพยาบาล + แปลงดอกไม้', r.decor)}
        ${opt('flag', '🇹🇭 เสาธงชาติไทย', r.decor)}
        ${opt('buddha', '🙏 หอพระพุทธรูป', r.decor)}
        ${opt('pharmacy', '💊 ชั้นวางยา (ภายในอาคาร)', r.decor)}
        ${opt('cashier', '🏦 ห้องการเงิน (ภายในอาคาร)', r.decor)}
        ${opt('dental', '🦷 ห้องทันตกรรม (ภายในอาคาร)', r.decor)}
        ${opt('beds', '🛏️ เตียงรักษา (ภายในอาคาร)', r.decor)}
      </select></label>`;

    if (r.kind === 'building') {
      h += `<label class="field"><span>คลิกตึกนี้แล้วเปิดชั้นภายใน</span><select data-room="link_floor">
        ${opt('', '— ไม่มีแผนที่ภายใน —', r.link_floor)}
        ${doc.floors.filter((x) => x.style !== 'campus').map((x) => opt(x.id, `${doc.buildings.find((b0) => b0.id === x.building_id)?.name || ''} ${x.name}`, r.link_floor)).join('')}
      </select></label>`;
    } else {
      h += `<label class="field"><span>ประเภทห้อง</span><select data-room="kind">${Object.entries(KIND_LABEL).map(([k, v]) => opt(k, v, r.kind)).join('')}</select></label>
        <div class="grid2">
          <label class="field"><span>รองรับ (คน)</span><input type="number" min="1" data-room="capacity" value="${r.capacity ?? 10}"></label>
          <label class="field"><span>เคาน์เตอร์</span><select data-room="desk">${opt('', 'ไม่มี', r.desk)}${opt('n', 'ด้านบน', r.desk)}${opt('s', 'ด้านล่าง', r.desk)}${opt('w', 'ด้านซ้าย', r.desk)}${opt('e', 'ด้านขวา', r.desk)}</select></label>
        </div>
        <label class="check"><input type="checkbox" data-room="seats" ${r.seats ? 'checked' : ''}> วาดเก้าอี้นั่งรอ</label>`;
    }

    h += `<div class="field"><span>จุดทางเข้า / ประตูเชื่อมถนน</span>
      ${door ? `<div class="okmsg">${esc(door.name || NODE_KIND[door.kind])} (${door.x}, ${door.y})</div>` : '<div class="muted" style="margin-bottom:4px">ยังไม่ได้ผูกประตู (ไม่บังคับสำหรับภาพรวม)</div>'}
      <button class="btn" data-act="doorTool">กำหนดจุดประตูทางเข้า</button></div>`;
  } else if (n) {
    const deg = doc.edges.filter((x) => x.node_a === n.id || x.node_b === n.id).length;
    h += `<div class="ptitle">📍 จุดถนน / ทางเดิน <button class="btn ghost" data-act="del" style="color:#dc2626">ลบจุด</button></div>
      <label class="field"><span>ชนิดจุด</span><select data-node="kind">${Object.entries(NODE_KIND).map(([k, v]) => opt(k, v, n.kind)).join('')}</select></label>
      <label class="field"><span>ป้ายกำกับปลายถนน (เช่น "← ไปแม่สาย")</span><input data-node="name" value="${esc(n.name || '')}"></label>
      ${['elevator', 'stairs', 'ramp', 'entrance', 'exit', 'portal'].includes(n.kind) ? `<label class="field"><span>กลุ่มเชื่อมข้ามชั้น (เช่น LIFT_A)</span><input data-node="link_group" value="${esc(n.link_group || '')}"></label>` : ''}
      <div class="grid2">
        <label class="field"><span>X (ม.)</span><input type="number" step="0.5" data-node="x" value="${n.x}"></label>
        <label class="field"><span>Y (ม.)</span><input type="number" step="0.5" data-node="y" value="${n.y}"></label>
      </div>
      <div class="${deg ? 'okmsg' : 'warn'}">เชื่อมกับถนน/ทางเดิน ${deg} เส้น</div>`;
  } else if (e) {
    const a = nodeById(e.node_a), b = nodeById(e.node_b);
    const len = a && b ? Math.hypot(a.x - b.x, a.y - b.y).toFixed(1) : '-';
    h += `<div class="ptitle">🛣️ เส้นถนน / ทางเดิน <button class="btn ghost" data-act="del" style="color:#dc2626">ลบเส้นนี้</button></div>
      <div class="muted" style="margin-bottom:10px">ความยาว ${len} เมตร</div>
      <label class="field"><span>รูปแบบถนน</span><select data-edge="kind">
        ${opt('road', '🛣️ ถนนหลัก (กว้าง 14 ม. + ต้นมะพร้าวข้างทาง)', e.kind)}
        ${opt('walk', '🚗 ถนนภายใน รพ. / ทางเดินหลัก (6.2 ม.)', e.kind)}
        ${opt('path', '🚶 ทางเดินเท้าเข้าตึก (3.2 ม.)', e.kind)}
        ${opt('ramp', '♿ ทางลาด', e.kind)}
        ${opt('stairs', '🪜 บันได', e.kind)}
      </select></label>
      <label class="check"><input type="checkbox" data-edge="accessible" ${e.accessible !== false && e.kind !== 'stairs' ? 'checked' : ''}> รถเข็นผ่านได้</label>`;
  } else {
    h += `<div class="ptitle">${esc(f?.name || '')}</div>
      <label class="check"><input type="checkbox" data-ui="snap" ${snap ? 'checked' : ''}> ดูดเข้ากริด 0.5 เมตรอัตโนมัติ</label>`;

    if (isCampus) {
      h += `<div class="ptitle" style="font-size:14px">⚡ วางวัตถุสำเร็จรูปลงกลางจอทันที</div>
        <div class="mini-btns">
          <button type="button" data-quick="building">🏢 + เพิ่มอาคารใหม่</button>
          <button type="button" data-quick="parking">🅿️ + เพิ่มลานจอดรถ</button>
          <button type="button" data-quick="pond">💧 + เพิ่มวงเวียนสระน้ำ</button>
          <button type="button" data-quick="roundabout">🌿 + เพิ่มวงเวียนเล็ก</button>
          <button type="button" data-quick="field">🏀 + เพิ่มลานกีฬา</button>
          <button type="button" data-quick="sign">🪧 + เพิ่มป้ายชื่อ</button>
        </div>`;
    }

    h += `<div class="ptitle" style="font-size:14px">💡 วิธีปรับให้ตรงสถานที่จริงแบบง่าย</div>
      <ol style="padding-left:18px;font-size:12.8px;line-height:1.65;margin:0;color:var(--ink-2)">
        <li>กดปุ่ม <b>🛰️ ภาพดาวเทียม</b> ด้านบนเพื่อเปิดภาพ Google Maps ของ มฟล. (หรืออัปโหลดภาพใหม่ได้ที่แท็บ <b>ภาพดาวเทียม/ชั้น</b>)</li>
        <li>คลิกตึกแล้วลาก <b>จุดกลมสีเขียว</b> ที่ขอบตึกเพื่อยืด/หดความกว้างยาว หรือปรับตัวเลข/ความสูง/สีทางขวา</li>
        <li>กดเลือกแปรง <b>🛣️ ถนนหลัก</b> หรือ <b>🚗 ถนนใน</b> ทางซ้าย แล้วคลิกไล่ตามแนวถนนบนภาพดาวเทียม (คลิกขวาเพื่อจบเส้น)</li>
        <li>ดูผลลัพธ์ในจอ <b>พรีวิว 3D Anime สด</b> คู่กัน แล้วกด <b>💾 บันทึกแผนที่</b> ได้ทันที!</li>
      </ol>
      <p class="kbd" style="margin-top:12px">คีย์ลัด: V เลือก · R วาดตึก · P หลายมุม · 1 ถนนหลัก · 2 ถนนใน · 3 ทางเดิน · Ctrl+Z ย้อนกลับ · Ctrl+D คัดลอกตึก · Ctrl+S บันทึก</p>`;
  }
  return h;
}

function floorHtml() {
  const f = floor();
  const b = doc.buildings.find((x) => x.id === f.building_id);
  const ov = ensureOverlay(f);
  return `<div class="ptitle">🛰️ ภาพดาวเทียม Google Maps ทาบพื้นหลัง</div>
    <p class="muted" style="font-size:12.5px;margin-top:0">ใช้ทาบเพื่อลากตึกและถนนให้ตรงของจริง (ภาพนี้แสดงเฉพาะในหน้าแก้ไข ไม่ไปรกในหน้า 3D)</p>
    <label class="check"><input type="checkbox" data-ov="visible" ${ov.visible ? 'checked' : ''}> แสดงภาพทาบพื้นหลัง</label>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      <button class="btn" type="button" data-act="upload">📂 เลือกรูปจากเครื่อง</button>
      ${f.id === 'flr_campus' ? '<button class="btn ghost" type="button" data-act="resetMchSat">🎯 ค่าเริ่มต้นดาวเทียม มฟล.</button>' : ''}
    </div>
    <label class="field"><span>ความโปร่งใส (${Math.round((ov.opacity ?? 0.55) * 100)}%)</span>
      <input type="range" min="0.1" max="1" step="0.05" data-ov="opacity" value="${ov.opacity ?? 0.55}">
    </label>
    <div class="grid2">
      <label class="field"><span>เลื่อนซ้าย-ขวา X</span><input type="number" step="2" data-ov="x" value="${ov.x ?? 0}"></label>
      <label class="field"><span>เลื่อนบน-ล่าง Y</span><input type="number" step="2" data-ov="y" value="${ov.y ?? 0}"></label>
    </div>
    <div class="grid2">
      <label class="field"><span>ขยายสเกลภาพ</span><input type="number" step="0.02" min="0.05" max="10" data-ov="scale" value="${ov.scale ?? 1}"></label>
      <label class="field"><span>หมุนภาพ (องศา)</span><input type="number" step="1" min="-180" max="180" data-ov="rot" value="${ov.rot ?? 0}"></label>
    </div>
    <div class="mini-btns">
      <button type="button" data-ov-rot="-90">หมุน -90°</button>
      <button type="button" data-ov-rot="0">0°</button>
      <button type="button" data-ov-rot="90">+90°</button>
      <button type="button" data-ov-rot="180">180°</button>
    </div>
    <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
    <div class="ptitle">ขนาดพื้นที่แผนที่ (เมตร)</div>
    <label class="field"><span>ชื่ออาคาร/กลุ่ม</span><input data-b="name" value="${esc(b?.name || '')}"></label>
    <div class="grid2">
      <label class="field"><span>ชื่อชั้น</span><input data-f="name" value="${esc(f.name)}"></label>
      <label class="field"><span>ลำดับชั้น</span><input type="number" data-f="level" value="${f.level}"></label>
    </div>
    <div class="grid2">
      <label class="field"><span>กว้าง X (เมตร)</span><input type="number" min="10" max="600" data-f="width" value="${f.width}"></label>
      <label class="field"><span>ยาว Y (เมตร)</span><input type="number" min="10" max="600" data-f="height" value="${f.height}"></label>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      <button class="btn" type="button" data-act="addFloor">+ เพิ่มชั้นในอาคารนี้</button>
      <button class="btn" type="button" data-act="addBuilding">+ เพิ่มอาคารใหม่</button>
      <button class="btn ghost" type="button" data-act="delFloor" style="color:#dc2626">ลบชั้นนี้</button>
    </div>`;
}

function mappingHtml() {
  let h = `<div class="ptitle">จับคู่หน่วยบริการ HOSxP <button class="btn" data-act="addMap">+ เพิ่มรายการ</button></div>
    <p class="muted" style="font-size:13px;margin-top:0">ผูก depcode จาก HOSxP เข้ากับห้องบริการและจุดนั่งรอ</p>`;
  doc.mapping.forEach((m, i) => {
    h += `<div class="maprow">
      <div class="grid2">
        <label class="field"><span>รหัส HOSxP</span><input data-map="${i}" data-k="depcode" value="${esc(m.depcode || '')}"></label>
        <label class="field"><span>ชื่อหน่วยบริการ</span><input data-map="${i}" data-k="dep_name" value="${esc(m.dep_name || '')}"></label>
      </div>
      <label class="field"><span>ห้องบริการ</span><select data-map="${i}" data-k="room_id">${roomOptions(m.room_id)}</select></label>
      <label class="field"><span>จุดนั่งรอ</span><select data-map="${i}" data-k="wait_room_id">${roomOptions(m.wait_room_id, '— รอหน้าห้อง —')}</select></label>
      <div class="grid3">
        <label class="field"><span>ขั้นตอน</span><select data-map="${i}" data-k="stage">${Object.entries(STAGES).map(([k, v]) => opt(k, v, m.stage)).join('')}</select></label>
        <label class="field"><span>ช่องบริการ</span><input type="number" min="1" data-map="${i}" data-k="servers" value="${m.servers ?? 1}"></label>
        <label class="field"><span>นาที/คน</span><input type="number" min="1" step="0.5" data-map="${i}" data-k="avg_service_min" value="${m.avg_service_min ?? 5}"></label>
      </div>
      <div style="display:flex;justify-content:flex-end"><button class="btn ghost" data-act="delMap" data-i="${i}">ลบ</button></div>
    </div>`;
  });
  return h;
}

function routeHtml() {
  const st = routeHtml.state || (routeHtml.state = { from: '', to: '', acc: false });
  const problems = checkMap();
  let h = `<div class="ptitle">ทดสอบการค้นหาเส้นทาง</div>
    <label class="field"><span>จากห้อง (เว้นว่าง = ทางเข้าหลัก)</span><select data-rt="from">${roomOptions(st.from, '— ทางเข้าหลัก —')}</select></label>
    <label class="field"><span>ไปยังห้อง</span><select data-rt="to">${roomOptions(st.to, '— เลือกปลายทาง —')}</select></label>
    <label class="check"><input type="checkbox" data-rt="acc" ${st.acc ? 'checked' : ''}> ผู้ใช้รถเข็น (เลี่ยงบันได)</label>
    <button class="btn primary" data-act="runRoute">นำทางทดสอบ</button>`;
  if (testRoute) {
    h += testRoute.ok
      ? `<div class="okmsg" style="margin-top:10px">พบเส้นทาง ระยะรวมประมาณ <b>${testRoute.distance} ม.</b></div>`
      : `<div class="warn" style="margin-top:10px">ไม่พบเส้นทาง: ${esc(testRoute.reason || '')}</div>`;
  }
  h += `<div class="ptitle" style="margin-top:18px">รายการตรวจสอบ (${problems.length})</div>`;
  h += problems.length ? problems.map((p) => `<div class="warn">${esc(p)}</div>`).join('') : '<div class="okmsg">จุดนำทางและห้องเชื่อมกันครบถ้วน</div>';
  return h;
}

function bindPanel(body) {
  body.querySelectorAll('[data-room]').forEach((el) => {
    el.oninput = el.onchange = () => {
      const r = roomById(sel.id);
      const k = el.dataset.room;
      r[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value || null;
      markDirty(); render();
    };
  });
  body.querySelectorAll('[data-room-num]').forEach((el) => {
    el.oninput = el.onchange = () => {
      const r = roomById(sel.id);
      const k = el.dataset.roomNum;
      const val = Number(el.value);
      r[k] = val;
      body.querySelectorAll(`[data-room-num="${k}"]`).forEach((peer) => { if (peer !== el) peer.value = val; });
      markDirty(); render();
    };
  });
  body.querySelectorAll('[data-swatch]').forEach((el) => {
    el.onclick = () => {
      pushUndo();
      const r = roomById(sel.id);
      r.color = el.dataset.swatch;
      markDirty(); render(); renderPanel();
    };
  });
  const dimW = $('#dimW', body), dimL = $('#dimL', body);
  if (dimW && dimL) {
    const applyDim = () => {
      pushUndo();
      const r = roomById(sel.id);
      scaleRoomBox(r, Number(dimW.value) || 4, Number(dimL.value) || 4);
      markDirty(); render();
    };
    dimW.onchange = applyDim;
    dimL.onchange = applyDim;
  }
  body.querySelectorAll('[data-rot]').forEach((el) => {
    el.onclick = () => {
      pushUndo();
      rotateRoom(roomById(sel.id), Number(el.dataset.rot));
      markDirty(); render(); renderPanel();
    };
  });
  body.querySelectorAll('[data-quick]').forEach((el) => {
    el.onclick = () => {
      const kind = el.dataset.quick;
      const cx = snapV(view.x + view.w / 2), cy = snapV(view.y + view.h / 2);
      const rect = (w, h) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
      if (kind === 'building') newRoom(rect(28, 18), { name: 'อาคารใหม่', height: 7, levels: 3, color: '#f07ab8' });
      else if (kind === 'parking') newRoom(rect(34, 24), { name: 'ลานจอดรถใหม่', height: 0.15, levels: 1, decor: 'parking', color: '#b0bec5' });
      else if (kind === 'pond') newRoom(rect(28, 28), { name: 'วงเวียนสระน้ำ', height: 0.3, levels: 1, decor: 'pond', color: '#38bdf8' });
      else if (kind === 'roundabout') newRoom(rect(16, 16), { name: 'วงเวียน', height: 0.3, levels: 1, decor: 'roundabout', color: '#5cc26c' });
      else if (kind === 'field') newRoom(rect(26, 36), { name: 'ลานกีฬา', height: 0.15, levels: 1, decor: 'field', color: '#f2b38f' });
      else if (kind === 'sign') newRoom(rect(14, 7), { name: 'ป้ายอาคาร', short_name: 'รพ.ศูนย์การแพทย์ มฟล.', height: 3.2, levels: 1, decor: 'sign', color: '#f07ab8' });
    };
  });
  body.querySelectorAll('[data-node]').forEach((el) => {
    el.oninput = el.onchange = () => {
      const n = nodeById(sel.id);
      const k = el.dataset.node;
      n[k] = el.type === 'number' ? Number(el.value) : el.value || null;
      markDirty(); render();
    };
  });
  body.querySelectorAll('[data-edge]').forEach((el) => {
    el.onchange = () => {
      pushUndo();
      const e = doc.edges.find((x) => x.id === sel.id);
      e[el.dataset.edge] = el.type === 'checkbox' ? el.checked : el.value;
      if (e.kind === 'stairs') e.accessible = false;
      markDirty(); render(); renderPanel();
    };
  });
  body.querySelectorAll('[data-ov]').forEach((el) => {
    el.oninput = el.onchange = () => {
      const ov = ensureOverlay(floor());
      const k = el.dataset.ov;
      ov[k] = el.type === 'checkbox' ? el.checked : Number(el.value);
      updateHeaderButtons();
      markDirty(); render();
      if (k === 'opacity') renderPanel();
    };
  });
  body.querySelectorAll('[data-ov-rot]').forEach((el) => {
    el.onclick = () => {
      const ov = ensureOverlay(floor());
      ov.rot = Number(el.dataset.ovRot);
      markDirty(); render(); renderPanel();
    };
  });
  body.querySelectorAll('[data-map]').forEach((el) => {
    el.onchange = () => {
      const m = doc.mapping[Number(el.dataset.map)];
      const k = el.dataset.k;
      m[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value || null;
      markDirty(); render();
    };
  });
  body.querySelectorAll('[data-b]').forEach((el) => {
    el.onchange = () => { const b = doc.buildings.find((x) => x.id === floor().building_id); b[el.dataset.b] = el.value; markDirty(); fillSelectors(); };
  });
  body.querySelectorAll('[data-f]').forEach((el) => {
    el.onchange = () => {
      const f = floor();
      f[el.dataset.f] = el.type === 'number' ? Number(el.value) : el.value;
      markDirty(); render(true); fillSelectors();
    };
  });
  body.querySelectorAll('[data-rt]').forEach((el) => {
    el.onchange = () => { routeHtml.state[el.dataset.rt] = el.type === 'checkbox' ? el.checked : el.value; };
  });
  body.querySelectorAll('[data-ui]').forEach((el) => {
    el.onchange = () => { if (el.dataset.ui === 'snap') snap = el.checked; else nodeKind = el.value; };
  });
  body.querySelectorAll('[data-act]').forEach((el) => { el.onclick = () => action(el.dataset.act, el); });
}

async function action(act, el) {
  if (act === 'del') deleteSelected();
  else if (act === 'dup' && sel?.type === 'room') duplicateRoom(roomById(sel.id));
  else if (act === 'doorTool') { const keep = sel; setTool('door'); sel = keep; render(); $('#hint').textContent = 'คลิกจุดถนน/ทางเดินที่เป็นทางเข้าของตึกนี้'; }
  else if (act === 'upload') $('#planFile').click();
  else if (act === 'resetMchSat') {
    floor().overlay = { ...DEFAULT_MCH_OVERLAY };
    updateHeaderButtons();
    markDirty(); render(); renderPanel();
    toast('รีเซ็ตตำแหน่งภาพดาวเทียม มฟล. เรียบร้อย');
  } else if (act === 'addMap') {
    doc.mapping.push({ id: uid('m'), depcode: '', dep_name: '', room_id: null, wait_room_id: null, is_default: true, stage: 'other', priority: 50, servers: 1, avg_service_min: 5 });
    markDirty(); renderPanel();
  } else if (act === 'delMap') {
    doc.mapping.splice(Number(el.dataset.i), 1); markDirty(); renderPanel();
  } else if (act === 'runRoute') {
    const st = routeHtml.state;
    if (!st.to) { toast('เลือกห้องปลายทางก่อน'); return; }
    testRoute = await api('/api/admin/route-test', { method: 'POST', body: JSON.stringify({ doc, from: st.from || null, to: st.to, accessible: st.acc }) });
    if (testRoute.ok && testRoute.points.length && !testRoute.points.some((p) => p[0] === floorId)) {
      floorId = testRoute.points[0][0]; fillSelectors(); fitView();
    }
    render(); renderPanel();
  } else if (act === 'addBuilding') {
    pushUndo();
    const b = { id: uid('b'), code: `B${doc.buildings.length + 1}`, name: `อาคารใหม่ ${doc.buildings.length + 1}`, sort: doc.buildings.length + 1 };
    doc.buildings.push(b);
    const f = { id: uid('f'), building_id: b.id, level: 1, name: 'ชั้น 1', width: 60, height: 40, plan_image: null, plan_opacity: 0.5 };
    doc.floors.push(f);
    floorId = f.id; markDirty(); fillSelectors(); fitView(); render(true); renderPanel();
  } else if (act === 'addFloor') {
    pushUndo();
    const cur = floor();
    const levels = doc.floors.filter((x) => x.building_id === cur.building_id).map((x) => x.level);
    const lv = Math.max(...levels) + 1;
    const f = { id: uid('f'), building_id: cur.building_id, level: lv, name: `ชั้น ${lv}`, width: cur.width, height: cur.height, plan_image: null, plan_opacity: 0.5 };
    doc.floors.push(f);
    floorId = f.id; markDirty(); fillSelectors(); render(true); renderPanel();
  } else if (act === 'delFloor') {
    const f = floor();
    if (doc.floors.length <= 1) { toast('ต้องมีอย่างน้อย 1 ชั้น'); return; }
    if (!confirm(`ต้องการลบ "${f.name}" ทั้งหมดหรือไม่?`)) return;
    pushUndo();
    const nodeIds = new Set(doc.nodes.filter((n) => n.floor_id === f.id).map((n) => n.id));
    const roomIds = new Set(doc.rooms.filter((r) => r.floor_id === f.id).map((r) => r.id));
    doc.nodes = doc.nodes.filter((n) => !nodeIds.has(n.id));
    doc.edges = doc.edges.filter((e) => !nodeIds.has(e.node_a) && !nodeIds.has(e.node_b));
    doc.rooms = doc.rooms.filter((r) => !roomIds.has(r.id));
    doc.floors = doc.floors.filter((x) => x.id !== f.id);
    floorId = doc.floors[0].id; markDirty(); fillSelectors(); fitView(); render(true); renderPanel();
  }
}

// อัปโหลดรูปแปลน / ภาพแคป Google Maps จากเครื่องโดยตรง (ไม่ต้องพึ่ง Backend!)
$('#planFile').onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      // ย่อขนาดภาพไม่ให้เกิน 1400px เพื่อเซฟลง JSON ได้ลื่นไหลไม่หนักไฟล์
      const maxDim = 1400;
      let w = img.width, h = img.height;
      if (Math.max(w, h) > maxDim) {
        const k = maxDim / Math.max(w, h);
        w = Math.round(w * k); h = Math.round(h * k);
      }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      const dataUrl = c.toDataURL('image/jpeg', 0.82);
      const f = floor();
      const scale = round(f.width / Math.max(1, w));
      f.overlay = { src: dataUrl, x: 0, y: 0, scale, rot: 0, opacity: 0.55, visible: true };
      updateHeaderButtons();
      markDirty();
      switchTab('floor');
      render();
      toast('วางภาพทาบพื้นหลังเรียบร้อย! ปรับตำแหน่ง/หมุนภาพในแถบขวาได้เลย');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
  e.target.value = '';
};

function checkMap() {
  const out = [];
  const adj = new Map(doc.nodes.map((n) => [n.id, []]));
  for (const e of doc.edges) { adj.get(e.node_a)?.push(e.node_b); adj.get(e.node_b)?.push(e.node_a); }
  for (const n of doc.nodes) {
    if (n.floor_id !== floorId) continue;
    if (!(adj.get(n.id) || []).length) out.push(`จุด (${n.x}, ${n.y}) ยังไม่ได้เชื่อมกับเส้นทางใด`);
  }
  return out.slice(0, 25);
}

initPreview3D();
load().catch((err) => toast('โหลดแผนที่ไม่สำเร็จ: ' + err.message, 6000));
