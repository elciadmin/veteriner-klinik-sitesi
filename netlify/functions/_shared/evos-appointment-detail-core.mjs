import {isTrashed,ownerCanTrash} from './evos-appointment-trash-core.mjs';
const SITE='https://xn--eliveterinerklinii-8ub94i.com';
const OPEN=new Set(['new','callback','contacted','confirmed']);
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
const clean=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,max):'';
export function makeDetailHandler({getUser,getStore,allowedEmails=[]}){
 return async req=>{
  const u=new URL(req.url);
  if(u.origin!==SITE)return json({error:'Yalnız resmi site.'},423);
  if(req.method!=='GET')return json({error:'Salt okunur.'},405);
  const id=u.searchParams.get('id');if(!id||!(/^[0-9A-Za-z-]{10,140}$/.test(id))||[...u.searchParams.keys()].join(',')!=='id')return json({error:'Tek kayıt gerekli.'},400);
  try{const user=await getUser();if(!user)return json({error:'Giriş gerekli.'},401);
  if(!(Array.isArray(user.roles)&&user.roles.some(r=>['admin','randevu'].includes(r)))&&!allowedEmails.includes(String(user.email||'').toLowerCase()))return json({error:'Yetki gerekli.'},403);
  const store=getStore({name:'elci-appointments-v1',consistency:'strong'}),entry=await store.getWithMetadata('appointment/'+id,{type:'json',consistency:'strong'});
  if(!entry?.data||entry.data.id!==id||isTrashed(entry.data)||!OPEN.has(entry.data.status))return json({error:'Açık kayıt bulunamadı.'},404);
  const r=entry.data;return json({id,version:entry.etag,status:r.status,canTrash:ownerCanTrash(user,allowedEmails),ownerName:clean(r.ownerName,120),petName:clean(r.petName,100),phone:clean(r.phone,40),requestedDate:clean(r.requestedDate,20),requestedTime:clean(r.requestedTime,40),species:clean(r.species,80),service:clean(r.service,120),confirmedDate:clean(r.confirmedDate,20),confirmedTime:clean(r.confirmedTime,40)});
  }catch{return json({error:'Kaynak doğrulanamadı.'},503)}
 }
}
