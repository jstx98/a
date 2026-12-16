/* ============================================================
   nucleo.js · Estado, persistencia y cálculo de enlaces/canalización
   ============================================================ */
(function () {
  const D = window.DATOS;
  const KEY = 'netcad_elqui_v2';
  const S = {};
  const N = { S, links: [], info: {}, canal: null, fibra: null };

  const clone = o => JSON.parse(JSON.stringify(o));
  const fmt = (n, d = 2) => Number(n).toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });
  const clp = n => '$' + Math.round(n).toLocaleString('es-CL');
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function setState(obj) {
    Object.keys(S).forEach(k => delete S[k]);
    Object.assign(S, clone(obj));
    if (!S.riesgos) S.riesgos = clone(D.riesgos);
    S.racks.forEach(r => { r.equipos = r.equipos || []; });
    autoRutaTodas(false);
    // el caso base trae los racks vacíos: se dimensionan y distribuyen automáticamente
    if (S.racks.every(r => r.equipos.length === 0) && window.Racks) {
      N.recalcular();
      S.racks.forEach(r => window.Racks.autoDistribuir(r));
    }
  }
  function load() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* sin storage */ }
    setState(st && st.racks && st.outlets ? st : D.caso);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignorar */ } }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) {} setState(D.caso); N.recalcular(); S.racks.forEach(r => window.Racks.autoDistribuir(r)); autoRutaTodas(true); N.recalcular(); }

  /* ---------- recintos y zonas ---------- */
  function habitacion(x, y) {
    return D.habitaciones.find(h => x >= h.x0 && x < h.x1 && y >= h.y0 && y < h.y1) || null;
  }
  function zonaDe(o) { const h = habitacion(o.x, o.y); return h ? h.zona : (o.x > D.muroEste ? 'pat' : 'of'); }
  function codigoRecinto(o) { const h = habitacion(o.x, o.y); return h ? h.cod : 'OTR'; }
  function nombreRecinto(cod) { const h = D.habitaciones.find(h => h.cod === cod); return h ? h.nombre : cod; }
  function siguienteId(cod) {
    let max = 0;
    S.outlets.forEach(o => { const m = o.id.match(/^(.+)-(\d+)$/); if (m && m[1] === cod) max = Math.max(max, +m[2]); });
    return cod + '-' + String(max + 1).padStart(2, '0');
  }

  /* ---------- rutas ---------- */
  const rackDe = o => S.racks.find(r => r.id === o.rack) || S.racks[0];
  function ptsOutlet(o, rack) { return [{ x: rack.x, y: rack.y }, ...o.ruta, { x: o.x, y: o.y }]; }

  function limpiar(pts) {
    const p = pts.filter((q, i) => i === 0 || dist(q, pts[i - 1]) > 1);
    const out = [p[0]];
    for (let i = 1; i < p.length - 1; i++) {
      const a = out[out.length - 1], b = p[i], c = p[i + 1];
      const colX = Math.abs(a.x - b.x) < 1 && Math.abs(b.x - c.x) < 1, colY = Math.abs(a.y - b.y) < 1 && Math.abs(b.y - c.y) < 1;
      if (!colX && !colY) out.push(b);
    }
    out.push(p[p.length - 1]);
    return out;
  }
  /* Ruta automática ortogonal: rack → troncal (pasillo) → x de la salida → salida */
  function autoRuta(o) {
    const rack = rackDe(o);
    const pts = limpiar([{ x: rack.x, y: rack.y }, { x: rack.x, y: rack.trunkY }, { x: o.x, y: rack.trunkY }, { x: o.x, y: o.y }]);
    o.ruta = pts.slice(1, -1).map(p => ({ x: Math.round(p.x), y: Math.round(p.y) }));
    o.manual = false;
  }
  function autoRutaTodas(forzar) { S.outlets.forEach(o => { if (forzar || !o.manual) autoRuta(o); }); }
  /* Rack de origen por defecto: oficinas → rack principal (MDF, estrella); bodega/patio → rack más cercano */
  function rackCercano(o) {
    const prin = S.racks.find(r => r.principal) || S.racks[0];
    if (zonaDe(o) === 'of') return prin;
    let best = null, bd = 1e9;
    S.racks.forEach(r => { const d = Math.abs(r.x - o.x) + Math.abs(r.y - o.y); if (d < bd) { bd = d; best = r; } });
    return best;
  }

  function beyond(a, b, W) {
    if (a.x <= W && b.x <= W) return 0;
    if (a.x >= W && b.x >= W) return dist(a, b);
    const dx = Math.abs(b.x - a.x); if (dx < 1e-9) return 0;
    return dist(a, b) * (Math.max(a.x, b.x) - W) / dx;
  }

  /* ---------- enlaces ---------- */
  function recalcular() {
    const P = S.params, ppm = S.ppm, links = [], info = {};
    S.outlets.forEach(o => {
      const rack = rackDe(o);
      const pts = ptsOutlet(o, rack);
      let horiz = 0, extH = 0;
      for (let i = 1; i < pts.length; i++) { horiz += dist(pts[i - 1], pts[i]) / ppm; extH += beyond(pts[i - 1], pts[i], D.muroEste) / ppm; }
      const zona = zonaDe(o);
      const tz = zona === 'of' ? P.cielo : P.bandeja;
      const rz = rack.tipo === 'mural' ? P.zRackMural : P.zRackPiso;
      const subida = Math.max(tz - rz, 0);
      const bajada = Math.max(tz - (o.z == null ? 0.4 : o.z), P.minBajada);
      const vert = subida + bajada;
      const perm = horiz + vert;
      const total = perm + P.reservaRack + P.reservaSalida;
      const ext = zona === 'pat' ? extH + bajada + P.reservaSalida : extH;
      const bocas = o.tipo === 'D' ? ['A', 'B'] : ['A'];
      const estado = total > P.maxEnlace ? 'FAIL' : total > P.aviso ? 'WARN' : 'OK';
      info[o.id] = { horiz, vert, perm, total, ext, zona, bajada, subida, estado, rack: rack.id, pts };
      bocas.forEach(b => links.push({
        id: o.id + b, outlet: o.id, tipo: o.tipo, rack: rack.id, recinto: codigoRecinto(o), zona,
        horiz, vert, perm, total, ext, lszh: total - ext, estado
      }));
    });
    N.links = links; N.info = info;
    N.canal = canalizacion();
    return links;
  }

  /* Unión de tramos colineales para no contar dos veces la bandeja compartida */
  function union(segs) {
    const ppm = S.ppm, H = {}, V = {}, otros = [];
    segs.forEach(s => {
      const dx = Math.abs(s.a.x - s.b.x), dy = Math.abs(s.a.y - s.b.y);
      if (dy < 1.5) { const k = Math.round((s.a.y + s.b.y) / 6); (H[k] = H[k] || []).push([Math.min(s.a.x, s.b.x), Math.max(s.a.x, s.b.x)]); }
      else if (dx < 1.5) { const k = Math.round((s.a.x + s.b.x) / 6); (V[k] = V[k] || []).push([Math.min(s.a.y, s.b.y), Math.max(s.a.y, s.b.y)]); }
      else otros.push(s);
    });
    const merge = iv => { iv.sort((p, q) => p[0] - q[0]); const out = []; iv.forEach(i => { const l = out[out.length - 1]; if (l && i[0] <= l[1] + 1.5) l[1] = Math.max(l[1], i[1]); else out.push([i[0], i[1]]); }); return out; };
    const W1 = D.muroOf, W2 = D.muroEste, zx = x => x <= W1 ? 'of' : x <= W2 ? 'bod' : 'pat';
    const res = { of: 0, bod: 0, pat: 0 };
    Object.keys(H).forEach(k => merge(H[k]).forEach(([a, b]) => {
      const cuts = [a, ...[W1, W2].filter(w => w > a && w < b), b];
      for (let i = 0; i < cuts.length - 1; i++) res[zx((cuts[i] + cuts[i + 1]) / 2)] += (cuts[i + 1] - cuts[i]) / ppm;
    }));
    Object.keys(V).forEach(k => merge(V[k]).forEach(([a, b]) => { res[zx(k * 3)] += (b - a) / ppm; }));
    otros.forEach(s => { res[zx((s.a.x + s.b.x) / 2)] += dist(s.a, s.b) / ppm; });
    return res;
  }

  /* Ruta troncal de fibra entre el rack principal y cada rack secundario */
  function rutaFibra(r1, r2) { return limpiar([{ x: r1.x, y: r1.y }, { x: r1.x, y: r1.trunkY }, { x: r2.x, y: r1.trunkY }, { x: r2.x, y: r2.y }]); }

  function canalizacion() {
    const P = S.params, ppm = S.ppm, segs = [];
    S.outlets.forEach(o => { const p = N.info[o.id].pts; for (let i = 1; i < p.length; i++) segs.push({ a: p[i - 1], b: p[i] }); });
    // fibra
    let fibraM = 0; const prin = S.racks.find(r => r.principal) || S.racks[0];
    S.racks.filter(r => r !== prin).forEach(r2 => {
      const p = rutaFibra(prin, r2); let h = 0;
      for (let i = 1; i < p.length; i++) { h += dist(p[i - 1], p[i]) / ppm; segs.push({ a: p[i - 1], b: p[i] }); }
      const v = Math.max(P.cielo - (prin.tipo === 'mural' ? P.zRackMural : P.zRackPiso), 0) + Math.max(P.cielo - (r2.tipo === 'mural' ? P.zRackMural : P.zRackPiso), 0);
      fibraM += h + v + 2 * P.reservaRack;
    });
    const u = union(segs);
    let canaleta = 0, emtBaj = 0, nCanaleta = 0, nEmt = 0;
    S.outlets.forEach(o => {
      const i = N.info[o.id];
      if (i.zona === 'of') { if (o.tipo === 'S' || o.tipo === 'D') { canaleta += Math.max(P.cielo - (o.z == null ? 0.4 : o.z), 0); nCanaleta++; } }
      else { emtBaj += i.bajada; nEmt++; }
    });
    return { trayOf: u.of, trayBod: u.bod, emtExt: u.pat, canaleta, nCanaleta, emtBajadas: emtBaj, nEmt, fibraM };
  }

  /* ---------- exportar / importar ---------- */
  function exportar() { return JSON.stringify(S, null, 2); }
  function importar(txt) { const o = JSON.parse(txt); if (!o.racks || !o.outlets) throw new Error('Archivo inválido'); setState(o); recalcular(); }

  Object.assign(N, { clone, fmt, clp, dist, load, save, reset, setState, habitacion, zonaDe, codigoRecinto, nombreRecinto, siguienteId, rackDe, ptsOutlet, autoRuta, autoRutaTodas, rackCercano, recalcular, exportar, importar, rutaFibra, limpiar });
  window.N = N; window.S = S;
})();
