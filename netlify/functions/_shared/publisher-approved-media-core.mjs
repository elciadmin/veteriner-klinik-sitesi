import {createHash,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
const SITE='https://xn--eliveterinerklinii-8ub94i.com';
const PATH='/.netlify/functions/evos-approved-media';
export const MAX_MEDIA_BYTES=4*1024*1024;
const TTL=24*60*60*1000;
const uuid=/^[0-9a-f-]{36}$/i,tokenPattern=/^[A-Za-z0-9_-]{43}$/;
const digest=x=>createHash('sha256').update(x).digest('hex');
const json=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
function boxes(b,start=0,end=b.length){
 const result=[];
 while(start+8<=end){let len=b.readUInt32BE(start),head=8;const type=b.toString('ascii',start+4,start+8);
 if(len===1){if(start+16>end)throw Error('Invalid box');const n=b.readBigUInt64BE(start+8);if(n>BigInt(Number.MAX_SAFE_INTEGER))throw Error('Invalid box');len=Number(n);head=16}
 if(len===0)len=end-start;
 if(len<head||start+len>end||result.length>10000)throw Error('Invalid box');result.push({type,start:start+head,end:start+len});start+=len}
 if(start!==end)throw Error('Invalid box tail');return result;
}
const child=(b,e,type)=>e&&boxes(b,e.start,e.end).find(x=>x.type===type);
function jpeg(b){
 if(b.length<8||b[0]!==255||b[1]!==216)throw Error('JPEG gerekli');
 let p=2;while(p+4<b.length){if(b[p++]!==255)throw Error('Invalid JPEG');while(b[p]===255)p++;const marker=b[p++];if(marker===218||marker===217)break;if(marker===1||marker>=208&&marker<=215)continue;const n=b.readUInt16BE(p);if(n<2||p+n>b.length)throw Error('Invalid JPEG');
 if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&n>=8){const height=b.readUInt16BE(p+3),width=b.readUInt16BE(p+5);if(width<320||height<320)throw Error('Görsel çözünürlüğü düşük');return{kind:'image',mime:'image/jpeg',bytes:b.length,width,height}}p+=n}
 throw Error('JPEG boyutu doğrulanamadı');
}
function mp4(b){
 const top=boxes(b),ftyp=top.find(x=>x.type==='ftyp'),moov=top.find(x=>x.type==='moov'),mdat=top.find(x=>x.type==='mdat');
 if(!ftyp||!moov||!mdat||moov.start>mdat.start)throw Error('MP4 fast-start gerekli');
 let video=null,audio=null;
 for(const trak of boxes(b,moov.start,moov.end).filter(x=>x.type==='trak')){
  const tkhd=child(b,trak,'tkhd'),mdia=child(b,trak,'mdia'),hdlr=child(b,mdia,'hdlr'),mdhd=child(b,mdia,'mdhd'),minf=child(b,mdia,'minf'),stbl=child(b,minf,'stbl'),stsd=child(b,stbl,'stsd'),stts=child(b,stbl,'stts');
  if(!tkhd||!hdlr||!mdhd||!stsd||!stts||hdlr.end-hdlr.start<12||stsd.end-stsd.start<16||stts.end-stts.start<8)continue;
  const type=b.toString('ascii',hdlr.start+8,hdlr.start+12),codec=b.toString('ascii',stsd.start+12,stsd.start+16);
  if(type==='soun'){if(audio||codec!=='mp4a')throw Error('Yalnız tek AAC ses kaydı');audio='aac';continue}
  if(type!=='vide')continue;
  if(video||!['avc1','avc3'].includes(codec)||tkhd.end-tkhd.start<84)throw Error('Tek H.264 video akışı gerekli');
  const width=b.readUInt32BE(tkhd.end-8)/65536,height=b.readUInt32BE(tkhd.end-4)/65536;
  const ver=b[mdhd.start],offset=ver===1?24:12;if(![0,1].includes(ver)||mdhd.end-mdhd.start<offset+4)throw Error('Invalid timescale');
  const scale=b.readUInt32BE(mdhd.start+offset),n=b.readUInt32BE(stts.start+4);
  if(!scale||!n||n>100000||stts.start+8+n*8>stts.end)throw Error('Invalid timing');
  let samples=0,ticks=0;for(let i=0;i<n;i++){const count=b.readUInt32BE(stts.start+8+i*8),delta=b.readUInt32BE(stts.start+12+i*8);samples+=count;ticks+=count*delta}
  if(!samples||!ticks||!Number.isSafeInteger(ticks)||!Number.isInteger(width)||!Number.isInteger(height))throw Error('Invalid timing');
  video={kind:'video',mime:'video/mp4',bytes:b.length,width,height,durationSeconds:ticks/scale,fps:samples*scale/ticks,videoCodec:'h264'};
 }
 if(!video)throw Error('Video izlenemedi');return{...video,audioCodec:audio};
}
export function inspectMedia(bytes,mime,{maxBytes=MAX_MEDIA_BYTES}={}){
 const b=Buffer.from(bytes);if(!b.length||b.length>maxBytes||maxBytes>18*1024*1024)throw Error('Dosya güvenli medya sınırını aşıyor');
 if(mime==='image/jpeg')return jpeg(b);
 if(mime==='video/mp4')return mp4(b);
 throw Error('JPEG veya MP4 gerekli');
}
export function mediaUrl(id,secret){if(!uuid.test(id)||!tokenPattern.test(secret))throw Error('Invalid media key');return SITE+PATH+'?id='+id+'&t='+secret}
async function record(store,id,secret,now){
 if(!uuid.test(id)||!tokenPattern.test(secret))return null;
 const k='asset/'+id,entry=await store.getWithMetadata(k,{type:'arrayBuffer',consistency:'strong'});
 const m=entry?.metadata;if(!entry?.data||!m||!Number.isFinite(m.expiresAt)||m.expiresAt<=now||typeof m.tokenHash!=='string'||m.tokenHash.length!==64)return null;
 const a=Buffer.from(m.tokenHash,'hex'),b=Buffer.from(digest(secret),'hex');if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 return {data:entry.data,metadata:m};
}
export async function readApprovedAsset({store,id,secret,actor,now=Date.now()}){
 const x=await record(store,id,secret,now);if(!x||x.metadata.owner!==actor)throw Error('Medya sahibi veya süresi doğrulanamadı');
 const meta=inspectMedia(x.data,x.metadata.mime);return {...meta,url:mediaUrl(id,secret)};
}
export function makeApprovedMediaHandler({getUser,verifyRequestOrigin,getStore,allowedEmails=[],enabled=true,now=()=>Date.now()}){
 return async req=>{
  const u=new URL(req.url);if(u.origin!==SITE)return json({error:'Official origin required'},423);
  if(['GET','HEAD'].includes(req.method)){
   if([...u.searchParams.keys()].length!==2)return new Response(null,{status:404});
   const x=await record(getStore(),u.searchParams.get('id')||'',u.searchParams.get('t')||'',now());
   if(!x)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
   const b=Buffer.from(x.data);const headers={'Content-Type':x.metadata.mime,'Content-Length':String(b.length),'Cache-Control':'private, no-store','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff','Content-Security-Policy':'sandbox'};
   const rg=req.headers.get('range');if(rg){const m=/^bytes=(\d+)-(\d*)$/.exec(rg);if(!m)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.length}});const a=Number(m[1]),z=m[2]?Math.min(Number(m[2]),b.length-1):b.length-1;if(!Number.isSafeInteger(a)||a<0||a>=b.length||z<a)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.length}});headers['Content-Range']='bytes '+a+'-'+z+'/'+b.length;headers['Content-Length']=String(z-a+1);return new Response(req.method==='HEAD'?null:b.subarray(a,z+1),{status:206,headers})}
   return new Response(req.method==='HEAD'?null:b,{status:200,headers});
  }
  if(req.method!=='POST')return json({error:'Unsupported method'},405);
  if(!enabled)return json({error:'Medya yükleme bağlantısı henüz kapalı'},423);
  let user;try{user=await getUser()}catch{return json({error:'Unauthorized'},401)}
  if(!user)return json({error:'Unauthorized'},401);
  const roles=Array.isArray(user.roles)?user.roles:[];
  if(!roles.some(r=>['admin','editor','yayin'].includes(r))&&!allowedEmails.includes(String(user.email||'').toLowerCase()))return json({error:'Forbidden'},403);
  try{await verifyRequestOrigin(req)}catch{return json({error:'Unverified origin'},403)}
  if(req.headers.get('x-evos-media-approved')!=='yes')return json({error:'Yayın medyası için açık onay gerekli'},400);
  const mime=req.headers.get('content-type');if(!['image/jpeg','video/mp4'].includes(mime))return json({error:'JPEG veya MP4'},400);
  const reader=req.body?.getReader();if(!reader)return json({error:'Dosya gerekli'},400);
  const chunks=[];let size=0;while(true){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>MAX_MEDIA_BYTES){await reader.cancel();return json({error:'4 MiB sınırı'},413)}chunks.push(Buffer.from(x.value))}
  const buf=Buffer.concat(chunks);let meta;try{meta=inspectMedia(buf,mime)}catch(e){return json({error:e.message},400)}
  const actor=String(user.id||user.email||'');if(!actor)return json({error:'Invalid identity'},403);
  const id=randomUUID(),secret=randomBytes(32).toString('base64url'),expiresAt=now()+TTL;
  const saved=await getStore().set('asset/'+id,buf,{onlyIfNew:true,metadata:{owner:actor,mime,tokenHash:digest(secret),expiresAt}});
  if(saved?.modified!==true)return json({error:'Yükleme kaydı doğrulanamadı'},503);
  return json({id,secret,expiresAt,media:meta},201);
 }
}
