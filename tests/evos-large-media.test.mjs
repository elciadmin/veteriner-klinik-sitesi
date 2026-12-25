import test from 'node:test';
import assert from 'node:assert/strict';
import {makeLargeMediaHandler,readLargeApprovedAsset,CHUNK,LARGE_MAX} from '../netlify/functions/_shared/publisher-large-media-core.mjs';
import {buildMetaFormatPlan} from '../netlify/functions/_shared/publisher-meta-formats.mjs';
const origin='https://xn--eliveterinerklinii-8ub94i.com',endpoint=origin+'/.netlify/functions/evos-large-media';
class Store{
 constructor(){this.m=new Map()}
 async setJSON(k,v,opt){return this.set(k,structuredClone(v),opt)}
 async set(k,v,opt={}){if(opt.onlyIfNew&&this.m.has(k))return{modified:false};this.m.set(k,{data:v,metadata:opt.metadata||{}});return{modified:true}}
 async get(k){return this.m.get(k)?.data??null}
 async getMetadata(k){return this.m.get(k)?{metadata:this.m.get(k).metadata}:null}
 async getWithMetadata(k){return this.m.get(k)||null}
 async delete(k){this.m.delete(k)}
}
const box=(type,b)=>{const h=Buffer.alloc(8);h.writeUInt32BE(b.length+8);h.write(type,4,4,'ascii');return Buffer.concat([h,b])};
const u32=(...xs)=>{const b=Buffer.alloc(xs.length*4);xs.forEach((v,i)=>b.writeUInt32BE(v,i*4));return b};
function fake80(){
 const tkhd=Buffer.alloc(84);tkhd.writeUInt32BE(540*65536,76);tkhd.writeUInt32BE(960*65536,80);
 const hdlr=Buffer.alloc(12);hdlr.write('vide',8);const mdhd=Buffer.alloc(24);mdhd.writeUInt32BE(30000,12);
 const stsd=Buffer.concat([u32(0,1,8),Buffer.from('avc1')]);const stts=u32(0,1,2400,1000);
 const stbl=box('stbl',Buffer.concat([box('stsd',stsd),box('stts',stts)]));
 const mdia=box('mdia',Buffer.concat([box('hdlr',hdlr),box('mdhd',mdhd),box('minf',stbl)]));
 return Buffer.concat([box('ftyp',Buffer.from('isom0000')),box('moov',box('trak',Buffer.concat([box('tkhd',tkhd),mdia]))),box('mdat',Buffer.alloc(8*1024*1024+17,7))]);
}
const file=fake80(),base=(action,id,index)=>endpoint+'?action='+action+(id?'&id='+id:'')+(index!=null?'&index='+index:'');
const post=(path,body,secret)=>new Request(path,{method:'POST',...(body?{body}:{}),headers:secret?{'X-EVOS-Media-Token':secret}:{}});
test('80-second MP4: authenticate, consent, chunk, reject incomplete, resume duplicate, finalize, stream and classify',async()=>{
 const store=new Store(),deps={getUser:async()=>({id:'owner',roles:['admin']}),verifyRequestOrigin:async()=>true,getStore:()=>store,enabled:true};
 const handler=makeLargeMediaHandler(deps),initBody=JSON.stringify({approved:true,mime:'video/mp4',bytes:file.length});
 assert.equal((await makeLargeMediaHandler({...deps,enabled:false})(post(base('init'),initBody))).status,423);
 assert.equal((await handler(post(base('init'),JSON.stringify({approved:false,mime:'video/mp4',bytes:file.length})))).status,400);
 const i=await handler(post(base('init'),initBody));assert.equal(i.status,201);const x=await i.json();
 assert.equal((await handler(post(base('finalize',x.id),null,x.secret))).status,409);
 for(let n=0;n<x.parts;n++){let b=file.subarray(n*CHUNK,Math.min(file.length,(n+1)*CHUNK));let r=await handler(post(base('chunk',x.id,n),b,x.secret));assert.equal(r.status,200);if(n===0){assert.equal((await handler(post(base('chunk',x.id,n),b,x.secret))).status,200)}}
 const fin=await handler(post(base('finalize',x.id),null,x.secret));assert.equal(fin.status,201);const out=await fin.json();assert.equal(out.media.durationSeconds,80);assert.equal(out.media.fps,30);assert.equal(out.media.bytes,file.length);
 assert.equal((await handler(post(base('finalize',x.id),null,x.secret))).status,200);
 const result=await handler(new Request(out.url));assert.equal(result.status,200);assert.equal(Number(result.headers.get('content-length')),file.length);assert.deepEqual(Buffer.from(await result.arrayBuffer()),file);
 const range=await handler(new Request(out.url,{headers:{Range:'bytes=1-7'}}));assert.equal(range.status,206);assert.deepEqual(Buffer.from(await range.arrayBuffer()),file.subarray(1,8));
 const owned=await readLargeApprovedAsset({store,id:x.id,secret:x.secret,actor:'owner'});await assert.rejects(readLargeApprovedAsset({store,id:x.id,secret:x.secret,actor:'other'}));
 for(const ch of ['instagram','facebook'])assert.ok(buildMetaFormatPlan({channel:ch,format:'reel',media:[owned],caption:'80 seconds',sharingDisclosureAccepted:true},{allowedMediaOrigins:[origin]}));
 assert.throws(()=>buildMetaFormatPlan({channel:'instagram',format:'story',media:[owned],caption:''},{allowedMediaOrigins:[origin]}));
 await assert.rejects(readLargeApprovedAsset({store,id:x.id,secret:x.secret,actor:'owner',now:x.expiresAt+1}));
 assert.equal((await handler(post(base('init'),JSON.stringify({approved:true,mime:'video/mp4',bytes:LARGE_MAX+1})))).status,400);
});
