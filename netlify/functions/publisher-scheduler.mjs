import { listSchedules } from "./_shared/publisher-schedule.mjs";

export function dueScheduledJobs(jobs,now=Date.now()) {
  return jobs.filter(job=>job.status==="pending" &&
    Number.isFinite(Date.parse(job.publishAt)) &&
    Date.parse(job.publishAt)<=now);
}

// This function scans due jobs every minute but cannot dispatch until
// there is a durable, atomic claim. Never call a social API from this scan.
export default async function handler() {
  const jobs=await listSchedules();
  const due=dueScheduledJobs(jobs);
  console.info("Publisher schedule scan",{
    checked:jobs.length,due:due.length,dispatchEnabled:false
  });
}
export const config={schedule:"* * * * *"};
