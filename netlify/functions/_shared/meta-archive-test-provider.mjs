import {createHash} from 'node:crypto';
import {makeMetaReelTransport} from './meta-local-reel-transport.mjs';
import {makeMetaFormatExecutor} from './publisher-meta-format-executor.mjs';
import {META_ARCHIVE_TEST_FORMATS} from './meta-archive-test-formats.mjs';
const SITE='https://xn--eliveterinerklinii-8ub94i.com',sha=x=>createHash('sha256').update(x).digest('hex');
const id=x=>typeof x==='string'&&/^[0-9_]{5,90}$/.test(x);
const assert=(x,m='Meta account/receipt not verified')=>{if(!x)throw Error(m)};
function safePermalink(value,channel){try{const u=new URL(value),hosts=channel==='instagram'?['instagram.com','www.instagram.com']:['facebook.com','www.facebook.com'];return u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.username&&!u.password?u.href:null}catch{return null}}
export function makePinnedMetaArchiveProvider({loadMeta,config,fetchImpl=fetch,clock=Date.now}){
 const ver=config.version||'v26.0',strict=makeMetaReelTransport({loadMeta,config,fetchImpl,clock});
 const readiness=async platform=>{const f=META_ARCHIVE_TEST_FORMATS[platform];assert(f);const r=await strict.readiness(f.channel==='instagram'?'instagram-reel':'facebook-reel');assert(f.channel!=='instagram'||!config.username||r.username===config.username,'Instagram username mismatch');return r};
 async function session(j){const f=META_ARCHIVE_TEST_FORMATS[j.spec.platform],r=await readiness(j.spec.platform),meta=await loadMeta(),p=meta?.selectedPage;
 const stamp=sha(JSON.stringify([ver,config.pageId,config.instagramId,sha(p.pageAccessToken),sha(meta.userToken)]));assert(r.account===j.account&&r.stamp===j.stamp&&stamp===j.stamp&&p.id===config.pageId&&p.instagramBusinessAccountId===config.instagramId);
 const allowed=new Set(['media','media_publish','photos','feed','video_reels','video_stories','photo_stories','videos','stories','children']);
 async function graph(method,path,params={},useUser=false){const parts=path.split('/');assert(parts.length<=2&&id(parts[0])&&(parts.length===1||allowed.has(parts[1]))&&['GET','POST'].includes(method));
 if(method==='POST'){assert(!useUser&&parts[0]===j.account&&parts.length===2&&!['stories','children'].includes(parts[1]));if(f.channel==='instagram'&&j.spec.aiDisclosure===true&&parts[1]==='media'&&params.is_carousel_item!==true)params={...params,is_ai_generated:true}}
 const u=new URL('https://graph.facebook.com/'+ver+'/'+path),form=new URLSearchParams(Object.entries(params).map(([k,v])=>[k,String(v)]));if(method==='GET')u.search=form;
 const r=await fetchImpl(u.href,{method,headers:{Authorization:'Bearer '+(useUser?meta.userToken:p.pageAccessToken),Accept:'application/json',...(method==='POST'?{'Content-Type':'application/x-www-form-urlencoded'}:{})},...(method==='POST'?{body:form}:{}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});const d=await r.json().catch(()=>null);assert(r.ok&&d&&!d.error);return d}
 async function upload(videoId,url){assert(/^[0-9]+$/.test(videoId));const u=new URL(url);assert(u.origin===SITE&&u.pathname==='/.netlify/functions/evos-approved-media'&&!u.username&&!u.password&&[...u.searchParams.keys()].sort().join(',')==='id,t');const r=await fetchImpl('https://rupload.facebook.com/video-upload/'+ver+'/'+videoId,{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{Authorization:'OAuth '+p.pageAccessToken,file_url:u.href}});const d=await r.json().catch(()=>null);assert(r.ok&&d?.success===true);return d}
 return{f,graph,upload}
 }
 return {readiness,
 async executor(j){const s=await session(j);return makeMetaFormatExecutor({channel:s.f.channel,accountId:j.account,graph:s.graph,upload:s.upload})},
 async verify(j,remoteId){assert(id(remoteId));const s=await session(j),f=s.f,base={id:remoteId,account:j.account,cleanup:'manual-exact-test-only'},story=f.format==='story';
  try{
   if(f.channel==='instagram'){
    const rows=(await s.graph('GET',j.account+'/'+(story?'stories':'media'),{fields:story?'id,media_type,media_product_type,timestamp':'id,caption,media_type,media_product_type,timestamp,permalink',limit:'100'},true)).data;
    const rec=rows?.find(x=>x.id===remoteId);if(!rec)return null;
    const kind=j.spec.assets[0].mime==='video/mp4'?'VIDEO':'IMAGE',expectedType=f.format==='carousel'?'CAROUSEL_ALBUM':kind,product=story?'STORY':f.format==='reel'?'REELS':'FEED';
    if(rec.media_type!==expectedType||rec.media_product_type!==product||(!story&&rec.caption!==j.spec.caption))return null;
    const at=Date.parse(rec.timestamp||'');if(!Number.isFinite(at)||at<j.spec.scheduled-60000||at>j.spec.scheduled+30*60000)return null;
    if(f.format==='carousel'){const children=(await s.graph('GET',remoteId+'/children',{fields:'id,media_type'},true)).data;if(!Array.isArray(children)||children.length!==j.spec.assets.length||children.some((x,i)=>x.media_type!==(j.spec.assets[i].mime==='video/mp4'?'VIDEO':'IMAGE')))return null}
    return {...base,permalink:story?null:safePermalink(rec.permalink,'instagram'),visualMarkerVerified:!story,manualVisualCheckRequired:story||f.format==='carousel'};
   }
   if(story)return null; // FB story visibility must be confirmed in UI; receipt alone is not proof.
   if(f.format==='reel'||f.long){
    const v=await s.graph('GET',remoteId,{fields:'id,from,description,status,permalink_url'});if(v.id!==remoteId||v.from?.id!==j.account||v.description!==j.spec.caption||v.status?.publishing_phase?.publish_status!=='published')return null;
    if(f.format==='reel'){const rows=(await s.graph('GET',j.account+'/video_reels',{fields:'id,description',limit:'100'})).data;if(!rows?.some(x=>x.id===remoteId&&x.description===j.spec.caption))return null}
    return {...base,permalink:safePermalink(v.permalink_url,'facebook'),manualVisualCheckRequired:f.long===true};
   }
   const p=await s.graph('GET',remoteId,{fields:'id,from,message,is_published,permalink_url'});if(p.id!==remoteId||p.from?.id!==j.account||p.message!==j.spec.caption||p.is_published!==true)return null;return {...base,permalink:safePermalink(p.permalink_url,'facebook'),manualVisualCheckRequired:f.format==='multiphoto'};
  }catch{return null}
 }
 };
}
