import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectMedia,makeApprovedMediaHandler,readApprovedAsset,MAX_MEDIA_BYTES} from '../netlify/functions/_shared/publisher-approved-media-core.mjs';
import {makeMetaTransport,makeMetaFormatHandler} from '../netlify/functions/_shared/evos-meta-format-handler.mjs';
const origin='https://xn--eliveterinerklinii-8ub94i.com';
const jpeg=Buffer.from([255,216,255,192,0,17,8,7,128,4,56,3,1,17,0,2,17,0,3,17,0,255,217]);
class Store{constructor(){this.m=new Map()}async set(k,data,opt){if(this.m.has(k))return{modified:false};this.m.set(k,{data,metadata:opt.metadata});return{modified:true}}async getWithMetadata(k){return this.m.get(k)||null}}
test('media headers/dimensions validated; only expected image/video allowed',()=>{assert.deepEqual(inspectMedia(jpeg,'image/jpeg'),{kind:'image',mime:'image/jpeg',bytes:jpeg.length,width:1080,height:1920});assert.throws(()=>inspectMedia(jpeg,'image/png'));assert.throws(()=>inspectMedia(Buffer.alloc(MAX_MEDIA_BYTES+1),'video/mp4'));assert.throws(()=>inspectMedia(jpeg,'video/mp4'))});
test('auth and explicit media approval, private owner, expiring token and range reads',async()=>{
 const store=new Store();let now=100000;
 const deps={getUser:async()=>({id:'owner-a',roles:['admin']}),verifyRequestOrigin:async()=>true,getStore:()=>store,now:()=>now};
 const upload=makeApprovedMediaHandler(deps),target=origin+'/.netlify/functions/evos-approved-media';
 const post=approved=>new Request(target,{method:'POST',headers:{'Content-Type':'image/jpeg',...(approved?{'X-EVOS-Media-Approved':'yes'}:{})},body:jpeg});
 assert.equal((await makeApprovedMediaHandler({...deps,getUser:async()=>null})(post(true))).status,401);
 assert.equal((await upload(post(false))).status,400);assert.equal(store.m.size,0);
 const r=await upload(post(true));assert.equal(r.status,201);const x=await r.json();assert.equal(x.media.width,1080);
 const media=await readApprovedAsset({store,id:x.id,secret:x.secret,actor:'owner-a',now});assert.equal(media.mime,'image/jpeg');
 await assert.rejects(readApprovedAsset({store,id:x.id,secret:x.secret,actor:'other',now}));
 assert.equal((await upload(new Request(media.url.replace('t=','t=x')))).status,404);
 assert.equal((await upload(new Request(media.url,{headers:{Range:'bytes=0-3'}}))).status,206);
 now=x.expiresAt+1;assert.equal((await upload(new Request(media.url))).status,404)
});
test('Meta format endpoint disabled before provider access; authorization and bounded transport',async()=>{
 let sent=0;
 const handler=makeMetaFormatHandler({getUser:async()=>({id:'x',roles:['admin']}),verifyRequestOrigin:()=>true,enabled:false,loadMeta:async()=>{sent++;throw Error('not allowed')}});
 assert.equal((await handler(new Request(origin+'/.netlify/functions/evos-meta-format-publish',{method:'POST',body:'{}'}))).status,423);assert.equal(sent,0);
 const transport=makeMetaTransport({version:'v26.0',pageToken:'synthetic-secret',fetcher:async(url,opt)=>{assert.equal(new URL(url).origin,'https://graph.facebook.com');assert.ok(!String(url).includes('synthetic-secret'));assert.equal(opt.headers.Authorization,'Bearer synthetic-secret');sent++;return Response.json({id:'123'})}});
 const x=await transport.graph('POST','123/media',{media_type:'STORIES'});assert.equal(x.id,'123');await assert.rejects(transport.graph('POST','https://evil.test',{a:1}));assert.equal(sent,1);
});
