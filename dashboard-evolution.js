/* Mi Progreso Fitness — panel de evolución adicional.
   Lee miProgresoFitness_v1 sin modificar ni borrar registros. */
(function(){
  'use strict';
  const KEY='miProgresoFitness_v1';
  const $=id=>document.getElementById(id);
  const num=v=>Number.isFinite(Number(v))?Number(v):null;
  const fmt=(v,d=1)=>v==null?'—':v.toFixed(d);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return {}}}
  function dateOf(x){if(x?.timestamp)return new Date(Number(x.timestamp));if(x?.date){const p=String(x.date).split(/[/-]/);if(p.length===3){const [a,b,c]=p;return new Date(c.length===4?+c:+a,(c.length===4?+b:+b)-1,c.length===4?+a:+c)}}return null}
  function delta(a,b,unit){if(a==null||b==null)return 'Sin datos suficientes';const d=b-a;return `${d>0?'+':''}${fmt(d)} ${unit}`}
  function metric(title,first,last,unit,lowerIsBetter=false){const change=first==null||last==null?'Registra más datos':delta(first,last,unit);let hint='';if(first!=null&&last!=null){const d=last-first;hint=d===0?'Sin cambios':(lowerIsBetter?(d<0?'Disminuyó':'Aumentó'):(d>0?'Aumentó':'Disminuyó'));}return `<article class="evo-card"><small>${title}</small><strong>${fmt(last)} ${last==null?'':unit}</strong><span>Inicio: ${fmt(first)} ${first==null?'':unit}</span><b>${change}</b><em>${hint}</em></article>`}
  function render(){
    const host=$('chartsPanel');if(!host||$('evolutionDashboard'))return;
    const s=read(),body=(s.body||[]).map(x=>({v:num(x.weight),date:dateOf(x)})).filter(x=>x.v!=null).sort((a,b)=>(a.date?.getTime()||0)-(b.date?.getTime()||0));
    const measures=(s.measures||[]).slice().sort((a,b)=>(Number(a.timestamp)||0)-(Number(b.timestamp)||0));
    const firstBody=body[0]?.v??null,lastBody=body.at(-1)?.v??null;
    const measureFields=[['waist','Cintura'],['chest','Pecho'],['arm','Brazo'],['hip','Cadera'],['thigh','Muslo']];
    const measureCards=measureFields.map(([key,label])=>{const first=measures.find(x=>num(x[key])!=null)?.[key]??null;const last=[...measures].reverse().find(x=>num(x[key])!=null)?.[key]??null;return metric(label,num(first),num(last),'cm',key==='waist');}).join('');
    const now=new Date(),monthStart=new Date(now.getFullYear(),now.getMonth(),1).getTime();
    const monthBody=body.filter(x=>x.date&&x.date.getTime()>=monthStart),monthMeasures=measures.filter(x=>Number(x.timestamp)>=monthStart);
    const logs=[...(s.history||[]).map(h=>h.logs||{}),s.logs||{}];
    const doneDays=new Set();let doneSets=0;
    logs.forEach(obj=>Object.entries(obj).forEach(([k,v])=>{const m=k.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);if(m&&v?.done){doneDays.add(`${m[1]}_${m[2]}`);doneSets++;}}));
    const currentWeekDays=new Set();Object.entries(s.logs||{}).forEach(([k,v])=>{const m=k.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);if(m&&v?.done)currentWeekDays.add(Number(m[2]));});
    const dayNames=['Lunes','Martes','Miércoles','Jueves','Viernes'];
    const daysHtml=dayNames.map((d,i)=>`<span class="evo-day ${currentWeekDays.has(i)?'is-done':''}">${currentWeekDays.has(i)?'✓':'·'} ${d}</span>`).join('');
    const monthFirst=monthBody[0]?.v??null,monthLast=monthBody.at(-1)?.v??null;
    const panel=document.createElement('section');panel.id='evolutionDashboard';panel.className='panel';
    panel.innerHTML=`<style>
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
    <h2>Tu evolución física</h2><p class="muted" style="font-size:12px">Comparación del primer registro con el más reciente. Se actualiza automáticamente desde tus datos guardados.</p>
    <div class="evo-grid">${metric('Peso corporal',firstBody,lastBody,'kg',true)}${measureCards}</div>
    <h3>Constancia de esta semana</h3><p class="muted" style="font-size:12px">Días con al menos una serie marcada como completada.</p><div class="evo-days">${daysHtml}</div><b>${currentWeekDays.size} de 5 días completados</b>
    <h3 style="margin-top:18px">Resumen del mes</h3><div class="evo-month">Registros de peso este mes: <b>${monthBody.length}</b><br>Registros de medidas este mes: <b>${monthMeasures.length}</b><br>${monthFirst!=null&&monthLast!=null?`Cambio de peso en el mes: <b>${delta(monthFirst,monthLast,'kg')}</b>`:'Aún faltan registros de peso de este mes.'}<br>Sesiones/días completados guardados en el historial: <b>${doneDays.size}</b></div>
    <p class="muted" style="font-size:11px;margin-bottom:0">Los cambios de peso o cintura no distinguen por sí solos entre grasa y músculo. Interpreta los datos junto con fuerza, medidas y cómo te sientes.</p>`;
    host.insertAdjacentElement('afterend',panel);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
