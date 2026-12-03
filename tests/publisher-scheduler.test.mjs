import test from "node:test";
import assert from "node:assert/strict";
import { dueScheduledJobs } from "../netlify/functions/publisher-scheduler.mjs";

test("only pending jobs with due, valid timestamps are selected",()=>{
 const jobs=[
  {id:"due",status:"pending",publishAt:"2026-12-03T13:00:00.000Z"},
  {id:"future",status:"pending",publishAt:"2026-12-03T13:02:00.000Z"},
  {id:"cancelled",status:"cancelled",publishAt:"2026-12-03T13:00:00.000Z"},
  {id:"running",status:"running",publishAt:"2026-12-03T13:00:00.000Z"},
  {id:"invalid",status:"pending",publishAt:"not-a-date"}
 ];
 assert.deepEqual(dueScheduledJobs(jobs,Date.parse("2026-12-03T13:01:00.000Z")).map(x=>x.id),["due"]);
});
test("the scheduler never marks an undelivered job as sent",()=>{
 const jobs=[{id:"a",status:"pending",publishAt:"2026-12-03T13:00:00Z"}];
 dueScheduledJobs(jobs,Date.parse("2026-12-03T13:01:00Z"));
 assert.equal(jobs[0].status,"pending");
});
