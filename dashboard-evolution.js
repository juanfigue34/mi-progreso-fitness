/* Mi Progreso Fitness — panel de evolución seguro.
   Solo lectura: no modifica localStorage ni las rutinas existentes.
   Requiere cargarse DESPUÉS del script principal de index.html. */
(function () {
  'use strict';
  const STORAGE_KEY = 'miProgresoFitness_v1';
  const get = (id) => document.getElementById(id);
  const numberOrNull = (value) => {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };
  const format = (value) => value === null ? '—' : value.toFixed(1);
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);

  function readState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (error) {
      console.warn('Panel de evolución: no se pudieron leer los registros.', error);
      return {};
    }
  }

  function metricCard(label, first, latest, unit, lowerIsBetter) {
    let change = 'Registra más datos';
    let trend = '';
    if (first !== null && latest !== null) {
      const difference = latest - first;
      change = `${difference > 0 ? '+' : ''}${difference.toFixed(1)} ${unit}`;
      trend = difference === 0 ? 'Sin cambios' :
        ((lowerIsBetter ? difference < 0 : difference > 0) ? 'Disminuyó' : 'Aumentó');
    }
    return `<article class="evo-card"><small>${escapeHTML(label)}</small>` +
      `<strong>${format(latest)}${latest === null ? '' : ` ${unit}`}</strong>` +
      `<span>Primer registro: ${format(first)}${first === null ? '' : ` ${unit}`}</span>` +
      `<b>${change}</b><em>${trend}</em></article>`;
  }

  function render() {
    const anchor = get('chartsPanel');
    if (!anchor || get('evolutionDashboard')) return;

    const state = readState();
    const bodyRecords = (Array.isArray(state.body) ? state.body : [])
      .map((item) => ({ value: numberOrNull(item && item.weight), time: numberOrNull(item && item.timestamp) }))
      .filter((item) => item.value !== null)
      .sort((a, b) => (a.time || 0) - (b.time || 0));
    const measureRecords = (Array.isArray(state.measures) ? state.measures : [])
      .filter((item) => item && typeof item === 'object')
      .slice()
      .sort((a, b) => (numberOrNull(a.timestamp) || 0) - (numberOrNull(b.timestamp) || 0));

    const firstWeight = bodyRecords.length ? bodyRecords[0].value : null;
    const lastWeight = bodyRecords.length ? bodyRecords[bodyRecords.length - 1].value : null;
    const measureDefinitions = [
      ['waist', 'Cintura'], ['chest', 'Pecho'], ['arm', 'Brazo'],
      ['hip', 'Cadera'], ['thigh', 'Muslo']
    ];
    const measureCards = measureDefinitions.map(([key, label]) => {
      const values = measureRecords.map((item) => numberOrNull(item[key])).filter((value) => value !== null);
      return metricCard(label, values.length ? values[0] : null,
        values.length ? values[values.length - 1] : null, 'cm', key === 'waist');
    }).join('');

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const monthBody = bodyRecords.filter((item) => item.time !== null && item.time >= monthStart);
    const monthMeasures = measureRecords.filter((item) => {
      const timestamp = numberOrNull(item.timestamp);
      return timestamp !== null && timestamp >= monthStart;
    });

    const allLogs = [];
    if (Array.isArray(state.history)) {
      state.history.forEach((entry) => {
        if (entry && entry.logs && typeof entry.logs === 'object') allLogs.push(entry.logs);
      });
    }
    allLogs.push(state.logs && typeof state.logs === 'object' ? state.logs : {});

    const completedDays = new Set();
    allLogs.forEach((logs) => {
      Object.entries(logs).forEach(([key, value]) => {
        const match = key.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);
        if (match && value && value.done) completedDays.add(`${match[1]}_${match[2]}`);
      });
    });

    const currentWeekDays = new Set();
    Object.entries(state.logs && typeof state.logs === 'object' ? state.logs : {}).forEach(([key, value]) => {
      const match = key.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);
      if (match && value && value.done) currentWeekDays.add(Number(match[2]));
    });
    const weekdays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const daysHTML = weekdays.map((day, index) =>
      `<span class="evo-day ${currentWeekDays.has(index) ? 'is-done' : ''}">` +
      `${currentWeekDays.has(index) ? '✓' : '·'} ${day}</span>`).join('');

    const monthWeightChange = monthBody.length >= 2
      ? `${monthBody[monthBody.length - 1].value - monthBody[0].value > 0 ? '+' : ''}` +
        `${(monthBody[monthBody.length - 1].value - monthBody[0].value).toFixed(1)} kg`
      : 'Aún faltan dos registros de peso este mes.';

    const panel = document.createElement('section');
    panel.id = 'evolutionDashboard';
    panel.className = 'panel';
    panel.innerHTML = `
      <style>
        #evolutionDashboard .evo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0}
        #evolutionDashboard .evo-card{background:var(--panel2);border:1px solid var(--line);border-radius:13px;padding:12px;min-width:0}
        #evolutionDashboard .evo-card small,#evolutionDashboard .evo-card span,#evolutionDashboard .evo-card em{display:block;color:var(--muted);font-size:11px;font-style:normal;line-height:1.5}
        #evolutionDashboard .evo-card strong{display:block;font-size:22px;margin:5px 0;overflow-wrap:anywhere}
        #evolutionDashboard .evo-card b{display:block;font-size:12px;margin-top:4px}
        #evolutionDashboard .evo-days{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
        #evolutionDashboard .evo-day{font-size:11px;padding:7px 9px;border-radius:9px;background:var(--panel2);color:var(--muted)}
        #evolutionDashboard .evo-day.is-done{background:#174b3a;color:#a9f2d0}
        #evolutionDashboard .evo-month{font-size:13px;line-height:1.8;color:var(--muted)}
        @media(min-width:520px){#evolutionDashboard .evo-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
      </style>
      <h2>Tu evolución física</h2>
      <p class="muted" style="font-size:12px">Comparación del primer registro con el más reciente. Este panel solo lee tus datos guardados.</p>
      <div class="evo-grid">${metricCard('Peso corporal', firstWeight, lastWeight, 'kg', true)}${measureCards}</div>
      <h3>Constancia de esta semana</h3>
      <p class="muted" style="font-size:12px">Días con al menos una serie marcada como completada.</p>
      <div class="evo-days">${daysHTML}</div>
      <b>${currentWeekDays.size} de 5 días completados</b>
      <h3 style="margin-top:18px">Resumen del mes</h3>
      <div class="evo-month">Registros de peso este mes: <b>${monthBody.length}</b><br>
      Registros de medidas este mes: <b>${monthMeasures.length}</b><br>
      Cambio de peso en el mes: <b>${monthWeightChange}</b><br>
      Días completados guardados en el historial: <b>${completedDays.size}</b></div>
      <p class="muted" style="font-size:11px;margin-bottom:0">La evolución de fuerza por ejercicio está en el gráfico de arriba, en “Gráficos de progreso”.</p>`;
    anchor.insertAdjacentElement('afterend', panel);
  }

  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', render, { once: true });
    } else {
      render();
    }
  } catch (error) {
    console.error('No se pudo mostrar el panel de evolución. La rutina principal permanece independiente.', error);
  }
})();
