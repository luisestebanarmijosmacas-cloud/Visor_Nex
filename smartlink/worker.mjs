const ADMIN_HTML = "<!doctype html><html lang=\"es\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Nex SmartLink | Creator</title><style>\n:root{font:15px system-ui,sans-serif;color:#252333;background:#f4f4f8;--brand:#2D1C66}*{box-sizing:border-box}body{margin:0}header{background:var(--brand);color:white;padding:20px max(20px,calc((100% - 1000px)/2));border-bottom:4px solid #f5c743}header strong{font-size:23px}header small{display:block}main{max-width:1000px;margin:auto;padding:20px;display:grid;gap:18px}section{background:white;border:1px solid #d8d8d8;border-radius:12px;padding:20px}h2{font-size:17px;margin-top:0;color:var(--brand)}label{display:grid;gap:5px;margin:10px 0}input,select,button{font:inherit;padding:10px;border-radius:6px;border:1px solid #aaa}button{cursor:pointer;background:var(--brand);color:white;border-color:var(--brand)}button.secondary{background:white;color:var(--brand)}button:disabled{opacity:.5;cursor:default}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}.actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.row{border-top:1px solid #ddd;padding:12px 0;overflow-wrap:anywhere}.muted{color:#666;font-size:13px}#status{min-height:1.5em;white-space:pre-wrap}a{color:var(--brand)}@media(max-width:600px){main{padding:10px}section{padding:14px}}</style><header><strong>Visor_Nex · SmartLink</strong><small>Creator / Publicación y distribución</small></header><main>\n<section><h2>1. Conexión administrativa</h2><label>Clave del módulo (no se guarda)<input id=\"token\" type=\"password\" autocomplete=\"off\"></label><div class=\"actions\"><button id=\"connect\">Conectar / actualizar</button><button id=\"disconnect\" class=\"secondary\">Desconectar</button></div><p id=\"status\" role=\"status\"></p></section>\n<section><h2>2. Crear enlace</h2><form id=\"create\"><label>Nombre del modelo<input name=\"name\" maxlength=\"120\" required></label><label>Alias personalizado<input name=\"slug\" placeholder=\"pilaton-dic26\" pattern=\"[a-z0-9][a-z0-9-]{1,62}[a-z0-9]\" required></label><label>URL existente del visor (con ?model=…)<input name=\"target\" type=\"url\" required></label><div class=\"grid\"><label>Versión<select name=\"mode\"><option value=\"fixed\">Destino fijo</option><option value=\"latest\">Destino actualizable</option></select></label><label>Vigencia<select name=\"days\"><option value=\"0\">Permanente</option><option value=\"1\">24 horas</option><option value=\"7\">7 días</option><option value=\"30\">30 días</option></select></label></div><label style=\"display:flex;align-items:center\"><input name=\"track\" type=\"checkbox\"> Registrar aperturas agregadas (sin IP ni identificadores)</label><label style=\"display:flex;align-items:center\"><input name=\"preferred\" type=\"checkbox\" checked> Usar como enlace preferido del botón Compartir</label><p class=\"muted\">Solo modelos autorizados para difusión pública. Un enlace fijo conserva la URL, no garantiza inmutabilidad de los archivos.</p><button>Publicar enlace</button></form></section>\n<section><h2>3. Enlaces registrados</h2><div id=\"rows\" class=\"muted\">Conecta para consultar.</div></section></main><script>\nconst $=id=>document.getElementById(id);let key='';let generation=0;\nfunction status(t){$('status').textContent=t}\nasync function api(path,method='GET',body){if(!key)throw Error('Conecta primero.');const r=await fetch('/api/links'+path,{method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});const data=await r.json();if(!r.ok)throw Error(data.error||'Error '+r.status);return data}\nfunction button(label,fn){let b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){status(e.message)}finally{b.disabled=false}};return b}\nasync function refresh(){const g=generation;const data=await api('');if(g!==generation)return;const selected=new URLSearchParams(location.search).get('model');const f=$('create');if(selected&&/^[A-Za-z0-9_.-]{1,128}$/.test(selected)&&!f.elements.target.value){const target=new URL(data.viewerBase);target.searchParams.set('model',selected);f.elements.target.value=target.href;f.elements.name.value=selected;}const rows=$('rows');rows.replaceChildren();if(!data.links.length)rows.textContent='Sin enlaces registrados.';for(const l of data.links){const row=document.createElement('div');row.className='row';let title=document.createElement('strong');title.textContent=l.name+' · '+l.slug;let a=document.createElement('div');a.textContent=location.origin+'/'+l.slug;let info=document.createElement('p');info.textContent=(l.default_model?'Compartir: '+l.default_model+' | ':'')+(l.active?(l.expires_at&&l.expires_at<=Date.now()?'Vencido':'Activo'):'Revocado')+' | '+l.mode+' | '+(l.track?l.hits+' aperturas':'Sin analítica')+' | '+(l.expires_at?new Date(l.expires_at).toLocaleString():'Permanente');let actions=document.createElement('div');actions.className='actions';actions.append(button('Copiar',async()=>{await navigator.clipboard.writeText(a.textContent);status('Enlace copiado.')}),button(l.active?'Revocar':'Reactivar',async()=>{await api('/'+l.slug,'PATCH',{active:!l.active});await refresh()}));actions.append(button(l.default_model?'Quitar de Compartir':'Usar en Compartir',async()=>{if(!l.default_model&&!confirm('¿Usar este enlace como preferido del modelo?'))return;await api('/'+l.slug+'/default',l.default_model?'DELETE':'POST');await refresh();status('Preferencia de Compartir actualizada.')}));if(l.mode==='latest'&&!l.default_model)actions.append(button('Cambiar destino',async()=>{let t=prompt('Nueva URL autorizada',l.target);if(t!==null){await api('/'+l.slug,'PATCH',{target:t});await refresh()}}));if(l.track)actions.append(button('Estadísticas',async()=>{const d=await api('/'+l.slug+'/stats');status(d.stats.map(x=>x.day+' · '+x.device+': '+x.hits).join('\\n')||'Sin aperturas registradas.')}));row.append(title,a,info,actions);rows.append(row)}}\n$('connect').onclick=async()=>{generation++;key=$('token').value;$('token').value='';try{await refresh();status('Conexión correcta.')}catch(e){key='';status(e.message)}};$('disconnect').onclick=()=>{generation++;key='';$('token').value='';$('rows').textContent='Desconectado.';status('Sesión cerrada.')};\n$('create').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target);try{const created=await api('','POST',{slug:f.get('slug'),name:f.get('name'),target:f.get('target'),mode:f.get('mode'),days:Number(f.get('days')),track:f.has('track')});if(f.has('preferred')){try{await api('/'+created.slug+'/default','POST')}catch(e){await refresh();status('Enlace creado, pero no se asignó a Compartir: '+e.message);return}}e.target.reset();await refresh();status('Enlace publicado.')}catch(err){status(err.message)}};\n</script></html>";
const RESERVED = new Set(['admin','api','favicon','robots','health']);
const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
const fail=(error,status=400)=>json({error},status);
export function validSlug(s){return typeof s==='string'&&/^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/.test(s)&&!RESERVED.has(s)}
export function validatedTarget(value,base){
 if(typeof value!=='string'||value.length>2048)throw Error('URL inválida.');
 let u,b;try{u=new URL(value);b=new URL(base)}catch{throw Error('URL inválida.')}
 if(b.protocol!=='https:'||u.protocol!=='https:'||u.origin!==b.origin||u.pathname!==b.pathname||u.username||u.password||u.hash)throw Error('Destino fuera del visor autorizado.');
 const keys=[...u.searchParams.keys()];const model=u.searchParams.get('model');
 if(keys.length!==1||keys[0]!=='model'||!model||!/^[A-Za-z0-9_.-]{1,128}$/.test(model))throw Error('Se requiere un único identificador ?model= válido.');
 return u.href;
}
async function authenticated(req,env){
 const token=env.ADMIN_TOKEN;if(typeof token!=='string'||token.length<32)return false;
 const supplied=req.headers.get('Authorization')||'';if(!supplied.startsWith('Bearer ')||supplied.length>1024)return false;
 const enc=new TextEncoder();const a=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(supplied.slice(7))));const b=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(token)));let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
