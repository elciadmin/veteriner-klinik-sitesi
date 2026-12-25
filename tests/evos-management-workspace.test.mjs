import test from 'node:test';
import assert from 'node:assert/strict';
import {makeContentSummaryHandler,summarizeContent} from '../netlify/functions/_shared/evos-content-summary-core.mjs';
import {sections,renderWorkspace} from '../admin/evos-management-workspace.mjs';
const origin='https://xn--eliveterinerklinii-8ub94i.com';
const request=(type='blog',method='GET',base=origin)=>new Request(base+'/.netlify/functions/evos-content-summary?type='+type,{method});
const sample={items:[{data:{title:'<img onerror=bad>',body:'NOT EXPOSED'},publish_at:'2027-01-26T07:00:00Z',published:true,slug:'a',token:'SECRET'}]};
test('summary returns only title, date and status; no body or token',()=>{assert.deepEqual(summarizeContent(sample,'blog'),[{title:'<img onerror=bad>',date:'2027-01-26T07:00:00Z',status:'published'}]);assert.throws(()=>summarizeContent({items:[],hasMore:true},'blog'));assert.throws(()=>summarizeContent(sample,'x'));});
test('only official authenticated editor GET calls fixed runtime endpoint',async()=>{let count=0;const deps={getUser:async()=>({roles:['editor']}),getToken:()=> 'fake-only',fetcher:async(url,opt)=>{count++;assert.match(url,/\/admin\/content\?type=blog$/);assert.equal(opt.method,'GET');assert.equal(opt.redirect,'error');return Response.json(sample)}};
 const ok=makeContentSummaryHandler(deps);assert.equal((await ok(request('blog','POST'))).status,405);assert.equal((await ok(request('x'))).status,400);assert.equal((await ok(request('blog','GET','https://preview.example'))).status,423);
 const none=makeContentSummaryHandler({...deps,getUser:async()=>null});assert.equal((await none(request())).status,401);
 const bad=makeContentSummaryHandler({...deps,getUser:async()=>({roles:['patient']})});assert.equal((await bad(request())).status,403);assert.equal(count,0);
 const resp=await ok(request());assert.equal(resp.status,200);assert.equal((await resp.json()).externalSent,false);assert.equal(count,1);
});
class N {constructor(tag){this.tagName=tag;this.children=[];this.textContent=''}append(...xs){this.children.push(...xs)}prepend(...xs){this.children.unshift(...xs)}replaceChildren(...xs){this.children=xs}addEventListener(){}}
const flatten=x=>[x.textContent,...x.children.flatMap(flatten)].join('\n');
test('workspace provides 19 distinct sections and safe text-only real content summaries',async()=>{
 globalThis.document={createElement:tag=>new N(tag)};
 assert.equal(Object.keys(sections).length,19);
 const read=async(name,opt)=>{assert.equal(name,'content');assert.equal(opt.query,'blog');return {type:'blog',source:'runtime-cms',complete:true,externalSent:false,items:summarizeContent(sample,'blog')}};
 const result=await renderWorkspace('blog',{read});assert.match(flatten(result),/<img onerror=bad>/);assert.doesNotMatch(flatten(result),/NOT EXPOSED|SECRET/);
 const overview=await renderWorkspace('overview',{appointments:[{status:'new'},{status:'new'}]});assert.match(flatten(overview),/Bekleyen randevu talepleri[\s\S]*2/);
 const f=await renderWorkspace('finance',{});assert.match(flatten(f),/henüz taşınmış değildir/);
});
test('source failures are not mislabeled as zero',async()=>{globalThis.document={createElement:tag=>new N(tag)};const incomplete=await renderWorkspace('blog',{read:async()=>({type:'blog',complete:false,items:[]})});assert.match(flatten(incomplete),/boş kabul edilmez/);assert.doesNotMatch(flatten(incomplete),/Doğrulanmış kaynakta kayıt yok/);const s=await renderWorkspace('settings',{read:async()=>{throw Error('offline')}});assert.match(flatten(s),/doğrulanamadı/)});

import {makeDesktopPublisher} from '../netlify/functions/_shared/evos-desktop-publisher-core.mjs';
import {buildPublishPayload} from '../admin/evos-publication-composer.mjs';
test('desktop publication fails closed and only agreed explicit payload reaches synthetic publisher',async()=>{
 let dispatches=0;const deps={getUser:async()=>({roles:['admin']}),verifyRequestOrigin:()=>true,enabled:false,dispatch:async req=>{dispatches++;const b=await req.json();assert.equal(b.confirmedByUser,undefined);assert.deepEqual(b.channels,['facebook']);return Response.json({synthetic:true})}};
 const url=origin+'/.netlify/functions/evos-desktop-publisher',payload={title:'Synthetic',text:'Test only',channels:['facebook'],publicationId:crypto.randomUUID(),confirmedByUser:true};
 const post=(body)=>new Request(url,{method:'POST',body:JSON.stringify(body)});
 assert.equal((await makeDesktopPublisher(deps)(post(payload))).status,423);
 const on=makeDesktopPublisher({...deps,enabled:true});
 assert.equal((await on(post({...payload,confirmedByUser:false}))).status,400);
 assert.equal((await on(post({...payload,cancelScheduleId:'abc'}))).status,400);
 assert.equal((await makeDesktopPublisher({...deps,enabled:true,verifyRequestOrigin:()=>{throw Error('CSRF')}})(post(payload))).status,403);
 assert.equal(dispatches,0);
 assert.equal((await on(post(payload))).status,200);
 assert.equal(dispatches,1);
});
test('draft preview maps clinic clock to UTC and creates id without external action',()=>{
 const p=buildPublishPayload({title:' Test ',text:' Synthetic ',channels:['youtube'],publishAt:'2099-01-01T20:30'});
 assert.equal(p.publishAt,'2099-01-01T17:30:00.000Z');assert.equal(p.title,'Test');assert.match(p.publicationId,/^[0-9a-f-]{36}$/);assert.throws(()=>buildPublishPayload({title:'',text:'',channels:[]}));
});

import {contentDraftEditor,clearContentDrafts} from '../admin/evos-content-draft-editor.mjs';
test('website draft editor never exposes a publish action before integration',()=>{globalThis.document={createElement:tag=>new N(tag)};clearContentDrafts();const p=contentDraftEditor('blog');assert.match(flatten(p),/henüz mevcut site kaydına yazılmaz/i);assert.match(flatten(p),/Taslağı önizle/);assert.throws(()=>contentDraftEditor('invalid'));});
