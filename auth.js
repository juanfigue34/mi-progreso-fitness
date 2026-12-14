import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL="https://oansltfvjentgexdgfat.supabase.co";
const SUPABASE_KEY="sb_publishable_6GTfTPkglKvBGx4OJLfDTw_-dMrWsBG";
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
const gate=$("authGate"),main=document.querySelector("main"),admin=$("adminPanel"),message=$("authMessage");
const legacyKey="miProgresoFitness_v1";
let currentUser=null,cloudTimer=null;
function say(text){message.textContent=text;}
function setStorageKey(uid){const key="miProgresoFitness_user_"+uid;localStorage.setItem("mpf_active_storage_key",key);return key;}
function readLocal(key){try{return JSON.parse(localStorage.getItem(key)||"{}")}catch{return {}}}
function showApp(){gate.hidden=true;main.hidden=false;}
function showGate(){gate.hidden=false;main.hidden=true;admin.hidden=true;}
async function loadProfile(user){
 const {data,error}=await supabase.from("profiles").select("email,role,status,onboarding").eq("id",user.id).single();
 if(error)throw error;return data;
}
async function cloudSave(data,uid=currentUser?.id){
 if(!uid)return;
 const {error}=await supabase.from("fitness_data").upsert({user_id:uid,data,updated_at:new Date().toISOString()},{onConflict:"user_id"});
 if(error)console.error("No se pudo sincronizar el progreso:",error.message);
}
window.mpfCloudSave=data=>{clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>cloudSave(data),700);};
async function loadFitness(uid,key){
 const {data,error}=await supabase.from("fitness_data").select("data").eq("user_id",uid).maybeSingle();
 if(error)throw error;
 if(data?.data){localStorage.setItem(key,JSON.stringify(data.data));return;}
 const existing=localStorage.getItem(key);
 if(existing){await cloudSave(readLocal(key),uid);return;}
 const legacy=localStorage.getItem(legacyKey);
 if(legacy && confirm("Encontramos registros antiguos guardados en este dispositivo. ¿Quieres importarlos a esta cuenta? Si el dispositivo era compartido, elige Cancelar para mantener los datos separados.")){
   const old=readLocal(legacy);localStorage.setItem(key,JSON.stringify(old));await cloudSave(old,uid);
 }
}
async function renderAdmin(){
 const host=$("pendingUsers");
 const {data,error}=await supabase.from("profiles").select("id,email,status,created_at").order("created_at",{ascending:true});
 if(error){host.textContent="No se pudieron cargar las solicitudes: "+error.message;return;}
 const pending=(data||[]).filter(p=>p.status==="pending");
 host.innerHTML=pending.length?pending.map(p=>'<div class="admin-user"><span>'+escapeText(p.email||"Cuenta sin correo")+'</span><span><button data-approve="'+p.id+'">Aprobar</button><button data-reject="'+p.id+'">Rechazar</button></span></div>').join(""):'<p class="muted">No hay solicitudes pendientes.</p>';
 host.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>changeStatus(b.dataset.approve,"approved"));
 host.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>changeStatus(b.dataset.reject,"rejected"));
}
function escapeText(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function changeStatus(id,status){
 const {error}=await supabase.rpc("admin_set_user_status",{target_user_id:id,new_status:status});
 if(error){alert("No se pudo actualizar la cuenta. Comprueba que ejecutaste el SQL de administración: "+error.message);return;}
 await renderAdmin();
}
async function startSession(user){
 currentUser=user;
 const key=setStorageKey(user.id);
 if(localStorage.getItem("mpf_loaded_uid")!==user.id){await loadFitness(user.id,key);localStorage.setItem("mpf_loaded_uid",user.id);location.reload();return;}
 const profile=await loadProfile(user);
 if(profile.status!=="approved"){
   showGate();say(profile.status==="rejected"?"Tu solicitud fue rechazada. Contacta al administrador.":"Tu cuenta está creada y pendiente de aprobación. Podrás entrar cuando el administrador la apruebe.");
   $("loginForm").hidden=true;$("registerDetails").hidden=true;$("logoutButton").hidden=false;return;
 }
 showApp();say("Sesión iniciada: "+(profile.email||user.email));
 $("loginForm").hidden=true;$("registerDetails").hidden=true;$("logoutButton").hidden=false;
 if(profile.role==="admin"){admin.hidden=false;await renderAdmin();}
}
async function boot(){
 const {data:{session},error}=await supabase.auth.getSession();
 if(error)throw error;
 if(session){
  const key="miProgresoFitness_user_"+session.user.id;
  if(localStorage.getItem("mpf_active_storage_key")!==key){
   localStorage.setItem("mpf_active_storage_key",key);
   await loadFitness(session.user.id,key);
   localStorage.setItem("mpf_loaded_uid",session.user.id);
   location.reload();return;
  }
  await startSession(session.user);
 }else{showGate();say("Inicia sesión o crea tu cuenta para continuar.");}
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();say("Ingresando…");
 const {data,error}=await supabase.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});
 if(error){say("No se pudo iniciar sesión: "+error.message);return;}
 try{await startSession(data.user)}catch(err){say("Error al cargar tu perfil: "+err.message);}
});
$("registerForm").addEventListener("submit",async e=>{
 e.preventDefault();say("Creando tu cuenta…");
 const onboarding={goal:$("goal").value,exerciseType:$("exerciseType").value,level:$("level").value,daysPerWeek:$("days").value,duration:$("duration").value,place:$("place").value,equipment:$("equipment").value.trim(),priorities:$("priorities").value.trim(),limitations:$("limitations").value.trim()};
 const {data,error}=await supabase.auth.signUp({email:$("registerEmail").value.trim(),password:$("registerPassword").value,options:{emailRedirectTo:location.origin+location.pathname,data:{onboarding}}});
 if(error){say("No se pudo crear la cuenta: "+error.message);return;}
 if(data.session){try{await startSession(data.user)}catch(err){say("Cuenta creada, pero falta cargar el perfil: "+err.message);}}
 else say("Cuenta creada. Revisa tu correo para confirmar la dirección y luego inicia sesión. Tu acceso quedará pendiente de aprobación.");
});
$("logoutButton").addEventListener("click",async()=>{await supabase.auth.signOut();currentUser=null;localStorage.removeItem("mpf_active_storage_key");localStorage.removeItem("mpf_loaded_uid");location.reload();});
supabase.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"){localStorage.removeItem("mpf_active_storage_key");showGate();}});
boot().catch(err=>{showGate();say("No se pudo conectar con Supabase: "+err.message);});
