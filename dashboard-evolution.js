/* Mi Progreso Fitness — panel de evolución seguro.
   Lee miProgresoFitness_v1; no modifica rutinas, ejercicios ni registros. */
(function () {
  'use strict';
  const KEY = 'miProgresoFitness_v1';
  const byId = id => document.getElementById(id);
  const numberOrNull = value => {
    if (value === '' || value === null || value === undefined) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };
  const format = value => value === null ? '—' : value.toFixed(1);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  function readState() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      console.warn('Panel de evolución: no se pudo leer el historial.', error);
      return {};
    }
  }

  function makeMetric(label, first, latest, unit, lowerIsBetter) {
    let change = 'Registra más datos';
    let note = '';
    if (first !== null && latest !== null) {
      const difference = latest - first;
      change = (difference > 0 ? '+' : '') + difference.toFixed(1) + ' ' + unit;
      if (difference === 0) note = 'Sin cambios';
      else note = (lowerIsBetter ? difference < 0 : difference > 0) ? 'Disminuyó / aumentó favorablemente según el indicador' : 'Cambio registrado';
    }
    return '<article class="evo-card"><small>' + escapeHtml(label) + '</small>' +
      '<strong>' + format(latest) + (latest === null ? '' : ' ' + unit) + '</strong>' +
      '<span>Primer registro: ' + format(first) + (first === null ? '' : ' ' + unit) + '</span>' +
      '<b>' + escapeHtml(change) + '</b><em>' + escapeHtml(note) + '</em></article>';
  }

  function render() {
    try {
      const anchor = byId('chartsPanel');
      if (!anchor || byId('evolutionDashboard')) return;
      const state = readState();
      const body = (Array.isArray(state.body) ? state.body : [])
        .map(item => ({ value: numberOrNull(item && item.weight), time: Number(item && item.timestamp) || 0 }))
        .filter(item => item.value !== null)
        .sort((a, b) => a.time - b.time);
      const measures = (Array.isArray(state.measures) ? state.measures : [])
        .slice().sort((a, b) => (Number(a.timestamp) || 0) - (Number(b.timestamp) || 0));

      const firstWeight = body.length ? body[0].value : null;
      const lastWeight = body.length ? body[body.length - 1].value : null;
      const fields = [
        ['waist', 'Cintura', true], ['chest', 'Pecho', false],
        ['arm', 'Brazo', false], ['hip', 'Cadera', false], ['thigh', 'Muslo', false]
      ];
      const cards = fields.map(([key, label, lower]) => {
        let first = null, latest = null;
        for (const item of measures) {
          const value = numberOrNull(item && item[key]);
          if (value !== null) {
            if (first === null) first = value;
            latest = value;
          }
        }
        return makeMetric(label, first, latest, 'cm', lower);
      }).join('');

      const currentWeek = new Set();
      const logs = state.logs && typeof state.logs === 'object' ? state.logs : {};
      Object.keys(logs).forEach(key => {
        const match = key.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);
        if (match && logs[key] && logs[key].done) currentWeek.add(Number(match[2]));
      });
      const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
      const days = dayNames.map((day, index) =>
        '<span class="evo-day' + (currentWeek.has(index) ? ' is-done' : '') + '">' +
        (currentWeek.has(index) ? '✓ ' : '· ') + day + '</span>'
      ).join('');

      const monthStart = new Date();
      monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
      const monthTime = monthStart.getTime();
      const monthBody = body.filter(item => item.time >= monthTime);
      const monthMeasures = measures.filter(item => (Number(item.timestamp) || 0) >= monthTime);
      const firstMonthWeight = monthBody.length ? monthBody[0].value : null;
      const lastMonthWeight = monthBody.length ? monthBody[monthBody.length - 1].value : null;
      const monthChange = firstMonthWeight === null || lastMonthWeight === null
        ? 'Aún faltan registros de peso de este mes.'
        : 'Cambio de peso este mes: <b>' + (lastMonthWeight - firstMonthWeight > 0 ? '+' : '') +
          (lastMonthWeight - firstMonthWeight).toFixed(1) + ' kg</b>';

      const panel = document.createElement('section');
      panel.id = 'evolutionDashboard';
      panel.className = 'panel';
      panel.innerHTML = `
        <style>
          #evolutionDashboard .evo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0}
          #evolutionDashboard .evo-card{background:var(--panel2);border:1px solid var(--line);border-radius:13px;padding:12px;min-width:0}
          #evolutionDashboard .evo-card small,#evolutionDashboard .evo-card span,#evolutionDashboard .evo-card em{display:block;color:var(--muted);font-size:11px;font-style:normal;line-height:1.5}
          #evolutionDashboard .evo-card strong{display:block;font-size:23px;margin:5px 0;overflow-wrap:anywhere}
          #evolutionDashboard .evo-card b{display:block;font-size:12px;margin-top:4px}
          #evolutionDashboard .evo-days{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
          #evolutionDashboard .evo-day{font-size:11px;padding:7px 9px;border-radius:9px;background:var(--panel2);color:var(--muted)}
          #evolutionDashboard .evo-day.is-done{background:#174b3a;color:#a9f2d0}
          #evolutionDashboard .evo-month{font-size:13px;line-height:1.7;color:var(--muted)}
          @media(min-width:520px){#evolutionDashboard .evo-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
        </style>
        <h2>Tu evolución física</h2>
        <p class="muted" style="font-size:12px">Comparación del primer registro con el más reciente. Se actualiza desde tus datos guardados.</p>
        <div class="evo-grid">${makeMetric('Peso corporal', firstWeight, lastWeight, 'kg', true)}${cards}</div>
        <h3>Constancia de esta semana</h3>
        <p class="muted" style="font-size:12px">Días con al menos una serie marcada como completada.</p>
        <div class="evo-days">${days}</div><b>${currentWeek.size} de 5 días completados</b>
        <h3 style="margin-top:18px">Resumen del mes</h3>
        <div class="evo-month">Registros de peso este mes: <b>${monthBody.length}</b><br>
        Registros de medidas este mes: <b>${monthMeasures.length}</b><br>${monthChange}</div>
        <p class="muted" style="font-size:11px;margin-bottom:0">Los cambios de peso o cintura no distinguen por sí solos entre grasa y músculo. Interpreta los datos junto con fuerza, medidas y bienestar.</p>`;
      anchor.insertAdjacentElement('afterend', panel);
    } catch (error) {
      // Un fallo del panel nunca debe impedir que la rutina y los ejercicios funcionen.
      console.error('Panel de evolución: error controlado.', error);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render, { once: true });
  } else {
    render();
  }
})();
