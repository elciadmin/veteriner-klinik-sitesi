import {getUser} from '@netlify/identity';
import {makeContentSummaryHandler} from './_shared/evos-content-summary-core.mjs';
export default makeContentSummaryHandler({getUser,getToken:()=>process.env.ELCI_RUNTIME_ADMIN_TOKEN,allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});
export const config={path:'/.netlify/functions/evos-content-summary',rateLimit:{windowLimit:60,windowSize:60,aggregateBy:['ip','domain']}};
