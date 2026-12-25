import {getUser,verifyRequestOrigin} from '@netlify/identity';
import {getStore} from '@netlify/blobs';
import {makeApprovedMediaHandler} from './_shared/publisher-approved-media-core.mjs';
export default makeApprovedMediaHandler({getUser,verifyRequestOrigin,enabled:false,getStore:()=>getStore({name:'elci-evos-approved-media-v1',consistency:'strong'}),allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});
export const config={path:'/.netlify/functions/evos-approved-media',rateLimit:{windowLimit:90,windowSize:60,aggregateBy:['ip','domain']}};
