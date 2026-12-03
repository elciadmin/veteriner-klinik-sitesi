// Pure scheduling state transitions. These do not acquire a distributed lock.
// The dispatcher must atomically claim a job before using these transitions.
export const CHANNEL_STATES = Object.freeze(["pending","in_flight","succeeded","failed","uncertain"]);
export function initializeDeliveries(channels) {
  if (!Array.isArray(channels) || !channels.length || new Set(channels).size !== channels.length)
    throw new Error("Unique channels are required");
  return Object.fromEntries(channels.map(channel => [channel,{status:"pending",attempts:0}]));
}
export function markAttempt(deliveries,channel,attemptId,at) {
  const current=deliveries[channel];
  if (!current || current.status!=="pending") throw new Error("Channel cannot be dispatched");
  if (!attemptId || !Number.isFinite(Date.parse(at))) throw new Error("Attempt ID and time required");
  return {...deliveries,[channel]:{status:"in_flight",attempts:current.attempts+1,attemptId,startedAt:at}};
}
export function markResult(deliveries,channel,attemptId,result,at) {
  const current=deliveries[channel];
  if (!current || current.status!=="in_flight" || current.attemptId!==attemptId)
    throw new Error("Attempt does not match the active delivery");
  if (!["succeeded","failed","uncertain"].includes(result)) throw new Error("Invalid result");
  if (!Number.isFinite(Date.parse(at))) throw new Error("Result time required");
  return {...deliveries,[channel]:{...current,status:result,finishedAt:at}};
}
export function safeToDispatch(deliveries,channel) {
  return deliveries[channel]?.status==="pending";
}
export function reconcileInterrupted(deliveries) {
  return Object.fromEntries(Object.entries(deliveries).map(([channel,value])=>[
    channel,value.status==="in_flight"?{...value,status:"uncertain",reason:"Unconfirmed external publication; manual reconciliation required"}:value
  ]));
}
