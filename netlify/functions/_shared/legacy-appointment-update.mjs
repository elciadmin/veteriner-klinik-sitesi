// Compatibility writer: keeps prior field and history behavior, but cannot overwrite an in-flight edit.
import {isTrashed} from './evos-appointment-trash-core.mjs';
const STATUSES=new Set(['new','callback','contacted','confirmed','arrived','completed','cancelled','archived']);
const clean=(v,max)=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim().slice(0,max);
function append(record,user,type,detail='',at){record.history=Array.isArray(record.history)?record.history.slice(-49):[];record.history.push({at,by:user.email||user.id||'yetkili',type,detail:clean(detail,300)})}
export async function updateLegacyAppointment({store,body,user,now=()=>new Date().toISOString()}){
 if(!body||typeof body!=='object'||!(/^[0-9A-Za-z-]{10,140}$/.test(String(body.id||''))))return{status:400,error:'Geçersiz kayıt kimliği'};
 if(body.status!=null&&!STATUSES.has(body.status))return{status:400,error:'Geçersiz durum'};
 const key='appointment/'+body.id,entry=await store.getWithMetadata(key,{type:'json',consistency:'strong'});
 if(!entry?.data)return{status:404,error:'Randevu bulunamadı'};if(isTrashed(entry.data))return{status:409,error:'Çöp kutusu kaydı yalnız sahibi tarafından geri alınabilir.'};
 if(typeof entry.etag!=='string'||!entry.etag)return{status:409,error:'Kayıt sürümü doğrulanamadı; yenileyin'};
 const record=structuredClone(entry.data),at=now();
 if(body.status!=null&&record.status!==body.status){const previous=record.status||'new';record.status=body.status;append(record,user,'status',previous+' → '+body.status,at)}
 if(body.internalNote!=null){record.internalNote=clean(body.internalNote,2000);append(record,user,'note','Klinik içi not güncellendi',at)}
 if(body.confirmedDate!=null)record.confirmedDate=clean(body.confirmedDate,20);if(body.confirmedTime!=null)record.confirmedTime=clean(body.confirmedTime,40);
 record.updatedAt=at;record.updatedBy=user.email||user.id;
 const saved=await store.setJSON(key,record,{onlyIfMatch:entry.etag,metadata:{createdAt:record.createdAt,status:record.status}});
 if(!saved?.modified)return{status:409,error:'Randevu bu sırada değişti. Listeyi yenileyip yeniden değerlendirin.'};
 return{status:200,appointment:record}
}
