import assert from 'node:assert/strict';
import {IDENTITY_SCOPES,verifyIdentityUpgrade} from '../netlify/functions/_shared/publisher-google-identity.mjs';
const old={refreshToken:'mock-old',scope:IDENTITY_SCOPES[0],connectedAt:'v1'};
const good={refresh_token:'mock-new',access_token:'mock-access',scope:IDENTITY_SCOPES.join(' ')};
let calls=0;
const fetchImpl=async()=>{calls++;return {ok:true,json:async()=>({items:[{id:'UCj2kiAEEF2LyKko9P78RGPQ'}]})}};
const invoke=changes=>verifyIdentityUpgrade({token:good,existing:old,expectedConnectedAt:'v1',fetchImpl,...changes});
assert.equal((await invoke({})).channelId,'UCj2kiAEEF2LyKko9P78RGPQ');
for(const bad of [
 {token:{...good,scope:IDENTITY_SCOPES[0]}},
 {token:{...good,refresh_token:''}},
 {expectedConnectedAt:'v2'},
 {fetchImpl:async()=>({ok:true,json:async()=>({items:[{id:'wrong-channel'}]})})},
 {fetchImpl:async()=>({ok:false,json:async()=>({})})},
 {existing:{...old,scope:old.scope+' https://www.googleapis.com/auth/business.manage'}}
])await assert.rejects(invoke(bad));
assert.equal(old.refreshToken,'mock-old');
console.log('7 identity upgrade scenarios passed; no provider requests.');