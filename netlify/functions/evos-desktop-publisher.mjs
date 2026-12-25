import {getUser,verifyRequestOrigin} from '@netlify/identity';
import dispatch from './publisher.mjs';
import {makeDesktopPublisher} from './_shared/evos-desktop-publisher-core.mjs';
export default makeDesktopPublisher({getUser,verifyRequestOrigin,dispatch,enabled:process.env.EVOS_DESKTOP_PUBLISH_ENABLED==='yes',allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});
export const config={path:'/.netlify/functions/evos-desktop-publisher',rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
