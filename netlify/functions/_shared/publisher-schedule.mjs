import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { initializeDeliveries } from "./publisher-delivery-state.mjs";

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
  return listSchedulesFromStore(store());
}
export async function cancelSchedule(id) {
  const job=await getSchedule(id);
  if (!job || job.status!=="pending") return false;
  // Cancellation must not race a live dispatcher. Execution remains disabled
  // until an atomic claim protocol is available.
  job.status="cancelled";job.updatedAt=new Date().toISOString();
  await store().setJSON(key(id),job);return true;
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
