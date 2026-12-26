import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {META_FORMATS,buildMetaFormatPlan} from '../netlify/functions/_shared/publisher-meta-formats.mjs';
import {advanceMetaPlan} from '../netlify/functions/_shared/publisher-meta-format-job.mjs';
import {makeMetaFormatExecutor} from '../netlify/functions/_shared/publisher-meta-format-executor.mjs';
const policy={allowedMediaOrigins:['https://media.example.test']};
const img=(n=1,vertical=false)=>({kind:'image',url:'https://media.example.test/'+n+'.jpg',mime:'image/jpeg',bytes:200000,width:1080,height:vertical?1920:1350});
const vid=(duration=20)=>({kind:'video',url:'https://media.example.test/video.mp4',mime:'video/mp4',videoCodec:'h264',audioCodec:'aac',fps:30,bytes:5000000,width:1080,height:1920,durationSeconds:duration});
const plan=(channel,format,media,caption='')=>buildMetaFormatPlan({channel,format,media,caption,sharingDisclosureAccepted:true},policy);
class Store{
 constructor(){this.data=new Map()}
 async get(key){return this.data.get(key)??null}
 async setJSON(key,value,{onlyIfNew}){assert.equal(onlyIfNew,true);if(this.data.has(key))return{modified:false};this.data.set(key,structuredClone(value));return{modified:true}}
}
test('Meta formats keep story, reel and ordered multiphoto distinct',()=>{
 assert.equal(Object.keys(META_FORMATS.instagram).length,4);assert.equal(Object.keys(META_FORMATS.facebook).length,4);
 const ig=plan('instagram','carousel',[img(1),img(2)],'Eğitim');
 assert.deepEqual(ig.steps.map(s=>s.op),['ig.container','status','ig.container','status','ig.carousel','status','ig.publish']);
 assert.deepEqual(ig.steps[4].args.children,['child-0','child-1']);
 assert.equal(plan('instagram','story',[img(1,true)]).steps[0].args.type,'STORIES');
 assert.equal(plan('instagram','reel',[vid()],'Reels').steps[0].args.type,'REELS');
 assert.equal(plan('facebook','story',[img(1,true)]).steps.at(-1).op,'fb.story.photo');
 assert.equal(plan('facebook','reel',[vid()]).steps[0].args.edge,'video_reels');
 assert.equal(plan('facebook','story',[vid()]).steps[0].args.edge,'video_stories');
 assert.equal(plan('facebook','multiphoto',[img(1),img(2)]).steps.at(-1).op,'fb.feed.multiphoto');
});
test('bad dimensions, excess duration, wrong media count and external hosts fail closed',()=>{
 assert.throws(()=>plan('instagram','carousel',[img()]));
 assert.throws(()=>plan('instagram','reel',[img()]));
 assert.throws(()=>plan('instagram','story',[vid(61)]));
 assert.throws(()=>plan('facebook','story',[vid()],'unsupported caption'));
 assert.throws(()=>plan('facebook','reel',[{...vid(),width:1080,height:1080}]));
 assert.throws(()=>plan('instagram','photo',[{...img(),url:'https://untrusted.test/a.jpg'}]));
 assert.throws(()=>plan('instagram','carousel',[img(1),img(1)]));
});
test('Instagram multi-container creation is ordered, pending resumes, only one publication',async()=>{
 const store=new Store(),id=randomUUID(),p=plan('instagram','carousel',[img(1),img(2)],'Test');let serial=100,calls=[],first=true;
 const execute=makeMetaFormatExecutor({channel:'instagram',accountId:'1',graph:async(method,path,body)=>{calls.push([method,path,body]);if(method==='GET'){if(first){first=false;return{status_code:'IN_PROGRESS'}}return{status_code:'FINISHED'}}return{id:String(++serial)}},upload:async()=>{throw Error('not used')}});
 const cfg={store,publicationId:id,accountStamp:'same',readAccountStamp:async()=> 'same',plan:p,confirmedByUser:true,execute};
 assert.equal((await advanceMetaPlan(cfg)).state,'processing');
 assert.equal((await advanceMetaPlan(cfg)).state,'published');
 assert.equal((await advanceMetaPlan(cfg)).state,'published');
 assert.equal(calls.filter(x=>x[1].endsWith('/media_publish')).length,1);
 assert.equal(calls.filter(x=>x[1].endsWith('/media')).length,3);
 const parent=calls.find(x=>x[2].media_type==='CAROUSEL');assert.equal(parent[2].children,'101,102');
});
test('Facebook photo story and multiphoto use distinct endpoints and never silently make feed post',async()=>{
 for(const [fmt,media,edge] of [['story',[img(1,true)],'/photo_stories'],['multiphoto',[img(1),img(2)],'/feed']]){
  const calls=[];let next=100;
  const execute=makeMetaFormatExecutor({channel:'facebook',accountId:'99',graph:async(method,path,body)=>{calls.push({method,path,body});return path.endsWith('/photo_stories')?{success:true,post_id:'900'}:{id:String(++next)}},upload:async()=>{throw Error('not used')}});
  const result=await advanceMetaPlan({store:new Store(),publicationId:randomUUID(),accountStamp:'f',readAccountStamp:async()=> 'f',plan:plan('facebook',fmt,media),confirmedByUser:true,execute});
  assert.equal(result.state,'published');assert.ok(calls.at(-1).path.endsWith(edge));assert.equal(calls[0].body.published,false);
 }
});
test('Facebook reel result must be verified and account changes block side effects',async()=>{
 const calls=[];let pub=false,reads=0;
 const execute=makeMetaFormatExecutor({channel:'facebook',accountId:'99',graph:async(method,path,b)=>{calls.push([method,path,b]);if(method==='GET'){reads++;return{status:{uploading_phase:{status:'complete'},publishing_phase:{publish_status:pub&&reads>2?'published':'not_published'}}}}if(b.upload_phase==='start')return{video_id:'77',upload_url:'https://rupload.facebook.com/video-upload/77'};pub=true;return{success:true}},upload:async()=>({success:true})});
 const cfg={store:new Store(),publicationId:randomUUID(),accountStamp:'f',readAccountStamp:async()=> 'f',plan:plan('facebook','reel',[vid()]),confirmedByUser:true,execute};
 assert.equal((await advanceMetaPlan(cfg)).state,'processing');
 assert.equal((await advanceMetaPlan(cfg)).state,'published');
 assert.equal(calls.filter(x=>x[2].upload_phase==='finish').length,1);
 const held=await advanceMetaPlan({...cfg,readAccountStamp:async()=> 'changed'});assert.equal(held.state,'needs_review');
});
test('ambiguous create/publish never automatically retries and explicit onay is required',async()=>{
 let n=0;const cfg={store:new Store(),publicationId:randomUUID(),accountStamp:'a',readAccountStamp:async()=> 'a',plan:plan('instagram','reel',[vid()]),confirmedByUser:true,execute:async()=>{n++;throw Error('ambiguous')}};
 await assert.rejects(advanceMetaPlan({...cfg,confirmedByUser:false}));assert.equal(n,0);
 assert.equal((await advanceMetaPlan(cfg)).state,'needs_review');assert.equal((await advanceMetaPlan(cfg)).state,'needs_review');assert.equal(n,1);
});


