import { claimOnce, decisionKey } from "./publisher-atomic-claim.mjs";
import { isNewScheduledJob, scheduledDisposition } from "./publisher-scheduled-dispatch.mjs";
import { getStore } from "@netlify/blobs";
import { postgresPublisherJournal } from "./publisher-postgres-journal.mjs";
import { indexSchedule, dueIndexEntries } from "./publisher-due-index.mjs";
import { schedulingEnabled } from "./publisher-schedule-flags.mjs";
import { MAX_LATE_MS } from "./publisher-scheduled-dispatch.mjs";
import { initializeDeliveries } from "./publisher-delivery-state.mjs";

export const scheduleStore = () => postgresPublisherJournal("production-v3");
const scheduleIndex = () => getStore({name:"elci-publisher-due-v3",consistency:"strong"});
const key = id => "job/"+id;
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==="object"?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const isScheduleId = id => /^[0-9a-f]{8}-[0-9a-f-]{27,36}$/i.test(String(id || ""));
export const validSchedule = (at, now=Date.now()) => {
  const time=Date.parse(at);
  return Number.isFinite(time) && time>=now+60_000 && time<=now+365*86400000;
};
export async function schedulePublication({payload,channels,publishAt,actor,owner,id,accountStamp}) {
  if (!validSchedule(publishAt)) throw new Error("Yayın tarihi en az 1 dakika sonrası, en fazla 1 yıl sonrası olmalı");
  const createdAt=new Date().toISOString();
  const job={version:2,id,payload,channels,publishAt:new Date(publishAt).toISOString(),actor,owner,accountStamp,createdAt,status:"pending",attempts:0,results:[],deliveries:initializeDeliveries(channels)};
  if (!isNewScheduledJob(job) || !owner) throw Error("Geçersiz planlama kaydı");
  const db=await scheduleStore();
  // Store and verify a wake-up hint before creating the authoritative job.
  // A stranded hint alone can never publish.
  await indexSchedule(scheduleIndex(),id,job.publishAt);
  const claim=await db.setJSON(key(id),job,{onlyIfNew:true});
  if (![true,false].includes(claim?.modified)) throw Error("Planlama kaydı doğrulanamadı");
  const saved=await db.get(key(id));
  if (!saved||saved.owner!==owner||saved.publishAt!==job.publishAt||JSON.stringify(saved.channels)!==JSON.stringify(channels)||saved.accountStamp!==accountStamp||JSON.stringify(canonical(saved.payload))!==JSON.stringify(canonical(payload))) throw Error("Planlama kaydı eşleşmiyor");
  return saved;
}
export async function getSchedule(id) {
  if (!isScheduleId(id)) return null;
  return (await scheduleStore()).get(key(id));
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
  if(!schedulingEnabled())return [];
  const db=await scheduleStore();
  return Promise.all((await listSchedulesFromStore(db)).map(job=>scheduledDisposition(db,job)));
}
export async function findScheduleJobsFrom(index,loadStore,now=Date.now()){
  const hints=await dueIndexEntries(index,now,MAX_LATE_MS);
  if(!hints.length)return [];
  const db=await loadStore();
  const unique=new Map(hints.map(h=>[h.id+'@'+h.publishAt,h]));
  const jobs=await Promise.all([...unique.values()].map(async hint=>{
    const job=await db.get(key(hint.id));
    return job?.publishAt===hint.publishAt&&job?.id===hint.id&&isNewScheduledJob(job)?job:null;
  }));
  return jobs.filter(Boolean);
}
export const findScheduleJobs=(now=Date.now())=>findScheduleJobsFrom(scheduleIndex(),scheduleStore,now);
export async function cancelSchedule(id,owner) {
  if(!schedulingEnabled())return false;
  const job=await getSchedule(id);
  if (!job || job.status!=="pending" || (job.version===2 && (!owner||job.owner!==owner))) return false;
  // Cancellation and dispatch compete for exactly the same immutable key.
  return claimOnce(await scheduleStore(),decisionKey(id),"cancel");
}
// Disabled until a durable, atomic claim and per-channel idempotency are implemented.
// A configuration toggle alone must never enable unsafe external publication.
export async function runDueSchedules() {
  // Fail closed: a non-atomic read/modify/write on Netlify Blobs can lead to
  // duplicate publication when multiple scheduled workers overlap.
  // Do not enable this function until an atomic lease/claim and per-channel
  // delivery ledger have been implemented and integration-tested.
  return [];
}

