import test from "node:test";
import assert from "node:assert/strict";
import {makePublisherJournal,postgresPublisherJournal} from "../netlify/functions/_shared/publisher-postgres-journal.mjs";
function fixture(){
 const data=new Map();
 return (sql,[scope,key,value])=>{
  const id=scope+"/"+key;
  if(sql.startsWith("SELECT"))return Promise.resolve(data.has(id)?[{value:data.get(id)}]:[]);
  if(!sql.includes("ON CONFLICT (scope,entry_key) DO NOTHING"))throw Error("Atomic insert required");
  if(data.has(id))return Promise.resolve([]);
  data.set(id,JSON.parse(value));
  return Promise.resolve([{entry_key:key}]);
 };
}
test("one immutable decision wins and a losing cancel cannot replace it",async()=>{
 const db=makePublisherJournal(fixture(),"health-v3");
 const options={onlyIfNew:true};
 assert.deepEqual(await Promise.all([db.setJSON("decision/a",{purpose:"dispatch"},options),db.setJSON("decision/a",{purpose:"cancel"},options)]),[{modified:true},{modified:false}]);
 assert.deepEqual(await db.get("decision/a"),{purpose:"dispatch"});
});
test("production cannot see health rows and missing configuration fails closed",async()=>{
 const query=fixture(), health=makePublisherJournal(query,"health-v3"),prod=makePublisherJournal(query,"production-v3");
 await health.setJSON("decision/a",{purpose:"dispatch"},{onlyIfNew:true});
 assert.equal(await prod.get("decision/a"),null);
 await assert.rejects(prod.setJSON("decision/a",{},{}),/immutable/);
 await assert.rejects(postgresPublisherJournal("production-v3",{}),/unavailable/);
 assert.throws(()=>makePublisherJournal(query,"untrusted"),/invalid/);
});
