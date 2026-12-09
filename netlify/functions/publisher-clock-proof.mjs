// Diagnostic only: no publisher adapters, account lookup, or real payloads.
import {getStore} from "@netlify/blobs";
import {postgresPublisherJournal} from "./_shared/publisher-postgres-journal.mjs";
import {indexSchedule,dueIndexEntries} from "./_shared/publisher-due-index.mjs";
import {claimOnce} from "./_shared/publisher-atomic-claim.mjs";
import {runScheduledJob,scheduledDisposition} from "./_shared/publisher-scheduled-dispatch.mjs";

const channels=Object.freeze(["facebook","instagram","youtube"]);
export default async function scheduledClockProof(request) {
  const start=process.env.ELCI_CLOCK_PROOF_AT;
  const raw=process.env.ELCI_CLOCK_PROOF_DB;
  const id=process.env.ELCI_CLOCK_PROOF_ID;
  if(!start||!raw||!id||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return;
  const due=Date.parse(start),now=Date.now();
  if(!Number.isFinite(due)||due%60000!==0||now<due-180000||now>due+120000)return;
  let event;
  try{event=await request.json();}catch{return;}
  const next=Date.parse(event?.next_run);
  if(!Number.isFinite(next)||next<now-15000||next>now+75000)return;
  const report={id,due:new Date(due).toISOString(),observed:new Date(now).toISOString(),externalPublications:0};
  try{
    const journal=await postgresPublisherJournal("health-v3",{ELCI_PUBLISHER_DATABASE_URL:raw});
    const index=getStore({name:"elci-publisher-clock-proof-v1",consistency:"strong"});
    const jobKey="job/"+id;
    if(now<due){
      if(await journal.get(jobKey))return;
      const job={id,version:2,status:"pending",publishAt:new Date(due).toISOString(),accountStamp:"synthetic-clock-only",channels,payload:{title:"Synthetic clock rehearsal"}};
      await indexSchedule(index,id,job.publishAt);
      const saved=await journal.setJSON(jobKey,job,{onlyIfNew:true});
      if(saved.modified===true)console.info("ELCI_CLOCK_PROOF_ARMED",JSON.stringify(report));
      return;
    }
    const hint=(await dueIndexEntries(index,now,120000)).find(x=>x.id===id&&Date.parse(x.publishAt)===due);
    const job=hint&&await journal.get(jobKey);
    if(!job||job.id!==id||job.publishAt!==hint.publishAt||job.accountStamp!=="synthetic-clock-only")return;
    if(!await claimOnce(journal,"clock-proof/"+id,"dispatch"))return;
    const calls=new Map();
    const options={store:journal,job,now,accountStamp:async()=>"synthetic-clock-only",dispatch:async(_payload,[channel])=>{
      calls.set(channel,(calls.get(channel)||0)+1);
      return [{channel,ok:true,id:"clock-mock-only-"+channel}];
    }};
    const runs=await Promise.allSettled([runScheduledJob(options),runScheduledJob(options)]);
    const end=await scheduledDisposition(journal,job,now);
    const ok=runs.every(r=>r.status==="fulfilled")&&end.status==="completed"&&channels.every(channel=>calls.get(channel)===1);
    console.info(ok?"ELCI_CLOCK_PROOF_PASSED":"ELCI_CLOCK_PROOF_FAILED",JSON.stringify({...report,mockChannels:[...calls.keys()]}));
  }catch(e){console.error("ELCI_CLOCK_PROOF_FAILED",JSON.stringify(report));}
}
export const config={schedule:"* * * * *"};
