import test from 'node:test';
import assert from 'node:assert/strict';
import {runScheduledJob,scheduledDisposition,MAX_LATE_MS} from '../netlify/functions/_shared/publisher-scheduled-dispatch.mjs';
import {claimOnce,decisionKey} from '../netlify/functions/_shared/publisher-atomic-claim.mjs';
import {schedulingEnabled} from '../netlify/functions/_shared/publisher-schedule-flags.mjs';
const now=Date.parse('2026-12-09T10:00:00Z');
const job={version:2, id:'52343763-d662-458b-a53a-dfedd4c5b150',status:'pending',publishAt:new Date(now).toISOString(),channels:['facebook','instagram','youtube'],payload:{title:'SYNTHETIC ONLY'},accountStamp:'clinic-a'};
function setup(over={}) {
 const rows=new Map(), calls=[];
 const store={async get(k){return structuredClone(rows.get(k));},async setJSON(k,v,o){assert.equal(o.onlyIfNew,true);if(rows.has(k))return {modified:false};rows.set(k,structuredClone(v));return {modified:true};}};
 let current='clinic-a', instagramPending=false;
 const params={job,store,now,accountStamp:async()=>current,dispatch:async (p,[channel],options)=>{assert.equal(p.title,'SYNTHETIC ONLY');assert.equal(options.publicationId,job.id);calls.push(channel);return instagramPending&&channel==='instagram'?[{channel,pending:true,state:'processing'}]:[{channel,ok:true,id:'legit-mock-id'}];},...over};
 return {store,calls,params,setAccount:x=>current=x,setPending:x=>instagramPending=x};
}
test('preview and unspecified environments cannot dispatch',()=>{
 assert.equal(schedulingEnabled({}),false);
 assert.equal(schedulingEnabled({CONTEXT:'deploy-preview',ELCI_SCHEDULED_PUBLISH_ENABLED:'true'}),false);
 assert.equal(schedulingEnabled({CONTEXT:'production',ELCI_SCHEDULED_PUBLISH_ENABLED:'true'}),false);
 assert.equal(schedulingEnabled({CONTEXT:'production',ELCI_SCHEDULED_PUBLISH_ENABLED:'true',ELCI_PUBLISHER_VERIFIED_JOURNAL:'postgres-v3',ELCI_PUBLISHER_DATABASE_URL:'test-only'}),true);
});
test('many concurrent runners call each provider once',async()=>{
 const {calls,params,store}=setup();
 await Promise.all(Array.from({length:15},()=>runScheduledJob({...params})));
 assert.deepEqual(calls,['facebook','instagram','youtube']);
 assert.equal((await scheduledDisposition(store,job,now)).status,'completed');
});
test('cancel shares the dispatch claim and wins without side effects',async()=>{
 const {calls,params,store}=setup(); assert.equal(await claimOnce(store,decisionKey(job.id),'cancel'),true);
 assert.equal((await runScheduledJob(params)).status,'cancelled');assert.deepEqual(calls,[]);
});
test('legacy, early, late and rebound account jobs cannot send',async()=>{
 const {calls,params,setAccount}=setup();
 for(const x of [{...params,now:now-1},{...params,job:{...job,version:1}},{...params,now:now+MAX_LATE_MS+1}]) await runScheduledJob(x);
 setAccount('other');assert.equal((await runScheduledJob(params)).status,'held_account_changed');assert.deepEqual(calls,[]);
});
test('Instagram continues only the same scheduled container without replaying other platforms',async()=>{
 const {calls,params,store,setPending}=setup();setPending(true);
 assert.equal((await runScheduledJob(params)).status,'processing');setPending(false);
 assert.equal((await runScheduledJob({...params,now:now+60000})).status,'completed');
 assert.deepEqual(calls,['facebook','instagram','youtube','instagram']);
 assert.equal((await scheduledDisposition(store,job,now+60000)).status,'completed');
});
test('ambiguous provider response stays closed on a later tick',async()=>{
 const {calls,params,store}=setup();params.dispatch=async (p,[channel])=>{calls.push(channel);throw Error('timeout');};
 assert.equal((await runScheduledJob(params)).status,'needs_review');
 assert.equal((await runScheduledJob({...params,now:now+60000})).status,'needs_review');
 assert.deepEqual(calls,['facebook','instagram','youtube']);
 assert.ok((await scheduledDisposition(store,job,now+60000)).results.every(r=>r.status==='uncertain'));
});

