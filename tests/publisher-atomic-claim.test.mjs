import test from "node:test";
import assert from "node:assert/strict";
import {claimOnce,dispatchOnce,cancelOnce,decisionKey,attemptKey,resultKey} from "../netlify/functions/_shared/publisher-atomic-claim.mjs";
import {readScheduleJournal,runDueSchedulesWithStore} from "../netlify/functions/_shared/publisher-schedule.mjs";
class Store {
  data=new Map();
  async list({prefix}) { return {blobs:[...this.data.keys()].filter(key=>key.startsWith(prefix)).map(key=>({key}))}; }
  async setJSON(key,value,opts) {
    assert.equal(opts.onlyIfNew,true);
    if(this.data.has(key)) return {modified:false};
    this.data.set(key,structuredClone(value));
    return {modified:true};
  }
  async get(key,opts) {
    assert.equal(opts.consistency,"strong");
    return structuredClone(this.data.get(key));
  }
}
const job={id:"job-1",status:"pending",publishAt:"2026-12-07T10:00:00Z",channels:["facebook","instagram","youtube"],payload:{}};
const now=Date.parse("2026-12-08T10:00:00Z");
test("overlapping workers can dispatch a job only once",async()=>{
  const store=new Store(),calls=[];
  const dispatch=async(_,channels)=>{calls.push(channels[0]);return [{channel:channels[0],ok:true,id:"remote"}]};
  const results=await Promise.all(Array.from({length:20},()=>dispatchOnce({store,job,dispatch,now})));
  assert.deepEqual(calls,job.channels);
  assert.equal(results.filter(x=>x.status==="completed").length,1);
  assert.equal(results.filter(x=>x.status==="already_decided").length,19);
});
test("cancellation wins before any external call",async()=>{
  const store=new Store();
  assert.equal(await cancelOnce(store,job),true);
  assert.equal((await dispatchOnce({store,job,dispatch:()=>assert.fail("must not dispatch"),now})).status,"already_decided");
});
test("cancellation cannot overtake an active dispatcher",async()=>{
  const store=new Store();
  await dispatchOnce({store,job,now,dispatch:async(_,channels)=>{
    assert.equal(await cancelOnce(store,job),false);
    return [{channel:channels[0],ok:true,id:"remote"}];
  }});
});
test("an ambiguous remote response stops remaining sends and prevents replay",async()=>{
  const store=new Store(),calls=[];
  const dispatch=async(_,channels)=>{calls.push(channels[0]);return [{channel:channels[0],ok:false,error:"timeout"}]};
  const result=await dispatchOnce({store,job,dispatch,now});
  assert.equal(result.status,"needs_review");
  assert.equal((await store.get(resultKey(job.id,"facebook"),{consistency:"strong"})).status,"uncertain");
  assert.equal((await dispatchOnce({store,job,dispatch,now})).status,"already_decided");
  assert.deepEqual(calls,["facebook"]);
});
test("an interrupted worker leaves an immutable claim and cannot replay",async()=>{
  const store=new Store();
  await claimOnce(store,decisionKey(job.id),"dispatch");
  await claimOnce(store,attemptKey(job.id,"facebook"),"dispatch");
  assert.equal((await dispatchOnce({store,job,dispatch:()=>assert.fail("must not retry"),now})).status,"already_decided");
});
test("unconfirmed storage writes fail closed before external requests",async()=>{
  const store=new Store();
  store.setJSON=async()=>({modified:true});
  await assert.rejects(dispatchOnce({store,job,dispatch:()=>assert.fail("must not dispatch"),now}),/Claim not confirmed/);
});
test("future jobs are not dispatched",async()=>{
  const store=new Store();
  assert.equal((await dispatchOnce({store,job:{...job,publishAt:"2026-12-09T10:00:00Z"},dispatch:()=>assert.fail(),now})).status,"not_due");
});
test("result persistence failure never causes an automatic replay",async()=>{
  const store=new Store(),original=store.setJSON.bind(store);
  store.setJSON=async(key,value,opts)=>{if(key.startsWith("result/"))throw new Error("storage unavailable");return original(key,value,opts)};
  let calls=0;const dispatch=async(_,channels)=>{calls++;return [{channel:channels[0],ok:true,id:"remote"}]};
  await assert.rejects(dispatchOnce({store,job,dispatch,now}),/storage unavailable/);
  assert.equal((await dispatchOnce({store,job,dispatch,now})).status,"already_decided");
  assert.equal(calls,1);
});

test("schedule journal reports a cancelled job even if its original row is pending",async()=>{
 const store=new Store();
 await cancelOnce(store,job);
 assert.equal((await readScheduleJournal(store,job)).status,"cancelled");
});
test("schedule journal shows interrupted attempts without a false success",async()=>{
 const store=new Store();
 await claimOnce(store,decisionKey(job.id),"dispatch");
 await claimOnce(store,attemptKey(job.id,"facebook"),"dispatch");
 const state=await readScheduleJournal(store,job);
 assert.equal(state.status,"needs_review");
 assert.equal(state.deliveries.facebook.status,"uncertain");
 assert.equal(state.deliveries.instagram.status,"pending");
});
test("two overlapping schedule scans send each channel at most once",async()=>{
 const store=new Store(),calls=[];
 store.data.set("job/"+job.id,job);
 const dispatch=async(_,channels)=>{calls.push(channels[0]);return [{channel:channels[0],ok:true,id:"remote"}]};
 await Promise.all([runDueSchedulesWithStore(store,dispatch,now),runDueSchedulesWithStore(store,dispatch,now)]);
 assert.deepEqual(calls,job.channels);
 const state=await readScheduleJournal(store,job);
 assert.equal(state.status,"completed");
 assert.equal(state.results.length,3);
});
