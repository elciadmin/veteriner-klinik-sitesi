import {getStore} from '@netlify/blobs';
import {getUser,verifyRequestOrigin} from '@netlify/identity';
import {makeAppointmentHandler} from './_shared/evos-appointments-core.mjs';
const origin='https://xn--eliveterinerklinii-8ub94i.com';
// Existing form, appointment-events and email delivery are deliberately untouched.
// This bridge may only read the authoritative store from the production origin.
export default async request => {
  if (new URL(request.url).origin!==origin) return Response.json({error:'Connection unavailable outside official site'},{status:423,headers:{'Cache-Control':'no-store, private'}});
  return makeAppointmentHandler({getStore,getUser,verifyRequestOrigin,enabled:true,writeEnabled:process.env.EVOS_DESKTOP_APPOINTMENTS_WRITE_ENABLED==='yes',allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)})(request);
};
export const config={path:'/.netlify/functions/appointments-desktop',rateLimit:{windowLimit:60,windowSize:60,aggregateBy:['ip','domain']}};
