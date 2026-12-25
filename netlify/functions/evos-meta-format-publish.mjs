import {getUser,verifyRequestOrigin} from '@netlify/identity';
import {getStore} from '@netlify/blobs';
import {loadOAuthSecret} from './_shared/publisher-oauth-store.mjs';
import {makeMetaFormatHandler} from './_shared/evos-meta-format-handler.mjs';
export default makeMetaFormatHandler({getUser,verifyRequestOrigin,loadMeta:()=>loadOAuthSecret('meta'),getMediaStore:()=>getStore({name:'elci-evos-approved-media-v1',consistency:'strong'}),getLargeMediaStore:()=>getStore({name:'elci-evos-large-media-v1',consistency:'strong'}),getJobStore:()=>getStore({name:'elci-evos-meta-format-journal-v1',consistency:'strong'}),enabled:false,version:String(process.env.META_GRAPH_VERSION||'v26.0'),allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});
export const config={path:'/.netlify/functions/evos-meta-format-publish',rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
