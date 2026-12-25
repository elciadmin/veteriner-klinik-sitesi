import {getUser,verifyRequestOrigin} from '@netlify/identity';
import {getStore} from '@netlify/blobs';
import {makeLargeMediaHandler} from './_shared/publisher-large-media-core.mjs';
export default makeLargeMediaHandler({getUser,verifyRequestOrigin,getStore:()=>getStore({name:'elci-evos-large-media-v1',consistency:'strong'}),enabled:false,allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});
export const config={path:'/.netlify/functions/evos-large-media',rateLimit:{windowLimit:120,windowSize:60,aggregateBy:['ip','domain']}};
