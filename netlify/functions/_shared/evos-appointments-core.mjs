import {createHash} from 'node:crypto';
import {isTrashed,ownerCanTrash} from './evos-appointment-trash-core.mjs';
const STATUSES=new Set(['new','callback','contacted','confirmed','arrived','completed','cancelled','archived']),OPEN=new Set(['new','callback','contacted','confirmed']),DECISIONS=new Set(['confirmed','cancelled','callback']);
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
const id=x=>typeof x==='string'&&/^[0-9A-Za-z-]{10,140}$/.test(x);
const etag=x=>typeof x==='string'&&x.length>0&&x.length<=200&&!/[\u0000-\u001f\u007f]/.test(x);
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const text=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n):'';
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.split(',').sort().join(',');
const summary=(rec,version)=>{if(!id(rec.id)||!STATUSES.has(rec.status)||!etag(version))throw Error('Bad appointment schema');return {id:rec.id,status:rec.status,version,requestedDate:day(rec.requestedDate)?rec.requestedDate:null,requestedTime:text(rec.requestedTime,40),species:['Kedi','Köpek'].includes(rec.species)?rec.species:'Belirsiz',service:text(rec.service,120),confirmedDate:day(rec.confirmedDate)?rec.confirmedDate:null,confirmedTime:text(rec.confirmedTime,40)}};
async function boundedBody(req){const reader=req.body?.getReader();if(!reader)throw Error('No body');const chunks=[];let n=0;while(true){const x=await reader.read();if(x.done)break;n+=x.value.byteLength;if(n>2048){await reader.cancel();throw Error('Too large')}chunks.push(Buffer.from(x.value))}return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
export function makeAppointmentHandler({getUser,verifyRequestOrigin,getStore,enabled=false,writeEnabled=false,allowedEmails=[],now=()=>new Date().toISOString(),limit=250,scanLimit=10000}){
return async req=>{
 if(!enabled)return json({error:'Yönetim bağlantısı kapalı.'},423);
 try{const user=await getUser();if(!user)return json({error:'Giriş gerekli.'},401);
 if(!(Array.isArray(user.roles)&&user.roles.some(r=>['admin','randevu'].includes(r)))&&!allowedEmails.includes(String(user.email||'').toLowerCase()))return json({error:'Yetki gerekli.'},403);
 const actor=text(user.id||user.email,250);if(!actor)return json({error:'Kimlik doğrulanamadı.'},403);
 if(!['GET','PATCH'].includes(req.method))return json({error:'Yöntem kapalı.'},405);
 const u=new URL(req.url);if(u.search)return json({error:'Sorgu parametresi desteklenmiyor.'},400);
 if(req.method==='PATCH'){if(!writeEnabled)return json({error:'Randevu degistirme henuz kapali.'},423);try{await verifyRequestOrigin(req)}catch{return json({error:'Geçersiz kaynak.'},403)}if(!(req.headers.get('content-type')||'').startsWith('application/json'))return json({error:'Geçersiz biçim.'},400)}
 const store=getStore({name:'elci-appointments-v1',consistency:'strong'});
 if(req.method==='GET'){const keys=[];for await(const page of store.list({prefix:'appointment/',paginate:true})){for(const x of page.blobs){if(/^appointment\/[0-9A-Za-z-]{10,140}$/.test(x.key))keys.push(x.key);if(keys.length>scanLimit)return json({error:'Tarama sınırı. Daha dar güvenli liste gerekli; eksik sonuç gösterilmedi.'},413)}}
 const rows=[];for(const key of keys){const v=await store.getWithMetadata(key,{type:'json',consistency:'strong'});if(!v||!v.data)return json({error:'Liste değişti. Yeniden kontrol edin.'},409);if(v.data.id!==key.slice(12))throw Error('Key mismatch');if(!isTrashed(v.data)&&OPEN.has(v.data.status)){rows.push(summary(v.data,v.etag));if(rows.length>limit)return json({error:'Açık kayıt sınırı; eksik sonuç gösterilmedi.'},413)}}
 rows.sort((a,b)=>String(a.requestedDate||'9999').localeCompare(String(b.requestedDate||'9999'))||a.requestedTime.localeCompare(b.requestedTime,'tr'));return json({appointments:rows,complete:true,externalSent:false,canTrash:ownerCanTrash(user,allowedEmails)});
 }
 let b;try{b=await boundedBody(req)}catch{return json({error:'Geçerli küçük istek gerekli.'},400)}
 if(!exact(b,'id,expectedVersion,status,requestId,confirmedByUser,confirmedDate,confirmedTime')||!id(b.id)||!id(b.requestId)||!etag(b.expectedVersion)||!DECISIONS.has(b.status)||b.confirmedByUser!==true||(b.status==='confirmed'?(!day(b.confirmedDate)||typeof b.confirmedTime!=='string'||!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(b.confirmedTime)):(b.confirmedDate!==null||b.confirmedTime!==null)))return json({error:'Onaylı ve sürümlü işlem gerekli.'},400);
 const key='appointment/'+b.id,entry=await store.getWithMetadata(key,{type:'json',consistency:'strong'});if(!entry?.data||entry.data.id!==b.id)return json({error:'Randevu bulunamadı.'},404);
 const current=entry.data;if(isTrashed(current))return json({error:'Çöp kutusu kaydı yalnız sahibi tarafından geri alınabilir.'},409);const fp=createHash('sha256').update(JSON.stringify([b.id,b.expectedVersion,b.status,b.confirmedDate,b.confirmedTime,b.requestId,actor])).digest('hex'),old=(Array.isArray(current.desktopActions)?current.desktopActions:[]).find(x=>x.requestId===b.requestId);
 if(old){if(old.hash!==fp||old.actor!==actor)return json({error:'İstek çakışması.'},409);return json({appointment:summary(current,entry.etag),replayed:true,externalSent:false})}
 if(entry.etag!==b.expectedVersion)return json({error:'Kayıt değişti. Yenileyip tekrar karar verin.'},409);
 if(!OPEN.has(current.status))return json({error:'Kapanmış kayıt değiştirilemez.'},409);
 const t=now(),next={...current,status:b.status,...(b.status==='confirmed'?{confirmedDate:b.confirmedDate,confirmedTime:b.confirmedTime}:{}),updatedAt:t,updatedBy:actor,history:[...(Array.isArray(current.history)?current.history.slice(-49):[]),{at:t,by:actor,type:'status',detail:current.status+' → '+b.status}],desktopActions:[...(Array.isArray(current.desktopActions)?current.desktopActions.slice(-99):[]),{requestId:b.requestId,hash:fp,actor,at:t}]};
 const saved=await store.setJSON(key,next,{onlyIfMatch:entry.etag,metadata:{createdAt:current.createdAt,status:b.status}});if(!saved?.modified||!etag(saved.etag))return json({error:'Kayıt değişti. Yenileyip tekrar karar verin.'},409);return json({appointment:summary(next,saved.etag),replayed:false,externalSent:false});
 }catch{return json({error:'Yönetim kaynağı doğrulanamadı.'},503)}
}}