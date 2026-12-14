/* Mi Progreso Fitness — panel de evolución. Lee miProgresoFitness_v1 sin borrar datos. */
(function(){'use strict';const KEY='miProgresoFitness_v1',$=id=>document.getElementById(id),num=v=>Number.isFinite(Number(v))?Number(v):null,fmt=(v,d=1)=>v==null?'—':Number(v).toFixed(d),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}function delta(a,b,u){return a==null||b==null?'Sin datos suficientes':`${b-a>0?'+':''}${fmt(b-a)} ${u}`}function metric(t,a,b,u,lower){let d=a==null||b==null?'Registra más datos':delta(a,b,u),h='';if(a!=null&&b!=null){let x=b-a;h=x===0?'Sin cambios':(lower?(x<0?'Disminuyó':'Aumentó'):(x>0?'Aumentó':'Disminuyó'));}return `<article class="evo-card"><small>${t}</small><strong>${fmt(b)} ${b==null?'':u}</strong><span>Inicio: ${fmt(a)} ${a==null?'':u}</span><b>${d}</b><em>${h}</em></article>`}function render(){let host=$('chartsPanel');if(!host||$('evolutionDashboard'))return;let s=read(),body=(s.body||[]).map(x=>({v:num(x.weight),t:Number(x.timestamp)||0})).filter(x=>x.v!=null).sort((a,b)=>a.t-b.t),measures=(s.measures||[]).slice().sort((a,b)=>(Number(a.timestamp)||0)-(Number(b.timestamp)||0)),first=body[0]?.v??null,last=body.at(-1)?.v??null,fields=[['waist','Cintura'],['chest','Pecho'],['arm','Brazo'],['hip','Cadera'],['thigh','Muslo']],cards=fields.map(([k,n])=>{let a=measures.find(x=>num(x[k])!=null)?.[k]??null,b=[...measures].reverse().find(x=>num(x[k])!=null)?.[k]??null;return metric(n,num(a),num(b),'cm',k==='waist')}).join(''),week=new Set();Object.entries(s.logs||{}).forEach(([k,v])=>{let m=k.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);if(m&&v?.done)week.add(+m[2])});let panel=document.createElement('section');panel.id='evolutionDashboard';panel.className='panel';panel.innerHTML=`<style>#evolutionDashboard .evo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0}#evolutionDashboard .evo-card{background:var(--panel2);border:1px solid var(--line);border-radius:13px;padding:12px}#evolutionDashboard .evo-card small,#evolutionDashboard .evo-card span,#evolutionDashboard .evo-card em{display:block;color:var(--muted);font-size:11px;font-style:normal;line-height:1.5}#evolutionDashboard .evo-card strong{display:block;font-size:23px;margin:5px 0}#evolutionDashboard .evo-card b{display:block;font-size:12px;margin-top:4px}@media(min-width:520px){#evolutionDashboard .evo-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}</style><h2>Tu evolución física</h2><p class="muted" style="font-size:12px">Comparación del primer registro con el más reciente.</p><div class="evo-grid">${metric('Peso corporal',first,last,'kg',true)}${cards}</div><h3>Constancia de esta semana</h3><p class="muted" style="font-size:12px">Días con al menos una serie completada.</p><b>${week.size} de 5 días completados</b><h3 style="margin-top:18px">Resumen del mes</h3><p class="muted">Registros de peso este mes: ${body.filter(x=>x.t>=new Date(new Date().getFullYear(),new Date().getMonth(),1).getTime()).length}<br>Registros de medidas: ${measures.length}</p>`;host.insertAdjacentElement('afterend',panel)}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render()})();

/* Mi Progreso Fitness — evolución + objetivos + planificación + nutrición + entrenador.
   Compatible con la clave existente miProgresoFitness_v1. No reinicia ni reemplaza datos. */
