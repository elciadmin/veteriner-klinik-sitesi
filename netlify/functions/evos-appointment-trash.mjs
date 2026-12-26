import {getStore} from '@netlify/blobs';
import {getUser,verifyRequestOrigin} from '@netlify/identity';
import {makeTrashHandler} from './_shared/evos-appointment-trash-core.mjs';
// Soft trash only; never sends external messages or invokes store.delete.
export default makeTrashHandler({getStore,getUser,verifyRequestOrigin,enabled:true,allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});
export const config={path:'/.netlify/functions/evos-appointment-trash',rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
