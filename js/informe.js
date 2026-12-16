/* ============================================================
   informe.js · Informe técnico (imprimible / guardar como PDF)
   ============================================================ */
(function () {
  const D = window.DATOS, S = window.S, N = window.N;
  const I = {};
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  function tablaEnlaces() {
    const L = N.links.slice().sort((a, b) => a.id.localeCompare(b.id, 'es', { numeric: true }));
    return `<table class="t"><thead><tr><th>ID salida</th><th>Destino</th><th>Rack</th><th>Horizontal (m)</th><th>Vertical (m)</th><th>Holguras (m)</th><th>Longitud enlace (m)</th><th>Estado (≤ ${S.params.maxEnlace} m)</th></tr></thead><tbody>
    ${L.map(l => `<tr class="${l.estado}"><td>${l.id}</td><td>${N.nombreRecinto(l.recinto)} · ${D.tipos[l.tipo]}</td><td>${l.rack}</td><td class="num">${N.fmt(l.horiz)}</td><td class="num">${N.fmt(l.vert)}</td><td class="num">${N.fmt(S.params.reservaRack + S.params.reservaSalida)}</td><td class="num"><b>${N.fmt(l.total)}</b></td><td>${l.estado === 'FAIL' ? 'NO CUMPLE' : l.estado === 'WARN' ? 'Cumple (cerca del límite)' : 'Cumple'}</td></tr>`).join('')}</tbody></table>`;
  }

  function tablaConexionado(rack) {
    const con = window.Racks.conexionado(rack);
    return `<table class="t"><thead><tr><th>Salida</th><th>Destino</th><th>Puerto patch panel</th><th>Puerto switch</th></tr></thead><tbody>${con.map(c => `<tr><td>${c.link.id}</td><td>${N.nombreRecinto(c.link.recinto)} · ${D.tipos[c.link.tipo]}</td><td>${c.pp}</td><td>${c.sw}</td></tr>`).join('')}</tbody></table>`;
  }

  I.html = function () {
    const m = S.meta, fail = N.links.filter(l => l.estado === 'FAIL').length, max = Math.max(0, ...N.links.map(l => l.total));
    const B = window.Cubic.presupuesto();
    let h = `<header class="rep-head"><h1>Informe técnico · Red de datos UTP</h1><p><b>Proyecto:</b> Distribuidora Elqui SpA (empresa ficticia) · La Serena · Cableado estructurado Cat 6, red inalámbrica y videovigilancia IP</p>
      <p><b>Grupo:</b> ${esc(m.grupo)} · <b>Integrantes:</b> ${m.integrantes.map(esc).join(', ')}</p><p><b>Asignatura:</b> ${esc(m.asignatura)} · <b>Docente:</b> ${esc(m.docente)} · <b>Fecha:</b> ${esc(m.fecha)}</p>
      <p><b>Normativa:</b> ANSI/TIA-568.2-D, TIA-569 y TIA-606.</p></header>
    <h2>1. Resumen del diseño</h2><ul>
      <li>${S.outlets.length} puntos de telecomunicaciones (${window.Cubic.contadores.nD} dobles, ${window.Cubic.contadores.nS} simples, ${window.Cubic.contadores.apI + window.Cubic.contadores.apE} Access Points, ${window.Cubic.contadores.camI + window.Cubic.contadores.camE} cámaras IP) = <b>${N.links.length} enlaces</b>.</li>
      <li>Racks: ${S.racks.map(r => `${r.id} (${r.tipo} ${r.u}U, ${window.Racks.resumen(r).pctFree.toFixed(0)} % libre)`).join(' · ')}.</li>
      <li>Enlace más largo: <b>${N.fmt(max, 1)} m</b> → ${fail ? `<b class="err">${fail} enlace(s) superan los ${S.params.maxEnlace} m</b>` : `cumple el máximo de ${S.params.maxEnlace} m (TIA-568.2-D)`}.</li>
      <li>Presupuesto total: <b>${N.clp(B.total)}</b> con IVA (neto ${N.clp(B.neto)}).</li></ul>
    <h2>2. Plano trazado (topología en estrella)</h2><div class="rep-plano">${window.Plano.snapshot()}</div>
    <p class="small">Azul: rutas hacia R1 (MDF) · Violeta: rutas hacia R2 (Oficina bodega). Escala calibrada con la cota de ${N.fmt(S.calib.m)} m (1 m = ${N.fmt(S.ppm, 3)} px). Longitud = recorrido horizontal + tramos verticales + 3,0 m de reserva en rack + 0,30 m en salida.</p>
    <h2>3. Registro de enlaces</h2>${tablaEnlaces()}
    <h2>4. Elevación de racks y plan de conexionado</h2>`;
    S.racks.forEach(r => { h += `<div class="rep-rack"><div>${window.Racks.svgElevacion(r, false)}</div><div><h4>${r.id} · ${esc(r.nombre)}</h4>${tablaConexionado(r)}</div></div>`; });
    h += `<h2>5. Cubicación de materiales</h2>${window.Cubic.htmlCubicacion()}
    <h2>6. Presupuesto en CLP</h2>${window.Cubic.htmlPresupuesto(false)}
    <h2>7. Carta Gantt</h2>${window.Plan.htmlGantt()}${window.Plan.htmlMetodologia()}
    <h2>8. Riesgos y seguridad</h2>${window.Plan.htmlRiesgos(false)}${window.Plan.htmlSeguridad()}`;
    return h;
  };

  I.render = function () {
    const el = document.getElementById('tab-inf'); if (!el) return;
    const m = S.meta;
    el.innerHTML = `<div class="card noprint"><h3>Datos del informe</h3><div class="form grid2">
      <label>Grupo <input id="mGrupo" value="${esc(m.grupo)}"></label>
      <label>Integrantes (separados por coma) <input id="mInt" value="${esc(m.integrantes.join(', '))}"></label>
      <label>Asignatura <input id="mAsig" value="${esc(m.asignatura)}"></label>
      <label>Docente <input id="mDoc" value="${esc(m.docente)}"></label>
      <label>Fecha <input id="mFec" value="${esc(m.fecha)}"></label></div>
      <div class="row"><button class="btn pri" id="btnPrint">Imprimir / Guardar como PDF</button></div></div>
      <article class="card doc report" id="reporte">${I.html()}</article>`;
    const set = (id, f) => el.querySelector(id).onchange = e => { f(e.target.value); App.refresh(); };
    set('#mGrupo', v => m.grupo = v); set('#mInt', v => m.integrantes = v.split(',').map(s => s.trim()).filter(Boolean));
    set('#mAsig', v => m.asignatura = v); set('#mDoc', v => m.docente = v); set('#mFec', v => m.fecha = v);
    el.querySelector('#btnPrint').onclick = () => window.print();
  };

  window.Informe = I;
})();
