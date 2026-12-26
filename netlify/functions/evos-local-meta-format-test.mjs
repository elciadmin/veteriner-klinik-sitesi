import {getUser,verifyRequestOrigin} from '@netlify/identity';
import {getStore} from '@netlify/blobs';
import {loadOAuthSecret} from './_shared/publisher-oauth-store.mjs';
import {postgresPublisherJournal} from './_shared/publisher-postgres-journal.mjs';
import {safeMetaDiagnostic} from './_shared/meta-local-reel-transport.mjs';
import {makePinnedMetaArchiveProvider} from './_shared/meta-archive-test-provider.mjs';
import {makeArchiveMetaTestGrant} from './_shared/meta-archive-test-grant.mjs';
import {TEST_ASSET_MAX} from './_shared/meta-archive-test-formats.mjs';
import {CLINIC_META,makeExactMetaPolicy} from './_shared/meta-exact-test-policy.mjs'; const policy=makeExactMetaPolicy(); const SITE='https://xn--eliveterinerklinii-8ub94i.com',ENABLED=false;
const reply=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
const approvedOwner=u=>u&&((u.roles||[]).includes('admin')||String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).includes(String(u.email||'').trim().toLowerCase()));
function provider(){return makePinnedMetaArchiveProvider({loadMeta:()=>loadOAuthSecret('meta'),config:{version:process.env.META_GRAPH_VERSION||'v26.0',pageId:CLINIC_META.pageId,instagramId:CLINIC_META.instagramId,username:CLINIC_META.username,appId:process.env.META_APP_ID,appSecret:process.env.META_APP_SECRET}})}
async function bytes(req,limit){const r=req.body?.getReader();if(!r)throw Error('Missing body');let n=0,out=[];try{while(true){const p=await r.read();if(p.done)break;n+=p.value.byteLength;if(n>limit){await r.cancel();throw Error('Large body')}out.push(Buffer.from(p.value))}}finally{r.releaseLock()}return Buffer.concat(out,n)}
export default async req=>{let phase='request';try{const u=new URL(req.url),action=u.searchParams.get('action');if(u.origin!==SITE||!['readiness','authorize','upload','advance','status','cleanup-proof'].includes(action))return reply({error:'Unavailable'},403);
 let user;if(['readiness','authorize','cleanup-proof'].includes(action)){user=await getUser();if(!approvedOwner(user))return reply({error:'Owner session required'},401);if(action==='readiness'){if(req.method!=='GET')return reply({error:'Method'},405);try{const r=await provider().readiness(u.searchParams.get('platform'));return reply({ready:r.ready,account:r.account,username:r.username||null,enabled:ENABLED,testCount:policy.entries().length})}catch(e){const diagnostic=safeMetaDiagnostic(e);console.warn('EVOS_META_TEST_DIAGNOSTIC','readiness',diagnostic);return reply({ready:false,enabled:ENABLED,diagnostic})}}try{await verifyRequestOrigin(req)}catch{return reply({error:'Origin'},403)}}
 if(!policy.entries().length)return reply({error:'Exact local test catalogue empty'},423);if(req.method!=='POST')return reply({error:'Method'},405);
 phase=action;const service=makeArchiveMetaTestGrant({journal:await postgresPublisherJournal('production-v3'),relay:getStore({name:'elci-evos-approved-media-v1',consistency:'strong'}),provider:provider(),policy});
 if(action==='authorize'||action==='cleanup-proof'){const p=JSON.parse((await bytes(req,16000)).toString('utf8')),owner=String(user.id||user.email||'');if(!policy.check(p.id,action,action==='authorize'?p:null))return reply({error:'Exact test denied'},423);return reply(action==='authorize'?await service.authorize(p,owner):await service.cleanupProof(p.id,owner))}
 const id=u.searchParams.get('id'),cap=req.headers.get('x-elci-job-capability');if(!policy.check(id,action))return reply({error:'Exact test denied'},423);
 if(action==='upload'){const i=u.searchParams.get('index');if(!/^[0-9]+$/.test(i||''))return reply({error:'Invalid asset index'},400);return reply(await service.upload(id,cap,Number(i),await bytes(req,TEST_ASSET_MAX)))}
 return reply(await service[action](id,cap));
 }catch(e){const stage=safeMetaDiagnostic(e);console.warn('EVOS_META_TEST_DIAGNOSTIC',phase,stage);return reply({error:'Local format test denied/uncertain; no automatic re-send'},503)}};
export const config={path:'/.netlify/functions/evos-local-meta-format-test',rateLimit:{windowLimit:60,windowSize:60,aggregateBy:['ip','domain']}};
