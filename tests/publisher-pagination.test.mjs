import test from "node:test";
import assert from "node:assert/strict";
import {listSchedulesFromStore} from "../netlify/functions/_shared/publisher-schedule.mjs";

test("scheduled scan reads every page and sorts by time",async()=>{
 const calls=[];
 const fake={
  async list({cursor}) {
   calls.push(cursor || "first");
   return cursor==="next"
    ? {blobs:[{key:"job/b"}]}
    : {blobs:[{key:"job/a"}],cursor:"next"};
  },
  async get(key) {
   return key==="job/a"
    ? {id:"a",publishAt:"2026-12-03T14:00:00Z"}
    : {id:"b",publishAt:"2026-12-03T13:00:00Z"};
  }
 };
 const rows=await listSchedulesFromStore(fake);
 assert.deepEqual(rows.map(x=>x.id),["b","a"]);
 assert.deepEqual(calls,["first","next"]);
});
test("scheduled scan skips missing records",async()=>{
 const fake={async list(){return {blobs:[{key:"job/deleted"}]};},async get(){return null;}};
 assert.deepEqual(await listSchedulesFromStore(fake),[]);
});
