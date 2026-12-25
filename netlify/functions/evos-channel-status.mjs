import {getUser} from '@netlify/identity';
import {channelStatus} from './publisher.mjs';
import {makeChannelStatusHandler} from './_shared/evos-channel-status-core.mjs';
export default makeChannelStatusHandler({getUser,channelStatus,allowedEmails:String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});
export const config={path:'/.netlify/functions/evos-channel-status',rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