test('exact Meta status uses authenticated journal: provider outage never re-sends',async()=>{
 const {createHash}=await import('node:crypto');
 const {makeArchiveMetaTestGrant}=await import('../netlify/functions/_shared/meta-archive-test-grant.mjs');
 const {makeExactMetaPolicy,manifestDigest}=await import('../netlify/functions/_shared/meta-exact-test-policy.mjs');
 const id=randomUUID(),cap='c'.repeat(64),scheduled=1000000,expires=scheduled+120000;
 let now=scheduled,providerCalls=0;
 const spec={id,platform:'instagram-photo',title:'test',caption:'test',visualMarker:'test',assets:[{sha256:'a'.repeat(64),mime:'image/jpeg',bytes:3}],scheduled,testOnly:true,visiblePublicApproved:true,confirmed:true,aiDisclosure:false};
 const policy=makeExactMetaPolicy([{id,platform:spec.platform,scheduled,expires,digest:manifestDigest(spec)}],{clock:()=>now});
 const journal=new Store(),key='meta-archive-test/'+id+'/';
 journal.data.set(key+'approval',{spec,capHash:createHash('sha256').update(cap).digest('hex'),owner:'tester',account:'67890',stamp:'b'.repeat(64)});
 const provider={readiness:async()=>{providerCalls++;throw Error('Provider down')}};
 const grant=makeArchiveMetaTestGrant({journal,relay:{},provider,policy,clock:()=>now});
 assert.equal((await grant.status(id,cap)).stage,'awaiting-assets');
 journal.data.set(key+'asset-claim/0',{});assert.equal((await grant.status(id,cap)).stage,'asset-claim');
 journal.data.set(key+'asset/0',{});assert.equal((await grant.status(id,cap)).stage,'assets-ready');
 journal.data.set('meta-format-v1/'+id+'/manifest',{});assert.equal((await grant.status(id,cap)).stage,'dispatch-journal');
 assert.equal(providerCalls,0);assert.equal(journal.data.size,4);
 await assert.rejects(grant.status(id,'d'.repeat(64)));
 await assert.rejects(grant.upload(id,cap,0,Buffer.from([1,2,3])));assert.equal(providerCalls,1);
 now=expires;assert.equal((await grant.status(id,cap)).reviewRequired,true);
 await assert.rejects(grant.advance(id,cap));assert.equal(providerCalls,1);assert.equal(journal.data.size,4);
});
test('Meta provider diagnostic never contains raw provider error payload',async()=>{
 const {makeMetaReelTransport}=await import('../netlify/functions/_shared/meta-local-reel-transport.mjs');
 const config={version:'v26.0',pageId:'12345',instagramId:'67890',appId:'54321',appSecret:'dummy-app-secret'};
 const meta={userToken:'dummy-user-token',selectedPage:{id:'12345',instagramBusinessAccountId:'67890',pageAccessToken:'dummy-page-token'}};
 for(const [code,status,expect] of [[4,400,'META_RATE_LIMIT'],[190,400,'META_TOKEN_REJECTED'],[10,403,'META_PERMISSION_DENIED'],[0,503,'META_UPSTREAM_5XX'],[0,429,'META_RATE_LIMIT']]){
  const t=makeMetaReelTransport({loadMeta:async()=>meta,config,fetchImpl:async()=>Response.json({error:{code,message:'secret-mock-error'}},{status})});
  await assert.rejects(t.readiness('instagram-reel'),e=>e.metaDiagnostic===expect&&!e.message.includes('secret-mock-error'));
 }
});

