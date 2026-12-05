import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { deflateRawSync } from "node:zlib";
import worker from "./worker.mjs";

function crc32(b){
  let n=0xffffffff;
  for(const x of b){
    n^=x;
    for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
  }
  return (n^0xffffffff)>>>0;
}
function fixture(){
  const parts=[],directory=[],records=[];
  let off=0;
  function add(name,raw,method,index=false){
    raw=Buffer.from(raw);
    const payload=method===8?deflateRawSync(raw):raw,n=Buffer.from(name),crc=crc32(raw);
    const h=Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);
    h.writeUInt16LE(method,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(payload.length,18);
    h.writeUInt32LE(raw.length,22);h.writeUInt16LE(n.length,26);
    const c=Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);
    c.writeUInt16LE(0x800,8);c.writeUInt16LE(method,10);c.writeUInt32LE(crc,16);
    c.writeUInt32LE(payload.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(n.length,28);
    c.writeUInt32LE(off,42);
    if(!index){const r=Buffer.alloc(24);createHash("md5").update(name).digest().copy(r);r.writeBigUInt64LE(BigInt(off),16);records.push(r);}
    parts.push(h,n,payload);directory.push(c,n);off+=h.length+n.length+payload.length;
  }
  add("tileset.json",'{"asset":{"version":"1.1"},"geometricError":1,"root":{"boundingVolume":{"sphere":[0,0,0,1]},"geometricError":0,"content":{"uri":"data/tile.glb"}}}',0);
  add("data/tile.glb",Buffer.from([1,2,3,4]),0);
  add("data/nested.json",'{"ok":true}',8);
  add("data/é.json",'{"utf8":true}',0);
  // Padding makes it possible to assert that no complete archive is fetched.
  add("data/padding.bin",Buffer.alloc(200000),0);
  records.sort((a,b)=>{for(const o of [0,8]){const x=a.readBigUInt64LE(o),y=b.readBigUInt64LE(o);if(x!==y)return x<y?-1:1;}return 0;});
  add("@3dtilesIndex1@",Buffer.concat(records),0,true);
  const cd=Buffer.concat(directory),e=Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50);e.writeUInt16LE(records.length+1,8);e.writeUInt16LE(records.length+1,10);
  e.writeUInt32LE(cd.length,12);e.writeUInt32LE(off,16);
  return Buffer.concat([...parts,cd,e]);
}
function setup(){
  const data=fixture(),calls=[];
  const bucket={
    async head(key){return key==="pilot/demo.3tz"?{size:data.length,etag:"v1"}:null;},
    async get(key,options){
      assert.equal(key,"pilot/demo.3tz");
      assert.equal(options.onlyIf.etagMatches,"v1");
      const {offset,length}=options.range;
      assert.ok(length<data.length);
      calls.push({offset,length});
      return new Response(data.subarray(offset,offset+length));
    }
  };
  return {calls,env:{NEX_3TZ_ENABLED:"true",NEX_3TZ_KEY:"pilot/demo.3tz",NEX_3TZ_BUCKET:bucket,NEX_ALLOWED_ORIGIN:"https://example.test"}};
}
const req=(p,opts={})=>new Request("https://worker.test/3tz/pilot/"+p,opts);
test("serves root and nested resources by ranges, including DEFLATE and UTF-8",async()=>{
  const {env,calls}=setup();
  const root=await worker.fetch(req("tileset.json",{headers:{Origin:"https://example.test"}}),env);
  assert.equal(root.status,200);assert.equal(root.headers.get("Access-Control-Allow-Origin"),"https://example.test");
  assert.equal((await root.json()).asset.version,"1.1");
  const cold=calls.length;
  const tile=await worker.fetch(req("data/tile.glb"),env);
  assert.equal(tile.status,200);assert.deepEqual([...new Uint8Array(await tile.arrayBuffer())],[1,2,3,4]);
  assert.ok(calls.length-cold<=3);
  const nested=await worker.fetch(req("data/nested.json"),env);
  assert.equal(nested.status,200);assert.deepEqual(await nested.json(),{ok:true});
  const unicode=await worker.fetch(req("data/%C3%A9.json"),env);
  assert.equal(unicode.status,200);assert.deepEqual(await unicode.json(),{utf8:true});
});
test("rejects invalid routes and disallowed methods or origins; defaults disabled",async()=>{
  const {env}=setup();
  assert.equal((await worker.fetch(req("tileset.json"),{...env,NEX_3TZ_ENABLED:"false"})).status,503);
  assert.equal((await worker.fetch(req("tileset.json",{headers:{Origin:"https://other.test"}}),env)).status,403);
  assert.equal((await worker.fetch(req("tileset.json",{method:"POST"}),env)).status,405);
  assert.equal((await worker.fetch(req("@3dtilesIndex1@"),env)).status,400);
  assert.equal((await worker.fetch(req("data%2F..%2Ftileset.json"),env)).status,400);
  assert.equal((await worker.fetch(req("missing.json"),env)).status,404);
});
test("HEAD serves metadata without payload",async()=>{
  const {env}=setup();
  const r=await worker.fetch(req("data/tile.glb",{method:"HEAD"}),env);
  assert.equal(r.status,200);assert.equal(r.headers.get("Content-Length"),"4");assert.equal(await r.text(),"");
});
