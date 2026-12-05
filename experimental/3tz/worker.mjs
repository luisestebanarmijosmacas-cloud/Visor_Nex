// NEX Tile Stream Engine — experimental, public synthetic pilot only.
// 3TZ v1.4, ZIP/ZIP64 archive offsets, STORE and DEFLATE members.
import { createHash } from "node:crypto";
const INDEX = "@3dtilesIndex1@", MAX_INDEX = 12 * 1024 * 1024;
const MAX_MEMBER = 32 * 1024 * 1024;
const dec = new TextDecoder("utf-8", {fatal:true});
let cached;
class Fault extends Error { constructor(status,message){super(message);this.status=status;} }
const fail = (status,message)=>{throw new Fault(status,message);};
const view = a=>new DataView(a.buffer,a.byteOffset,a.byteLength);
const u16 = (a,o)=>view(a).getUint16(o,true);
const u32 = (a,o)=>view(a).getUint32(o,true);
const u64 = (a,o)=>{
  const n=view(a).getBigUint64(o,true);
  if(n>BigInt(Number.MAX_SAFE_INTEGER)) fail(422,"Offset fuera de rango");
  return Number(n);
};
const normalize = s=>s.replaceAll("\\","/").replace(/^\/+/,"");
function safePath(p){
  if(!p || p.length>4096 || p.includes("\\") || p.includes("\0") ||
     p.split("/").some(s=>!s || s==="." || s==="..") || p===INDEX ||
     p.includes(".3tz") || p.includes(".3dtiles.zip")) fail(400,"Ruta no válida");
  return p;
}
async function range(bucket,key,meta,offset,length,stream=false){
  if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(length)||offset<0||length<0||
     offset+length>meta.size) fail(422,"Rango de archivo incorrecto");
  if(length===0) return stream?new Blob([]).stream():new Uint8Array();
  const r=await bucket.get(key,{range:{offset,length},onlyIf:{etagMatches:meta.etag}});
  if(!r?.body) fail(409,"El paquete cambió; reintenta");
  if(stream) return r.body;
  const b=new Uint8Array(await r.arrayBuffer());
  if(b.length!==length) fail(422,"Lectura incompleta");
  return b;
}
async function localHeader(bucket,key,meta,offset){
  const h=await range(bucket,key,meta,offset,30);
  if(u32(h,0)!==0x04034b50) fail(422,"Cabecera ZIP inválida");
  const flags=u16(h,6), method=u16(h,8), crc=u32(h,14), size=u32(h,18), raw=u32(h,22);
  const nameLen=u16(h,26), extraLen=u16(h,28);
  if((flags & 0x0009)!==0 || size===0xffffffff || raw===0xffffffff)
    fail(422,"Entrada cifrada, descriptor o ZIP64 individual no admitido");
  const n=await range(bucket,key,meta,offset+30,nameLen);
  const data=offset+30+nameLen+extraLen;
  if(data+size>meta.size) fail(422,"Entrada fuera del archivo");
  return {name:normalize(dec.decode(n)),method,crc,size,raw,data};
}
async function loadIndex(bucket,key,meta){
  // Locate the end record (including archives with ZIP64 offsets).
  const start=Math.max(0,meta.size-65557), tail=await range(bucket,key,meta,start,meta.size-start);
  let e=-1;
  for(let i=tail.length-22;i>=0;i--){
    if(u32(tail,i)===0x06054b50 && i+22+u16(tail,i+20)===tail.length){e=i;break;}
  }
  if(e<0 || u16(tail,e+4)!==0 || u16(tail,e+6)!==0) fail(422,"ZIP incompleto o multidisco");
  let cdOffset=u32(tail,e+16), cdSize=u32(tail,e+12), cdLimit=start+e;
  if(start+e>=20){
    const locator=await range(bucket,key,meta,start+e-20,20);
    if(u32(locator,0)===0x07064b50){
      if(u32(locator,4)!==0||u32(locator,16)!==1) fail(422,"ZIP64 multidisco");
      const zoff=u64(locator,8), z=await range(bucket,key,meta,zoff,56);
      if(u32(z,0)!==0x06064b50||u32(z,16)!==0||u32(z,20)!==0) fail(422,"ZIP64 inválido");
      cdSize=u64(z,40); cdOffset=u64(z,48); cdLimit=zoff;
    }
  }
  const end=cdOffset+cdSize;
  if(!Number.isSafeInteger(end)||end>cdLimit||cdSize<46) fail(422,"Directorio ZIP inválido");
  const base=Math.max(cdOffset,end-65600), cd=await range(bucket,key,meta,base,end-base);
  let pos=-1;
  for(let i=cd.length-46;i>=0;i--){
    if(u32(cd,i)!==0x02014b50) continue;
    const n=u16(cd,i+28), x=u16(cd,i+30), c=u16(cd,i+32);
    if(i+46+n+x+c!==cd.length || n!==INDEX.length || c!==0) continue;
    if(dec.decode(cd.subarray(i+46,i+46+n))===INDEX){pos=i;break;}
  }
  if(pos<0 || u16(cd,pos+10)!==0) fail(422,"Falta índice 3TZ final sin compresión");
  const csize=u32(cd,pos+20), rsize=u32(cd,pos+24);
  let off=u32(cd,pos+42);
  if(off===0xffffffff || csize===0xffffffff || rsize===0xffffffff){
    const n=u16(cd,pos+28), x=u16(cd,pos+30), stop=pos+46+n+x;
    let i=pos+46+n, found=false;
    while(i+4<=stop){
      const id=u16(cd,i), len=u16(cd,i+2); i+=4;
      if(i+len>stop) fail(422,"Extra ZIP64 inválido");
      if(id===1){
        let j=i;
        if(rsize===0xffffffff) j+=8;
        if(csize===0xffffffff) j+=8;
        if(off===0xffffffff){if(j+8>i+len) fail(422,"Offset ZIP64 ausente");off=u64(cd,j);}
        found=true;break;
      }
      i+=len;
    }
    if(!found) fail(422,"Extra ZIP64 ausente");
  }
  const h=await localHeader(bucket,key,meta,off);
  if(h.name!==INDEX||h.method!==0||h.raw!==h.size||h.size===0||
     h.size%24!==0||h.size>MAX_INDEX) fail(422,"Índice inválido o mayor al límite piloto");
  const index=await range(bucket,key,meta,h.data,h.size);
  return {index,meta,key,bucket};
}
function cmp(a,ao,b,bo){
  const av=view(a),bv=view(b);
  for(const delta of [0,8]){
    const x=av.getBigUint64(ao+delta,true),y=bv.getBigUint64(bo+delta,true);
    if(x<y)return -1;if(x>y)return 1;
  }
  return 0;
}
async function findEntry(ctx,path){
  const {index,bucket,key,meta}=ctx;
  const hash=createHash("md5").update(path,"utf8").digest();
  let lo=0,hi=index.length/24;
  while(lo<hi){const m=Math.floor((lo+hi)/2);
    if(cmp(index,m*24,hash,0)<0)lo=m+1;else hi=m;
  }
  for(let i=lo;i<index.length/24&&cmp(index,i*24,hash,0)===0;i++){
    const h=await localHeader(bucket,key,meta,u64(index,i*24+16));
    if(h.name===path)return h;
  }
  fail(404,"Tesela no encontrada");
}
function mime(p){
  const ext=p.split(".").pop().toLowerCase();
  return ({json:"application/json",gltf:"model/gltf+json",glb:"model/gltf-binary",
    png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",ktx2:"image/ktx2",
    svg:"image/svg+xml",bin:"application/octet-stream"})[ext]||"application/octet-stream";
}
function limited(expected){
  let total=0;
  return new TransformStream({
    transform(chunk,controller){total+=chunk.byteLength;
      if(total>expected)throw new Error("Entrada expandida fuera de límite");
      controller.enqueue(chunk);
    },
    flush(){if(total!==expected)throw new Error("Tamaño de entrada incorrecto");}
  });
}
export default {
  async fetch(request,env){
    const origin=request.headers.get("Origin");
    const headers=new Headers({"Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    // CORS is not authentication. Only bind an isolated public synthetic pilot bucket.
    if(origin && origin===env.NEX_ALLOWED_ORIGIN)headers.set("Access-Control-Allow-Origin",origin);
    try{
      if(env.NEX_3TZ_ENABLED!=="true")fail(503,"Lector 3TZ desactivado");
      if(!env.NEX_3TZ_BUCKET || !env.NEX_3TZ_KEY || !env.NEX_ALLOWED_ORIGIN)fail(503,"Configuración piloto incompleta");
      if(origin && origin!==env.NEX_ALLOWED_ORIGIN)fail(403,"Origen no permitido");
      if(request.method==="OPTIONS"){
        headers.set("Access-Control-Allow-Methods","GET, HEAD, OPTIONS");
        return new Response(null,{status:204,headers});
      }
      if(request.method!=="GET"&&request.method!=="HEAD")fail(405,"Método no permitido");
      const pathname=new URL(request.url).pathname;
      const prefix="/3tz/pilot/";
      if(!pathname.startsWith(prefix))fail(404,"Ruta no encontrada");
      let p;try{p=safePath(decodeURIComponent(pathname.slice(prefix.length)));}
      catch(e){if(e instanceof Fault)throw e;fail(400,"Ruta codificada inválida");}
      const key=env.NEX_3TZ_KEY,bucket=env.NEX_3TZ_BUCKET,meta=await bucket.head(key);
      if(!meta)fail(404,"Paquete piloto no encontrado");
      if(!cached || cached.key!==key || cached.meta.etag!==meta.etag || cached.bucket!==bucket){
        cached=await loadIndex(bucket,key,meta);
      }
      const ctx=cached;
      const h=await findEntry(ctx,p);
      if(h.raw>MAX_MEMBER||h.size>MAX_MEMBER)fail(413,"Tesela supera límite piloto");
      if(h.method!==0&&h.method!==8)fail(415,"Compresión no admitida en piloto: "+h.method);
      if(h.method===0&&h.size!==h.raw)fail(422,"Tamaño STORE inválido");
      headers.set("Content-Type",mime(p));
      headers.set("Content-Length",String(h.raw));
      if(request.method==="HEAD")return new Response(null,{headers});
      let body=await range(bucket,key,meta,h.data,h.size,true);
      if(h.method===8)body=body.pipeThrough(new DecompressionStream("deflate-raw")).pipeThrough(limited(h.raw));
      return new Response(body,{headers});
    }catch(e){
      if(!(e instanceof Fault))console.error("NEX 3TZ: fallo interno",e?.name);
      headers.delete("Content-Length");headers.set("Content-Type","text/plain; charset=utf-8");
      return new Response(e instanceof Fault?e.message:"Error interno del lector", {status:e instanceof Fault?e.status:500,headers});
    }
  }
};
