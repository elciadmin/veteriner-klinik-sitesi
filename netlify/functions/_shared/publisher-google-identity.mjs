const YOUTUBE_CHANNEL='UCj2kiAEEF2LyKko9P78RGPQ';
export const IDENTITY_SCOPES=Object.freeze(['https://www.googleapis.com/auth/youtube.upload','https://www.googleapis.com/auth/youtube.readonly']);
const scopes=v=>new Set(String(v||'').split(/\s+/).filter(Boolean));
// The current connection must remain unchanged on refused/partial consent,
// changed account, stale session, or absent durable refresh credential.
export async function verifyIdentityUpgrade({token,existing,expectedConnectedAt,fetchImpl=fetch}){
 if(!existing?.refreshToken||!existing?.connectedAt||existing.connectedAt!==expectedConnectedAt)throw Error('Mevcut bağlantı değişti; yeniden başlatın.');
 if(typeof token?.refresh_token!=='string'||!token.refresh_token||typeof token?.access_token!=='string'||!token.access_token)throw Error('Kalıcı yetki doğrulanamadı; mevcut bağlantı korundu.');
 const actual=scopes(token.scope),previous=scopes(existing.scope);
 if(IDENTITY_SCOPES.some(s=>!actual.has(s))||[...previous].some(s=>!actual.has(s)))throw Error('Gerekli izinlerin tamamı verilmedi; mevcut bağlantı korundu.');
 const response=await fetchImpl('https://www.googleapis.com/youtube/v3/channels?part=id&mine=true',{headers:{Authorization:'Bearer '+token.access_token,Accept:'application/json'},cache:'no-store',redirect:'error'});
 const data=await response.json().catch(()=>({}));
 if(!response.ok||!Array.isArray(data.items)||data.items.length!==1||data.items[0]?.id!==YOUTUBE_CHANNEL)throw Error('Doğru Elçi Veteriner YouTube kanalı doğrulanmadı; mevcut bağlantı korundu.');
 return {channelId:YOUTUBE_CHANNEL,scope:[...actual].join(' '),refreshToken:token.refresh_token};
}
