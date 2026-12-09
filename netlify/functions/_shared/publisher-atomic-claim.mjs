import { randomUUID } from "node:crypto";

// An immutable, single-winner claim. Never delete or expire claims: a worker
// may have reached a remote API before losing its response. Read back the
// unique owner before allowing external side effects.
export async function claimOnce(store,key,purpose,owner=randomUUID()) {
  if (!["dispatch","cancel"].includes(purpose)) throw new Error("Invalid claim purpose");
  const result=await store.setJSON(key,{purpose,owner,at:new Date().toISOString()},{onlyIfNew:true});
  if (result?.modified!==true) return false;
  const saved=await store.get(key,{type:"json",consistency:"strong"});
  if (saved?.owner!==owner || saved?.purpose!==purpose) throw new Error("Claim not confirmed");
  return true;
}

export const decisionKey=id=>"decision/"+id;
export const attemptKey=(id,channel)=>"attempt/"+id+"/"+channel;
export const resultKey=(id,channel)=>"result/"+id+"/"+channel;

// A permanent job decision arbitrates cancellation versus dispatch. A durable
// per-channel attempt is required BEFORE any external call. An interrupted
// attempt is not retried. Other channels may be left pending for manual review.
export async function dispatchOnce({store,job,dispatch,now=Date.now()}) {
  if (job?.status!=="pending" || !Number.isFinite(Date.parse(job.publishAt)) ||
      Date.parse(job.publishAt)>now) return {status:"not_due"};
  if (!Array.isArray(job.channels) || !job.channels.length ||
      new Set(job.channels).size!==job.channels.length ||
      job.channels.some(x=>!["website","facebook","instagram","youtube","gmb"].includes(x)))
    throw new Error("Invalid channels");
  if (!await claimOnce(store,decisionKey(job.id),"dispatch")) return {status:"already_decided"};
  const results=[];
  for (const channel of job.channels) {
    if (!await claimOnce(store,attemptKey(job.id,channel),"dispatch"))
      throw new Error("Channel already attempted; manual review required");
    let result;
    try {
      const response=await dispatch(job.payload,[channel]);
      const row=Array.isArray(response)&&response.length===1?response[0]:null;
      // A remote error can be ambiguous even when the adapter returns ok:false.
      result=row?.channel===channel&&row.ok===true
        ? {channel,status:"succeeded",remoteId:String(row.id||"")}
        : {channel,status:row?.channel===channel&&row.skipped===true?"failed":"uncertain"};
    } catch {
      result={channel,status:"uncertain"};
    }
    const write=await store.setJSON(resultKey(job.id,channel),result,{onlyIfNew:true});
    if (write?.modified!==true) throw new Error("Result not recorded");
    const saved=await store.get(resultKey(job.id,channel),{type:"json",consistency:"strong"});
    if (saved?.status!==result.status || saved?.channel!==channel) throw new Error("Result not confirmed");
    results.push(result);
    if (result.status==="uncertain") break;
  }
  return {status:results.length===job.channels.length&&results.every(x=>x.status==="succeeded")
    ?"completed":"needs_review",results};
}

export async function cancelOnce(store,job) {
  if(job?.status!=="pending") return false;
  return claimOnce(store,decisionKey(job.id),"cancel");
}
