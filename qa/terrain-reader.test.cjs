// Run from repo root: node qa/terrain-reader.test.cjs
const assert=require('node:assert/strict');const fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({});vm.runInContext(fs.readFileSync('assets/terrain/terrain-core.js','utf8'),context);const T=context.NexTerrainCore;
const m={w:10,h:10,x:700000.5,y:9899999.5,dx:1,dy:1},a=new Float64Array(100).fill(1000);
const p=Float64Array.from({length:100},(_,i)=>100+.5*(i%10)-.25*Math.floor(i/10));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
close(T.sample(a,m,m.x+2.4,m.y-3.7),1000);
close(T.slope(p,m,4,4).pct,55.90169943749474);
close(T.sample(p,m,m.x+2.4,m.y-3.7),100+.5*2.4-.25*3.7);
const h=a.slice();h[0]=NaN;assert.equal(T.sample(h,m,m.x+.1,m.y-.1),null);
assert.equal(T.sample(new Float64Array(100),m,m.x,m.y),0);
assert.equal(T.compare(a,a.map(v=>v+2),m,.1).increase_m3,200);
const c=T.compare(a,a.map((v,i)=>v+(i<60?-2:3)),m,.1);
assert.equal(c.absolute_m3,240);assert.equal(c.net_m3,0);
const pf=T.profile(a,m,[m.x,m.y],[m.x+9,m.y],1,'bilinear');assert.equal(pf.rows.length,10);assert.equal(pf.valid,10);
const tags={ModelPixelScale:[1,1,0],ModelTiepoint:[0,0,0,700000,9900000,0]};
for(const [type,x,y] of [[1,700000.5,9899999.5],[2,700000,9900000]]){const m=T.metadata(tags,{ProjectedCSTypeGeoKey:32717,GTRasterTypeGeoKey:type},10,10);assert.equal(m.x,x);assert.equal(m.y,y);}
assert.equal(T.slope(a,m,4,4).aspect,null);assert.equal(T.sample(a,m,m.x-10,m.y),null);assert.equal(T.compare(a,h,m,0).missing_area_m2,1);
assert.throws(()=>T.metadata({...tags,ModelTransformation:[1]},{ProjectedCSTypeGeoKey:32717},10,10),/NEX-T002/);
console.log('Terrain numerical regression: OK');