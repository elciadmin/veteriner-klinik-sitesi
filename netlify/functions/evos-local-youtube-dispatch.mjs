import {getUser,verifyRequestOrigin} from '@netlify/identity';
import {loadOAuthSecret} from './_shared/publisher-oauth-store.mjs';
import {postgresPublisherJournal} from './_shared/publisher-postgres-journal.mjs';
import {scheduledAccountStamp} from './publisher.mjs';
import {makeYouTubeTransport,CHUNK} from './_shared/youtube-resumable-local.mjs';
import {makeGrantService} from './_shared/local-dispatch-grant-core.mjs';
import {createHash,timingSafeEqual} from 'node:crypto';
import {makePrivateTestPolicy} from './_shared/youtube-local-test-policy.mjs';
import {localPrivateTestAllowlist} from './_shared/youtube-local-test-allowlist.mjs';

const ORIGIN='https://xn--eliveterinerklinii-8ub94i.com';
const CHANNEL='UCj2kiAEEF2LyKko9P78RGPQ';
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
const allowedOwner=u=>u&&((u.roles||[]).includes('admin')||String(process.env.ADMIN_EMAILS||'').split(',').map(v=>v.trim().toLowerCase()).filter(Boolean).includes(String(u.email||'').trim().toLowerCase()));
async function bounded(request,max){
 const len=request.headers.get('content-length');
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>max))throw Error('Payload limit');
 if(!request.body)throw Error('Payload required');
 const reader=request.body.getReader();let n=0,parts=[];
 try{while(true){const r=await reader.read();if(r.done)break;n+=r.value.byteLength;if(n>max){await reader.cancel();throw Error('Payload limit')}parts.push(Buffer.from(r.value))}}finally{reader.releaseLock()}
 return Buffer.concat(parts,n);
}
function createProvider(){
 let tokenPromise;
 const token=()=>tokenPromise??= (async()=>{
   const g=await loadOAuthSecret('google');
   if(!g?.refreshToken)throw Error('Google connection missing');
   const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',redirect:'error',cache:'no-store',body:new URLSearchParams({client_id:process.env.GOOGLE_OAUTH_CLIENT_ID||'',client_secret:process.env.GOOGLE_OAUTH_CLIENT_SECRET||'',refresh_token:g.refreshToken,grant_type:'refresh_token'})});
   const d=await r.json().catch(()=>({}));if(!r.ok||typeof d.access_token!=='string')throw Error('Google connection invalid');return d.access_token
 })();
 let stampPromise;
 const accountStamp=()=>stampPromise??=(async()=>{
   const t=await token();const r=await fetch('https://www.googleapis.com/youtube/v3/channels?part=id&mine=true',{headers:{Authorization:'Bearer '+t},redirect:'error',cache:'no-store'});
   const d=await r.json().catch(()=>({}));if(!r.ok||!Array.isArray(d.items)||d.items.length!==1||d.items[0]?.id!==CHANNEL)throw Error('Exact clinic channel not verified');
   return createHash('sha256').update(await scheduledAccountStamp(['youtube'])).update(CHANNEL).digest('hex');
 })();
 return {token,accountStamp};
}
export default async function handler(request){
 try{
   const url=new URL(request.url);const action=url.searchParams.get('action');
   if(url.origin!==ORIGIN)return json({error:'Unavailable'},403);
   if(!['readiness','authorize','cancel','begin','status','part','probe'].includes(action))return json({error:'Unknown action'},404);
   const enabled=false; // normal publication remains disabled, including during the one-shot private test
   const tests=makePrivateTestPolicy(localPrivateTestAllowlist);
   const browserAction=['readiness','authorize','cancel'].includes(action);
   if(browserAction){
     const user=await getUser();if(!allowedOwner(user))return json({error:'Owner session required'},401);
     if(action!=='readiness'){if(request.method!=='POST')return json({error:'Method'},405);try{verifyRequestOrigin(request)}catch{return json({error:'Origin'},403)}}
     if(action==='readiness'){
       if(request.method!=='GET')return json({error:'Method'},405);
       try{await createProvider().accountStamp();return json({ready:true,channel:CHANNEL,enabled,privateTestOnly:tests.active()})}catch{return json({ready:false,enabled,privateTestOnly:false})}
     }
   }
   if(request.method!=='POST')return json({error:'Method'},405);
   if(!enabled&&!tests.active())return json({error:'Local dispatch is not enabled',enabled:false},423);
   // For an active private technical test, deny every unmatched job before calling any provider.
   let body=null;
   const id=url.searchParams.get('id'),cap=request.headers.get('x-elci-job-capability');
   if(action==='authorize'||action==='cancel'){body=JSON.parse((await bounded(request,32768)).toString('utf8'));}
   if(!enabled){
     if(action==='authorize'){if(!tests.allowed(body))return json({error:'Private test manifest rejected',enabled:false},423);}
     else if(!tests.allowedId(action==='cancel'?body?.id:id))return json({error:'Private test job rejected',enabled:false},423);
   }
   const store=await postgresPublisherJournal('production-v3');
   if(!enabled&&action!=='authorize'){
     const approvedId=action==='cancel'?body.id:id;
     const saved=await store.get('local-job/'+approvedId,{type:'json',consistency:'strong'});
     if(!tests.allowed(saved))return json({error:'Private test approval rejected',enabled:false},423);
   }
   if(action==='probe'){
     const saved=await store.get('local-job/'+id,{type:'json',consistency:'strong'});
     if(!tests.allowed(saved))return json({ok:false,stage:'manifest'},423);
     if(typeof cap!=='string'||! /^[a-f0-9]{64}$/.test(cap)||!(/^[a-f0-9]{64}$/.test(String(saved.capHash||''))&&timingSafeEqual(Buffer.from(createHash('sha256').update(cap).digest('hex')),Buffer.from(saved.capHash))))return json({ok:false,stage:'capability'},403);
     let currentStamp;try{currentStamp=await createProvider().accountStamp()}catch{return json({ok:false,stage:'provider-identity'},503)}
     if(currentStamp!==saved.accountStamp)return json({ok:false,stage:'account-changed'},409);
     const decision=await store.get('local-decision/'+id,{type:'json',consistency:'strong'});
     const session=await store.get('local-session/'+id,{type:'json',consistency:'strong'});
     const receipt=await store.get('local-receipt/'+id,{type:'json',consistency:'strong'});
     return json({ok:true,stage:'verified',decision:decision?.purpose||null,sessionPresent:!!session,receiptPresent:!!receipt});
   }
   const provider=createProvider();
   const service=makeGrantService({store,accountStamp:provider.accountStamp,transport:makeYouTubeTransport({getToken:provider.token})});
   if(action==='authorize'||action==='cancel'){
     const user=await getUser();if(!allowedOwner(user))return json({error:'Owner session required'},401);
     const owner=String(user.id||user.email||'');
     const value=action==='authorize'?await service.authorize(body,owner):{cancelled:await service.cancel(body.id,owner)};
     return json(value);
   }
   if(action==='begin')return json(await service.begin(id,cap));
   if(action==='status')return json(await service.status(id,cap));
   const index=Number(url.searchParams.get('index'));
   if(!/^\d+$/.test(url.searchParams.get('index')||''))return json({error:'Invalid part'},400);
   const bytes=await bounded(request,CHUNK);
   return json(await service.part(id,cap,index,bytes));
 }catch{return json({error:'Local dispatch request failed'},503)}
}
export const config={path:'/.netlify/functions/evos-local-youtube-dispatch',rateLimit:{windowLimit:120,windowSize:60,aggregateBy:['ip','domain']}};
