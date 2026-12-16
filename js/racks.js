/* ============================================================
   racks.js · Módulo de diseño de racks (elevación U1…Un, conexionado)
   ============================================================ */
(function () {
  const D = window.DATOS, S = window.S, N = window.N;
  const STD = [4, 6, 9, 12, 15, 18, 22, 24, 27, 32, 36, 42, 45, 47];
  const UH = 24, TOP = 26, X0 = 52, W = 270;
  let sel = null, selEq = null, msg = '';
  const R = {};

  const uid = () => 'e' + Math.random().toString(36).slice(2, 8);
  const rackPorId = id => S.racks.find(r => r.id === id);
  const usadas = r => r.equipos.reduce((s, e) => s + D.catEq[e.cat].h, 0);
  const ceil = x => Math.ceil(x - 1e-9);
  const natural = (a, b) => a.id.localeCompare(b.id, 'es', { numeric: true });

  /* ----- dimensionamiento según enlaces asignados (reserva 30 %) ----- */
  R.dimensionar = function (rack) {
    const L = N.links.filter(l => l.rack === rack.id);
    const poe = L.filter(l => l.tipo === 'AP' || l.tipo === 'CAM').length, data = L.length - poe;
    const cap = 1 - S.params.reservaU;
    const nPP = L.length ? ceil(L.length / cap / 24) : 0;
    const c = { pp: nPP, org: nPP, sw: data ? ceil(data / cap / 24) : 0, swpoe: poe ? ceil(poe / cap / 24) : 0 };
    if (rack.principal) { c.router = 1; c.bandeja = 1; c.nvr = 1; c.ups = 1; c.pdu = 1; } else { c.ups_s = 1; c.pdu = 1; }
    if (S.racks.length > 1) c.odf = 1;
    const u = Object.keys(c).reduce((s, k) => s + c[k] * D.catEq[k].h, 0);
    const size = STD.find(s => u / s <= cap + 1e-9) || 47;
    return { cuentas: c, u, size, puertos: L.length, data, poe };
  };

  /* ----- distribución automática (de abajo hacia arriba) ----- */
  R.autoDistribuir = function (rack) {
    const d = R.dimensionar(rack), c = d.cuentas;
    const orden = ['ups', 'ups_s', 'pdu', 'nvr', 'bandeja', 'router', 'swpoe', 'sw', 'odf'];
    const eq = []; let u = 1;
    orden.forEach(cat => { for (let i = 0; i < (c[cat] || 0); i++) { eq.push({ uid: uid(), cat, u0: u }); u += D.catEq[cat].h; } });
    for (let i = 0; i < (c.pp || 0); i++) { eq.push({ uid: uid(), cat: 'pp', u0: u++ }); eq.push({ uid: uid(), cat: 'org', u0: u++ }); }
    rack.equipos = eq; rack.u = d.size;
  };

  R.libre = function (rack, u0, h, ignorar) {
    if (u0 < 1 || u0 + h - 1 > rack.u) return false;
    return !rack.equipos.some(e => e.uid !== ignorar && u0 <= e.u0 + D.catEq[e.cat].h - 1 && e.u0 <= u0 + h - 1);
  };
  R.agregar = function (rack, cat) {
    const h = D.catEq[cat].h;
    for (let u = 1; u + h - 1 <= rack.u; u++) if (R.libre(rack, u, h)) { rack.equipos.push({ uid: uid(), cat, u0: u }); return true; }
    return false;
  };
  R.resumen = function (rack) {
    const used = usadas(rack), free = rack.u - used;
    return { used, free, pctUsed: used / rack.u * 100, pctFree: free / rack.u * 100, ok: free / rack.u >= S.params.reservaU - 1e-9 };
  };

  /* ----- plan de conexionado: salida → puerto PP → puerto switch ----- */
  R.conexionado = function (rack) {
    const L = N.links.filter(l => l.rack === rack.id);
    const data = L.filter(l => l.tipo === 'S' || l.tipo === 'D').sort(natural);
    const ap = L.filter(l => l.tipo === 'AP').sort(natural), cam = L.filter(l => l.tipo === 'CAM').sort(natural);
    const orden = [...data, ...ap, ...cam];
    const pps = rack.equipos.filter(e => e.cat === 'pp').sort((a, b) => b.u0 - a.u0);
    const sws = rack.equipos.filter(e => e.cat === 'sw' || e.cat === 'swpoe').sort((a, b) => b.u0 - a.u0);
    const swIdx = e => sws.indexOf(e) + 1;
    const dSw = sws.filter(e => e.cat === 'sw'), pSw = sws.filter(e => e.cat === 'swpoe');
    let kd = 0, kp = 0;
    return orden.map((l, i) => {
      const pp = pps[Math.floor(i / 24)];
      const poe = l.tipo === 'AP' || l.tipo === 'CAM';
      const lista = poe ? pSw : dSw; const k = poe ? kp++ : kd++;
      const sw = lista[Math.floor(k / 24)];
      return {
        link: l,
        pp: pp ? `${rack.id}-PP${pps.indexOf(pp) + 1}-${(i % 24) + 1}` : 'SIN PUERTO',
        sw: sw ? `${rack.id}-SW${swIdx(sw)}-${(k % 24) + 1}${poe ? ' (PoE+)' : ''}` : 'SIN PUERTO'
      };
    });
  };

  /* ----- dibujo de la elevación ----- */
  R.svgElevacion = function (rack, interactivo) {
    const H = rack.u * UH + TOP + 22, res = R.resumen(rack);
    let s = `<svg class="rack-svg" id="${interactivo ? 'svgRack' : ''}" viewBox="0 0 340 ${H}" width="340" height="${H}" xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif">`;
    s += `<text x="${X0}" y="16" font-size="13" font-weight="700" fill="#16202b">${rack.id} · ${rack.tipo === 'piso' ? 'piso' : 'mural'} ${rack.u}U</text>`;
    s += `<rect x="${X0 - 6}" y="${TOP - 4}" width="${W + 12}" height="${rack.u * UH + 8}" fill="#e8edf2" stroke="#2c3a47" stroke-width="2" rx="3"/>`;
    for (let u = 1; u <= rack.u; u++) {
      const y = TOP + (rack.u - u) * UH;
      s += `<rect x="${X0}" y="${y}" width="${W}" height="${UH}" fill="${u % 2 ? '#f7f9fb' : '#eef2f6'}" stroke="#c9d2db" stroke-width=".6"/>`;
      s += `<text x="${X0 - 12}" y="${y + UH / 2 + 4}" font-size="10" text-anchor="end" fill="#52616f">U${u}</text>`;
    }
    rack.equipos.forEach(e => {
      const c = D.catEq[e.cat], y = TOP + (rack.u - (e.u0 + c.h - 1)) * UH;
      s += `<g class="eq${e.uid === selEq ? ' sel' : ''}" data-uid="${e.uid}"><rect x="${X0 + 2}" y="${y + 1}" width="${W - 4}" height="${c.h * UH - 2}" rx="3" fill="${c.color}" stroke="${e.uid === selEq ? '#ffb400' : '#1b232b'}" stroke-width="${e.uid === selEq ? 2.5 : 1}"/>`;
      s += `<text x="${X0 + 10}" y="${y + c.h * UH / 2 + 4}" font-size="11" fill="#fff" pointer-events="none">${c.nombre}</text>`;
      s += `<text x="${X0 + W - 8}" y="${y + c.h * UH / 2 + 4}" font-size="9" text-anchor="end" fill="#dfe7ee" pointer-events="none">U${e.u0}${c.h > 1 ? '–U' + (e.u0 + c.h - 1) : ''}</text></g>`;
    });
    s += `<text x="${X0}" y="${H - 6}" font-size="11" fill="${res.ok ? '#1b6b3a' : '#b3261e'}">Ocupadas ${res.used}U (${res.pctUsed.toFixed(0)} %) · Libres ${res.free}U (${res.pctFree.toFixed(0)} %)</text>`;
    return s + '</svg>';
  };

  /* ----- interfaz ----- */
  function render() {
    const el = document.getElementById('tab-racks'); if (!el) return;
    if (!sel || !rackPorId(sel)) sel = S.racks[0] && S.racks[0].id;
    const rack = rackPorId(sel); if (!rack) { el.innerHTML = '<p class="vacio">No hay racks. Cree uno.</p>'; return; }
    const res = R.resumen(rack), dim = R.dimensionar(rack);
    const tabs = S.racks.map(r => `<button class="chip${r.id === sel ? ' on' : ''}" data-rk="${r.id}">${r.id}</button>`).join('');
    const cat = Object.keys(D.catEq).map(k => `<button class="btn sm" data-add="${k}">+ ${D.catEq[k].nombre} <small>${D.catEq[k].h}U</small></button>`).join('');
    const con = R.conexionado(rack);
    const dimTxt = Object.keys(dim.cuentas).filter(k => dim.cuentas[k]).map(k => `${dim.cuentas[k]}× ${D.catEq[k].nombre}`).join(' · ');
    el.innerHTML = `
    <div class="racks-grid">
      <aside class="card">
        <h3>Racks del proyecto</h3>
        <div class="chips">${tabs}</div>
        <div class="form">
          <label>Nombre <input id="rkNombre" value="${rack.nombre}"></label>
          <label>Tipo <select id="rkTipo"><option value="piso"${rack.tipo === 'piso' ? ' selected' : ''}>De piso</option><option value="mural"${rack.tipo === 'mural' ? ' selected' : ''}>Mural</option></select></label>
          <label>Altura (U) <input id="rkU" type="number" min="4" max="47" value="${rack.u}"></label>
          <label>Ubicación en plano <span class="muted">x=${(rack.x / S.ppm).toFixed(1)} m · y=${(rack.y / S.ppm).toFixed(1)} m</span></label>
          <div class="row"><button class="btn" id="rkUbicar">Ubicar en plano</button><button class="btn warn" id="rkDel"${S.racks.length < 2 ? ' disabled' : ''}>Eliminar</button></div>
        </div>
        <h4>Crear rack nuevo</h4>
        <div class="form"><div class="row"><input id="nrId" placeholder="R3" size="4"><select id="nrTipo"><option value="mural">Mural</option><option value="piso">De piso</option></select><input id="nrU" type="number" value="12" min="4" max="47" style="width:64px"></div>
        <button class="btn" id="rkNuevo">Crear y ubicar en el plano</button></div>
        <h4>Catálogo de equipos</h4><div class="cat">${cat}</div>
        <div class="row" style="margin-top:10px"><button class="btn pri" id="rkAuto">Auto-dimensionar y distribuir</button></div>
        <p class="muted small">Calculado para ${dim.puertos} enlaces (reserva ${(S.params.reservaU * 100).toFixed(0)} %): ${dimTxt}. Rack mínimo: ${dim.size}U.</p>
      </aside>
      <section class="card center">
        <div class="bar"><div class="barfill${res.ok ? '' : ' bad'}" style="width:${Math.min(res.pctUsed, 100)}%"></div></div>
        <p class="${res.ok ? 'ok' : 'err'}"><b>${res.used}U ocupadas (${res.pctUsed.toFixed(0)} %)</b> · ${res.free}U libres (${res.pctFree.toFixed(0)} %) — ${res.ok ? 'cumple la reserva mínima de 30 %' : 'NO cumple la reserva mínima de 30 %'}</p>
        <p class="muted small" id="rkMsg">${msg || 'Arrastre los equipos verticalmente para moverlos (se valida solapamiento y capacidad). Clic para seleccionar, Supr para quitar.'}</p>
        <div class="elev">${R.svgElevacion(rack, true)}</div>
      </section>
      <section class="card">
        <h3>Plan de conexionado · ${rack.id}</h3>
        <div class="tablewrap"><table class="t"><thead><tr><th>Salida (TIA-606)</th><th>Destino</th><th>Puerto patch panel</th><th>Puerto switch</th><th>Largo (m)</th></tr></thead><tbody>
        ${con.map(c => `<tr class="${c.pp === 'SIN PUERTO' || c.sw === 'SIN PUERTO' ? 'bad' : ''}"><td>${c.link.id}</td><td>${N.nombreRecinto(c.link.recinto)} · ${D.tipos[c.link.tipo]}</td><td>${c.pp}</td><td>${c.sw}</td><td class="num">${N.fmt(c.link.total, 1)}</td></tr>`).join('') || '<tr><td colspan="5" class="vacio">Sin enlaces asignados a este rack.</td></tr>'}
        ${S.racks.length > 1 ? `<tr class="fibra"><td colspan="5">Troncal de fibra óptica OM3 (4 hilos): ${S.racks.filter(r => r.principal)[0].id}-ODF1-1/2 ↔ ${S.racks.filter(r => !r.principal).map(r => r.id + '-ODF1-1/2').join(', ')} · ≈ ${N.fmt(N.canal ? N.canal.fibraM : 0, 0)} m con holguras</td></tr>` : ''}
        </tbody></table></div>
      </section>
    </div>`;
    enlazar(el, rack);
  }

  function enlazar(el, rack) {
    el.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { sel = b.dataset.rk; selEq = null; render(); });
    el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
      if (R.agregar(rack, b.dataset.add)) msg = 'Equipo agregado en el primer espacio libre.'; else msg = 'No hay espacio libre suficiente en el rack.';
      App.refresh();
    });
    el.querySelector('#rkNombre').onchange = e => { rack.nombre = e.target.value; App.refresh(); };
    el.querySelector('#rkTipo').onchange = e => { rack.tipo = e.target.value; App.refresh(); };
    el.querySelector('#rkU').onchange = e => {
      const v = Math.max(4, Math.min(47, +e.target.value || rack.u));
      const top = Math.max(0, ...rack.equipos.map(q => q.u0 + D.catEq[q.cat].h - 1));
      if (v < top) { msg = `No se puede reducir a ${v}U: hay equipos hasta U${top}.`; } else { rack.u = v; msg = ''; }
      App.refresh();
    };
    el.querySelector('#rkAuto').onclick = () => { R.autoDistribuir(rack); msg = 'Rack dimensionado y distribuido automáticamente.'; App.refresh(); };
    el.querySelector('#rkUbicar').onclick = () => { App.irA('plano'); Plano.colocarRack(rack.id); };
    el.querySelector('#rkDel').onclick = () => {
      if (!confirm('¿Eliminar ' + rack.id + '? Sus salidas pasarán al rack principal.')) return;
      const prin = S.racks.find(r => r.principal && r !== rack) || S.racks.find(r => r !== rack);
      S.outlets.forEach(o => { if (o.rack === rack.id) { o.rack = prin.id; o.manual = false; } });
      S.racks = S.racks.filter(r => r !== rack); N.autoRutaTodas(false); sel = prin.id; App.refresh();
    };
    el.querySelector('#rkNuevo').onclick = () => {
      let id = (el.querySelector('#nrId').value || '').trim().toUpperCase() || 'R' + (S.racks.length + 1);
      if (rackPorId(id)) { msg = 'Ya existe un rack ' + id; return render(); }
      S.racks.push({ id, nombre: 'Rack ' + id, tipo: el.querySelector('#nrTipo').value, u: +el.querySelector('#nrU').value || 12, x: 400, y: 600, trunkY: 511, principal: false, equipos: [] });
      sel = id; App.refresh(); App.irA('plano'); Plano.colocarRack(id);
    };
    // arrastrar equipos
    const svg = el.querySelector('#svgRack'); if (!svg) return;
    const pt = svg.createSVGPoint();
    const yU = ev => { pt.x = ev.clientX; pt.y = ev.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return rack.u - (p.y - TOP) / UH; };
    let drag = null;
    svg.querySelectorAll('.eq').forEach(g => {
      g.style.cursor = 'grab';
      g.addEventListener('pointerdown', ev => {
        const e = rack.equipos.find(q => q.uid === g.dataset.uid); selEq = e.uid;
        drag = { e, g, g0: yU(ev) - (e.u0 - 1), orig: e.u0, moved: false };
        svg.setPointerCapture(ev.pointerId); svg.querySelectorAll('.eq rect').forEach(r => r.setAttribute('stroke-width', '1')); g.querySelector('rect').setAttribute('stroke', '#ffb400'); g.querySelector('rect').setAttribute('stroke-width', '2.5'); ev.preventDefault();
      });
    });
    svg.addEventListener('pointermove', ev => {
      if (!drag) return;
      const h = D.catEq[drag.e.cat].h, nu = Math.round(yU(ev) - drag.g0) + 1;
      if (nu !== drag.e.u0 && R.libre(rack, nu, h, drag.e.uid)) { drag.e.u0 = nu; drag.moved = true; const y = TOP + (rack.u - (nu + h - 1)) * UH; drag.g.querySelectorAll('rect').forEach(r => r.setAttribute('y', y + 1)); drag.g.querySelectorAll('text').forEach((t, i) => t.setAttribute('y', y + h * UH / 2 + 4)); }
    });
    svg.addEventListener('pointerup', () => { if (!drag) return; const m = drag.moved; drag = null; if (m) { msg = 'Equipo movido.'; App.refresh(); } });
  }

  document.addEventListener('keydown', ev => {
    if ((ev.key === 'Delete' || ev.key === 'Backspace') && selEq && document.getElementById('tab-racks').classList.contains('active') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
      const rack = rackPorId(sel); if (!rack) return;
      rack.equipos = rack.equipos.filter(e => e.uid !== selEq); selEq = null; msg = 'Equipo eliminado.'; App.refresh();
    }
  });

  R.render = render;
  window.Racks = R;
})();