async function body(req){if(!req.headers.get('Content-Type')?.startsWith('application/json'))throw Error('JSON requerido.');const raw=await req.text();if(raw.length>8192)throw Error('Solicitud demasiado grande.');const v=JSON.parse(raw);if(!v||Array.isArray(v)||typeof v!=='object')throw Error('JSON inválido.');return v}
function device(req){const ua=req.headers.get('User-Agent')||'';if(/ipad|tablet/i.test(ua))return 'tablet';return /mobile|android|iphone/i.test(ua)?'mobile':'desktop-or-other'}
export default {async fetch(req,env,ctx){
 const u=new URL(req.url),p=u.pathname,method=req.method;
 if(p==='/admin'&&method==='GET')return new Response(ADMIN_HTML,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'"}});
 try{
 if(!env.DB||!env.VIEWER_BASE)return fail('Configuración incompleta.',503);
 const db=env.DB;
 if(p==='/api/share'){
  const allowedOrigin=new URL(env.VIEWER_BASE).origin;
  if(req.headers.get('Origin')!==allowedOrigin)return fail('Origen no autorizado.',403);
  const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':allowedOrigin,'Vary':'Origin'}});
  if(method!=='POST')return respond({error:'Método no permitido.'},405);
  try{
   const model=await req.text();
   if(!/^[A-Za-z0-9_.-]{1,128}$/.test(model))return respond({error:'Modelo inválido.'},400);
   const target=new URL(env.VIEWER_BASE);target.searchParams.set('model',model);
   const expected=validatedTarget(target.href,env.VIEWER_BASE);
   let link=await db.prepare('SELECT l.* FROM smartlink_defaults d JOIN smartlinks l ON l.slug=d.slug WHERE d.model_id=?').bind(model).first();
   if(!link){
    // Only operator-approved public models can cause one idempotent automatic insert.
    const auto=(env.AUTO_SHARE_MODELS||'').split(',').map(x=>x.trim());
    if(!auto.includes(model)||! /^[a-z0-9][a-z0-9-]{0,58}$/.test(model)||model.endsWith('-'))return respond({error:'Sin enlace público asignado.'},404);
    const slug='auto-'+model;
    link=await db.prepare('SELECT * FROM smartlinks WHERE slug=?').bind(slug).first();
    if(!link){const now=Date.now();await db.prepare("INSERT OR IGNORE INTO smartlinks(slug,name,target,mode,track,created_at,updated_at) VALUES(?,?,?,'fixed',0,?,?)").bind(slug,model,expected,now,now).run();link=await db.prepare('SELECT * FROM smartlinks WHERE slug=?').bind(slug).first();}
    // Prefer a concurrently assigned Creator alias if present.
    link=await db.prepare('SELECT l.* FROM smartlink_defaults d JOIN smartlinks l ON l.slug=d.slug WHERE d.model_id=?').bind(model).first()||link;
   }
   if(!link||link.target!==expected||!validSlug(link.slug))return respond({error:'Destino no disponible.'},409);
   if(!link.active||(link.expires_at!==null&&Date.now()>=link.expires_at))return respond({error:'Enlace revocado o vencido.'},410);
   return respond({url:u.origin+'/'+link.slug,slug:link.slug});
  }catch{return respond({error:'Servicio temporalmente no disponible.'},503)}
 }
 if(p.startsWith('/api/')){
  if(!await authenticated(req,env))return fail('No autorizado.',401);
  if(p==='/api/links'&&method==='GET'){const {results}=await db.prepare('SELECT l.*,d.model_id AS default_model,COALESCE((SELECT SUM(hits) FROM smartlink_hits h WHERE h.slug=l.slug),0) AS hits FROM smartlinks l LEFT JOIN smartlink_defaults d ON d.slug=l.slug ORDER BY l.created_at DESC LIMIT 500').all();return json({links:results,viewerBase:env.VIEWER_BASE});}
  if(p==='/api/links'&&method==='POST'){
   let v,target;try{v=await body(req);if(!validSlug(v.slug)||v.slug.startsWith('auto-')||typeof v.name!=='string'||!v.name.trim()||v.name.length>120||!['fixed','latest'].includes(v.mode)||![0,1,7,30].includes(v.days)||typeof v.track!=='boolean')throw Error('Campos inválidos.');target=validatedTarget(v.target,env.VIEWER_BASE)}catch(e){return fail(e.message)}
   const now=Date.now(),expires=v.days?now+v.days*86400000:null;
   const r=await db.prepare('INSERT OR IGNORE INTO smartlinks(slug,name,target,mode,expires_at,track,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').bind(v.slug,v.name.trim(),target,v.mode,expires,Number(v.track),now,now).run();
   if(r.meta.changes!==1)return fail('Alias ya registrado; no se reutiliza.',409);return json({slug:v.slug,url:u.origin+'/'+v.slug},201)
  }
  const pref=p.match(/^\/api\/links\/([a-z0-9-]+)\/default$/);
  if(pref&&validSlug(pref[1])){
   const slug=pref[1];
   if(method==='DELETE'){await db.prepare('DELETE FROM smartlink_defaults WHERE slug=?').bind(slug).run();return json({ok:true})}
   if(method==='POST'){
    const link=await db.prepare('SELECT * FROM smartlinks WHERE slug=?').bind(slug).first();
    if(!link)return fail('No existe.',404);
    if(!link.active||(link.expires_at!==null&&Date.now()>=link.expires_at))return fail('Enlace revocado o vencido.',409);
    const target=validatedTarget(link.target,env.VIEWER_BASE),model=new URL(target).searchParams.get('model');
    await db.prepare('INSERT INTO smartlink_defaults(model_id,slug) VALUES(?,?) ON CONFLICT(model_id) DO UPDATE SET slug=excluded.slug').bind(model,slug).run();
    return json({ok:true,model})
   }
   return fail('Método no permitido.',405)
  }
  const m=p.match(/^\/api\/links\/([a-z0-9-]+)(\/stats)?$/);
  if(m&&validSlug(m[1])){
   const slug=m[1],link=await db.prepare('SELECT * FROM smartlinks WHERE slug=?').bind(slug).first();if(!link)return fail('No existe.',404);
   if(m[2]&&method==='GET'){const {results}=await db.prepare('SELECT day,device,hits FROM smartlink_hits WHERE slug=? ORDER BY day DESC,device LIMIT 365').bind(slug).all();return json({stats:results})}
   if(!m[2]&&method==='PATCH'){
    let v,target=link.target,active=link.active;try{v=await body(req);if(!Object.keys(v).length||Object.keys(v).some(k=>!['active','target'].includes(k)))throw Error('Campos no admitidos.');if('active'in v){if(typeof v.active!=='boolean')throw Error('Estado inválido.');active=Number(v.active)}if('target'in v){if(link.mode!=='latest')throw Error('Un enlace fijo no admite cambio de destino.');target=validatedTarget(v.target,env.VIEWER_BASE);if(target!==link.target&&await db.prepare('SELECT model_id FROM smartlink_defaults WHERE slug=?').bind(slug).first())throw Error('Quita primero la preferencia de Compartir.')}}catch(e){return fail(e.message)}
    // Actualizar únicamente los campos solicitados para evitar sobrescribir cambios simultáneos.
    if('target'in v&&'active'in v)await db.prepare('UPDATE smartlinks SET target=?,active=?,updated_at=? WHERE slug=?').bind(target,active,Date.now(),slug).run();
    else if('target'in v)await db.prepare('UPDATE smartlinks SET target=?,updated_at=? WHERE slug=?').bind(target,Date.now(),slug).run();
    else await db.prepare('UPDATE smartlinks SET active=?,updated_at=? WHERE slug=?').bind(active,Date.now(),slug).run();
    return json({ok:true})
   }
  }
  return fail('Ruta administrativa no disponible.',404)
 }
 if(method!=='GET'&&method!=='HEAD')return fail('Método no permitido.',405);
 const slug=p.slice(1);if(!validSlug(slug))return fail('Enlace no encontrado.',404);
 const link=await db.prepare('SELECT * FROM smartlinks WHERE slug=?').bind(slug).first();if(!link)return fail('Enlace no encontrado.',404);
 if(!link.active||(link.expires_at!==null&&Date.now()>=link.expires_at))return fail('Enlace revocado o vencido.',410);
 let target;try{target=validatedTarget(link.target,env.VIEWER_BASE)}catch{return fail('Destino no disponible.',503)}
 if(link.track&&method==='GET'){const day=new Date().toISOString().slice(0,10);ctx.waitUntil(db.prepare('INSERT INTO smartlink_hits(slug,day,device,hits) VALUES(?,?,?,1) ON CONFLICT(slug,day,device) DO UPDATE SET hits=hits+1').bind(slug,day,device(req)).run().catch(()=>{}))}
 return new Response(null,{status:302,headers:{...headers,Location:target}});
 }catch{return fail('Servicio temporalmente no disponible.',503)}
}};