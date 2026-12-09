import test from 'node:test';
import assert from 'node:assert/strict';
import {indexSchedule} from '../netlify/functions/_shared/publisher-due-index.mjs';
import {findScheduleJobsFrom} from '../netlify/functions/_shared/publisher-schedule.mjs';
const jobId='88be0bbb-ef2b-4fe0-8ab2-7bd60a54e896';
const now=Date.parse('2026-12-09T00:03:00Z');
const at=n=>new Date(now+n*60000).toISOString();
const fixture=()=>{
 const rows=new Map();
 return {async setJSON(key,v){rows.set(key,v);},async get(key){return rows.get(key);},
   async list({prefix}){return {blobs:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))};}};
};
test('no due hint leaves the database asleep; old or future hints cannot wake it',async()=>{
 const index=fixture();
 await indexSchedule(index,jobId,at(-16));
 await indexSchedule(index,jobId,at(2));
 assert.deepEqual(await findScheduleJobsFrom(index,()=>{throw Error("Database should stay asleep");},now),[]);
});
test('UTC rollover finds a due job, but a stray hint cannot become a job',async()=>{
 const index=fixture();
 const job={id:jobId,version:2,accountStamp:'synthetic',status:'pending',publishAt:at(-4),channels:['facebook','instagram','youtube']};
 await indexSchedule(index,jobId,at(-3));
 await indexSchedule(index,jobId,at(-4));
 const hits=await findScheduleJobsFrom(index,async()=>({async get(){return job;}}),now);
 assert.deepEqual(hits,[job]);
 assert.deepEqual(await findScheduleJobsFrom(index,async()=>({async get(){return null;}}),now),[]);
});
test('index must read back before accepting a schedule',async()=>{
 await assert.rejects(indexSchedule({async setJSON(){},async get(){return null;}},jobId,at(2)),/confirmed/);
});
