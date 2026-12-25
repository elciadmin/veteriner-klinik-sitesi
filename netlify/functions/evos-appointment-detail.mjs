import {getStore} from '@netlify/blobs';import {getUser} from '@netlify/identity';import {makeDetailHandler} from './_shared/evos-appointment-detail-core.mjs';
export default makeDetailHandler({getStore,getUser,allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});
export const config={path:'/.netlify/functions/evos-appointment-detail',rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
