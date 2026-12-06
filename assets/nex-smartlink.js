/* SmartLink client: no credentials, no local tokens. */
(function(root){
  function endpoint() {
    const value=root.NEX_SMARTLINK_ENDPOINT;
    if (!value) return null;
    try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/'?u:null;}catch{return null;}
  }
  async function resolve(modelId){
    const base=endpoint();if(!base)throw Error('SmartLink no configurado.');
    if(typeof modelId!=='string'||!/^[A-Za-z0-9_.-]{1,128}$/.test(modelId))throw Error('Modelo inválido.');
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),3500);
    try {
      const r=await root.fetch(new URL('/api/share',base),{method:'POST',body:modelId,headers:{'Content-Type':'text/plain'},credentials:'omit',cache:'no-store',signal:controller.signal});
      if(!r.ok){const e=Error('SmartLink HTTP '+r.status);e.status=r.status;throw e;}
      const d=await r.json(),u=new URL(d.url);
      if(u.origin!==base.origin||!/^\/[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/.test(u.pathname)||u.search||u.hash||u.username||u.password)throw Error('Respuesta SmartLink inválida.');
      return u.href;
    }finally{clearTimeout(timer)}
  }
  root.NexSmartLink={configured:()=>!!endpoint(),resolve};
})(window);
