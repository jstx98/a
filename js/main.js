/* ============================================================
   main.js · Pestañas, refresco global, importar/exportar
   ============================================================ */
(function () {
  const S = window.S, N = window.N;
  const TABS = ['plano', 'racks', 'cub', 'pres', 'gantt', 'riesgos', 'inf'];
  const renderers = { plano: () => Plano.render(), racks: () => Racks.render(), cub: () => Cubic.render(), pres: () => Cubic.render(), gantt: () => Plan.render(), riesgos: () => Plan.render(), inf: () => Informe.render() };
  let actual = 'plano';

  const App = {
    irA(t) {
      actual = t;
      TABS.forEach(k => { document.getElementById('tab-' + k).classList.toggle('active', k === t); document.querySelector(`[data-tab="${k}"]`).classList.toggle('on', k === t); });
      renderers[t](); if (t === 'plano') Plano.ajustar();
    },
    refresh(liviano) {
      N.recalcular(); N.save();
      if (liviano) { Plano.render(); return; }
      renderers[actual](); if (actual !== 'plano') Plano.render();
    },
    csv(nombre, filas) {
      const txt = '﻿' + filas.map(f => f.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  };
  window.App = App;

  window.addEventListener('DOMContentLoaded', () => {
    N.load(); N.recalcular(); Plano.init();
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => App.irA(b.dataset.tab));
    document.getElementById('btnExp').onclick = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([N.exportar()], { type: 'application/json' })); a.download = 'proyecto_elqui.json'; a.click();
    };
    document.getElementById('btnImp').onclick = () => document.getElementById('fileImp').click();
    document.getElementById('fileImp').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => { try { N.importar(t); App.refresh(); } catch (err) { alert('No se pudo importar: ' + err.message); } });
    };
    document.getElementById('btnReset').onclick = () => { if (confirm('Esto borra sus cambios y vuelve al caso resuelto original. ¿Continuar?')) { N.reset(); App.refresh(); } };
    App.irA('plano'); N.save();
  });
})();
