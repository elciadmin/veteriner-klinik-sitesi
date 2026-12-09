import { scheduleStore, findScheduleJobs } from "./_shared/publisher-schedule.mjs";
import { runScheduledJob, isNewScheduledJob, scheduledDisposition } from "./_shared/publisher-scheduled-dispatch.mjs";
import { schedulingEnabled } from "./_shared/publisher-schedule-flags.mjs";

export function dueScheduledJobs(jobs,now=Date.now()) {
  return jobs.filter(job=>job.status==="pending" &&
    Number.isFinite(Date.parse(job.publishAt)) &&
    Date.parse(job.publishAt)<=now);
}

// This function scans due jobs every minute but cannot dispatch until
// there is a durable, atomic claim. Never call a social API from this scan.
export default async function handler() {
  if(!schedulingEnabled())return;
  const now=Date.now();
  const jobs=await findScheduleJobs(now);
  if(!jobs.length)return;
  const [{dispatchPublisher,scheduledAccountStamp},store]=await Promise.all([import("./publisher.mjs"),scheduleStore()]);
  const due=dueScheduledJobs(jobs,now).filter(job=>isNewScheduledJob(job));
  const descriptions=await Promise.all(due.map(job=>scheduledDisposition(store,job,now)));
  const eligible=due.filter((job,i)=>["pending","processing"].includes(descriptions[i].status));
  // Rotate bounded work to avoid starvation when one pending entry repeatedly
  // fails reconciliation. The immutable claims decide whether to dispatch.
  const cursor=Math.floor(now/60000)%Math.max(1,Math.ceil(eligible.length/3));
  for(const job of eligible.slice(cursor*3,cursor*3+3)){
    try {
      const r=await runScheduledJob({store,job,dispatch:(payload,channels,context)=>dispatchPublisher(payload,channels,{...context,scheduledJournal:store}),accountStamp:scheduledAccountStamp,now});
      console.info("Publisher job status",{jobId:job.id,status:r.status});
    }catch{console.error("Publisher job review required",{jobId:job.id});}
  }
}
export const config={schedule:"* * * * *"};

