/* ============================================================
   plan.js · Carta Gantt, metodología, tabla de riesgos (P × I) y seguridad
   ============================================================ */
(function () {
  const D = window.DATOS, S = window.S, N = window.N;
  const G = {};
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const nivel = s => s >= 15 ? ['Crítico', 'crit'] : s >= 10 ? ['Alto', 'alto'] : s >= 5 ? ['Medio', 'medio'] : ['Bajo', 'bajo'];

  G.htmlGantt = function () {
    const dias = S.params.dias, T = D.gantt;
    let h = `<div class="gantt" style="--dias:${dias}"><div class="grow ghead"><div class="gc gid">N°</div><div class="gc gname">Actividad</div><div class="gc gresp">Responsable</div><div class="gc gfr">Franja horaria</div><div class="gc gpred">Pred.</div><div class="gc gdur">Días</div><div class="gbars">${Array.from({ length: dias }, (_, i) => `<span>D${i + 1}</span>`).join('')}</div></div>`;
    T.forEach(t => {
      const left = (t.ini - 1) / dias * 100, w = t.dur / dias * 100;
      h += `<div class="grow"><div class="gc gid">${t.id}</div><div class="gc gname">${esc(t.nombre)}</div><div class="gc gresp">${esc(t.resp)}</div><div class="gc gfr">${esc(t.franja)}</div><div class="gc gpred">${t.pred || '—'}</div><div class="gc gdur">${t.dur}</div><div class="gbars"><i class="gbar" style="left:${left}%;width:${w}%"></i></div></div>`;
    });
    const fin = Math.max(...T.map(t => t.ini + t.dur)) - 1;
    return h + `</div><p class="small muted">Plazo total: <b>${fin} días hábiles</b> (máximo del caso: ${dias}). Cuadrilla: ${S.params.tecnicos} técnicos + ${S.params.supervisores} supervisor, jornada de 9 h. Cada barra parte al inicio del día indicado; 0,5 = media jornada.</p>`;
  };

  G.htmlMetodologia = function () {
    return `<h4>Metodología y justificación de la secuencia</h4>
    <p>Se usa una planificación en <b>cascada por fases con ventanas horarias</b>, porque cada fase depende físicamente de la anterior y el cliente impone restricciones de horario:</p>
    <ol class="small">
      <li><b>Preparación (día 1):</b> charla de seguridad, replanteo y acopio. Se mide en terreno antes de tender para validar escala, alturas y la regla de 90 m.</li>
      <li><b>Canalización (días 2–7):</b> primero oficinas, porque es lo único permitido entre 08:30 y 18:00; luego bodega a 6 m con plataforma y área segregada, y por último patio y rack R2.</li>
      <li><b>Tendido de cable (días 5–8):</b> las oficinas se cablean <b>fuera de horario (18:00–22:00)</b>; la bodega y el patio de día, desde R2. Se solapan con la canalización porque usan franjas distintas de la misma jornada de 9 h (turno 13:00–22:00 desde el día 5).</li>
      <li><b>Terminación y rotulado TIA-606 (días 8–9):</b> solo cuando el tendido de la zona está completo.</li>
      <li><b>Activación y pruebas (día 9) y certificación del 100 % (días 9–10):</b> el certificador se usa al final para no certificar dos veces.</li>
      <li><b>Cierre (día 10):</b> correcciones, documentación as-built y entrega.</li>
    </ol>
    <p class="small muted">Camino crítico: 1 → 2 → 3 → 4 → 6 → 8/10 → 11/12 → 13. Se reserva la última jornada como holgura para retrabajos de certificación.</p>`;
  };

  G.htmlRiesgos = function (editable) {
    const R = S.riesgos;
    let h = `<div class="tablewrap"><table class="t"><thead><tr><th>#</th><th>Tipo</th><th>Riesgo</th><th>P (1–5)</th><th>I (1–5)</th><th>P × I</th><th>Nivel</th><th>Medida de mitigación</th></tr></thead><tbody>`;
    R.forEach((r, i) => {
      const s = r.p * r.i, [nv, cl] = nivel(s);
      h += `<tr><td>${i + 1}</td><td>${r.t}</td><td>${esc(r.d)}</td>
        <td class="num">${editable ? `<input class="rin" type="number" min="1" max="5" data-i="${i}" data-k="p" value="${r.p}">` : r.p}</td>
        <td class="num">${editable ? `<input class="rin" type="number" min="1" max="5" data-i="${i}" data-k="i" value="${r.i}">` : r.i}</td>
        <td class="num"><b>${s}</b></td><td><span class="nv ${cl}">${nv}</span></td><td class="small">${esc(r.m)}</td></tr>`;
    });
    return h + `</tbody></table></div><p class="small muted">Criterio: Probabilidad (1 muy baja – 5 muy alta) × Impacto (1 leve – 5 crítico). Bajo ≤ 4 · Medio 5–9 · Alto 10–14 · Crítico ≥ 15.</p>`;
  };

  G.htmlSeguridad = function () { return `<h4>Medidas de seguridad durante la instalación</h4><ul class="small">${D.seguridad.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`; };

  G.render = function () {
    const a = document.getElementById('tab-gantt'), b = document.getElementById('tab-riesgos'); if (!a) return;
    a.innerHTML = `<div class="card doc"><h3>Carta Gantt de la instalación (${S.params.dias} días hábiles)</h3>${G.htmlGantt()}${G.htmlMetodologia()}
      <div class="badge warn">La pauta pide la carta Gantt elaborada en un software de planificación. Esta vista sirve de base: exporte el CSV y arme la carta en MS Planner, MS Project o GanttProject, y agregue la captura en la presentación.</div>
      <div class="row" style="margin-top:10px"><button class="btn" id="csvGantt">Exportar CSV (para Planner / Project)</button></div></div>`;
    b.innerHTML = `<div class="card doc"><h3>Tabla de riesgos del proyecto (Probabilidad × Impacto)</h3>${G.htmlRiesgos(true)}${G.htmlSeguridad()}<div class="row"><button class="btn" id="csvRies">Exportar CSV</button></div></div>`;
    b.querySelectorAll('.rin').forEach(i => i.onchange = () => { S.riesgos[+i.dataset.i][i.dataset.k] = Math.max(1, Math.min(5, +i.value || 1)); App.refresh(); });
    a.querySelector('#csvGantt').onclick = () => App.csv('gantt.csv', [['ID', 'Actividad', 'Responsable', 'Franja horaria', 'Inicio (dia)', 'Duracion (dias)', 'Predecesoras']].concat(D.gantt.map(t => [t.id, t.nombre, t.resp, t.franja, t.ini, t.dur, t.pred])));
    b.querySelector('#csvRies').onclick = () => App.csv('riesgos.csv', [['Tipo', 'Riesgo', 'P', 'I', 'PxI', 'Mitigacion']].concat(S.riesgos.map(r => [r.t, r.d, r.p, r.i, r.p * r.i, r.m])));
  };

  window.Plan = G;
})();
