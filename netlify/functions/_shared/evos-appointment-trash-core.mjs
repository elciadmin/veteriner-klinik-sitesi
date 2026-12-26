import {createHash} from 'node:crypto';
const ORIGIN='https://xn--eliveterinerklinii-8ub94i.com',OPEN=new Set(['new','callback','contacted','confirmed']);
const REASONS=new Set(['spam','mockery','duplicate','invalid','other']);
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
const id=x=>typeof x==='string'&&/^[A-Za-z0-9-]{10,140}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][0-9a-f]{3}-[a-f0-9]{12}$/.test(x);
const etag=x=>typeof x==='string'&&x.length>0&&x.length<=200&&!/[\u0000-\u001f\u007f]/.test(x);
const clean=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n):'';
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k.split(',').sort().join(',');
const hash=x=>createHash('sha256').update(x).digest('hex');
export const isTrashed=r=>r?.status==='trashed'||r?.trash?.active===true;
export function ownerCanTrash(user,allowedEmails=[]){
 const list=allowedEmails.map(x=>String(x||'').trim().toLowerCase()).filter(Boolean),email=clean(user?.email,320).toLowerCase();
 return !!user&&(list.length>0?!!email&&list.includes(email):Array.isArray(user.roles)&&user.roles.includes('admin'));
}
function trashedSummary(r,v){
 if(!id(r.id)||!etag(v)||r.status!=='trashed'||r.trash?.active!==true||!OPEN.has(r.trash.priorStatus)||!REASONS.has(r.trash.reason))throw Error('Trash record inconsistent');
 return{id:r.id,version:v,status:'trashed',reason:r.trash.reason,priorStatus:r.trash.priorStatus,trashedAt:clean(r.trash.at,50),requestedDate:clean(r.requestedDate,20),requestedTime:clean(r.requestedTime,40),species:['Kedi','Köpek'].includes(r.species)?r.species:'Belirsiz',service:clean(r.service,120)};
}
async function boundedBody(req){
 const reader=req.body?.getReader();if(!reader)throw Error('No body');let n=0,parts=[];try{while(true){const r=await reader.read();if(r.done)break;n+=r.value.byteLength;if(n>2048){await reader.cancel();throw Error('Too large')}parts.push(Buffer.from(r.value))}}finally{reader.releaseLock()}
 return JSON.parse(Buffer.concat(parts,n).toString('utf8'));
}
export function makeTrashHandler({getStore,getUser,verifyRequestOrigin,allowedEmails=[],enabled=false,clock=()=>new Date().toISOString(),limit=250,scanLimit=10000}){
 return async req=>{
  if(new URL(req.url).origin!==ORIGIN||!enabled)return json({error:'Çöp kutusu bağlantısı kapalı.'},423);
  try{
   const user=await getUser();if(!user)return json({error:'Giriş gerekli.'},401);if(!ownerCanTrash(user,allowedEmails))return json({error:'Yalnız klinik sahibi bu işlemi yapabilir.'},403);
   const actor=clean(user.id||user.email,250);if(!actor)return json({error:'Kimlik doğrulanamadı.'},403);
   if(!['GET','PATCH'].includes(req.method))return json({error:'Yöntem kapalı.'},405);
   if(new URL(req.url).search)return json({error:'Sorgu kapalı.'},400);
   if(req.method==='PATCH'){try{await verifyRequestOrigin(req)}catch{return json({error:'Geçersiz kaynak.'},403)}if(!(req.headers.get('content-type')||'').startsWith('application/json'))return json({error:'Geçersiz biçim.'},400)}
   const store=getStore({name:'elci-appointments-v1',consistency:'strong'});
   if(req.method==='GET'){
    const out=[];let scanned=0;for await(const page of store.list({prefix:'appointment/',paginate:true})){for(const x of page.blobs){if(!/^appointment\/[A-Za-z0-9-]{10,140}$/.test(x.key))continue;if(++scanned>scanLimit)return json({error:'Çöp kutusu tarama sınırı; eksik liste gösterilmedi.'},413);const v=await store.getWithMetadata(x.key,{type:'json',consistency:'strong'});if(!v?.data||v.data.id!==x.key.slice(12))return json({error:'Liste değişti; yenileyin.'},409);if(isTrashed(v.data)){out.push(trashedSummary(v.data,v.etag));if(out.length>limit)return json({error:'Çöp kutusu liste sınırı; daha dar liste gerekli.'},413)}}}
    out.sort((a,b)=>b.trashedAt.localeCompare(a.trashedAt));return json({ownerOnly:true,complete:true,externalSent:false,appointments:out});
   }
   let b;try{b=await boundedBody(req)}catch{return json({error:'Geçerli küçük istek gerekli.'},400)}
   if(!exact(b,'id,expectedVersion,action,reason,requestId,confirmedByUser')||!id(b.id)||!etag(b.expectedVersion)||!uuid(b.requestId)||b.confirmedByUser!==true||!['trash','restore'].includes(b.action)||(b.action==='trash'?!REASONS.has(b.reason):b.reason!==null))return json({error:'Açık onay, sürüm ve geçerli gerekçe gerekli.'},400);
   const key='appointment/'+b.id,v=await store.getWithMetadata(key,{type:'json',consistency:'strong'});if(!v?.data||v.data.id!==b.id)return json({error:'Randevu bulunamadı.'},404);
   const current=v.data,fp=hash(JSON.stringify([b.id,b.expectedVersion,b.action,b.reason,b.requestId,actor])),audit=Array.isArray(current.trashAudit)?current.trashAudit:[],old=audit.find(x=>x.requestId===b.requestId);
   if(old){if(old.hash!==fp||old.actor!==actor||old.to!==current.status)return json({error:'İstek çakışması veya sonradan değişen kayıt.'},409);return json({appointment:{id:b.id,status:current.status,version:v.etag},action:b.action,replayed:true,externalSent:false})}
   if(v.etag!==b.expectedVersion||!etag(v.etag))return json({error:'Kayıt değişti; yenileyin.'},409);
   if(audit.length>=100)return json({error:'Denetim sınırı doldu; kayıt korunuyor.'},409);
   const at=clock();let next;
   if(b.action==='trash'){
    if(!OPEN.has(current.status)||isTrashed(current))return json({error:'Yalnız açık talep çöp kutusuna taşınabilir.'},409);
    next={...current,status:'trashed',trash:{active:true,priorStatus:current.status,reason:b.reason,at,by:actor}};
   }else{
    if(current.status!=='trashed'||current.trash?.active!==true||!OPEN.has(current.trash.priorStatus))return json({error:'Geri alınabilir çöp kutusu kaydı bulunamadı.'},409);
    const restoredStatus=current.trash.priorStatus==='confirmed'?'callback':current.trash.priorStatus;
    next={...current,status:restoredStatus,trash:{...current.trash,active:false,restoredAt:at,restoredBy:actor}};
   }
   const actionRecord={requestId:b.requestId,hash:fp,actor,at,action:b.action,reason:b.reason,from:current.status,to:next.status,priorStatus:next.trash.priorStatus};
   next.updatedAt=at;next.updatedBy=actor;next.trashAudit=[...audit,actionRecord];
   next.history=[...(Array.isArray(current.history)?current.history.slice(-49):[]),{at,by:actor,type:b.action==='trash'?'trash':'restore',detail:current.status+' → '+next.status}];
   const saved=await store.setJSON(key,next,{onlyIfMatch:v.etag,metadata:{createdAt:current.createdAt,status:next.status}});
   if(!saved?.modified||!etag(saved.etag))return json({error:'Kayıt değişti; yeniden kontrol edin.'},409);
   return json({appointment:{id:b.id,status:next.status,version:saved.etag},action:b.action,replayed:false,externalSent:false});
  }catch{return json({error:'Çöp kutusu kaynağı doğrulanamadı.'},503)}
 };
}
