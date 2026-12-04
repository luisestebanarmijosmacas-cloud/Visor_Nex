/* Visor_Nex Analytics 0.3 TEST. Opt-in per page, no persistent identifier. */
(()=>{
'use strict';
const api='https://visor-nex-api-test.leam-f59.workers.dev/api/analytics/';
const $=id=>document.getElementById(id);
let enabled=false,token=null,queue=[],busy=false,generation=0,model=null,ready=false,visibleSince=Date.now(),lastHeartbeat=Date.now(),expires=0;
const status=s=>{if($('nexAnalyticsStatus'))$('nexAnalyticsStatus').textContent=s;};
function update(){if($('nexAnalyticsToggle'))$('nexAnalyticsToggle').textContent=enabled?'Desactivar estadísticas':'Aceptar estadísticas';}
async function post(route,body,t=null,keepalive=false){
 const headers={'Content-Type':'application/json'};
 if(t)headers.Authorization='Bearer '+t;
 const r=await fetch(api+route,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',credentials:'omit',keepalive});
 if(!r.ok)throw Object.assign(new Error('Analytics HTTP '+r.status),{status:r.status});
 return r.json();
}
function event(type,tool,status='ok'){
 try{
  if(!enabled||!token||Date.now()>=expires)return;
  if(queue.length>=100)return;
  queue.push({id:crypto.randomUUID(),type,tool,model,status});
 }catch{}
}
function modelEvent(type,id){
 model=id==='demo'?'demo':null; ready=type==='model_ready';
 event(type,'model',type==='model_error'?'error':'ok');
}
async function flush(){
 if(!enabled||!token||busy||!queue.length)return;
 if(Date.now()>=expires){await stop();status('Sesión de estadísticas vencida. Puedes volver a aceptar.');return;}
 const t=token,g=generation,batch=queue.slice(0,20);busy=true;
 try{await post('events',{events:batch},t);if(g===generation){queue.splice(0,batch.length);status('Estadísticas activadas · sesión anónima');}}
 catch(e){if(g===generation){if([400,401,403,413,429].includes(e.status)){await stop();status('Estadísticas detenidas por límite o sesión inválida. El visor sigue funcionando.');}else status('Estadísticas: conexión temporalmente no disponible.');}}
 finally{busy=false;}
}
async function start(){
 if(enabled)return;enabled=true;update();const g=++generation;status('Iniciando sesión anónima…');
 try{
  const d=await post('start',{consent:true,version:'0.3-test',device:matchMedia('(pointer:coarse)').matches?'mobile':'desktop'});
  if(!enabled||g!==generation){post('end',{},d.token).catch(()=>{});return;}
  token=d.token;expires=Date.now()+d.expires_in*1000;lastHeartbeat=visibleSince=Date.now();
  if(ready)event('model_current','model','visible_at_consent');
  status('Estadísticas activadas · sesión anónima');flush();
 }catch{if(g===generation){enabled=false;token=null;update();status('No se pudo iniciar la analítica. Puedes volver a intentarlo.');}}
}
async function stop(){
 const t=token;enabled=false;token=null;queue=[];generation++;update();status('Estadísticas desactivadas');
 if(t)try{await post('end',{},t,true);}catch{}
}
window.NexAnalytics={event,modelEvent};
document.addEventListener('DOMContentLoaded',()=>{
 $('nexAnalyticsToggle')?.addEventListener('click',()=>enabled?stop():start());
 update();status('Estadísticas desactivadas');
 const ids={measureBtn:'distance',routeBtn:'route',areaBtn:'area',profileBtn:'profile',topoBtn:'topography',levelsBtn:'levels',shareBtn:'share',zoomBtn:'view',projectionToggle:'view'};
 document.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn||btn.disabled)return;const tool=ids[btn.id]||(btn.dataset.view?'view':null);if(tool)event('tool_use',tool,'requested');});
 $('qualityRange')?.addEventListener('change',()=>event('tool_use','quality','requested'));
});
document.addEventListener('visibilitychange',()=>{visibleSince=Date.now();if(document.visibilityState==='hidden')flush();});
setInterval(()=>{const now=Date.now();if(enabled&&token&&document.visibilityState==='visible'&&now-visibleSince>=60000&&now-lastHeartbeat>=60000){lastHeartbeat=now;event('heartbeat_visible','viewer');}flush();},15000);
window.addEventListener('pagehide',()=>{if(enabled&&token&&queue.length&&!busy){post('events',{events:queue.slice(0,20)},token,true).catch(()=>{});}});
})();