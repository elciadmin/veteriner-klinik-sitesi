import test from "node:test";
import assert from "node:assert/strict";
import {initializeDeliveries,markAttempt,markResult,safeToDispatch,reconcileInterrupted,summarizeDeliveries} from "../netlify/functions/_shared/publisher-delivery-state.mjs";
const time="2026-12-03T14:00:00.000Z";
test("one pending entry per unique channel",()=>{
  assert.deepEqual(Object.keys(initializeDeliveries(["website","facebook","instagram"])),["website","facebook","instagram"]);
  assert.throws(()=>initializeDeliveries(["facebook","facebook"]));
});
test("a successful channel cannot be published again",()=>{
  const initial=initializeDeliveries(["facebook"]);
  const started=markAttempt(initial,"facebook","attempt-1",time);
  assert.equal(safeToDispatch(started,"facebook"),false);
  const finished=markResult(started,"facebook","attempt-1","succeeded",time);
  assert.equal(safeToDispatch(finished,"facebook"),false);
  assert.throws(()=>markAttempt(finished,"facebook","attempt-2",time));
});
test("interrupted requests are uncertain, not automatically retried",()=>{
  const started=markAttempt(initializeDeliveries(["instagram"]),"instagram","attempt-1",time);
  const recovered=reconcileInterrupted(started);
  assert.equal(recovered.instagram.status,"uncertain");
  assert.equal(safeToDispatch(recovered,"instagram"),false);
});
test("stale result cannot overwrite a different attempt",()=>{
  const started=markAttempt(initializeDeliveries(["youtube"]),"youtube","attempt-1",time);
  assert.throws(()=>markResult(started,"youtube","attempt-2","succeeded",time));
});

test("aggregate status never calls uncertain delivery complete",()=>{
  const pending=initializeDeliveries(["facebook","instagram"]);
  assert.equal(summarizeDeliveries(pending),"pending");
  const started=markAttempt(pending,"facebook","a",time);
  assert.equal(summarizeDeliveries(started),"needs_review");
  const completed=markResult(started,"facebook","a","succeeded",time);
  assert.equal(summarizeDeliveries(completed),"partial");
  const second=markAttempt(completed,"instagram","b",time);
  assert.equal(summarizeDeliveries(markResult(second,"instagram","b","succeeded",time)),"completed");
  assert.equal(summarizeDeliveries(markResult(second,"instagram","b","uncertain",time)),"needs_review");
  assert.equal(summarizeDeliveries(markResult(second,"instagram","b","failed",time)),"partial_failure");
});
