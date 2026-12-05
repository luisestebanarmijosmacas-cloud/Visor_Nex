// node qa/surface-document-v010.test.cjs (no user data or credentials)
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({});for(const f of ['assets/terrain/surface-aoi-core.js','assets/terrain/surface-extended.js','assets/document/document-identity.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const S=ctx.NexSurfaceAOI,E=ctx.NexSurfaceExtended,D=ctx.NexDocumentIdentity;
const p=[[0,0],[10,0],[10,10],[0,10]],close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
assert.throws(()=>S.integrate([],1,0,()=>100,()=>102));const r=S.integrate(p,1,0,()=>100,()=>102);close(r.increase_m3,200);close(r.valid_area_m2,100);
const c=E.cells(p,1,()=>100);close(E.reservoir(c,100,102,1).rows[2].volume_m3,200);
const fn=(x,y)=>100+.5*x+.25*y;close(E.slopes(E.cells(p,1,fn),fn).rows[0].pct,55.90169943749474);
const m=E.grid(p,1,(x,y)=>x),seg=E.contours(p,f=>E.triangles(m,f),2,0,5);assert.ok(seg.length);assert.ok(seg.every(q=>q.points.every(v=>Math.abs(v[0]-q.z)<1e-8)));assert.ok(E.dxf(seg).includes('$INSUNITS\n70\n6'));assert.ok(E.dxf(seg).includes('NEX_CONT_MAJOR'));
assert.ok(E.differences(E.cells(p,1,()=>0,(x,y)=>x<5?null:2),.1).rows.some(r=>r.delta===null));
close(D.page('A3').scale,420/841);close(D.page('A2').w,594);assert.ok(D.xmp({title:'A&B <C>',id:'test'}).includes('A&amp;B &lt;C&gt;'));assert.throws(()=>D.scene({position:[1,2,3],direction:[1,0,0],up:[1,0,0],ortho:false}));
console.log('V0.10 analytic surface and document core checks OK');
