import {claimOnce,decisionKey,attemptKey,resultKey} from "./publisher-atomic-claim.mjs";

export const SCHEDULED_CHANNELS=Object.freeze(["facebook","instagram","youtube"]);
const processingKey=(id,channel)=>"processing/"+id+"/"+channel;
const scheduleId=id=>typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const STALE_MS=10*60*1000;
export const MAX_LATE_MS=15*60*1000;
const MAX_IG_WAIT_MS=10*60*1000;

const get=(store,k)=>store.get(k,{type:"json",consistency:"strong"});
async function put(store,key,value) {
  const r=await store.setJSON(key,value,{onlyIfNew:true});
  if (r?.modified===false) return get(store,key);
  if (r?.modified!==true) throw Error("Scheduled state was not recorded");
  const read=await get(store,key);
  if (!read || read.status!==value.status || read.channel!==value.channel) throw Error("Scheduled state was not confirmed");
  return read;
}
function grade(channel,res) {
  const x=Array.isArray(res)&&res.length===1?res[0]:null;
  if(x?.channel!==channel)return {channel,status:"uncertain"};
  if(x.ok===true && typeof x.id==="string" && x.id)return {channel,status:"succeeded",remoteId:x.id};
  if(channel==="instagram"&&x.pending===true&&x.state==="processing")return {channel,status:"processing"};
  if(x.skipped===true||x.failed===true)return {channel,status:"failed",reason:"provider_not_ready_or_rejected"};
  return {channel,status:"uncertain"};
}
export function isNewScheduledJob(job) {
  return job?.version===2 && scheduleId(job.id) && typeof job.accountStamp==="string" &&
    Array.isArray(job.channels)&&job.channels.length>0&&new Set(job.channels).size===job.channels.length &&
    job.channels.every(c=>SCHEDULED_CHANNELS.includes(c)) && Number.isFinite(Date.parse(job.publishAt));
}

export async function scheduledDisposition(store,job,at=Date.now()) {
  if(!isNewScheduledJob(job))return {...job,status:job.status==="pending"?"legacy_hold":job.status};
  const decision=await get(store,decisionKey(job.id));
  if(decision?.purpose==="cancel")return {...job,status:"cancelled"};
  if(!decision)return {...job,status:at-Date.parse(job.publishAt)>MAX_LATE_MS?"needs_review":"pending"};
  const results=await Promise.all(job.channels.map(async channel=>{
    const done=await get(store,resultKey(job.id,channel));
    if(done)return done;
    const working=await get(store,processingKey(job.id,channel));
    if(working)return {channel,status:at-Date.parse(working.startedAt)>MAX_IG_WAIT_MS?"uncertain":"processing"};
    const attempt=await get(store,attemptKey(job.id,channel));
    if(attempt)return {channel,status:at-Date.parse(attempt.at)>STALE_MS?"uncertain":"running"};
    return {channel,status:at-Date.parse(decision.at)>STALE_MS?"uncertain":"waiting"};
  }));
  const states=results.map(r=>r.status);
  const status=states.every(s=>s==="succeeded")?"completed":states.includes("uncertain")?"needs_review":
    states.includes("processing")||states.includes("running")||states.includes("waiting")?"processing":"partial_failure";
  return {...job,status,results};
}

export async function runScheduledJob({store,job,dispatch,accountStamp,now=Date.now()}) {
  if(!isNewScheduledJob(job)||job.status==="cancelled"||Date.parse(job.publishAt)>now)return {status:"ignored"};
  const decision=await get(store,decisionKey(job.id));
  if(decision?.purpose==="cancel")return {status:"cancelled"};
  if(!decision) {
    if(now-Date.parse(job.publishAt)>MAX_LATE_MS)return {status:"held_late"};
    if(await accountStamp(job.channels)!==job.accountStamp)return {status:"held_account_changed"};
    if(!await claimOnce(store,decisionKey(job.id),"dispatch"))return {status:"already_decided"};
    const settled=await Promise.allSettled(job.channels.map(async channel=>{
      if(!await claimOnce(store,attemptKey(job.id,channel),"dispatch"))throw Error("Channel claim not confirmed");
      let result;
      try{
        // Recheck before each side effect, not just when the job was created.
        if(await accountStamp(job.channels)!==job.accountStamp)result={channel,status:"failed",reason:"account_changed"};
        else result=grade(channel,await dispatch(job.payload,[channel],{publicationId:job.id}));
      }catch{result={channel,status:"uncertain"};}
      if(result.status==="processing")await put(store,processingKey(job.id,channel),{...result,startedAt:new Date(now).toISOString()});
      else await put(store,resultKey(job.id,channel),result);
    }));
    if(settled.some(x=>x.status==="rejected"))return {...(await scheduledDisposition(store,job,now)),status:"needs_review"};
    return scheduledDisposition(store,job,now);
  }
  // The only continued action is status-checking a previously saved IG
  // container. advanceInstagram owns the one immutable publish claim.
  const channel="instagram";
  if(!job.channels.includes(channel))return scheduledDisposition(store,job,now);
  const processing=await get(store,processingKey(job.id,channel));
  if(!processing || await get(store,resultKey(job.id,channel)))return scheduledDisposition(store,job,now);
  if(now-Date.parse(processing.startedAt)>MAX_IG_WAIT_MS||await accountStamp(job.channels)!==job.accountStamp) {
    // Do not replace a result that another worker is writing. The channel
    // media state machine still prevents any repeat external publication.
    return {...(await scheduledDisposition(store,job,now)),status:"needs_review"};
  }
  try{
    const result=grade(channel,await dispatch(job.payload,[channel],{publicationId:job.id}));
    if(result.status==="succeeded"||result.status==="failed")await put(store,resultKey(job.id,channel),result);
  }catch{/* Unknown status is not authorization to replay or recreate. */}
  return scheduledDisposition(store,job,now);
}

