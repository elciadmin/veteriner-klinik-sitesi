import {createHash,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import {inspectMedia,readApprovedAsset} from './publisher-approved-media-core.mjs';
import {buildMetaFormatPlan} from './publisher-meta-formats.mjs';
import {advanceMetaPlan} from './publisher-meta-format-job.mjs';
import {validateManifest,META_ARCHIVE_TEST_FORMATS,isTestId,isHash,TEST_ASSET_MAX} from './meta-archive-test-formats.mjs';
const SITE='https://xn--eliveterinerklinii-8ub94i.com',sha=x=>createHash('sha256').update(x).digest('hex');
const equal=(a,b)=>isHash(a)&&isHash(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const must=(x,m='Meta archive test rejected')=>{if(!x)throw Error(m)};
const get=(s,k)=>s.get(k,{type:'json',consistency:'strong'});
const put=async(s,k,x)=>(await s.setJSON(k,x,{onlyIfNew:true}))?.modified===true;
export function makeArchiveMetaTestGrant({journal,relay,provider,policy=null,clock=Date.now}){
 const key=(j,p)=>'meta-archive-test/'+j+'/'+p,read=(j,p)=>get(journal,key(j,p)),insert=(j,p,v)=>put(journal,key(j,p),v);
 async function authenticate(id,cap,due=true){must(isTestId(id)&&isHash(cap));const j=await read(id,'approval');must(j?.spec?.testOnly===true&&equal(j.capHash,sha(cap)));must(!policy||policy.check(id,due?"advance":"status",j.spec),"Exact test catalogue denied");if(due){must(clock()>=j.spec.scheduled&&clock()<j.spec.scheduled+30*60000,'Outside test window');const r=await provider.readiness(j.spec.platform);must(r.ready&&r.account===j.account&&equal(r.stamp,j.stamp),'Pinned Meta account changed');}return j}
 async function verify(j,publishedId){const old=await read(j.spec.id,'verified');if(old?.id===publishedId&&old.account===j.account)return {state:'complete',...old};const v=await provider.verify({spec:j.spec,account:j.account,stamp:j.stamp},publishedId);if(!v||v.id!==publishedId||v.account!==j.account)return {state:'published-unverified',id:publishedId,manualCheckRequired:true};await insert(j.spec.id,'verified',{...v,verifiedAt:clock()});const saved=await read(j.spec.id,'verified');must(saved?.id===publishedId&&saved.account===j.account);return {state:'complete',...saved}}
 return{
  async authorize(spec,owner){validateManifest(spec,clock());must(!policy||policy.check(spec.id,"authorize",spec),"Exact test catalogue denied");must(typeof owner==='string'&&owner.length>0);const ready=await provider.readiness(spec.platform);must(ready.ready&&isHash(ready.stamp)&&typeof ready.account==='string');const cap=randomBytes(32).toString('hex');must(await insert(spec.id,'approval',{spec,owner,account:ready.account,stamp:ready.stamp,capHash:sha(cap)}),'Duplicate job');return{id:spec.id,cap}},
  async upload(id,cap,index,bytes){const j=await authenticate(id,cap);const expected=j.spec.assets[index];must(Number.isInteger(index)&&index>=0&&expected&&bytes instanceof Uint8Array&&bytes.length===expected.bytes&&equal(sha(bytes),expected.sha256),'Approved asset hash/order mismatch');
   const m=inspectMedia(bytes,expected.mime,{maxBytes:TEST_ASSET_MAX});const f=META_ARCHIVE_TEST_FORMATS[j.spec.platform];if(f.long)must(m.kind==='video'&&m.durationSeconds>90,'Long video test must exceed Reel duration');
   const previous=await read(id,'asset/'+index);if(previous){const record=await relay.getWithMetadata('asset/'+previous.id,{type:'arrayBuffer',consistency:'strong'});must(record?.data&&equal(sha(Buffer.from(record.data)),expected.sha256)&&record.metadata?.owner===j.owner,'Existing relay asset changed');return {state:'asset-ready',index}}
   must(await insert(id,'asset-claim/'+index,{hash:expected.sha256,at:clock()}),'Asset upload ambiguous; no repeat');
   const relayId=randomUUID(),secret=randomBytes(32).toString('base64url'),expiresAt=j.spec.scheduled+30*60000;
   const saved=await relay.set('asset/'+relayId,bytes,{onlyIfNew:true,metadata:{owner:j.owner,mime:expected.mime,tokenHash:sha(secret),expiresAt}});
   must(saved?.modified===true&&await insert(id,'asset/'+index,{id:relayId,secret,expiresAt,hash:expected.sha256}),'Relay asset not confirmed');
   return {state:'asset-ready',index};
  },
  async advance(id,cap){const j=await authenticate(id,cap),receipt=await read(id,'receipt');if(receipt)return verify(j,receipt.id);
   const media=[];for(let i=0;i<j.spec.assets.length;i++){const a=await read(id,'asset/'+i),expected=j.spec.assets[i];must(a?.hash===expected.sha256&&a.expiresAt>clock(),'Approved ordered asset missing');const blob=await relay.getWithMetadata('asset/'+a.id,{type:'arrayBuffer',consistency:'strong'});must(blob?.data&&equal(sha(Buffer.from(blob.data)),expected.sha256),'Relay file changed');media.push(await readApprovedAsset({store:relay,id:a.id,secret:a.secret,actor:j.owner,now:clock()}))}
   const f=META_ARCHIVE_TEST_FORMATS[j.spec.platform],plan=buildMetaFormatPlan({channel:f.channel,format:f.format,caption:j.spec.caption,media,sharingDisclosureAccepted:j.spec.visiblePublicApproved,aiDisclosure:j.spec.aiDisclosure},{allowedMediaOrigins:[SITE]});
   const execution=await provider.executor({spec:j.spec,account:j.account,stamp:j.stamp});must(typeof execution==='function');
   const r=await advanceMetaPlan({store:journal,publicationId:id,accountStamp:j.stamp,readAccountStamp:async()=>{const next=await provider.readiness(j.spec.platform);return next.account===j.account?next.stamp:'wrong-account'},plan,confirmedByUser:true,execute:execution});
   if(r.state!=='published')return r;
   await insert(id,'receipt',{id:r.id,at:clock()});const saved=await read(id,'receipt');must(saved?.id===r.id,'Receipt conflict');return verify(j,r.id);
  },
  async status(id,cap){const j=await authenticate(id,cap,false),r=await read(id,'receipt');if(r)return verify(j,r.id);let confirmedAssets=0,claimedAssets=0;for(let i=0;i<j.spec.assets.length;i++){if(await read(id,'asset/'+i))confirmedAssets++;if(await read(id,'asset-claim/'+i))claimedAssets++}const dispatchStarted=Boolean(await get(journal,'meta-format-v1/'+id+'/manifest'));const expiry=policy?.entries?.().find(e=>e.id===id)?.expires??j.spec.scheduled+30*60000;return {state:'not-yet-verified',stage:dispatchStarted?'dispatch-journal':confirmedAssets===j.spec.assets.length?'assets-ready':claimedAssets>confirmedAssets?'asset-claim':'awaiting-assets',confirmedAssets,claimedAssets,expectedAssets:j.spec.assets.length,dispatchStarted,reviewRequired:clock()>=expiry}},
  async cleanupProof(id,owner){must(isTestId(id));const j=await read(id,'approval'),r=await read(id,'verified');must(j?.owner===owner&&j.spec.testOnly===true&&r?.account===j.account&&(!policy||policy.check(id,"cleanup-proof",j.spec)));const proof=await provider.verify({spec:j.spec,account:j.account,stamp:j.stamp},r.id);must(proof?.id===r.id&&proof.account===j.account);return {...proof,marker:j.spec.visualMarker,automaticDelete:false}}
 }
}