test('owner readiness diagnostics expose fixed categories only and preserve strict denial',async()=>{
 const {safeMetaDiagnostic,makeMetaReelTransport}=await import('../netlify/functions/_shared/meta-local-reel-transport.mjs');
 for(const [message,code] of [
 ['Pinned clinic Meta configuration missing','CONFIG_MISSING'],['Selected Meta account changed','ACCOUNT_CHANGED'],
 ['Meta scopes/token unavailable','SCOPE_OR_TOKEN'],['Page/Instagram identity mismatch','ACCOUNT_IDENTITY_MISMATCH'],
 ['Page CREATE_CONTENT task unavailable','PAGE_TASK_MISSING'],['Instagram username mismatch','USERNAME_MISMATCH'],
 ['token=secret-test-value','UNCLASSIFIED']])assert.equal(safeMetaDiagnostic(Error(message)),code);
 assert.equal(safeMetaDiagnostic({metaDiagnostic:'secret-test-value',message:'secret-test-value'}),'UNCLASSIFIED');
 assert.equal(safeMetaDiagnostic({name:'TimeoutError',message:'secret-test-value'}),'META_TIMEOUT');
 assert.equal(safeMetaDiagnostic({metaDiagnostic:'META_RATE_LIMIT'}),'META_RATE_LIMIT');
 const config={version:'v26.0',pageId:'12345',instagramId:'67890',appId:'54321',appSecret:'dummy-app-secret'};
 let calls=0;const t=makeMetaReelTransport({config,loadMeta:async()=>({selectedPage:{id:'99999'}}),fetchImpl:async()=>{calls++;throw Error('must not call')}});
 await assert.rejects(t.readiness('facebook-reel'),e=>safeMetaDiagnostic(e)==='ACCOUNT_CHANGED');assert.equal(calls,0);
});

