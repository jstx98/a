/* ============================================================
   plano.js · Editor del plano: escala, simbología, salidas, rutas en estrella
   ============================================================ */
(function () {
  const D = window.DATOS, S = window.S, N = window.N;
  const P = {};
  let svg, wrap, panel, tool = 'sel', selId = null, selRack = null, vb = { x: 0, y: 0, w: D.imgW, h: D.imgH };
  let labels = true, drag = null, pan = null, calibPts = [], placeRackId = null, cursor = null, drawing = false;
  const COL = { R1: '#1f6fd1', R2: '#8a3ffc', R3: '#0a8f8f', R4: '#c26b00', OK: '#1f6fd1', WARN: '#e29a00', FAIL: '#d32f2f' };
  const colRack = id => COL[id] || '#555';
  const NS = 'http://www.w3.org/2000/svg';

  const TOOLS = [
    ['sel', 'Seleccionar / mover', '↖'], ['rack', 'Rack', '▣'], ['S', 'Salida simple', '●'], ['D', 'Salida doble', '●●'],
    ['AP', 'Access Point', '((•))'], ['CAM', 'Cámara IP', '▭◉'], ['ruta', 'Dibujar ruta', '⌇'], ['calib', 'Calibrar escala', '↔']
  ];

  /* ---------- símbolos ---------- */
  function simbolo(tipo, c) {
    const f = c || '#1f6fd1';
    if (tipo === 'S') return `<circle r="7" fill="${f}" stroke="#fff" stroke-width="2"/><circle r="2.2" fill="#fff"/>`;
    if (tipo === 'D') return `<rect x="-11" y="-7" width="22" height="14" rx="4" fill="${f}" stroke="#fff" stroke-width="2"/><circle cx="-4" r="2.2" fill="#fff"/><circle cx="4" r="2.2" fill="#fff"/>`;
    if (tipo === 'AP') return `<circle r="10" fill="#12a150" stroke="#fff" stroke-width="2"/><path d="M-6 -1a8 8 0 0 1 12 0M-3.5 2a4.5 4.5 0 0 1 7 0" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cy="5" r="1.6" fill="#fff"/>`;
    if (tipo === 'CAM') return `<rect x="-10" y="-6" width="20" height="12" rx="2.5" fill="#e8590c" stroke="#fff" stroke-width="2"/><circle cx="2" r="3.6" fill="#fff"/><circle cx="2" r="1.6" fill="#e8590c"/>`;
    return '';
  }
  function simboloRack(r) { return `<rect x="-11" y="-11" width="22" height="22" fill="${colRack(r.id)}" stroke="#fff" stroke-width="2.5" rx="2"/><path d="M-7 -4h14M-7 0h14M-7 4h14" stroke="#fff" stroke-width="1.2"/>`; }

  /* ---------- coordenadas ---------- */
  function toSvg(ev) {
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return { x: p.x, y: p.y };
  }
  const setVB = () => svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  P.ajustar = function () { vb = { x: 0, y: 0, w: D.imgW, h: D.imgH }; setVB(); };

  /* ---------- dibujo ---------- */
  function draw() {
    const outs = S.outlets, selO = outs.find(o => o.id === selId);
    let g = `<image href="${D.imagen}" x="0" y="0" width="${D.imgW}" height="${D.imgH}"/>`;
    // calibración
    const c = S.calib;
    g += `<g class="calib"><line x1="${c.p1.x}" y1="${c.p1.y}" x2="${c.p2.x}" y2="${c.p2.y}" stroke="#d6246e" stroke-width="2.5" stroke-dasharray="8 5"/><circle cx="${c.p1.x}" cy="${c.p1.y}" r="4" fill="#d6246e"/><circle cx="${c.p2.x}" cy="${c.p2.y}" r="4" fill="#d6246e"/><text x="${(c.p1.x + c.p2.x) / 2}" y="${(c.p1.y + c.p2.y) / 2 + 20}" text-anchor="middle" font-size="13" font-weight="700" fill="#d6246e" class="halo">Escala: ${N.fmt(c.m)} m</text></g>`;
    // rutas
    g += '<g class="rutas">';
    outs.forEach(o => {
      const i = N.info[o.id]; if (!i) return;
      const es = o.id === selId, col = i.estado === 'OK' ? colRack(i.rack) : COL[i.estado];
      g += `<polyline points="${i.pts.map(p => p.x + ',' + p.y).join(' ')}" fill="none" stroke="${col}" stroke-width="${es ? 4 : 1.5}" stroke-opacity="${es ? 1 : .6}" stroke-linejoin="round"${o.manual ? ' stroke-dasharray="7 3"' : ''}/>`;
    });
    g += '</g>';
    // salidas
    g += '<g class="salidas">';
    outs.forEach(o => {
      const i = N.info[o.id] || {}, es = o.id === selId;
      const col = i.estado === 'FAIL' ? COL.FAIL : i.estado === 'WARN' ? COL.WARN : null;
      g += `<g class="out" data-id="${o.id}" transform="translate(${o.x} ${o.y})" style="cursor:pointer">${es ? '<circle r="17" fill="none" stroke="#ffb400" stroke-width="3"/>' : ''}<circle r="14" fill="transparent"/>${simbolo(o.tipo, col || colRack(i.rack))}`;
      if (labels) g += `<text x="0" y="-15" text-anchor="middle" font-size="9.5" font-weight="700" class="halo">${o.id}</text>`;
      g += '</g>';
    });
    g += '</g>';
    // racks
    g += '<g class="racks">';
    S.racks.forEach(r => {
      g += `<g class="rk" data-rk="${r.id}" transform="translate(${r.x} ${r.y})" style="cursor:pointer">${selRack === r.id ? '<rect x="-17" y="-17" width="34" height="34" fill="none" stroke="#ffb400" stroke-width="3" rx="3"/>' : ''}${simboloRack(r)}<text y="-16" text-anchor="middle" font-size="12" font-weight="800" class="halo">${r.id}</text></g>`;
    });
    g += '</g>';
    // vértices de la ruta seleccionada
    if (selO && !drawing) { g += '<g class="vh">'; selO.ruta.forEach((p, k) => { g += `<circle class="vtx" data-i="${k}" cx="${p.x}" cy="${p.y}" r="6" fill="#fff" stroke="#ffb400" stroke-width="2.5" style="cursor:move"/>`; }); g += '</g>'; }
    // vista previa de dibujo de ruta
    if (drawing && selO && cursor) {
      const rack = N.rackDe(selO), pts = [{ x: rack.x, y: rack.y }, ...selO.ruta, cursor];
      g += `<polyline points="${pts.map(p => p.x + ',' + p.y).join(' ')}" fill="none" stroke="#d6246e" stroke-width="2.5" stroke-dasharray="6 4"/>`;
    }
    if (tool === 'calib') calibPts.forEach(p => { g += `<circle cx="${p.x}" cy="${p.y}" r="5" fill="#d6246e"/>`; });
    svg.innerHTML = g;
  }

  /* ---------- panel lateral ---------- */
  function badge() {
    const f = N.links.filter(l => l.estado === 'FAIL').length, w = N.links.filter(l => l.estado === 'WARN').length;
    const max = Math.max(0, ...N.links.map(l => l.total));
    if (f) return `<div class="badge err">⚠ ${f} enlace(s) superan ${S.params.maxEnlace} m · máx. ${N.fmt(max, 1)} m</div>`;
    return `<div class="badge ok">✔ Todos los enlaces ≤ ${S.params.maxEnlace} m · máx. ${N.fmt(max, 1)} m${w ? ` · ${w} cerca del límite` : ''}</div>`;
  }
  function renderPanel() {
    const o = S.outlets.find(x => x.id === selId), r = S.racks.find(x => x.id === selRack);
    let h = badge();
    h += `<div class="blk"><h4>Escala</h4><p class="small">1 m = <b>${N.fmt(S.ppm, 3)} px</b> · referencia: ${N.fmt(S.calib.m)} m (frente del edificio)</p><div class="row"><button class="btn sm" id="bCalib">Calibrar escala…</button><button class="btn sm" id="bEsc64">Restablecer 64 m</button></div></div>`;
    if (o) {
      const i = N.info[o.id];
      h += `<div class="blk"><h4>Salida seleccionada</h4><div class="form">
        <label>ID (TIA-606) <input id="pId" value="${o.id}"></label>
        <label>Tipo <select id="pTipo">${Object.keys(D.tipos).map(k => `<option value="${k}"${k === o.tipo ? ' selected' : ''}>${D.tipos[k]}</option>`).join('')}</select></label>
        <label>Recinto <span>${N.nombreRecinto(N.codigoRecinto(o))} · zona ${i.zona === 'of' ? 'oficinas' : i.zona === 'bod' ? 'bodega' : 'patio (exterior)'}</span></label>
        <label>Altura de montaje (m) <input id="pZ" type="number" step="0.1" min="0" max="8" value="${o.z}"></label>
        <label>Rack de origen <select id="pRack">${S.racks.map(k => `<option${k.id === o.rack ? ' selected' : ''}>${k.id}</option>`).join('')}</select></label>
        <div class="row"><button class="btn sm" id="pAuto">Ruta automática</button><button class="btn sm" id="pDraw">Dibujar ruta</button><button class="btn sm warn" id="pDel">Eliminar</button></div></div>
        <table class="t mini"><tr><td>Recorrido horizontal</td><td class="num">${N.fmt(i.horiz)} m</td></tr><tr><td>Tramos verticales (rack→bandeja + bajada)</td><td class="num">${N.fmt(i.vert)} m</td></tr><tr><td>Enlace permanente (sin holguras)</td><td class="num">${N.fmt(i.perm)} m</td></tr><tr><td>Reserva rack + salida</td><td class="num">${N.fmt(S.params.reservaRack + S.params.reservaSalida)} m</td></tr><tr class="tot ${i.estado}"><td><b>Longitud del enlace</b></td><td class="num"><b>${N.fmt(i.total)} m</b></td></tr></table></div>`;
    } else if (r) {
      h += `<div class="blk"><h4>Rack ${r.id}</h4><p class="small">${r.nombre} · ${r.tipo} ${r.u}U · ${N.links.filter(l => l.rack === r.id).length} enlaces.</p><button class="btn sm" id="pRackTab">Abrir diseño del rack</button></div>`;
    }
    h += `<div class="blk"><h4>Solución a enlaces &gt; 90 m</h4><p class="small">Demuestre el problema y la solución con la bodega y el patio:</p><div class="row"><button class="btn sm" id="dR1">Bodega/patio → R1 (sin rack secundario)</button><button class="btn sm" id="dR2">Bodega/patio → R2 (solución)</button></div></div>`;
    h += `<div class="blk"><h4>Registro de enlaces <small>(${N.links.length})</small></h4><div class="tablewrap short"><table class="t mini"><thead><tr><th>ID</th><th>Rack</th><th>Largo</th><th></th></tr></thead><tbody>${N.links.map(l => `<tr data-o="${l.outlet}" class="${l.estado}${l.outlet === selId ? ' sel' : ''}"><td>${l.id}</td><td>${l.rack}</td><td class="num">${N.fmt(l.total, 1)}</td><td>${l.estado === 'OK' ? '✔' : l.estado === 'WARN' ? '≈' : '✖'}</td></tr>`).join('')}</tbody></table></div></div>`;
    h += `<div class="blk"><h4>Simbología</h4><div class="legend">${['S', 'D', 'AP', 'CAM'].map(t => `<div><svg width="30" height="24" viewBox="-15 -12 30 24">${simbolo(t)}</svg>${D.tipos[t]}</div>`).join('')}<div><svg width="30" height="24" viewBox="-15 -12 30 24">${simboloRack({ id: 'R1' })}</svg>Rack (MDF/IDF)</div></div><p class="small"><span class="sw" style="background:#1f6fd1"></span>ruta a R1 <span class="sw" style="background:#8a3ffc"></span>ruta a R2 <span class="sw" style="background:#e29a00"></span>&gt; 85 m <span class="sw" style="background:#d32f2f"></span>&gt; 90 m · línea punteada = ruta manual</p></div>`;
    panel.innerHTML = h;
    bindPanel(o);
  }
  function bindPanel(o) {
    const q = id => panel.querySelector(id);
    q('#bCalib').onclick = () => setTool('calib');
    q('#bEsc64').onclick = () => { S.calib = N.clone(D.caso.calib); S.ppm = D.ppm0; App.refresh(); };
    q('#dR1').onclick = () => reasignar('R1'); q('#dR2').onclick = () => reasignar('R2');
    if (q('#pRackTab')) q('#pRackTab').onclick = () => App.irA('racks');
    if (o) {
      q('#pId').onchange = e => { const v = e.target.value.trim(); if (v && !S.outlets.some(x => x.id === v && x !== o)) { o.id = v; selId = v; } App.refresh(); };
      q('#pTipo').onchange = e => { o.tipo = e.target.value; App.refresh(); };
      q('#pZ').onchange = e => { o.z = +e.target.value; App.refresh(); };
      q('#pRack').onchange = e => { o.rack = e.target.value; if (!o.manual) N.autoRuta(o); App.refresh(); };
      q('#pAuto').onclick = () => { N.autoRuta(o); App.refresh(); };
      q('#pDraw').onclick = () => { setTool('ruta'); };
      q('#pDel').onclick = () => { S.outlets = S.outlets.filter(x => x !== o); selId = null; App.refresh(); };
    }
    panel.querySelectorAll('tr[data-o]').forEach(tr => tr.onclick = () => { selId = tr.dataset.o; selRack = null; App.refresh(); });
  }
  function reasignar(rid) {
    if (!S.racks.some(r => r.id === rid)) return alert('No existe el rack ' + rid);
    S.outlets.forEach(o => { if (N.zonaDe(o) !== 'of') { o.rack = rid; if (!o.manual) N.autoRuta(o); } });
    S.racks.forEach(r => { if (window.Racks) window.Racks.autoDistribuir(r); });
    App.refresh();
  }

  /* ---------- herramientas ---------- */
  function setTool(t) {
    tool = t; drawing = false; calibPts = []; placeRackId = null;
    if (t === 'ruta') {
      const o = S.outlets.find(x => x.id === selId);
      if (!o) { alert('Primero seleccione una salida y luego use "Dibujar ruta".'); tool = 'sel'; }
      else { o.manual = true; o.ruta = []; drawing = true; }
    }
    document.querySelectorAll('#toolbar [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
    wrap.dataset.tool = tool; hint(); draw();
  }
  function hint() {
    const h = {
      sel: 'Clic: seleccionar · Arrastre: mover · Fondo: desplazar · Rueda: zoom · Supr: eliminar',
      rack: 'Clic en el plano para ubicar un nuevo rack', S: 'Clic para ubicar una salida simple', D: 'Clic para ubicar una salida doble',
      AP: 'Clic para ubicar un Access Point', CAM: 'Clic para ubicar una cámara IP',
      ruta: 'Clic para agregar puntos de la ruta (parte en el rack). Enter / doble clic: terminar · Esc: cancelar',
      calib: calibPts.length ? 'Clic en el segundo punto de la distancia conocida' : 'Clic en el primer punto de una distancia conocida (ej. cota de 64,00 m)',
      placeRack: 'Clic en el plano para fijar la ubicación del rack'
    };
    document.getElementById('hint').textContent = placeRackId ? h.placeRack : h[tool];
  }
  P.colocarRack = function (id) { tool = 'sel'; placeRackId = id; selRack = id; selId = null; wrap.dataset.tool = 'rack'; hint(); };

  function defZ(t, zona) {
    if (t === 'S' || t === 'D') return 0.4;
    if (t === 'AP') return zona === 'of' ? S.params.cielo : zona === 'bod' ? 6.0 : 5.0;
    return zona === 'of' ? S.params.cielo : zona === 'bod' ? 5.5 : 4.5;
  }
  function colocar(p) {
    const o = { id: '', tipo: tool, x: Math.round(p.x), y: Math.round(p.y), z: 0.4, rack: '', ruta: [], manual: false };
    o.z = defZ(tool, N.zonaDe(o)); o.id = N.siguienteId(N.codigoRecinto(o)); o.rack = N.rackCercano(o).id;
    N.autoRuta(o); S.outlets.push(o); selId = o.id; selRack = null; App.refresh();
  }
  function terminarRuta() { drawing = false; tool = 'sel'; document.querySelectorAll('#toolbar [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === 'sel')); wrap.dataset.tool = 'sel'; hint(); App.refresh(); }

  /* ---------- eventos ---------- */
  function onDown(ev) {
    if (ev.button === 1 || ev.button === 2) { pan = { x: ev.clientX, y: ev.clientY }; svg.setPointerCapture(ev.pointerId); return; }
    const p = toSvg(ev), t = ev.target;
    if (placeRackId) { const r = S.racks.find(k => k.id === placeRackId); if (r) { r.x = Math.round(p.x); r.y = Math.round(p.y); const h = N.habitacion(r.x, r.y); r.trunkY = h && h.zona === 'of' ? 511 : r.y; } placeRackId = null; wrap.dataset.tool = 'sel'; N.autoRutaTodas(false); hint(); App.refresh(); return; }
    if (tool === 'calib') {
      calibPts.push(p); hint(); draw();
      if (calibPts.length === 2) {
        const px = N.dist(calibPts[0], calibPts[1]);
        const m = parseFloat((prompt('Distancia real entre los dos puntos (en metros):', '64') || '').replace(',', '.'));
        if (m > 0 && px > 2) { S.calib = { p1: calibPts[0], p2: calibPts[1], m }; S.ppm = px / m; }
        calibPts = []; tool = 'sel'; document.querySelectorAll('#toolbar [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === 'sel')); wrap.dataset.tool = 'sel'; hint(); App.refresh();
      }
      return;
    }
    if (tool === 'ruta') { const o = S.outlets.find(x => x.id === selId); if (o) { o.ruta.push({ x: Math.round(p.x), y: Math.round(p.y) }); App.refresh(true); } return; }
    if (tool === 'rack') { const id = 'R' + (S.racks.length + 1); S.racks.push({ id, nombre: 'Rack ' + id, tipo: 'mural', u: 12, x: Math.round(p.x), y: Math.round(p.y), trunkY: 511, principal: false, equipos: [] }); selRack = id; selId = null; setTool('sel'); App.refresh(); return; }
    if (tool === 'S' || tool === 'D' || tool === 'AP' || tool === 'CAM') { colocar(p); return; }
    // modo seleccionar
    const go = t.closest && t.closest('.out'), gr = t.closest && t.closest('.rk'), vt = t.closest && t.closest('.vtx');
    if (vt) { drag = { kind: 'v', i: +vt.dataset.i }; svg.setPointerCapture(ev.pointerId); return; }
    if (go) { selId = go.dataset.id; selRack = null; drag = { kind: 'o', o: S.outlets.find(x => x.id === selId), moved: false }; svg.setPointerCapture(ev.pointerId); draw(); renderPanel(); return; }
    if (gr) { selRack = gr.dataset.rk; selId = null; drag = { kind: 'r', r: S.racks.find(x => x.id === selRack), moved: false }; svg.setPointerCapture(ev.pointerId); draw(); renderPanel(); return; }
    selId = null; selRack = null; pan = { x: ev.clientX, y: ev.clientY, click: true }; svg.setPointerCapture(ev.pointerId); draw(); renderPanel();
  }
  function onMove(ev) {
    cursor = toSvg(ev);
    if (pan) {
      const k = 1 / svg.getScreenCTM().a; vb.x -= (ev.clientX - pan.x) * k; vb.y -= (ev.clientY - pan.y) * k; pan.x = ev.clientX; pan.y = ev.clientY; pan.click = false; setVB(); return;
    }
    if (drag) {
      const p = cursor;
      if (drag.kind === 'o') { drag.o.x = Math.round(p.x); drag.o.y = Math.round(p.y); if (!drag.o.manual) N.autoRuta(drag.o); drag.moved = true; }
      if (drag.kind === 'r') { drag.r.x = Math.round(p.x); drag.r.y = Math.round(p.y); N.autoRutaTodas(false); drag.moved = true; }
      if (drag.kind === 'v') { const o = S.outlets.find(x => x.id === selId); o.ruta[drag.i] = { x: Math.round(p.x), y: Math.round(p.y) }; o.manual = true; drag.moved = true; }
      N.recalcular(); draw(); return;
    }
    if (drawing) draw();
  }
  function onUp() {
    const d = drag; drag = null; pan = null;
    if (d && d.moved) App.refresh(); else if (d) renderPanel();
  }
  function onWheel(ev) {
    ev.preventDefault(); const p = toSvg(ev), f = ev.deltaY < 0 ? 0.87 : 1.15;
    const nw = Math.min(D.imgW * 1.5, Math.max(120, vb.w * f)), s = nw / vb.w;
    vb.x = p.x - (p.x - vb.x) * s; vb.y = p.y - (p.y - vb.y) * s; vb.w = nw; vb.h *= s; setVB();
  }
  document.addEventListener('keydown', ev => {
    if (!document.getElementById('tab-plano').classList.contains('active') || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (ev.key === 'Enter' && drawing) terminarRuta();
    else if (ev.key === 'Escape') { if (drawing) { const o = S.outlets.find(x => x.id === selId); if (o) { N.autoRuta(o); } terminarRuta(); } else { placeRackId = null; setTool('sel'); } }
    else if ((ev.key === 'Delete' || ev.key === 'Backspace') && selId) { S.outlets = S.outlets.filter(x => x.id !== selId); selId = null; App.refresh(); }
  });

  /* ---------- API ---------- */
  P.init = function () {
    svg = document.getElementById('svgPlano'); wrap = document.getElementById('canvasWrap'); panel = document.getElementById('panelPlano');
    document.getElementById('toolbar').innerHTML = TOOLS.map(t => `<button class="tool${t[0] === 'sel' ? ' on' : ''}" data-tool="${t[0]}" title="${t[1]}"><span class="ic">${t[2]}</span><span>${t[1]}</span></button>`).join('') +
      '<span class="sep"></span><button class="btn sm" id="tbAuto" title="Recalcula todas las rutas automáticas">Rutas automáticas</button><button class="btn sm" id="tbLbl">Etiquetas</button><button class="btn sm" id="tbFit">Ajustar vista</button>';
    document.querySelectorAll('#toolbar [data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
    document.getElementById('tbAuto').onclick = () => { if (confirm('Esto reemplaza también las rutas dibujadas a mano. ¿Continuar?')) { N.autoRutaTodas(true); App.refresh(); } };
    document.getElementById('tbLbl').onclick = () => { labels = !labels; draw(); };
    document.getElementById('tbFit').onclick = P.ajustar;
    svg.addEventListener('pointerdown', onDown); svg.addEventListener('pointermove', onMove); svg.addEventListener('pointerup', onUp);
    svg.addEventListener('wheel', onWheel, { passive: false }); svg.addEventListener('contextmenu', e => e.preventDefault());
    svg.addEventListener('dblclick', () => { if (drawing) terminarRuta(); });
    setVB(); hint();
  };
  P.render = function () { if (!svg) return; draw(); renderPanel(); };
  P.rutaTerminar = terminarRuta;
  /* Copia estática del plano trazado para el informe */
  P.snapshot = function () {
    const prev = [selId, selRack, drawing]; selId = null; selRack = null; drawing = false; draw();
    const s = `<svg viewBox="0 0 ${D.imgW} ${D.imgH}" xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif">${svg.innerHTML}</svg>`;
    [selId, selRack, drawing] = prev; draw(); return s;
  };
  window.Plano = P;
})();
