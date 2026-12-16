/* ============================================================
   cubicacion.js · Cubicación de materiales y presupuesto en CLP
   ============================================================ */
(function () {
  const D = window.DATOS, S = window.S, N = window.N;
  const C = {};
  const ceil = x => Math.ceil(x - 1e-9);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  /* ---------- precio efectivo (catálogo + ediciones del grupo) ---------- */
  C.precio = function (sku) {
    const base = D.precios.find(p => p.sku === sku) || { sku, desc: sku, un: 'un', precio: 0, iva: true, verif: false, fuente: '', url: '' };
    const o = S.precios && S.precios[sku];
    return Object.assign({}, base, o || {});
  };
  C.respaldado = p => p.verif || (p.fuente && !/^Estimaci/i.test(p.fuente));
  C.neto = p => p.iva ? p.precio / (1 + S.params.iva) : p.precio;

  /* ---------- cubicación ---------- */
  C.calcular = function () {
    const P = S.params, L = N.links, cn = N.canal, n = L.length;
    const racks = S.racks, lines = [];
    const add = (sec, sku, cant, nota) => { if (cant > 0) lines.push({ sec, sku, cant, nota: nota || '' }); };

    // cable
    const sumPerm = L.reduce((s, l) => s + l.perm, 0), resRack = n * P.reservaRack, resOut = n * P.reservaSalida;
    const base = sumPerm + resRack + resOut, merma = base * P.merma, totalM = base + merma;
    const extBase = L.reduce((s, l) => s + l.ext, 0), lszhBase = base - extBase;
    const lszhM = lszhBase * (1 + P.merma), extM = extBase * (1 + P.merma);
    const cable = { n, sumPerm, resRack, resOut, base, merma, totalM, extBase, lszhBase, lszhM, extM, cajasLszh: ceil(lszhM / 305), cajasExt: extBase > 0 ? ceil(extM / 305) : 0 };

    const outs = S.outlets, zonaDe = o => N.info[o.id].zona;
    const nD = outs.filter(o => o.tipo === 'D').length, nS = outs.filter(o => o.tipo === 'S').length;
    const apI = outs.filter(o => o.tipo === 'AP' && zonaDe(o) !== 'pat').length, apE = outs.filter(o => o.tipo === 'AP' && zonaDe(o) === 'pat').length;
    const camI = outs.filter(o => o.tipo === 'CAM' && zonaDe(o) !== 'pat').length, camE = outs.filter(o => o.tipo === 'CAM' && zonaDe(o) === 'pat').length;
    const nPat = outs.filter(o => zonaDe(o) === 'pat').length;

    add('1. Cableado horizontal', 'cable_lszh', cable.cajasLszh, `${N.fmt(lszhM, 0)} m con holguras y merma ÷ 305 m por caja`);
    add('1. Cableado horizontal', 'cable_ext', cable.cajasExt, `${N.fmt(extM, 0)} m exteriores (patio) con merma ÷ 305 m`);
    add('1. Cableado horizontal', 'jack', ceil(n * 1.05), `${n} cables × 1 jack + 5 % de repuesto`);
    add('1. Cableado horizontal', 'placa2', nD, `${nD} salidas dobles (2 jacks)`);
    add('1. Cableado horizontal', 'placa1', nS + apI + camI, `${nS} salidas simples + ${apI} AP y ${camI} cámaras interiores`);
    add('1. Cableado horizontal', 'caja_ip', nPat, `${nPat} dispositivos en exterior (patio)`);
    add('1. Cableado horizontal', 'pc2', n, `1 patch cord de 2 m por puerto en área de trabajo (${n})`);
    add('1. Cableado horizontal', 'pc05', n, `1 patch cord de 0,5 m por puerto en rack (${n})`);
    add('1. Cableado horizontal', 'velcro', ceil(n / 20), '1 pack cada 20 cables');
    add('1. Cableado horizontal', 'etiq', 2, 'Etiquetado TIA-606 de salidas, cables, patch panels y puertos');

    // racks
    const cnt = {}; racks.forEach(r => r.equipos.forEach(e => { cnt[e.cat] = (cnt[e.cat] || 0) + 1; }));
    racks.forEach(r => add('2. Racks y elementos pasivos', r.tipo === 'piso' ? 'rack_piso' : 'rack_mural', 1, `${r.id}: ${r.tipo} ${r.u}U`));
    add('2. Racks y elementos pasivos', 'pp', cnt.pp || 0, 'Patch panels 24p (incluye reserva 30 %)');
    add('2. Racks y elementos pasivos', 'org', cnt.org || 0, 'Mínimo uno por patch panel');
    add('2. Racks y elementos pasivos', 'pdu', cnt.pdu || 0, 'Una PDU por rack');
    add('2. Racks y elementos pasivos', 'odf', cnt.odf || 0, 'ODF de fibra en cada extremo de la troncal');

    // activos
    ['sw', 'swpoe', 'router', 'bandeja', 'nvr', 'ups', 'ups_s'].forEach(k => add('3. Equipos activos', k, cnt[k] || 0, 'Según elevación de racks'));
    add('3. Equipos activos', 'hdd', cnt.nvr || 0, 'Almacenamiento del NVR');

    // inalámbrica y video
    add('4. Red inalámbrica y videovigilancia', 'ap', apI, 'Access Points interiores (oficinas y bodega)');
    add('4. Red inalámbrica y videovigilancia', 'ap_ext', apE, 'Access Point exterior IP67 en patio');
    add('4. Red inalámbrica y videovigilancia', 'cam', camI + camE, `${camI} interiores + ${camE} exteriores`);
    add('4. Red inalámbrica y videovigilancia', 'mont_ap', apI + apE + camI + camE, 'Soporte y tornillería por dispositivo');
    add('4. Red inalámbrica y videovigilancia', 'mont_ext', nPat, 'Brazo, sellos y abrazaderas inox para exterior');

    // fibra
    const sec = racks.length - 1, fibraM = ceil(cn.fibraM * (1 + P.merma));
    if (sec > 0) {
      add('5. Troncal de fibra óptica R1–R2', 'fibra', fibraM, `${N.fmt(cn.fibraM, 1)} m de recorrido con holguras + ${(P.merma * 100).toFixed(0)} % de merma`);
      add('5. Troncal de fibra óptica R1–R2', 'pigtail', 6 * sec, '4 hilos terminados + 2 de repuesto por enlace');
      add('5. Troncal de fibra óptica R1–R2', 'sfp', 2 * sec, 'Un módulo SFP por extremo');
      add('5. Troncal de fibra óptica R1–R2', 'pc_fo', 2 * sec, 'Patch cord LC-LC entre switch y ODF');
    }

    // canalización
    const trayLen = cn.trayOf + cn.trayBod, emtLen = cn.emtBajadas + cn.emtExt;
    add('6. Canalización', 'bandeja_c', ceil(trayLen * (1 + P.holguraCanal) / 3), `${N.fmt(cn.trayOf, 1)} m en cielo falso + ${N.fmt(cn.trayBod, 1)} m a 6 m (sin duplicar tramos compartidos) +10 % ÷ 3 m`);
    add('6. Canalización', 'soporte', ceil(trayLen / 1.5), 'Un soporte cada 1,5 m');
    add('6. Canalización', 'canaleta', ceil(cn.canaleta * (1 + P.holguraCanal) / 2), `${N.fmt(cn.canaleta, 1)} m de bajadas (${cn.nCanaleta} salidas × ${N.fmt(P.cielo - 0.4)} m) +10 % ÷ 2 m`);
    add('6. Canalización', 'emt', ceil(emtLen * (1 + P.holguraCanal) / 3), `${N.fmt(cn.emtBajadas, 1)} m de bajadas + ${N.fmt(cn.emtExt, 1)} m exterior +10 % ÷ 3 m`);
    add('6. Canalización', 'abraz', ceil(emtLen / 1.5), 'Una abrazadera cada 1,5 m');
    add('6. Canalización', 'conect', cn.nEmt * 2, '2 conectores por bajada EMT');

    // herramientas
    add('7. Herramientas y arriendos', 'h_plat', P.diasPlataforma, 'Trabajo a 6 m en bodega y patio');
    add('7. Herramientas y arriendos', 'h_cert', P.diasCertificador, 'Certificación del 100 % de los enlaces');
    add('7. Herramientas y arriendos', 'h_kit', 1, '');
    add('7. Herramientas y arriendos', 'h_epp', 1, '');
    if (sec > 0) add('7. Herramientas y arriendos', 'h_fus', 1, 'Fusión de fibra de la troncal');

    // mano de obra
    add('8. Mano de obra', 'mo_tec', P.dias * P.tecnicos, `${P.tecnicos} técnicos × ${P.dias} días hábiles`);
    add('8. Mano de obra', 'mo_sup', P.dias * P.supervisores, `${P.supervisores} supervisor × ${P.dias} días`);

    C.cable = cable; C.lines = lines; C.contadores = { nD, nS, apI, apE, camI, camE };
    return lines;
  };

  /* ---------- presupuesto ---------- */
  C.presupuesto = function () {
    const P = S.params, lines = C.calcular(), secs = {};
    lines.forEach(l => {
      const p = C.precio(l.sku); l.p = p; l.neto = C.neto(p); l.sub = l.neto * l.cant;
      (secs[l.sec] = secs[l.sec] || { nombre: l.sec, items: [], sub: 0 });
      secs[l.sec].items.push(l); secs[l.sec].sub += l.sub;
    });
    const arr = Object.values(secs);
    const mat = arr.filter(s => /^[1-6]/.test(s.nombre)).reduce((a, s) => a + s.sub, 0);
    const her = arr.filter(s => /^7/.test(s.nombre)).reduce((a, s) => a + s.sub, 0);
    const mo = arr.filter(s => /^8/.test(s.nombre)).reduce((a, s) => a + s.sub, 0);
    const subtotal = mat + her + mo, gg = subtotal * P.gg, neto = subtotal + gg, iva = neto * P.iva;
    const resp = lines.filter(l => C.respaldado(l.p)).length;
    return { secs: arr, mat, her, mo, subtotal, gg, neto, iva, total: neto + iva, lineas: lines.length, respaldadas: resp };
  };

  /* ---------- HTML ---------- */
  C.htmlCubicacion = function () {
    const lines = C.calcular(), c = C.cable, P = S.params, cn = N.canal;
    let h = `<h4>Cable UTP: metros totales con holgura y merma</h4><table class="t"><tbody>
      <tr><td>Enlaces (cables) · salidas dobles cuentan 2</td><td class="num">${c.n}</td></tr>
      <tr><td>Suma de enlaces permanentes (horizontal + vertical)</td><td class="num">${N.fmt(c.sumPerm)} m</td></tr>
      <tr><td>Reserva en rack: ${c.n} × ${N.fmt(P.reservaRack)} m</td><td class="num">${N.fmt(c.resRack)} m</td></tr>
      <tr><td>Reserva en salida: ${c.n} × ${N.fmt(P.reservaSalida)} m</td><td class="num">${N.fmt(c.resOut)} m</td></tr>
      <tr><td><b>Subtotal con holguras</b></td><td class="num"><b>${N.fmt(c.base)} m</b></td></tr>
      <tr><td>Merma ${(P.merma * 100).toFixed(0)} %</td><td class="num">${N.fmt(c.merma)} m</td></tr>
      <tr class="tot"><td><b>Total a comprar</b> (LSZH ${N.fmt(c.lszhM, 0)} m → ${c.cajasLszh} cajas · exterior ${N.fmt(c.extM, 0)} m → ${c.cajasExt} caja)</td><td class="num"><b>${N.fmt(c.totalM)} m</b></td></tr></tbody></table>
      <h4 style="margin-top:14px">Canalización (sin duplicar tramos compartidos)</h4><table class="t"><tbody>
      <tr><td>Bandeja sobre cielo falso (oficinas)</td><td class="num">${N.fmt(cn.trayOf)} m</td></tr>
      <tr><td>Bandeja a 6 m (bodega)</td><td class="num">${N.fmt(cn.trayBod)} m</td></tr>
      <tr><td>Canaleta de bajada (${cn.nCanaleta} salidas)</td><td class="num">${N.fmt(cn.canaleta)} m</td></tr>
      <tr><td>EMT de bajada en bodega/patio (${cn.nEmt} bajadas)</td><td class="num">${N.fmt(cn.emtBajadas)} m</td></tr>
      <tr><td>EMT exterior horizontal (patio)</td><td class="num">${N.fmt(cn.emtExt)} m</td></tr>
      <tr><td>Fibra óptica R1–R2 (con holguras)</td><td class="num">${N.fmt(cn.fibraM)} m</td></tr></tbody></table>
      <h4 style="margin-top:14px">Lista de materiales</h4><div class="tablewrap"><table class="t"><thead><tr><th>Ítem</th><th>Cant.</th><th>Un.</th><th>Cálculo / criterio</th></tr></thead><tbody>`;
    let sec = '';
    lines.forEach(l => {
      if (l.sec !== sec) { sec = l.sec; h += `<tr class="sec"><td colspan="4">${sec}</td></tr>`; }
      const p = C.precio(l.sku); h += `<tr><td>${esc(p.desc)}</td><td class="num"><b>${N.fmt(l.cant, 0)}</b></td><td>${p.un}</td><td class="small">${esc(l.nota)}</td></tr>`;
    });
    return h + '</tbody></table></div>';
  };

  C.htmlPresupuesto = function (editable) {
    const B = C.presupuesto();
    let h = `<div class="tablewrap"><table class="t pres"><thead><tr><th>Ítem</th><th>Cant.</th><th>Un.</th><th>P. unit. lista</th><th>IVA</th><th>P. unit. neto</th><th>Subtotal neto</th><th>Fuente / cotización</th></tr></thead><tbody>`;
    B.secs.forEach(s => {
      h += `<tr class="sec"><td colspan="6">${s.nombre}</td><td class="num"><b>${N.clp(s.sub)}</b></td><td></td></tr>`;
      s.items.forEach(l => {
        const p = l.p, ok = C.respaldado(p);
        h += `<tr><td>${esc(p.desc)}</td><td class="num">${N.fmt(l.cant, 0)}</td><td>${p.un}</td>
        <td class="num">${editable ? `<input class="pin" type="number" min="0" data-sku="${p.sku}" value="${Math.round(p.precio)}">` : N.clp(p.precio)}</td>
        <td>${p.iva ? 'incl.' : 'neto'}</td><td class="num">${N.clp(l.neto)}</td><td class="num">${N.clp(l.sub)}</td>
        <td class="src ${ok ? 'okc' : 'ref'}">${editable ? `<input class="fin" data-sku="${p.sku}" value="${esc(p.fuente)}" placeholder="Fuente o N° de cotización">` : esc(p.fuente)}${p.url ? ` <a href="${esc(p.url)}" target="_blank" rel="noopener">enlace</a>` : ''}<span class="tag ${ok ? 'v' : 'r'}">${p.verif ? 'verificado' : ok ? 'cotizado' : 'referencial'}</span></td></tr>`;
      });
    });
    h += `</tbody></table></div><table class="t tot" style="max-width:520px;margin-top:12px"><tbody>
      <tr><td>Materiales y equipos (1–6)</td><td class="num">${N.clp(B.mat)}</td></tr>
      <tr><td>Herramientas y arriendos (7)</td><td class="num">${N.clp(B.her)}</td></tr>
      <tr><td>Mano de obra (8)</td><td class="num">${N.clp(B.mo)}</td></tr>
      <tr><td>Subtotal neto</td><td class="num">${N.clp(B.subtotal)}</td></tr>
      <tr><td>Gastos generales y utilidad (${(S.params.gg * 100).toFixed(0)} %)</td><td class="num">${N.clp(B.gg)}</td></tr>
      <tr><td><b>Total neto</b></td><td class="num"><b>${N.clp(B.neto)}</b></td></tr>
      <tr><td>IVA ${(S.params.iva * 100).toFixed(0)} %</td><td class="num">${N.clp(B.iva)}</td></tr>
      <tr class="tot"><td><b>TOTAL CON IVA</b></td><td class="num"><b>${N.clp(B.total)}</b></td></tr></tbody></table>`;
    return h;
  };

  C.render = function () {
    const a = document.getElementById('tab-cub'), b = document.getElementById('tab-pres'); if (!a) return;
    a.innerHTML = `<div class="card doc"><h3>Cubicación de materiales</h3><p class="muted small">Se recalcula sola al mover salidas, cambiar rutas o editar los racks. Parámetros del caso: holgura 3,0 m en rack, 0,30 m en salida, merma 10 %.</p>${C.htmlCubicacion()}<div class="row" style="margin-top:12px"><button class="btn" id="csvCub">Exportar CSV</button></div></div>`;
    const B = C.presupuesto();
    b.innerHTML = `<div class="card doc"><h3>Presupuesto en pesos chilenos (CLP)</h3>
      <div class="badge ${B.respaldadas === B.lineas ? 'ok' : 'warn'}">${B.respaldadas} de ${B.lineas} precios con fuente verificada o cotizada. Los marcados <b>referencial</b> son estimaciones: <b>reemplácelos con cotizaciones reales</b> (escriba la fuente) antes de entregar.</div>
      <p class="muted small">Los precios de tiendas chilenas incluyen IVA: la herramienta los convierte a neto y aplica el 19 % al final. Edite precio y fuente directamente en la tabla.</p>
      ${C.htmlPresupuesto(true)}<div class="row" style="margin-top:12px"><button class="btn" id="csvPres">Exportar CSV</button></div></div>`;
    b.querySelectorAll('.pin').forEach(i => i.onchange = () => { const k = i.dataset.sku; S.precios[k] = Object.assign(S.precios[k] || {}, { precio: +i.value || 0 }); App.refresh(); });
    b.querySelectorAll('.fin').forEach(i => i.onchange = () => { const k = i.dataset.sku; S.precios[k] = Object.assign(S.precios[k] || {}, { fuente: i.value, verif: false }); App.refresh(); });
    a.querySelector('#csvCub').onclick = () => App.csv('cubicacion.csv', [['Seccion', 'Item', 'Cantidad', 'Unidad', 'Criterio']].concat(C.lines.map(l => [l.sec, C.precio(l.sku).desc, l.cant, C.precio(l.sku).un, l.nota])));
    b.querySelector('#csvPres').onclick = () => App.csv('presupuesto.csv', [['Seccion', 'Item', 'Cantidad', 'Unidad', 'Precio lista CLP', 'Incluye IVA', 'Precio neto CLP', 'Subtotal neto CLP', 'Fuente']].concat(B.secs.flatMap(s => s.items.map(l => [s.nombre, l.p.desc, l.cant, l.p.un, Math.round(l.p.precio), l.p.iva ? 'si' : 'no', Math.round(l.neto), Math.round(l.sub), l.p.fuente]))).concat([['', 'TOTAL NETO', '', '', '', '', '', Math.round(B.neto), ''], ['', 'IVA', '', '', '', '', '', Math.round(B.iva), ''], ['', 'TOTAL CON IVA', '', '', '', '', '', Math.round(B.total), '']]));
  };

  window.Cubic = C;
})();