test('approved Meta retest catalogue never authorizes past times or unknown IDs',async()=>{
 const {makeExactMetaPolicy,EXACT_META_TESTS}=await import('../netlify/functions/_shared/meta-exact-test-policy.mjs');
 for(const e of EXACT_META_TESTS){const p=makeExactMetaPolicy([e],{clock:()=>e.scheduled});assert.equal(p.check(e.id,'authorize'),false);assert.equal(p.check(e.id,'advance'),true);assert.equal(p.check('00000000-0000-4000-8000-000000000000','advance'),false);assert.equal(makeExactMetaPolicy([e],{clock:()=>e.expires}).check(e.id,'advance'),false);}
});

test('SEO test policy allows only exact private manifests within the approved schedule',async()=>{
 const {makeSeoExactPolicy,manifestDigest}=await import('../netlify/functions/_shared/youtube-seo-manifest.mjs');
 const m={id:randomUUID(),compositionId:randomUUID(),approvalHash:'a'.repeat(64),format:'youtube-video',scheduled:1000000,privacy:'private',video:{sha256:'b'.repeat(64),bytes:12,parts:['c'.repeat(64)]},metadata:{title:'EVOS SEO TEST',platform:'youtube-video'},metadataHash:'d'.repeat(64),cover:null,confirmed:true};let now=m.scheduled-60000;const e={id:m.id,scheduled:m.scheduled,expires:m.scheduled+1800000,digest:manifestDigest(m)};const p=makeSeoExactPolicy([e],()=>now);assert.equal(p.allows(m,'authorize'),true);assert.equal(p.allows({...m,privacy:'public'},'authorize'),false);assert.equal(p.allows({...m,metadata:{...m.metadata,title:'changed'}},'authorize'),false);assert.equal(p.allows(m,'begin'),false);now=m.scheduled;assert.equal(p.allows(m,'authorize'),false);assert.equal(p.allows(m,'begin'),true);now=e.expires+1;assert.equal(p.allows(m,'begin'),false);assert.equal(p.allows(m,'status'),true);
});

