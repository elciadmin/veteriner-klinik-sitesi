import {createHash} from 'node:crypto';
const id=x=>typeof x==='string'&&/^[0-9]{5,30}$/.test(x);
const sha=x=>createHash('sha256').update(x).digest('hex');
const must=(x,m='Meta request rejected')=>{if(!x)throw Error(m)};
const kinds=new Set(['facebook-reel','instagram-reel']);
const needed={
 'facebook-reel':['pages_show_list','pages_read_engagement','pages_manage_posts'],
 'instagram-reel':['pages_show_list','pages_read_engagement','instagram_basic','instagram_content_publish']
};
// Fixed diagnostic enums only: never expose provider payload, token, IDs or arbitrary error text.
const diagnosticCodes=new Set(['META_RATE_LIMIT','META_TOKEN_REJECTED','META_PERMISSION_DENIED','META_UPSTREAM_5XX','META_RESPONSE_REJECTED']);
const diagnosticMessages=new Map([
 ['Pinned clinic Meta configuration missing','CONFIG_MISSING'],
 ['Selected Meta account changed','ACCOUNT_CHANGED'],
 ['Pinned Meta account changed','ACCOUNT_CHANGED'],
 ['Meta scopes/token unavailable','SCOPE_OR_TOKEN'],
 ['Page/Instagram identity mismatch','ACCOUNT_IDENTITY_MISMATCH'],
 ['Page CREATE_CONTENT task unavailable','PAGE_TASK_MISSING'],
 ['Instagram username mismatch','USERNAME_MISMATCH'],
 ['Approved asset hash/order mismatch','ASSET_MISMATCH'],
 ['Asset upload ambiguous; no repeat','ASSET_AMBIGUOUS'],
 ['Relay asset not confirmed','ASSET_RELAY_UNCONFIRMED'],
 ['Approved ordered asset missing','ASSET_MISSING'],
 ['Relay file changed','ASSET_CHANGED'],
 ['Outside test window','WINDOW_EXPIRED'],
 ['Exact test catalogue denied','EXACT_TEST_DENIED']
]);
export function safeMetaDiagnostic(error){
 if(diagnosticCodes.has(error?.metaDiagnostic))return error.metaDiagnostic;
 if(error?.name==='TimeoutError'||error?.name==='AbortError')return 'META_TIMEOUT';
 return diagnosticMessages.get(error?.message)||'UNCLASSIFIED';
}
export function makeMetaReelTransport({loadMeta,config,fetchImpl=fetch,clock=Date.now}){
 const ver=config.version||'v26.0';must(/^v[0-9]{1,2}\.0$/.test(ver)&&id(config.pageId)&&id(config.instagramId)&&id(config.appId)&&typeof config.appSecret==='string'&&config.appSecret.length>=12,'Pinned clinic Meta configuration missing');
 const graph='https://graph.facebook.com/'+ver+'/';
 async function query(path,token,{method='GET',params={}}={}){
  const u=new URL(graph+path);const headers={Authorization:'Bearer '+token,Accept:'application/json'};let body;
  if(method==='GET')for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);
  else {body=new URLSearchParams(params)}
  const r=await fetchImpl(u.href,{method,headers,body,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
  const data=await r.json().catch(()=>null);if(!r.ok||!data||data.error){const code=Number(data?.error?.code);const safe=[4,17,32,613].includes(code)||r.status===429?'META_RATE_LIMIT':code===190?'META_TOKEN_REJECTED':code===10||code===200?'META_PERMISSION_DENIED':r.status>=500?'META_UPSTREAM_5XX':'META_RESPONSE_REJECTED';const error=Error('Meta API denied or result unavailable');error.metaDiagnostic=safe;throw error}return data;
 }
 async function credentials(kind){
  must(kinds.has(kind));const m=await loadMeta(),p=m?.selectedPage;must(p?.id===config.pageId&&p?.instagramBusinessAccountId===config.instagramId&&typeof p.pageAccessToken==='string'&&p.pageAccessToken.length>=10&&typeof m.userToken==='string'&&m.userToken.length>=10,'Selected Meta account changed');
  const token=p.pageAccessToken,access=await query('debug_token',config.appId+'|'+config.appSecret,{params:{input_token:token}}),d=access.data,now=Math.floor(clock()/1000);
  must(d?.is_valid===true&&String(d.app_id)===config.appId&&Array.isArray(d.scopes)&&needed[kind].every(s=>d.scopes.includes(s))&&(!d.expires_at||d.expires_at>now)&&(!d.data_access_expires_at||d.data_access_expires_at>now),'Meta scopes/token unavailable');
  const page=await query('me',token,{params:{fields:'id,name,instagram_business_account{id,username}'}});
  must(page.id===config.pageId&&page.instagram_business_account?.id===config.instagramId,'Page/Instagram identity mismatch');
  const accounts=await query('me/accounts',m.userToken,{params:{fields:'id,tasks,instagram_business_account{id,username}',limit:'100'}});
  const selected=accounts.data?.find(p=>p.id===config.pageId);must(selected?.tasks?.some(t=>['CREATE_CONTENT','MANAGE','PROFILE_PLUS_CREATE_CONTENT','PROFILE_PLUS_FULL_CONTROL'].includes(t))&&selected.instagram_business_account?.id===config.instagramId,'Page CREATE_CONTENT task unavailable');
  return {token,pageId:page.id,instagramId:config.instagramId,username:page.instagram_business_account.username||'',stamp:sha(JSON.stringify([ver,config.pageId,config.instagramId,sha(token),sha(m.userToken)]))};
 }
 async function upload(kind,c,remoteId,bytes){must(id(remoteId)&&bytes instanceof Uint8Array&&bytes.length>11);const path=kind==='facebook-reel'?'video-upload':'ig-api-upload';
  const r=await fetchImpl('https://rupload.facebook.com/'+path+'/'+ver+'/'+remoteId,{method:'POST',headers:{Authorization:'OAuth '+c.token,'Content-Type':'application/octet-stream',offset:'0',file_size:String(bytes.length)},body:bytes,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000)});
  const d=await r.json().catch(()=>null);must(r.ok&&d?.success===true,'Meta upload not confirmed');return true;
 }
 return {
  async readiness(kind){const c=await credentials(kind);return {ready:true,account:kind==='facebook-reel'?c.pageId:c.instagramId,username:kind==='instagram-reel'?c.username:null,stamp:c.stamp}},
  async start(job){const c=await credentials(job.platform);must(c.stamp===job.accountStamp);
   const result=job.platform==='facebook-reel'?await query(c.pageId+'/video_reels',c.token,{method:'POST',params:{upload_phase:'start'}}):await query(c.instagramId+'/media',c.token,{method:'POST',params:{media_type:'REELS',upload_type:'resumable',caption:job.caption}});
   const remoteId=job.platform==='facebook-reel'?result.video_id:result.id;must(id(remoteId),'Provider session ID invalid');return remoteId;
  },
  async upload(job,remoteId,bytes){const c=await credentials(job.platform);must(c.stamp===job.accountStamp);return upload(job.platform,c,remoteId,bytes)},
  async status(job,remoteId){const c=await credentials(job.platform);must(c.stamp===job.accountStamp&&id(remoteId));
   if(job.platform==='instagram-reel'){const s=(await query(remoteId,c.token,{params:{fields:'status_code'}})).status_code;return s==='FINISHED'?'ready':s==='PUBLISHED'?'published':s==='IN_PROGRESS'?'processing':'review'}
   const s=(await query(remoteId,c.token,{params:{fields:'status'}})).status;
   if(s?.publishing_phase?.publish_status==='published')return 'published';
   if(s?.video_status==='ready')return 'ready';
   if(['processing','uploading','upload_complete'].includes(s?.video_status))return 'processing';
   return 'review';
  },
  async publish(job,remoteId){const c=await credentials(job.platform);must(c.stamp===job.accountStamp&&id(remoteId));
   if(job.platform==='facebook-reel'){const out=await query(c.pageId+'/video_reels',c.token,{method:'POST',params:{upload_phase:'finish',video_id:remoteId,video_state:'PUBLISHED',description:job.caption,title:job.title}});must(out.success===true,'Facebook finish unconfirmed');return remoteId}
   const out=await query(c.instagramId+'/media_publish',c.token,{method:'POST',params:{creation_id:remoteId}});must(id(out.id),'Instagram publish receipt missing');return out.id;
  },
  async verify(job,publishedId){const c=await credentials(job.platform);must(c.stamp===job.accountStamp&&id(publishedId));
   const isFB=job.platform==='facebook-reel',account=isFB?c.pageId:c.instagramId;
   const rows=(await query(account+(isFB?'/video_reels':'/media'),c.token,{params:{fields:isFB?'id,description,updated_time':'id,caption,permalink,media_product_type,timestamp',limit:'100'}})).data;
   if(!Array.isArray(rows))return null;const r=rows.find(x=>x.id===publishedId);
   if(!r||(isFB?r.description:r.caption)!==job.caption)return null;
   if(isFB){if(await this.status(job,publishedId)!=='published')return null;return {id:publishedId,account,permalink:'https://www.facebook.com/reel/'+publishedId,cleanup:'manual-reel-owner-check'}}
   if(r.media_product_type!=='REELS')return null;let u;try{u=new URL(r.permalink)}catch{return null}
   if(u.protocol!=='https:'||!['www.instagram.com','instagram.com'].includes(u.hostname)||u.username||u.password||!/^\/(reel|p)\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))return null;
   return {id:publishedId,account,permalink:u.origin+u.pathname,cleanup:'manual-instagram'};
  }
 };
}
