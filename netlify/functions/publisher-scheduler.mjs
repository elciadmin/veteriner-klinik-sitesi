import { listSchedules } from "./_shared/publisher-schedule.mjs";

// Netlify invokes this function once per minute. This first stage performs
// discovery only; it never calls social APIs or mutates jobs.
// Do not enable dispatch until an atomic, durable claim mechanism exists.
export default async function handler() {
  const now=Date.now();
  const jobs=await listSchedules();
  const due=jobs.filter(job=>job.status==="pending" && Date.parse(job.publishAt)<=now);
  console.info("Publisher schedule scan", {
    checked:jobs.length,
    due:due.length,
    dispatchEnabled:false
  });
}
export const config={schedule:"* * * * *"};
