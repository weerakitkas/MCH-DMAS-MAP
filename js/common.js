export const $ = (sel, root = document) => root.querySelector(sel);

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function localRouteTest(doc, fromRoomId, toRoomId, accessibleOnly) {
  const nodes = new Map((doc.nodes || []).map((n) => [n.id, n]));
  const rooms = new Map((doc.rooms || []).map((r) => [r.id, r]));
  const adj = new Map((doc.nodes || []).map((n) => [n.id, []]));
  for (const e of doc.edges || []) {
    if (accessibleOnly && (e.accessible === false || e.kind === 'stairs')) continue;
    const a = nodes.get(e.node_a), b = nodes.get(e.node_b);
    if (!a || !b) continue;
    const w = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    adj.get(a.id).push([b.id, w]);
    adj.get(b.id).push([a.id, w]);
  }
  const groups = {};
  for (const n of doc.nodes || []) {
    if (accessibleOnly && n.kind === 'stairs') continue;
    if (n.link_group && ['elevator', 'stairs', 'ramp', 'entrance', 'exit', 'portal'].includes(n.kind)) {
      (groups[n.link_group] ||= []).push(n.id);
    }
  }
  for (const ids of Object.values(groups)) {
    for (const a of ids) for (const b of ids) if (a !== b) adj.get(a)?.push([b, 8]);
  }
  const nearest = (r) => {
    if (!r) return null;
    if (r.door_node_id && nodes.has(r.door_node_id)) return r.door_node_id;
    const poly = r.polygon || [];
    if (!poly.length) return null;
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
    const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    let best = null, bd = 1e9;
    for (const n of nodes.values()) {
      if (n.floor_id === r.floor_id) {
        const d = Math.hypot(n.x - cx, n.y - cy);
        if (d < bd) { bd = d; best = n.id; }
      }
    }
    return best;
  };
  const toRoom = rooms.get(toRoomId);
  const endId = nearest(toRoom);
  if (!endId) return { ok: false, reason: 'ห้องปลายทางยังไม่มีจุดนำทางในชั้นเดียวกัน' };
  let starts = [];
  if (fromRoomId && rooms.has(fromRoomId)) {
    const s = nearest(rooms.get(fromRoomId));
    if (s) starts = [s];
  } else {
    starts = (doc.nodes || []).filter((n) => n.kind === 'entrance' || n.kind === 'gate').map((n) => n.id);
  }
  if (!starts.length) return { ok: false, reason: 'ไม่พบจุดเริ่มต้น (ทางเข้าอาคาร หรือ ประตูโรงพยาบาล)' };

  const dist = new Map(), prev = new Map(), open = new Set(starts);
  for (const s of starts) dist.set(s, 0);
  while (open.size) {
    let u = null, best = Infinity;
    for (const k of open) { const d = dist.get(k) ?? Infinity; if (d < best) { best = d; u = k; } }
    if (u === null) break;
    if (u === endId) break;
    open.delete(u);
    for (const [v, w] of adj.get(u) || []) {
      const nd = best + w;
      if (nd < (dist.get(v) ?? Infinity)) { dist.set(v, nd); prev.set(v, u); open.add(v); }
    }
  }
  if (!dist.has(endId)) return { ok: false, reason: 'เส้นทางขาด — เดินไปไม่ถึงห้องปลายทาง' };
  const seq = [endId];
  while (prev.has(seq[0])) seq.unshift(prev.get(seq[0]));
  const points = seq.map((id) => { const n = nodes.get(id); return [n.floor_id, n.x, n.y]; });
  return { ok: true, distance: Math.round(dist.get(endId)), points, steps: seq.map((id) => nodes.get(id)?.name).filter(Boolean) };
}

export async function api(url, opts = {}) {
  if (url === '/api/config') {
    return { hospital: 'โรงพยาบาลศูนย์การแพทย์ มหาวิทยาลัยแม่ฟ้าหลวง (MCH)' };
  }
  if (url === '/api/admin/map' && (!opts.method || opts.method === 'GET')) {
    const res = await fetch(`map.json?v=${Date.now()}`);
    const diskDoc = await res.json();
    let draftDoc = null;
    try {
      const raw = localStorage.getItem('mch_map_draft');
      if (raw) draftDoc = JSON.parse(raw);
    } catch { /* ignore */ }
    return { draft: diskDoc, localDraft: draftDoc, versions: [] };
  }
  if (url === '/api/admin/map' && opts.method === 'PUT') {
    try { localStorage.setItem('mch_map_draft', opts.body); } catch { /* quota */ }
    try {
      const res = await fetch('/api/save-map', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc: JSON.parse(opts.body) }),
      });
      if (res.ok) {
        const out = await res.json();
        if (out.ok) {
          try { localStorage.removeItem('mch_map_draft'); } catch { /* ignore */ }
          return { success: true, savedToDisk: true, message: 'บันทึกทับ map.json เรียบร้อยแล้ว' };
        }
      }
    } catch { /* static server fallback */ }
    return { success: true, savedToDisk: false, message: 'บันทึกร่างในเบราว์เซอร์แล้ว (กดดาวน์โหลด JSON หากต้องการไฟล์)' };
  }
  if (url === '/api/admin/publish' && opts.method === 'POST') {
    const data = JSON.parse(opts.body).doc;
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'map.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return { success: true, version: new Date().toLocaleTimeString('th-TH') };
  }
  if (url === '/api/admin/hosxp-departments') {
    return [];
  }
  if (url === '/api/admin/route-test') {
    const body = JSON.parse(opts.body || '{}');
    return localRouteTest(body.doc, body.from, body.to, body.accessible);
  }
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  return res.json();
}

export function toast(msg, ms = 2600) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}
