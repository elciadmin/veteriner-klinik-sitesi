import test from "node:test";
import assert from "node:assert/strict";
import {parseIstanbulSchedule,validateIstanbulSchedule} from "../netlify/functions/_shared/publisher-istanbul-time.mjs";
test("Istanbul date and minute map to exact UTC instant",()=>{
  assert.equal(parseIstanbulSchedule("2026-12-03","16:05"),"2026-12-03T13:05:00.000Z");
  assert.equal(parseIstanbulSchedule("2027-01-01","00:15"),"2026-12-31T21:15:00.000Z");
});
test("invalid dates and minutes are rejected",()=>{
  for(const [d,t] of [["2026-02-30","12:00"],["2026-13-01","12:00"],["2026-12-03","24:00"],["2026-12-03","12:60"],["2026-12-03","12:00:00"]])
    assert.equal(parseIstanbulSchedule(d,t),null);
});
test("schedule requires future minute within one year",()=>{
  const now=Date.parse("2026-12-03T13:00:00Z");
  assert.equal(validateIstanbulSchedule("2026-12-03","16:00",now).ok,false);
  assert.equal(validateIstanbulSchedule("2026-12-03","16:01",now).ok,true);
});
