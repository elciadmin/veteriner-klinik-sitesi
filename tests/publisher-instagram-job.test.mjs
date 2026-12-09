import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceInstagram} from '../netlify/functions/_shared/publisher-instagram-job.mjs';
const setup=()=>{
 const rows=new Map();const calls={create:0,publish:0};
 const store={async get(k,o){assert.equal(o.consistency,'strong');return rows.get(k)},async setJSON(k,v,o){assert.equal(o.onlyIfNew,true);if(rows.has(k))return {modified:false};rows.set(k,structuredClone(v));return {modified:true}}};
 let current='IN_PROGRESS';
 const job={store,requestId:'52343763-d662-458b-a53a-dfedd4c5b150',accountId:'1',create:async()=>{calls.create++;return {id:'20'}},status:async id=>{assert.equal(id,'20');return current},publish:async id=>{assert.equal(id,'20');calls.publish++;return {id:'30'}}};return {job,calls,state:x=>current=x};
};
test('keeps container across requests and publishes once',async()=>{const {job,calls,state}=setup();assert.equal((await advanceInstagram(job)).state,'processing');state('FINISHED');await Promise.all(Array.from({length:12},()=>advanceInstagram({...job})));assert.equal((await advanceInstagram({...job})).id,'30');assert.deepEqual(calls,{create:1,publish:1});});
test('lost publish response cannot trigger another publish',async()=>{const {job,calls,state}=setup();state('FINISHED');job.publish=async()=>{calls.publish++;throw Error('lost response')};assert.equal((await advanceInstagram(job)).uncertain,true);assert.equal((await advanceInstagram({...job})).uncertain,true);assert.equal(calls.publish,1);});
test('lost create response cannot recreate',async()=>{const {job,calls}=setup();job.create=async()=>{calls.create++;throw Error('lost response')};assert.equal((await advanceInstagram(job)).uncertain,true);assert.equal((await advanceInstagram({...job})).uncertain,true);assert.deepEqual(calls,{create:1,publish:0});});
test('expired or wrong account cannot publish',async()=>{const {job,calls,state}=setup();await advanceInstagram(job);state('FINISHED');assert.equal((await advanceInstagram({...job,accountId:'2'})).uncertain,true);state('EXPIRED');assert.equal((await advanceInstagram(job)).state,'expired');state('FINISHED');assert.equal((await advanceInstagram(job)).state,'expired');assert.deepEqual(calls,{create:1,publish:0});});
