import {createHash,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import {inspectMedia} from './publisher-approved-media-core.mjs';
const SITE='https://xn--eliveterinerklinii-8ub94i.com',PATH='/.netlify/functions/evos-large-media';
export const LARGE_MAX=18*1024*1024,CHUNK=4*1024*1024;
const TTL=24*60*60*1000,UPLOAD_TTL=4*60*60*1000;
const idOk=x=>/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.mp4$/i.test(String(x||''));
const tokenOk=x=>/^[A-Za-z0-9_-]{43}$/.test(String(x||''));
const hash=x=>createHash('sha256').update(x).digest('hex');
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
function sameSecret(meta,secret){if(!tokenOk(secret)||typeof meta?.tokenHash!=='string'||!/^[a-f0-9]{64}$/.test(meta.tokenHash))return false;return timingSafeEqual(Buffer.from(meta.tokenHash,'hex'),Buffer.from(hash(secret),'hex'))}
const urlFor=(id,t)=>SITE+PATH+'?id='+id+'&t='+t;
async function bounded(req,limit){const reader=req.body?.getReader();if(!reader)throw Error('Missing body');let bytes=0;const chunks=[];while(true){const x=await reader.read();if(x.done)break;bytes+=x.value.byteLength;if(bytes>limit){await reader.cancel();throw Error('Payload too large')}chunks.push(Buffer.from(x.value))}return Buffer.concat(chunks)}
const actorHash=a=>hash(a);
const manifestKey=id=>'upload/'+id;
const assetKey=id=>'asset/'+id;
const partKey=(id,n)=>'part/'+id+'/'+String(n);
async function assetMeta(store,id,t,now){if(!idOk(id)||!tokenOk(t))return null;const x=await store.getMetadata(assetKey(id),{consistency:'strong'});const m=x?.metadata;if(!m||!sameSecret(m,t)||!Number.isFinite(m.expiresAt)||m.expiresAt<=now||m.mime!=='video/mp4'||!Number.isSafeInteger(m.bytes)||m.bytes>LARGE_MAX)return null;return m}
export async function readLargeApprovedAsset({store,id,secret,actor,now=Date.now()}){const m=await assetMeta(store,id,secret,now);if(!m||m.owner!==actorHash(actor)||!m.media||m.media.kind!=='video'||m.media.bytes!==m.bytes)throw Error('Büyük medya yetkisi, süresi veya doğrulaması eksik');return {...m.media,url:urlFor(id,secret),expiresAt:m.expiresAt}}
export function streamSlice(buffer,start=0,end=buffer.length){let pos=start;return new ReadableStream({pull(c){if(pos>=end){c.close();return}const next=Math.min(pos+256*1024,end);c.enqueue(buffer.subarray(pos,next));pos=next}})}
// Bounded housekeeping of expired temporary upload copies only; no originals or other stores.
export async function purgeExpiredLarge(store,now,limit=40){let checked=0,removed=0;for await(const page of store.list({paginate:true})){for(const item of page.blobs){if(++checked>limit)return removed;if(!/^(asset|upload|part|quota)\//.test(item.key))continue;const x=await store.getMetadata(item.key,{consistency:'strong'});if(Number.isFinite(x?.metadata?.expiresAt)&&x.metadata.expiresAt<=now){await store.delete(item.key);removed++}}}return removed}
export function makeLargeMediaHandler({getUser,verifyRequestOrigin,getStore,allowedEmails=[],enabled=false,now=()=>Date.now()}){
 return async req=>{
  const u=new URL(req.url);if(u.origin!==SITE)return json({error:'Official origin required'},423);
  const store=getStore(),id=u.searchParams.get('id')||'',secret=req.method==='POST'?(req.headers.get('x-evos-media-token')||''):(u.searchParams.get('t')||'');
  if(['GET','HEAD'].includes(req.method)){
   if([...u.searchParams.keys()].length!==2)return new Response(null,{status:404});
   const m=await assetMeta(store,id,secret,now());if(!m)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
   const headers={'Content-Type':'video/mp4','Content-Length':String(m.bytes),'Cache-Control':'private, no-store','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff','Content-Security-Policy':'sandbox'};
   let start=0,end=m.bytes,status=200;const range=req.headers.get('range');
   if(range){const r=/^bytes=(\d+)-(\d*)$/.exec(range);if(!r)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+m.bytes}});start=Number(r[1]);end=r[2]?Math.min(Number(r[2])+1,m.bytes):m.bytes;if(!Number.isSafeInteger(start)||start<0||start>=m.bytes||end<=start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+m.bytes}});headers['Content-Range']='bytes '+start+'-'+(end-1)+'/'+m.bytes;headers['Content-Length']=String(end-start);status=206}
   if(req.method==='HEAD')return new Response(null,{status,headers});
   const data=await store.get(assetKey(id),{type:'arrayBuffer',consistency:'strong'});if(!data||data.byteLength!==m.bytes)return new Response(null,{status:503});
   return new Response(streamSlice(Buffer.from(data),start,end),{status,headers});
  }
  if(req.method!=='POST')return json({error:'Unsupported method'},405);
  if(!enabled)return json({error:'Büyük medya bağlantısı kapalı'},423);
  let user;try{user=await getUser()}catch{return json({error:'Unauthorized'},401)}if(!user)return json({error:'Unauthorized'},401);
  if(!(Array.isArray(user.roles)&&user.roles.some(r=>['admin','editor','yayin'].includes(r)))&&!allowedEmails.includes(String(user.email||'').toLowerCase()))return json({error:'Forbidden'},403);
  try{await verifyRequestOrigin(req)}catch{return json({error:'Unverified origin'},403)}
  const actor=String(user.id||user.email||'');if(!actor)return json({error:'Invalid identity'},403);const owner=actorHash(actor),action=u.searchParams.get('action');
  if(action==='init'){
   let b;try{b=JSON.parse((await bounded(req,2048)).toString('utf8'))}catch{return json({error:'Invalid body'},400)}
   if(b?.approved!==true||b.mime!=='video/mp4'||!Number.isSafeInteger(b.bytes)||b.bytes<=CHUNK||b.bytes>LARGE_MAX)return json({error:'Onaylı 4-18 MiB MP4 gerekli'},400);
   try{await purgeExpiredLarge(store,now(),20)}catch{/* upload remains safe; expired URLs are inaccessible */}
   const day=new Date(now()).toISOString().slice(0,10);let claimed=false;for(let n=0;n<8;n++){const r=await store.setJSON('quota/'+owner+'/'+day+'/'+n,{at:now()},{onlyIfNew:true,metadata:{expiresAt:now()+48*60*60*1000}});if(r?.modified===true){claimed=true;break}}
   if(!claimed)return json({error:'Mevcut ücretsiz altyapı için günlük büyük video yükleme sınırı doldu'},429);
   const newId=randomUUID()+'.mp4',t=randomBytes(32).toString('base64url'),created=now(),m={id:newId,owner,bytes:b.bytes,parts:Math.ceil(b.bytes/CHUNK),tokenHash:hash(t),createdAt:created,uploadUntil:created+UPLOAD_TTL,expiresAt:created+TTL};
   const r=await store.setJSON(manifestKey(newId),m,{onlyIfNew:true,metadata:{expiresAt:m.expiresAt}});if(r?.modified!==true)return json({error:'Yükleme kaydı doğrulanamadı'},503);
   return json({id:newId,secret:t,chunkBytes:CHUNK,parts:m.parts,expiresAt:m.expiresAt},201);
  }
  if(!idOk(id))return json({error:'Invalid media ID'},400);
  const m=await store.get(manifestKey(id),{type:'json',consistency:'strong'});if(!m||m.owner!==owner||m.uploadUntil<=now()||!sameSecret(m,secret))return json({error:'Yükleme yetkisi veya süresi geçersiz'},403);
  if(action==='chunk'){
   const n=Number(u.searchParams.get('index'));if(!Number.isInteger(n)||n<0||n>=m.parts)return json({error:'Invalid chunk'},400);
   let b;try{b=await bounded(req,CHUNK)}catch{return json({error:'Parça sınırı aşıldı'},413)}
   const expected=Math.min(CHUNK,m.bytes-n*CHUNK);if(b.length!==expected)return json({error:'Parça boyutu yanlış'},400);
   const key=partKey(id,n),d=hash(b),x=await store.set(key,b,{onlyIfNew:true,metadata:{hash:d,bytes:b.length,expiresAt:m.expiresAt}});
   if(x?.modified!==true){const prior=await store.getMetadata(key,{consistency:'strong'});if(prior?.metadata?.hash!==d||prior.metadata.bytes!==b.length)return json({error:'Parça çakışması'},409)}
   return json({index:n,verified:true});
  }
  if(action==='finalize'){
   const existing=await assetMeta(store,id,secret,now());if(existing)return json({id,secret,url:urlFor(id,secret),media:existing.media,expiresAt:existing.expiresAt,replayed:true});
   const parts=[];for(let n=0;n<m.parts;n++){const part=await store.getWithMetadata(partKey(id,n),{type:'arrayBuffer',consistency:'strong'});if(!part?.data||part.data.byteLength!==Math.min(CHUNK,m.bytes-n*CHUNK)||hash(Buffer.from(part.data))!==part.metadata?.hash)return json({error:'Video parçası eksik veya doğrulanamadı'},409);parts.push(Buffer.from(part.data))}
   const b=Buffer.concat(parts);let media;try{media=inspectMedia(b,'video/mp4',{maxBytes:LARGE_MAX})}catch(e){return json({error:e.message},400)}
   const r=await store.set(assetKey(id),b,{onlyIfNew:true,metadata:{owner,tokenHash:m.tokenHash,expiresAt:m.expiresAt,mime:'video/mp4',bytes:b.length,media}});
   if(r?.modified!==true){const old=await assetMeta(store,id,secret,now());if(!old)return json({error:'Medya kaydı doğrulanamadı'},503)}
   // Temporary staging copies only, never user's original. Final immutable object verified before deleting chunks.
   const check=await assetMeta(store,id,secret,now());if(!check)return json({error:'Medya doğrulanamadı'},503);
   for(let n=0;n<m.parts;n++)try{await store.delete(partKey(id,n))}catch{}
   return json({id,secret,url:urlFor(id,secret),media,expiresAt:m.expiresAt},201);
  }
  return json({error:'Unknown action'},400)
 }
}