(function(){
'use strict';
const KEY='miProgresoFitness_v1';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v!==''&&v!=null&&Number.isFinite(Number(v))?Number(v):null;
function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
function write(patch){const s=read();Object.assign(s,patch);localStorage.setItem(KEY,JSON.stringify(s));if(window.mpfCloudSave)window.mpfCloudSave(s);return s;}
function dateKey(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function panel(title,body){return `<section class="panel"><h2>${title}</h2>${body}</section>`}
function addStyle(){if($('fitnessUpgradeStyle'))return;const st=document.createElement('style');st.id='fitnessUpgradeStyle';st.textContent=`
#fitnessUpgrade .fu-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0}#fitnessUpgrade .fu-card{background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:12px;min-width:0}#fitnessUpgrade label{display:block;color:var(--muted);font-size:12px;margin:8px 0 4px}#fitnessUpgrade input,#fitnessUpgrade select,#fitnessUpgrade textarea{width:100%;background:#0b1422;color:var(--txt);border:1px solid var(--line);border-radius:9px;padding:10px;font:inherit}#fitnessUpgrade button{margin-top:9px}#fitnessUpgrade .fu-progress{height:9px;background:#263449;border-radius:20px;overflow:hidden;margin-top:7px}#fitnessUpgrade .fu-progress span{display:block;height:100%;background:var(--green)}#fitnessUpgrade .fu-muted{color:var(--muted);font-size:12px;line-height:1.5}#fitnessUpgrade .fu-list{display:grid;gap:8px;margin-top:10px}#fitnessUpgrade .fu-item{background:#0b1422;border:1px solid var(--line);border-radius:10px;padding:10px}#fitnessUpgrade .fu-item strong{display:block}#fitnessUpgrade .fu-actions{display:flex;gap:8px;flex-wrap:wrap}#fitnessUpgrade .fu-actions button{flex:1}#fitnessUpgrade .fu-good{color:#72ddb0}#fitnessUpgrade .fu-warn{color:#ffd080}@media(max-width:390px){#fitnessUpgrade .fu-grid{grid-template-columns:1fr}}`;
document.head.appendChild(st);}
function getBody(s){return (s.body||[]).map(x=>num(x.weight)).filter(x=>x!=null)}
function getMeasures(s){return (s.measures||[]).filter(x=>num(x.waist)!=null).map(x=>num(x.waist))}
function getDoneDays(s){const keys=new Set();const logs=[...(s.history||[]).map(x=>x.logs||{}),s.logs||{}];logs.forEach(obj=>Object.entries(obj).forEach(([k,v])=>{const m=k.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);if(m&&v&&v.done)keys.add(m[1]+'_'+m[2]);}));return keys.size}
function coachAdvice(s){
 const snapshots=(s.history||[]).map(x=>({week:String(x.week||''),logs:x.logs||{},routines:x.routines||s.routines||[]}));
 snapshots.push({week:String(s.week||'Actual'),logs:s.logs||{},routines:s.routines||(typeof baseRoutines!=='undefined'?baseRoutines:[])});
 const byExercise=new Map();
 let validSets=0;
 snapshots.forEach((snap,weekIndex)=>{
  Object.entries(snap.logs).forEach(([key,v])=>{
   const m=key.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);
   if(!m||!v||!v.done)return;
   const w=num(v.w),r=num(v.r);
   if(w==null||r==null||r<=0)return;
   validSets++;
   const exercise=m[2]+'_'+m[3],session=weekIndex+'_'+m[2];
   const routine=snap.routines[Number(m[2])]||{};
   const exerciseName=routine.ex?.[Number(m[3])]?.[0]||('Ejercicio '+(Number(m[3])+1));
   if(!byExercise.has(exercise))byExercise.set(exercise,new Map());
   const sessions=byExercise.get(exercise);
   if(!sessions.has(session))sessions.set(session,[]);
   sessions.get(session).push({name:exerciseName,weight:w,reps:r,effort:String(v.effort||'')});
  });
 });
 const recentSets=[];
 let hasMultipleSessions=false;
 byExercise.forEach(sessions=>{const ordered=Array.from(sessions.values());if(ordered.length>=2)hasMultipleSessions=true;if(ordered.length)recentSets.push(...ordered[ordered.length-1]);});
 const lowReps=recentSets.filter(x=>x.reps<8).length;
 const hardSets=recentSets.filter(x=>x.effort==='hard').length;
 const limitSets=recentSets.filter(x=>x.effort==='limit').length;
 if(!validSets)return {kind:'info',title:'Faltan registros completos',body:'Todavía no encuentro series que tengan peso, repeticiones y estén marcadas como completadas. Comprueba esos tres datos en el ejercicio; no necesitas varias sesiones para recibir una primera orientación.'};
 const recovery=s.fitnessRecoveryCheck||{};
 const fatigue=Number(recovery.fatigue)||0,days=Number(recovery.fatigueDays)||0,rest=Number(recovery.restHours??48);
 if(recovery.painDuring==='yes'||recovery.status==='pain'||recovery.status==='fatigue'||fatigue>=7||days>=3||rest<24)
  return {kind:'warn',title:'Prioriza recuperación y seguridad',body:'El chequeo más reciente indica dolor, fatiga o poco descanso. No aumentes cargas ahora. Evita los movimientos dolorosos y ajusta o pospón la sesión si tu técnica está afectada.'};
 if(limitSets>0)return {kind:'warn',title:'Mantén la carga',body:'Hay series recientes registradas al límite (0–1 repeticiones en reserva). No conviene aumentar todavía; busca terminar las series con técnica estable y algo de margen.'};
 if(hardSets>0)return {kind:'info',title:'Consolida antes de progresar',body:'Hay series exigidas (2–3 repeticiones en reserva). Mantén la carga hasta completar dos sesiones sólidas con esfuerzo cómodo.'};
 if(lowReps>=2)return {kind:'info',title:'Revisa carga y rango de repeticiones',body:'Se registraron varias series por debajo de 8 repeticiones. No aumentes automáticamente; comprueba que la carga y la técnica sean adecuadas para el rango previsto.'};
 const ready=[];
 byExercise.forEach(sessions=>{
  const ordered=Array.from(sessions.values());
  const qualifies=session=>session.length>=2&&session.every(x=>x.reps>=12&&x.effort==='comfortable');
  if(ordered.length>=2&&qualifies(ordered[ordered.length-1])&&qualifies(ordered[ordered.length-2])){
   const latest=ordered[ordered.length-1],current=latest.reduce((a,x)=>a+x.weight,0)/latest.length;
   const increment=Math.min(2.5,Math.max(0.5,Math.round(current*0.10*2)/2));
   const target=Math.round((current+increment)*2)/2;
   ready.push({name:latest[0].name,current,target,increment});
  }
 });
 if(ready.length){const details=ready.map(x=>x.name+': '+fmt(x.current)+' kg → probar '+fmt(x.target)+' kg (+'+fmt(x.increment)+' kg)').join('; ');return {kind:'good',title:'Aumento sugerido en ejercicios preparados',body:details+'. Se basa en dos sesiones consecutivas con al menos 2 series de 12+ repeticiones y esfuerzo cómodo. Usa el incremento más pequeño disponible en tu máquina; si altera la técnica o causa dolor, vuelve a la carga anterior. No se cambia automáticamente.'};}
 if(!hasMultipleSessions){
  const reps=recentSets.length?Math.round(recentSets.reduce((a,x)=>a+x.reps,0)/recentSets.length):0;
  return {kind:'info',title:'Primera sesión analizada',body:'Ya puedo orientarte con este registro: '+recentSets.length+' serie(s) completada(s), '+reps+' repeticiones de media. Por ahora mantén la carga de cada ejercicio y busca mejorar las repeticiones o la técnica sin llegar al fallo. En sesiones posteriores compararé cada ejercicio por separado para evaluar una progresión.'};
 }
 return {kind:'info',title:'Mantén la carga y consolida',body:'Con los registros actuales, mantén la carga y prioriza técnica estable. Para recomendar un aumento necesito comprobar el rendimiento en más de una sesión; no es necesario esperar para recibir esta orientación inicial.'};
}
function init(){
 if(!$('chartsPanel')||$('fitnessUpgrade'))return;
 addStyle();let s=read();
 const goals=s.fitnessGoals||{weight:'',waist:'',weekly:5};
 const planner=s.fitnessPlanner||{days:[true,true,true,true,true,false,false]};
 const meals=s.fitnessMeals||[];
 const today=dateKey();
 const nutritionToday=meals.filter(m=>m.date===today);
 const wt=getBody(s).at(-1),waist=getMeasures(s).at(-1);
 const weightGoal=num(goals.weight),waistGoal=num(goals.waist);
 const weightPct=wt!=null&&weightGoal!=null&&getBody(s).length>1?Math.max(0,Math.min(100,Math.round(Math.abs((getBody(s)[0]-wt)/(getBody(s)[0]-weightGoal||1))*100))):0;
 const waistPct=waist!=null&&waistGoal!=null&&getMeasures(s).length>1?Math.max(0,Math.min(100,Math.round(Math.abs((getMeasures(s)[0]-waist)/(getMeasures(s)[0]-waistGoal||1))*100))):0;
 const coach=coachAdvice(s);
 const weekNames=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
 const totalKcal=nutritionToday.reduce((a,m)=>a+(num(m.kcal)||0),0),totalProtein=nutritionToday.reduce((a,m)=>a+(num(m.protein)||0),0),totalWater=nutritionToday.reduce((a,m)=>a+(num(m.water)||0),0);
 const root=document.createElement('div');root.id='fitnessUpgrade';
 root.innerHTML=`
 ${panel('Objetivos y metas físicas',`<p class="fu-muted">Define tus metas. Se guardan en este dispositivo junto con tus datos actuales.</p><div class="fu-grid"><div class="fu-card"><label for="fuWeightGoal">Peso objetivo (kg)</label><input id="fuWeightGoal" type="number" min="1" step=".1" value="${esc(goals.weight)}"><div class="fu-muted">Último peso: ${wt==null?'Sin registro':wt.toFixed(1)+' kg'}</div><div class="fu-progress"><span style="width:${weightPct}%"></span></div><div class="fu-muted">Progreso orientativo: ${weightPct}%</div></div><div class="fu-card"><label for="fuWaistGoal">Cintura objetivo (cm)</label><input id="fuWaistGoal" type="number" min="1" step=".1" value="${esc(goals.waist)}"><div class="fu-muted">Última cintura: ${waist==null?'Sin registro':waist.toFixed(1)+' cm'}</div><div class="fu-progress"><span style="width:${waistPct}%"></span></div><div class="fu-muted">Progreso orientativo: ${waistPct}%</div></div></div><label for="fuWeeklyGoal">Meta de entrenamientos por semana</label><select id="fuWeeklyGoal">${[1,2,3,4,5,6,7].map(n=>`<option value="${n}" ${Number(goals.weekly)===n?'selected':''}>${n} días</option>`).join('')}</select><button class="primary" id="fuSaveGoals">Guardar objetivos</button><p class="fu-muted">El porcentaje se calcula desde el primer registro disponible; es orientativo y no predice una fecha de llegada.</p>`)}
 ${panel('Planificador semanal',`<p class="fu-muted">Marca los días que quieres reservar para entrenar. Puedes cambiar el plan cuando lo necesites.</p><div class="fu-grid">${weekNames.map((d,i)=>`<label class="fu-card"><input type="checkbox" data-fu-day="${i}" ${planner.days[i]?'checked':''} style="width:auto;margin-right:7px">${d}</label>`).join('')}</div><button class="primary" id="fuSavePlan">Guardar planificación</button><div class="fu-muted">Plan actual: ${planner.days.filter(Boolean).length} días por semana.</div>`)}
 ${panel('Nutrición e hidratación',`<div class="fu-grid"><div class="fu-card"><b>${Math.round(totalKcal)} kcal</b><div class="fu-muted">Calorías registradas hoy</div></div><div class="fu-card"><b>${Math.round(totalProtein)} g</b><div class="fu-muted">Proteínas registradas hoy</div></div><div class="fu-card"><b>${(totalWater/1000).toFixed(2)} L</b><div class="fu-muted">Agua registrada hoy</div></div></div><div class="fu-grid"><div><label for="fuMeal">Comida / alimento</label><input id="fuMeal" placeholder="Ej. almuerzo"></div><div><label for="fuKcal">Calorías (kcal)</label><input id="fuKcal" type="number" min="0" placeholder="Ej. 550"></div><div><label for="fuProtein">Proteínas (g)</label><input id="fuProtein" type="number" min="0" step=".1" placeholder="Ej. 35"></div><div><label for="fuWater">Agua (ml)</label><input id="fuWater" type="number" min="0" placeholder="Ej. 500"></div></div><button class="primary" id="fuAddMeal">Guardar registro de hoy</button><div class="fu-list">${nutritionToday.slice().reverse().map(m=>`<div class="fu-item"><strong>${esc(m.name||'Registro')}</strong><span class="fu-muted">${num(m.kcal)||0} kcal · ${num(m.protein)||0} g proteína · ${num(m.water)||0} ml agua</span></div>`).join('')||'<p class="fu-muted">Todavía no hay registros de nutrición hoy.</p>'}</div><p class="fu-muted">Este registro es manual. La aplicación no calcula necesidades nutricionales médicas ni reemplaza asesoría profesional.</p>`)}
 ${panel('Fotografías de progreso',`<p class="fu-muted">Guarda fotografías privadas en este navegador para comparar tu evolución. Las imágenes no se suben a ningún servidor.</p><label for="fuPhotoInput">Agregar fotografía</label><input id="fuPhotoInput" type="file" accept="image/*"><div id="fuPhotoGallery" class="fu-grid"><p class="fu-muted">Cargando fotografías…</p></div>`)}
 ${panel('Entrenador inteligente',`<div class="fu-card"><b class="${coach.kind==='good'?'fu-good':coach.kind==='warn'?'fu-warn':''}">${coach.title}</b><p class="fu-muted">${coach.body}</p></div><p class="fu-muted">Análisis preliminar basado en los datos ingresados. No aumenta cargas automáticamente. Prioriza técnica, recuperación y ausencia de dolor.</p>`)}
 ${panel('Resumen y estadísticas',`<div class="fu-grid"><div class="fu-card"><b>${getDoneDays(s)}</b><div class="fu-muted">Días con entrenamiento registrado en historial</div></div><div class="fu-card"><b>${(s.body||[]).length}</b><div class="fu-muted">Registros de peso corporal</div></div><div class="fu-card"><b>${(s.measures||[]).length}</b><div class="fu-muted">Registros de medidas</div></div><div class="fu-card"><b>${meals.length}</b><div class="fu-muted">Registros de nutrición guardados</div></div></div><p class="fu-muted">Puedes seguir usando el botón Exportar historial CSV de la aplicación para descargar los registros de entrenamiento y medidas. Los nuevos objetivos y comidas se conservan en el almacenamiento local.</p>`)}
 `;
 $('chartsPanel').insertAdjacentElement('afterend',root);
 // Fotografías guardadas en IndexedDB, separadas del almacenamiento de rutinas.
 const photoDb=()=>new Promise((resolve,reject)=>{if(!('indexedDB' in window)){reject(new Error('IndexedDB no disponible'));return;}const req=indexedDB.open('MiProgresoFitnessMedia',1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('photos'))db.createObjectStore('photos',{keyPath:'id',autoIncrement:true});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
 async function renderPhotos(){const box=$('fuPhotoGallery');if(!box)return;try{const db=await photoDb(),rows=await new Promise((resolve,reject)=>{const tx=db.transaction('photos','readonly'),q=tx.objectStore('photos').getAll();q.onsuccess=()=>resolve(q.result||[]);q.onerror=()=>reject(q.error);});box.innerHTML=rows.length?rows.sort((a,b)=>b.timestamp-a.timestamp).map(x=>`<div class="fu-card"><img src="${URL.createObjectURL(x.blob)}" alt="Foto de progreso" style="width:100%;height:190px;object-fit:cover;border-radius:9px"><div class="fu-muted">${esc(x.date)}</div><button class="secondary" data-fu-delete-photo="${x.id}">Eliminar foto</button></div>`).join(''):'<p class="fu-muted">Aún no has guardado fotografías.</p>';box.querySelectorAll('[data-fu-delete-photo]').forEach(b=>b.onclick=async()=>{const db=await photoDb();await new Promise((resolve,reject)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').delete(Number(b.dataset.fuDeletePhoto));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});renderPhotos();});}catch(e){box.innerHTML='<p class="fu-muted">No se pudo abrir el almacenamiento de fotografías en este navegador.</p>';}}
 $('fuPhotoInput').onchange=async e=>{const file=e.target.files&&e.target.files[0];if(!file)return;if(!file.type.startsWith('image/')){alert('Selecciona una imagen.');return;}try{const db=await photoDb();await new Promise((resolve,reject)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').add({date:new Date().toLocaleDateString('es-CL'),timestamp:Date.now(),blob:file});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});e.target.value='';renderPhotos();}catch(err){alert('No se pudo guardar la fotografía. Prueba con una imagen más pequeña o revisa el espacio disponible.');}};
 renderPhotos();
 $('fuSaveGoals').onclick=()=>{const w=$('fuWeightGoal').value,wa=$('fuWaistGoal').value,weekly=Number($('fuWeeklyGoal').value);if((w!==''&&!(Number(w)>0))||(wa!==''&&!(Number(wa)>0))){alert('Introduce objetivos positivos o deja el campo vacío.');return;}write({fitnessGoals:{weight:w,waist:wa,weekly}});alert('Objetivos guardados.');};
 $('fuSavePlan').onclick=()=>{const days=weekNames.map((_,i)=>root.querySelector(`[data-fu-day="${i}"]`).checked);write({fitnessPlanner:{days}});alert('Planificación guardada.');};
 $('fuAddMeal').onclick=()=>{const name=$('fuMeal').value.trim(),kcal=$('fuKcal').value,protein=$('fuProtein').value,water=$('fuWater').value;if(!name&&!kcal&&!protein&&!water){alert('Ingresa al menos un dato.');return;}const fresh=read(),arr=fresh.fitnessMeals||[];arr.push({date:today,name,kcal:kcal===''?0:Number(kcal),protein:protein===''?0:Number(protein),water:water===''?0:Number(water),timestamp:Date.now()});write({fitnessMeals:arr});root.remove();init();};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();


/* Mi Progreso Fitness — análisis avanzado de rendimiento y recuperación V2.
   Complemento aditivo: no modifica rutinas, registros ni la clave principal. */
(function(){
'use strict';
const KEY='miProgresoFitness_v1';
const $=id=>document.getElementById(id);
const num=v=>v!==''&&v!=null&&Number.isFinite(Number(v))?Number(v):null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
function write(p){const s=read();Object.keys(p).forEach(k=>s[k]=p[k]);localStorage.setItem(KEY,JSON.stringify(s));return s}
function snapshots(s){const a=(s.history||[]).map(x=>({week:String(x.week||''),logs:x.logs||{}}));a.push({week:String(s.week||'Actual'),logs:s.logs||{}});return a}
function parseSets(s){const out=[];snapshots(s).forEach((snap,wi)=>Object.entries(snap.logs).forEach(([key,v])=>{const m=key.match(/^(.+)_([0-4])_(\d+)_(\d+)$/);if(!m||!v)return;const w=num(v.w),r=num(v.r);out.push({week:snap.week,weekIndex:wi,day:Number(m[2]),exercise:Number(m[3]),set:Number(m[4]),weight:w,reps:r,done:!!v.done,effort:String(v.effort||'')});}));return out}
function monthKey(t){const d=new Date(Number(t)||0);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function avg(a){const x=a.filter(v=>v!=null&&Number.isFinite(v));return x.length?x.reduce((p,c)=>p+c,0)/x.length:null}
function fmt(v,d=1){return v==null?'—':Number(v).toFixed(d)}
function addStyle(){if($('fitProPlusStyle'))return;const st=document.createElement('style');st.id='fitProPlusStyle';st.textContent=
'#fitProPlus .p2-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0}'+
'#fitProPlus .p2-card{background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:12px;min-width:0}'+
'#fitProPlus .p2-card b{display:block;font-size:17px;margin-bottom:5px}'+
'#fitProPlus .p2-muted{color:var(--muted);font-size:12px;line-height:1.5}'+
'#fitProPlus .p2-list{display:grid;gap:8px;margin:10px 0}'+
'#fitProPlus .p2-item{background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:11px}'+
'#fitProPlus select,#fitProPlus textarea{width:100%;background:#0b1422;color:var(--txt);border:1px solid var(--line);border-radius:9px;padding:10px;font:inherit}'+
'#fitProPlus button{margin-top:8px}'+
'#fitProPlus .p2-ok{color:#72ddb0}#fitProPlus .p2-warn{color:#ffd080}'+
'@media(max-width:390px){#fitProPlus .p2-grid{grid-template-columns:1fr}}'+
'@media print{body *{visibility:hidden!important}#fitProPlus,#fitProPlus *{visibility:visible!important}#fitProPlus{display:block!important;position:absolute!important;left:0!important;top:0!important;width:100%!important;background:white!important;color:black!important}#fitProPlus .p2-card,#fitProPlus .p2-item{background:white!important;color:black!important;border:1px solid #bbb!important}#fitProPlus .p2-muted{color:#333!important}#fitProPlus button,#fitProPlus select,#fitProPlus textarea{display:none!important}}';
document.head.appendChild(st)}
function render(){
 $('fitProPlus')?.remove();
 const host=$('fitnessUpgrade')||$('evolutionDashboard')||$('chartsPanel');
 if(!host)return;
 const s=read(),sets=parseSets(s),done=sets.filter(x=>x.done),weighted=done.filter(x=>x.weight!=null&&x.reps!=null);
 const tonnage=weighted.reduce((a,x)=>a+x.weight*x.reps,0);
 const weekSetCount=done.filter(x=>x.week===String(s.week||'')).length;
 const byExercise={};
 weighted.forEach(x=>{const k=x.day+'_'+x.exercise;(byExercise[k]||(byExercise[k]=[])).push(x)});
 const routine=s.routines||[];
 const exerciseNames={};const strengthSelect=$('strengthExercise');if(strengthSelect)Array.from(strengthSelect.options).forEach(o=>{exerciseNames[o.value]=o.textContent});
 const recoveryState=s.fitnessRecoveryCheck||{};
 const recoveryFatigue=Number(recoveryState.fatigue)||0;
 const recoveryDays=Number(recoveryState.fatigueDays)||0;
 const recoveryHours=Number(recoveryState.restHours??48);
 const recoveryBlocked=recoveryState.painDuring==='yes'||recoveryState.status==='pain'||recoveryState.status==='fatigue'||recoveryFatigue>=7||recoveryDays>=3||recoveryHours<24;
 const recommendations=Object.entries(byExercise).map(([k,arr])=>{
   arr.sort((a,b)=>a.weekIndex-b.weekIndex||a.day-b.day||a.set-b.set);
   const sessions=new Map();
   arr.forEach(x=>{const id=x.weekIndex+'_'+x.day;if(!sessions.has(id))sessions.set(id,[]);sessions.get(id).push(x)});
   const orderedSessions=Array.from(sessions.values());
   const latest=orderedSessions[orderedSessions.length-1]||[];
   const previous=orderedSessions[orderedSessions.length-2]||[];
   const name=routine[Number(k.split('_')[0])]?.ex?.[Number(k.split('_')[1])]?.[0]||exerciseNames[k]||('Día '+(Number(k.split('_')[0])+1)+' · Ejercicio '+(Number(k.split('_')[1])+1));
   const qualifies=session=>session.length>=2&&session.every(x=>x.done&&x.reps>=12&&x.effort==='comfortable');
   const good=qualifies(latest)&&qualifies(previous);
   const latestWeight=avg(latest.map(x=>x.weight));
   const latestReps=avg(latest.map(x=>x.reps));
   const previousReps=avg(previous.map(x=>x.reps));
   const repsChange=latestReps!=null&&previousReps!=null?latestReps-previousReps:null;
   const atLimit=latest.some(x=>x.effort==='limit');
   const hard=latest.some(x=>x.effort==='hard');
   let advice='Mantener carga';
   let detail='Consolida las repeticiones con técnica estable. Para habilitar un aumento, registra al menos dos sesiones con 2 o más series de 12+ repeticiones y esfuerzo cómodo.';
   let suggestedWeight=null;
   if(recoveryBlocked){advice='Mantener carga · recuperación prioritaria';detail='El chequeo de recuperación indica dolor, fatiga o poco descanso. No aumentes la carga ahora; prioriza recuperarte y evita entrenar con dolor.'}
   else if(atLimit){advice='Mantener carga · esfuerzo máximo';detail='Al menos una serie terminó al límite (0–1 repeticiones en reserva). No aumentes todavía; evita forzar repeticiones adicionales.'}
   else if(hard){advice='Mantener carga · esfuerzo alto';detail='Alguna serie terminó muy exigida (2–3 repeticiones en reserva). Consolida el rendimiento antes de aumentar.'}
   else if(good&&latestWeight!=null){suggestedWeight=Math.round(latestWeight*1.025*2)/2;if(suggestedWeight<=latestWeight)suggestedWeight=latestWeight+0.5;advice='Puedes probar '+fmt(suggestedWeight)+' kg';detail='Aumento orientativo del 2,5% desde '+fmt(latestWeight)+' kg, validado en dos sesiones con esfuerzo cómodo. Usa ese peso solo si existe ese incremento en la máquina, mantienes técnica limpia y no aparece dolor. Si el siguiente escalón disponible es mucho mayor, mantén la carga actual.'}
   const prevWeeks=Array.from(new Set(arr.map(x=>x.week))).slice(-3);
   if(!recoveryBlocked&&!atLimit&&!hard&&prevWeeks.length>=3){const recent=prevWeeks.map(w=>avg(arr.filter(x=>x.week===w).map(x=>x.weight))).filter(x=>x!=null);if(recent.length===3&&Math.max(...recent)-Math.min(...recent)<0.01&&!good){advice='Revisar posible estancamiento';detail='La carga media no cambió en tres registros semanales. Revisa descanso, técnica, repeticiones y esfuerzo antes de modificar el plan.'}}
   return {name,advice,detail,weight:latestWeight,sets:latest.length,suggestedWeight,latestReps,previousReps,repsChange};
 }).slice(0,12);
 const body=(s.body||[]).filter(x=>num(x.weight)!=null).slice().sort((a,b)=>(Number(a.timestamp)||0)-(Number(b.timestamp)||0));
 const measures=(s.measures||[]).slice().sort((a,b)=>(Number(a.timestamp)||0)-(Number(b.timestamp)||0));
 const now=new Date(),cur=monthKey(now.getTime()),prev=monthKey(new Date(now.getFullYear(),now.getMonth()-1,1).getTime());
 const currentBody=body.filter(x=>monthKey(x.timestamp)===cur),previousBody=body.filter(x=>monthKey(x.timestamp)===prev);
 const currentMeasures=measures.filter(x=>monthKey(x.timestamp)===cur),previousMeasures=measures.filter(x=>monthKey(x.timestamp)===prev);
 const bodyDelta=avg(currentBody.map(x=>num(x.weight)))!=null&&avg(previousBody.map(x=>num(x.weight)))!=null?avg(currentBody.map(x=>num(x.weight)))-avg(previousBody.map(x=>num(x.weight))):null;
 const waistDelta=avg(currentMeasures.map(x=>num(x.waist)))!=null&&avg(previousMeasures.map(x=>num(x.waist)))!=null?avg(currentMeasures.map(x=>num(x.waist)))-avg(previousMeasures.map(x=>num(x.waist))):null;
 const lastBody=body.slice(-4),bodySpan=lastBody.length>=3?(Number(lastBody[lastBody.length-1].timestamp)-Number(lastBody[0].timestamp))/86400000:0;
 const bodyRange=lastBody.length>=3?Math.max(...lastBody.map(x=>Number(x.weight)))-Math.min(...lastBody.map(x=>Number(x.weight))):null;
 const plateau=bodyRange!=null&&bodySpan>=14&&bodyRange<=0.4;
 const recovery=s.fitnessRecoveryCheck||{status:'normal',note:'',fatigue:0,fatigueDays:0,painDuring:'no',restHours:48};
 const fatigueLevel=Math.max(0,Math.min(10,Number(recovery.fatigue)||0));
 const fatigueDays=Math.max(0,Number(recovery.fatigueDays)||0);
 const restHours=Math.max(0,Number(recovery.restHours??48)||0);
 const painDuring=recovery.painDuring==='yes';
 const days=new Set(done.filter(x=>x.week===String(s.week||'')).map(x=>x.day)).size;
 const recommendationHtml=recommendations.length?recommendations.map(x=>'<div class="p2-item"><b>'+esc(x.name)+'</b><div class="p2-muted">Carga actual: '+(x.weight==null?'—':fmt(x.weight)+' kg')+' · '+x.sets+' series</div><div class="p2-muted">Repeticiones medias: última sesión '+fmt(x.latestReps)+' · sesión anterior '+fmt(x.previousReps)+(x.repsChange==null?'':' · '+(x.repsChange>0?'+':'')+fmt(x.repsChange)+' reps')+'</div>'+(x.suggestedWeight!=null?'<strong class="p2-ok">Aumento orientativo: '+fmt(x.weight)+' kg → '+fmt(x.suggestedWeight)+' kg</strong>':'<strong>'+esc(x.advice)+'</strong>')+'<div class="p2-muted">'+esc(x.detail)+'</div></div>').join(''):'<p class="p2-muted">Registra peso, repeticiones y marca las series completadas para generar recomendaciones.</p>';
 const root=document.createElement('section');root.id='fitProPlus';root.className='panel';
 root.innerHTML=
 '<h2>Rendimiento, progresión y recuperación</h2>'+
 '<p class="p2-muted">Análisis orientativo de tus registros. Las sugerencias no cambian tus cargas automáticamente.</p>'+
 '<div class="p2-grid">'+
 '<div class="p2-card"><b>'+weekSetCount+'</b><div class="p2-muted">Series completadas esta semana</div></div>'+
 '<div class="p2-card"><b>'+fmt(tonnage,0)+' kg</b><div class="p2-muted">Volumen registrado (peso × repeticiones) en los datos disponibles</div></div>'+
 '<div class="p2-card"><b>'+weighted.length+'</b><div class="p2-muted">Series con peso y repeticiones registradas</div></div>'+
 '<div class="p2-card"><b>'+days+'</b><div class="p2-muted">Días entrenados esta semana</div></div></div>'+
 '<p class="p2-muted">El aumento sugerido es orientativo (2,5%) y solo aparece tras dos sesiones que cumplen los criterios. La aplicación no cambia tus pesos: comprueba que el incremento exista en tu máquina y que puedas mantener técnica estable, sin dolor.</p>'+
 '<h3>Progresión por ejercicio</h3><div class="p2-list">'+recommendationHtml+'</div>'+
 '<h3>Detección de estancamiento corporal</h3>'+
 '<div class="p2-card"><b>'+(plateau?'Peso relativamente estable':'Sin señal suficiente de estancamiento')+'</b><div class="p2-muted">'+(plateau?'Los últimos registros muestran poca variación durante al menos dos semanas. Revisa también medidas, adherencia y contexto.':'Se requieren al menos tres registros de peso distribuidos en 14 días para evaluar una tendencia sencilla.')+'</div></div>'+
 '<h3>Comparación mensual</h3><div class="p2-grid">'+
 '<div class="p2-card"><b>'+(bodyDelta==null?'Sin datos':(bodyDelta>0?'+':'')+fmt(bodyDelta)+' kg')+'</b><div class="p2-muted">Cambio de promedio de peso: mes actual vs. anterior</div></div>'+
 '<div class="p2-card"><b>'+(waistDelta==null?'Sin datos':(waistDelta>0?'+':'')+fmt(waistDelta)+' cm')+'</b><div class="p2-muted">Cambio de promedio de cintura: mes actual vs. anterior</div></div></div>'+
 '<p class="p2-muted">Comparación disponible cuando hay registros en ambos meses. Las fotografías guardadas se mantienen en tu galería privada del navegador; esta versión no las envía ni las combina automáticamente.</p>'+
 '<h3>Chequeo de recuperación muscular</h3><p class="p2-muted">Registra cómo llegas a la sesión. Estos datos son orientativos y no sustituyen una evaluación profesional.</p>'+
 '<label class="p2-muted" for="fp2Fatigue">Fatiga general (0 = ninguna, 10 = extrema)</label><input id="fp2Fatigue" type="number" min="0" max="10" step="1" value="'+fatigueLevel+'">'+
 '<label class="p2-muted" for="fp2FatigueDays">¿Cuántos días llevas con esa fatiga?</label><input id="fp2FatigueDays" type="number" min="0" max="30" step="1" value="'+fatigueDays+'">'+
 '<label class="p2-muted" for="fp2Pain">¿Sentiste dolor durante el ejercicio?</label><select id="fp2Pain"><option value="no" '+(!painDuring?'selected':'')+'>No</option><option value="yes" '+(painDuring?'selected':'')+'>Sí</option></select>'+
 '<label class="p2-muted" for="fp2Rest">Horas desde tu última sesión de entrenamiento</label><input id="fp2Rest" type="number" min="0" max="336" step="1" value="'+restHours+'">'+
 '<label class="p2-muted" for="fp2Recovery">Estado general de recuperación</label><select id="fp2Recovery"><option value="normal" '+(recovery.status==='normal'?'selected':'')+'>Me siento recuperado</option><option value="fatigue" '+(recovery.status==='fatigue'?'selected':'')+'>Todavía cansado</option><option value="pain" '+(recovery.status==='pain'?'selected':'')+'>Tengo molestias</option></select>'+
 '<label class="p2-muted" for="fp2Note">Nota opcional (zona afectada o ejercicio)</label><textarea id="fp2Note" rows="2" placeholder="Ej. molestia en hombro al hacer press">'+esc(recovery.note||'')+'</textarea>'+
 '<button class="primary" id="fp2SaveRecovery">Guardar chequeo</button><div id="fp2RecoveryAdvice" class="p2-item p2-muted"></div>'+
 '<h3>Informe mensual</h3><p class="p2-muted">Abre la vista de impresión del navegador y selecciona “Guardar como PDF”.</p><button class="secondary" id="fp2Print">Generar informe / Guardar PDF</button>';
 host.insertAdjacentElement('afterend',root);
 function recoveryAdvice(){const box=$('fp2RecoveryAdvice');if(!box)return;const pain=$('fp2Pain').value==='yes',fatigue=Number($('fp2Fatigue').value)||0,days=Number($('fp2FatigueDays').value)||0,rest=Number($('fp2Rest').value)||0,status=$('fp2Recovery').value;if(pain||status==='pain'){box.innerHTML='<strong class="p2-warn">Prioriza la seguridad.</strong><br>Evita el ejercicio o movimiento que produjo dolor y no aumentes la carga. Si el dolor persiste, empeora o limita tus actividades, consulta a un profesional de salud.'}else if(fatigue>=7||days>=3||status==='fatigue'){box.innerHTML='<strong class="p2-warn">Fatiga elevada o persistente.</strong><br>Considera descanso o una sesión más suave. No progreses cargas si la fatiga altera tu técnica.'}else if(rest<24){box.innerHTML='<strong class="p2-warn">Poco tiempo desde la última sesión.</strong><br>Si vas a entrenar los mismos músculos, considera darles más recuperación o trabajar otro grupo muscular. Ajusta según cómo te sientas.'}else{box.innerHTML='<strong class="p2-ok">Sin alertas importantes según lo registrado.</strong><br>Entrena con técnica controlada y ajusta la sesión si aparece dolor o fatiga.'}}
 ['fp2Recovery','fp2Pain','fp2Fatigue','fp2FatigueDays','fp2Rest'].forEach(id=>$(id).addEventListener('input',recoveryAdvice));
 recoveryAdvice();
 $('fp2SaveRecovery').onclick=()=>{const fatigue=Math.max(0,Math.min(10,Number($('fp2Fatigue').value)||0)),fatigueDays=Math.max(0,Math.min(30,Number($('fp2FatigueDays').value)||0)),restHours=Math.max(0,Math.min(336,Number($('fp2Rest').value)||0));write({fitnessRecoveryCheck:{status:$('fp2Recovery').value,fatigue,fatigueDays,painDuring:$('fp2Pain').value,restHours,note:$('fp2Note').value,timestamp:Date.now()}});recoveryAdvice();alert('Chequeo de recuperación guardado.')};
 $('fp2Print').onclick=()=>window.print();
}
document.addEventListener('change',e=>{if(e.target&&e.target.matches('[data-f]')){setTimeout(()=>render(),0)}});
function start(){if(!$('fitnessUpgrade')&&!$('evolutionDashboard')&&!$('chartsPanel'))return;addStyle();render()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