test('SEO exact approvals survive PostgreSQL JSONB order changes, legacy uploads remain blocked',async()=>{
 const {createHash}=await import('node:crypto');
 const {makeSeoGrantService}=await import('../netlify/functions/_shared/youtube-seo-grant-v2.mjs');
 const {makeSeoExactPolicy,manifestDigest,metadataDigest}=await import('../netlify/functions/_shared/youtube-seo-manifest.mjs');
 const hash=x=>createHash('sha256').update(x).digest('hex');
 // PostgreSQL JSONB sorts keys by length then lexical order; JSON strings
 // are preserved. Test the actual persistence boundary, not structuredClone.
 function jsonb(x){if(Array.isArray(x))return x.map(jsonb);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort((a,b)=>a.length-b.length||(a<b?-1:a>b?1:0)).map(k=>[k,jsonb(x[k])]));return x}
 class JsonbStore extends Store{async setJSON(k,v,o){return super.setJSON(k,jsonb(v),o)}}
 const scheduled=1000000;let now=scheduled-120000,stamp='clinic',starts=0,chunks=0,covers=0;
 const video=Buffer.from('synthetic mp4 test bytes'),cover=Buffer.from('synthetic cover bytes');
 const makeSpec=withCover=>{let format=withCover?'youtube-video':'youtube-short';const metadata={platform:format,title:'EVOS SEO TEST',caption:'test only',tags:['EVOS test','veteriner klinigi'],categoryId:'15',defaultLanguage:'tr',madeForKids:false,...(withCover?{thumbnailHash:hash(cover)}:{})};return{id:randomUUID(),compositionId:randomUUID(),approvalHash:'a'.repeat(64),format,scheduled,privacy:'private',video:{sha256:hash(video),bytes:video.length,parts:[hash(video)]},metadata,metadataHash:metadataDigest(metadata),cover:withCover?{sha256:hash(cover),mime:'image/jpeg',bytes:cover.length}:null,confirmed:true}};
 const [legacy,legacyShort,fresh]=[makeSpec(true),makeSpec(false),makeSpec(true)];
 const policy=makeSeoExactPolicy([legacy,legacyShort,fresh].map(m=>({id:m.id,digest:manifestDigest(m),scheduled,expires:scheduled+1800000})),()=>now);
 const store=new JsonbStore(),cfg={store,policy,clock:()=>now,accountStamp:async()=>stamp,metadataTransport:{categories:async()=>[{id:'15'}],createSession:async(approved,total)=>{starts++;assert.equal(approved.status.privacyStatus,'private');assert.equal(approved.snippet.categoryId,'15');assert.equal(total,video.length);return{session:'synthetic-session'}},verify:async()=>({ok:true,processing:'succeeded'}),setCover:async(id,approved,bytes)=>{covers++;assert.deepEqual(bytes,cover);return{accepted:true,id}}},resumable:{status:async()=>({state:'incomplete',offset:0}),chunk:async()=>{chunks++;return{state:'complete',id:'abcdefghijk'}}}};
 const service=makeSeoGrantService(cfg),owners=[];
 for(const m of [legacy,legacyShort,fresh])owners.push(await service.authorize(m,'synthetic-owner'));
 const key=m=>'local-seo-v2/'+m.id+'/approval';
 for(const m of [legacy,legacyShort]){const row=await store.get(key(m));delete row.specJson;assert.notEqual(manifestDigest(row.spec),row.digest);assert.notEqual(metadataDigest(row.spec.metadata),row.spec.metadataHash);}
 now=scheduled;
 for(let i=0;i<2;i++){const m=[legacy,legacyShort][i],cap=owners[i].cap;assert.deepEqual(await service.status(m.id,cap),{state:'review-required',confirmedNoUpload:true});await assert.rejects(service.begin(m.id,cap),/Legacy SEO approval is read-only/);assert.equal(await store.get('local-seo-v2/'+m.id+'/video-claim'),null);}
 await assert.rejects(service.status(legacy.id,'d'.repeat(64)));
 const legacyRow=await store.get(key(legacy));legacyRow.spec.metadata.title='tampered';await assert.rejects(service.status(legacy.id,owners[0].cap));legacyRow.spec.metadata.title=legacy.metadata.title;
 stamp='wrong';await assert.rejects(service.status(legacy.id,owners[0].cap),/Account changed/);stamp='clinic';
 const cap=owners[2].cap;const stored=await store.get(key(fresh));assert.notEqual(manifestDigest(stored.spec),stored.digest);assert.equal(manifestDigest(JSON.parse(stored.specJson)),stored.digest);
 assert.equal(starts,0);assert.equal((await service.begin(fresh.id,cap)).state,'ready');assert.equal((await service.begin(fresh.id,cap)).state,'ready');assert.equal(starts,1);
 assert.equal((await service.part(fresh.id,cap,0,video)).state,'video-uploaded');assert.equal((await service.verify(fresh.id,cap)).state,'cover-ready');assert.equal((await service.cover(fresh.id,cap,cover)).state,'cover-accepted-visual-review');assert.equal((await service.cover(fresh.id,cap,cover)).state,'cover-accepted-visual-review');assert.equal(chunks,1);assert.equal(covers,1);
 const old=stored.specJson;stored.specJson=JSON.stringify({...JSON.parse(old),privacy:'public'});await assert.rejects(service.status(fresh.id,cap));stored.specJson=old;
 now=scheduled+1800001;await assert.rejects(service.begin(fresh.id,cap));assert.equal((await service.status(fresh.id,cap)).state,'cover-accepted-visual-review');
});

// Exact live test catalogue regression: no general SEO dispatch is enabled.
test('SEO retest catalogue stays private and bounded',async()=>{
 const {readFile}=await import('node:fs/promises');const source=await readFile(new URL('../netlify/functions/evos-local-youtube-seo-test-v2.mjs',import.meta.url),'utf8');const match=source.match(/EXACT_SEO_TESTS=Object\.freeze\((\[[^\n]*?\])\)/);assert.ok(match);const entries=JSON.parse(match[1]);assert.match(source,/ENABLED=false/);assert.ok(entries.length<=10);assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);for(const expected of [{"id":"c09363e4-9937-4d3b-aeaf-4baa77a241aa","scheduled":1798296300000,"expires":1798298100000,"digest":"161e6e7237264e2f285d15d69f1a3d3e7067efd3dbadfc7b794a8ca132a9c87e"},{"id":"d1bebbe9-0a19-4ed3-8e89-24c05be5e214","scheduled":1798296600000,"expires":1798298400000,"digest":"8a6e7939c4631682ad266b10ceefba95f278dbdea020ae788c0193f9a320c439"}]){assert.deepEqual(entries.find(e=>e.id===expected.id),expected);assert.equal(expected.expires-expected.scheduled,1800000);}
});
