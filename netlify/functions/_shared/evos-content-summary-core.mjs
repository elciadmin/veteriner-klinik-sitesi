const ORIGIN='https://xn--eliveterinerklinii-8ub94i.com';
const CMS='https://elci-content-api.elcivetklinik.workers.dev';
const types=new Set(['blog','announcements','faq']);
const clean=(v,max=180)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max);
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
export function summarizeContent(payload,type){
 if(!types.has(type)||!Array.isArray(payload?.items)||payload.items.length>500||payload.next||payload.nextPage||payload.hasMore===true)throw Error('Incomplete source');
 return payload.items.map(x=>{
  if(!x||typeof x!=='object'||!x.data||typeof x.data!=='object')throw Error('Invalid source');
  const d=x.data;
  return {title:clean(d.title||d.question||d.message||x.slug)||'Başlık yok',date:clean(x.publish_at||d.date||d.publishAt,40),status:x.trashed===true?'trash':x.archived===true?'archive':x.published===true?'published':clean(x.status,30)==='scheduled'?'scheduled':'draft'};
 });
}
export function makeContentSummaryHandler({getUser,fetcher=fetch,getToken,allowedEmails=[]}){
 return async request=>{
  const u=new URL(request.url);
  if(u.origin!==ORIGIN)return json({error:'Official origin required'},423);
  if(request.method!=='GET')return json({error:'Read only'},405);
  const type=u.searchParams.get('type');
  if(!types.has(type)||[...u.searchParams.keys()].length!==1)return json({error:'Unknown collection'},400);
  let user;try{user=await getUser()}catch{return json({error:'Unauthorized'},401)}
  if(!user)return json({error:'Unauthorized'},401);
  const roles=[...(Array.isArray(user.roles)?user.roles:[]),...(Array.isArray(user.app_metadata?.roles)?user.app_metadata.roles:[])];
  if(!roles.some(r=>['admin','editor'].includes(String(r).toLowerCase()))&&!allowedEmails.includes(String(user.email||'').toLowerCase()))return json({error:'Forbidden'},403);
  const token=getToken();if(!token)return json({error:'Source unavailable'},503);
  try{
   const response=await fetcher(CMS+'/admin/content?type='+type,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error('Unavailable');
   const payload=await response.json();
   return json({type,source:'runtime-cms',complete:true,items:summarizeContent(payload,type),externalSent:false});
  }catch{return json({error:'Source unavailable'},503)}
 }
}
