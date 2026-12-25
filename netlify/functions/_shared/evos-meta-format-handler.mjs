import {readLargeApprovedAsset} from './publisher-large-media-core.mjs';
import {createHash} from 'node:crypto';
import {readApprovedAsset} from './publisher-approved-media-core.mjs';
import {META_FORMATS,buildMetaFormatPlan} from './publisher-meta-formats.mjs';
import {advanceMetaPlan} from './publisher-meta-format-job.mjs';
import {makeMetaFormatExecutor} from './publisher-meta-format-executor.mjs';
const SITE='https://xn--eliveterinerklinii-8ub94i.com';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const json=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
const actorOf=u=>String(u.id||u.email||'');
const ownerPrefix=a=>'owner/'+createHash('sha256').update(a).digest('hex')+'/';
const payloadHash=b=>createHash('sha256').update(JSON.stringify(b)).digest('hex');
const jobSummary=x=>({publicationId:x.publicationId,channel:x.payload.channel,format:x.payload.format,createdAt:x.createdAt,state:x.lastResult?.state||'prepared',resultId:x.lastResult?.id||null});
const keys=new Set(['publicationId','channel','format','caption','assets','confirmedByUser','sharingDisclosureAccepted','aiDisclosure']);
const versionOk=x=>/^v\d{2}\.\d+$/.test(x);
export function makeMetaTransport({version,pageToken,fetcher=fetch}){
 if(!versionOk(version)||!pageToken)throw Error('Provider configuration unavailable');
 const allowed=new Set(['media','media_publish','photos','feed','video_reels','video_stories','photo_stories','videos']);
 const checkPath=(p)=>{const a=p.split('/');if(a.length<1||a.length>2||!/^\d+(?:_\d+)?$/.test(a[0])||a.length===2&&!allowed.has(a[1]))throw Error('Invalid Meta path');return p};
 const unwrap=async r=>{const d=await r.json();if(!r.ok||d.error)throw Error('Provider result unverified');return d};
 return{
 graph:async(method,path,args)=>{const url=new URL('https://graph.facebook.com/'+version+'/'+checkPath(path));const data=new URLSearchParams(Object.entries(args||{}).map(([k,v])=>[k,String(v)]));
 if(method==='GET')url.search=data.toString();
 else if(method!=='POST')throw Error('Invalid Meta method');
 return unwrap(await fetcher(url,{method,redirect:'error',headers:{Authorization:'Bearer '+pageToken,Accept:'application/json',...(method==='POST'?{'Content-Type':'application/x-www-form-urlencoded'}:{})},...(method==='POST'?{body:data}:{}),signal:AbortSignal.timeout(15000)}))},
 upload:async(videoId,assetUrl)=>{if(!/^\d+$/.test(videoId)||new URL(assetUrl).origin!==SITE)throw Error('Invalid upload target');return unwrap(await fetcher('https://rupload.facebook.com/video-upload/'+version+'/'+videoId,{method:'POST',redirect:'error',headers:{Authorization:'OAuth '+pageToken,file_url:assetUrl},signal:AbortSignal.timeout(20000)}))}
 };
}
export function makeMetaFormatHandler({getUser,verifyRequestOrigin,loadMeta,getMediaStore,getLargeMediaStore,getJobStore,allowedEmails=[],enabled=false,version='v26.0',fetcher=fetch}){
 const account=async channel=>{const s=await loadMeta(),p=s?.selectedPage;const id=channel==='instagram'?p?.instagramBusinessAccountId:p?.id;
 if(!/^\d+$/.test(String(id||''))||!p?.pageAccessToken||!p?.id)throw Error('Hesap bağlı değil');
 return {id:String(id),token:p.pageAccessToken,stamp:createHash('sha256').update(JSON.stringify([channel,String(p.id),String(id)])).digest('hex')}}
 const verifiedAccount=async channel=>{const a=await account(channel);const transport=makeMetaTransport({version,pageToken:a.token,fetcher});const candidate=await transport.graph('GET',a.id,{fields:'id'});if(String(candidate.id||'')!==a.id)throw Error('Hesap kimliği doğrulanamadı');return a};
 return async req=>{
  const u=new URL(req.url);if(u.origin!==SITE)return json({error:'Official origin required'},423);
  if(!['GET','POST'].includes(req.method))return json({error:'Unsupported method'},405);
  let user;try{user=await getUser()}catch{return json({error:'Unauthorized'},401)}
  if(!user)return json({error:'Unauthorized'},401);
  if(!(Array.isArray(user.roles)&&user.roles.some(r=>['admin','editor','yayin'].includes(r)))&&!allowedEmails.includes(String(user.email||'').toLowerCase()))return json({error:'Forbidden'},403);
  const actor=actorOf(user);if(!actor)return json({error:'Invalid identity'},403);
  if(req.method==='GET'){const ready={};for(const ch of ['instagram','facebook']){try{await verifiedAccount(ch);ready[ch]=true}catch{ready[ch]=false}}let history=[],historyComplete=true;try{const store=getJobStore(),prefix=ownerPrefix(actor);let keys=[];for await(const page of store.list({prefix,paginate:true})){for(const item of page.blobs){if(keys.length>=200){historyComplete=false;break}keys.push(item.key)}if(!historyComplete)break}for(const key of keys){const x=await store.get(key,{type:'json',consistency:'strong'});if(x?.actor===actor)history.push(jobSummary(x))};history.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));history=history.slice(0,30)}catch{historyComplete=false}return json({enabled,ready,history,historyComplete,formats:Object.fromEntries(Object.entries(META_FORMATS).map(([ch,fs])=>[ch,Object.entries(fs).map(([key,v])=>({key,label:v.label,min:v.min,max:v.max,media:v.media}))]))})}
  if(!enabled)return json({error:'Formatlı yayın bağlantısı henüz kapalı'},423);
  try{await verifyRequestOrigin(req)}catch{return json({error:'Unverified origin'},403)}
  let b;try{const reader=req.body?.getReader(),parts=[];let n=0;if(!reader)throw Error();while(true){const x=await reader.read();if(x.done)break;n+=x.value.byteLength;if(n>32000){await reader.cancel();return json({error:'Payload too large'},413)}parts.push(Buffer.from(x.value))}b=JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{return json({error:'Invalid body'},400)}
  const store=getJobStore();if(b?.resume===true&&Object.keys(b).sort().join(',')==='publicationId,resume'&&uuid.test(b.publicationId)){const old=await store.get(ownerPrefix(actor)+b.publicationId,{type:'json',consistency:'strong'});if(!old||old.actor!==actor||old.payload?.confirmedByUser!==true)return json({error:'Onaylı yayın kaydı bulunamadı'},404);if(old.lastResult?.state==='published')return json(old.lastResult);if(old.lastResult?.state==='needs_review'||old.lastResult?.state==='failed')return json(old.lastResult);b=old.payload}
  if(!b||Array.isArray(b)||Object.keys(b).some(k=>!keys.has(k))||b.confirmedByUser!==true||!uuid.test(b.publicationId)||!['instagram','facebook'].includes(b.channel)||!Array.isArray(b.assets)||b.assets.length>10||typeof b.caption!=='string'||b.assets.some(x=>!x||Object.keys(x).sort().join(',')!=='id,secret'))return json({error:'Onaylı format ve medya gerekli'},400);
  let media,plan,acc;try{const store=getMediaStore();media=await Promise.all(b.assets.map(x=>String(x.id).endsWith('.mp4')&&getLargeMediaStore?readLargeApprovedAsset({store:getLargeMediaStore(),id:x.id,secret:x.secret,actor}):readApprovedAsset({store,id:x.id,secret:x.secret,actor})));plan=buildMetaFormatPlan({channel:b.channel,format:b.format,caption:b.caption,media,sharingDisclosureAccepted:b.sharingDisclosureAccepted,aiDisclosure:b.aiDisclosure},{allowedMediaOrigins:[SITE]});acc=await verifiedAccount(b.channel)}catch(e){return json({error:String(e.message||'Format doğrulanamadı').slice(0,180)},400)}
  try{
   const execute=makeMetaFormatExecutor({channel:b.channel,accountId:acc.id,...makeMetaTransport({version,pageToken:acc.token,fetcher})});
   const key=ownerPrefix(actor)+b.publicationId,hash=payloadHash(b),job={actor,publicationId:b.publicationId,hash,payload:b,createdAt:new Date().toISOString(),lastResult:null};
   const created=await store.setJSON(key,job,{onlyIfNew:true});if(created?.modified!==true){const old=await store.get(key,{type:'json',consistency:'strong'});if(!old||old.actor!==actor||old.hash!==hash)return json({error:'Yayın kaydı çakıştı'},409);if(['published','needs_review','failed'].includes(old.lastResult?.state))return json(old.lastResult)}
   const result=await advanceMetaPlan({store,publicationId:b.publicationId,accountStamp:acc.stamp,readAccountStamp:async()=>{try{return(await account(b.channel)).stamp}catch{return 'unavailable'}},plan,confirmedByUser:true,execute});
   const saved=await store.getWithMetadata(key,{type:'json',consistency:'strong'});if(saved?.data?.actor===actor&&saved.etag&&!['published','needs_review','failed'].includes(saved.data.lastResult?.state))await store.setJSON(key,{...saved.data,lastResult:result},{onlyIfMatch:saved.etag});
   return json(result);
  }catch{return json({state:'needs_review',reason:'unverified'},503)}
 }
}
