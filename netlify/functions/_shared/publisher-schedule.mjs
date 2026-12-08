import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { initializeDeliveries } from "./publisher-delivery-state.mjs";
import { cancelOnce, dispatchOnce, decisionKey, attemptKey, resultKey } from "./publisher-atomic-claim.mjs";

const store = () => getStore({name:"elci-publisher-schedule-v1",consistency:"strong"});
const key = id => "job/"+id;
const isScheduleId = id => /^[0-9a-f]{8}-[0-9a-f-]{27,36}$/i.test(String(id || ""));
export const validSchedule = (at, now=Date.now()) => {
  const time=Date.parse(at);
  return Number.isFinite(time) && time>=now+60_000 && time<=now+365*86400000;
};
export async function schedulePublication({payload,channels,publishAt,actor}) {
  if (!validSchedule(publishAt)) throw new Error("Yayın tarihi en az 1 dakika sonrası, en fazla 1 yıl sonrası olmalı");
  const id=randomUUID(),createdAt=new Date().toISOString();
  const job={id,payload,channels,publishAt:new Date(publishAt).toISOString(),actor,createdAt,status:"pending",attempts:0,results:[],deliveries:initializeDeliveries(channels)};
  await store().setJSON(key(id),job);
  return job;
}
export async function getSchedule(id) {
  if (!isScheduleId(id)) return null;
  return store().get(key(id),{type:"json",consistency:"strong"});
}
export async function listSchedulesFromStore(scheduleStore) {
  const jobs=[];
  let cursor;
  do {
    const page=await scheduleStore.list({prefix:"job/", ...(cursor ? {cursor} : {})});
    const entries=await Promise.all(page.blobs.map(x=>scheduleStore.get(x.key,{type:"json",consistency:"strong"})));
    jobs.push(...entries.filter(Boolean));
    cursor=page.cursor;
  } while (cursor);
  return jobs.sort((a,b)=>a.publishAt.localeCompare(b.publishAt));
}
export async function listSchedules() {
  const scheduleStore=store();
  const jobs=await listSchedulesFromStore(scheduleStore);
  return Promise.all(jobs.map(job=>readScheduleJournal(scheduleStore,job)));
}
// The journal is authoritative even if a worker stopped before updating the
// job row. An attempted but unconfirmed publication is never retried.
export async function readScheduleJournal(scheduleStore,job) {
  const opts={type:"json",consistency:"strong"};
  const decision=await scheduleStore.get(decisionKey(job.id),opts);
  if (!decision) return job;
  if (decision.purpose==="cancel") return {...job,status:"cancelled"};
  if (decision.purpose!=="dispatch") return {...job,status:"needs_review"};
  const deliveries={...job.deliveries},results=[];
  for (const channel of job.channels) {
    const attempt=await scheduleStore.get(attemptKey(job.id,channel),opts);
    const result=await scheduleStore.get(resultKey(job.id,channel),opts);
    const state=result?.status==="succeeded"||result?.status==="failed"||result?.status==="uncertain"
      ? result.status : attempt?"uncertain":"pending";
    deliveries[channel]={status:state,attempts:attempt?1:0};
    if(result) results.push(result);
  }
  return {...job,deliveries,results,status:job.channels.every(c=>deliveries[c]?.status==="succeeded")?"completed":"needs_review"};
}
export async function cancelSchedule(id) {
  const job=await getSchedule(id);
  if (!job || job.status!=="pending") return false;
  // Dispatch remains disabled. The immutable decision protects future
  // concurrent cancellation and dispatch when activation is verified.
  if (!await cancelOnce(store(),job)) return false;
  // The decision itself is durable; a stale job row is reconciled on read.
  return true;
}
export async function runDueSchedulesWithStore(scheduleStore,dispatch,now=Date.now()) {
  const jobs=await listSchedulesFromStore(scheduleStore);
  const outcomes=[];
  for (const job of jobs) {
    if (job.status!=="pending" || !Number.isFinite(Date.parse(job.publishAt)) || Date.parse(job.publishAt)>now) continue;
    try {
      const outcome=await dispatchOnce({store:scheduleStore,job,dispatch,now});
      outcomes.push({id:job.id,status:outcome.status});
    } catch {
      outcomes.push({id:job.id,status:"needs_review"});
    }
  }
  return outcomes;
}
// The live entry point remains fail-closed until conditional writes have been
// verified against the actual isolated Netlify store, and owner controls pass.
export async function runDueSchedules() { return []; }
