const UPLOAD='https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status';
const CHUNK=3*1024*1024;
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{11}$/.test(v);
export function assertSession(raw){
 const u=new URL(raw);
 if(u.protocol!=='https:'||!['www.googleapis.com','youtube.googleapis.com'].includes(u.hostname)||u.port||u.username||u.password||u.hash||u.pathname!=='/upload/youtube/v3/videos'||!u.searchParams.get('upload_id'))throw Error('Invalid YouTube upload session');
 return u.href;
}
function rangeOffset(resp,total){const v=resp.headers.get('range');if(!v)return 0;const m=/^bytes=0-(\d+)$/.exec(v);if(!m)throw Error('Invalid provider range');const n=Number(m[1])+1;if(!Number.isSafeInteger(n)||n>total)throw Error('Invalid provider offset');return n}
async function classify(resp,total){if(resp.status===308)return {state:'incomplete',offset:rangeOffset(resp,total)};if(resp.ok){const payload=await resp.json().catch(()=>null);if(validId(payload?.id))return{state:'complete',id:payload.id};return{state:'uncertain'}};if([408,429,500,502,503,504].includes(resp.status))return{state:'retry_status'};return{state:'rejected',code:resp.status}}
export function makeYouTubeTransport({fetchImpl=fetch,getToken}){
 if(typeof getToken!=='function')throw Error('Server authorization required');
 async function request(url,init){const token=await getToken();if(typeof token!=='string'||!token)throw Error('No provider authorization');return fetchImpl(url,{...init,redirect:'manual',cache:'no-store',headers:{...init.headers,Authorization:'Bearer '+token}})}
 return{
  async start({title,description,total,privacy='private'}){
   if(!Number.isSafeInteger(total)||total<=0||total>256*1024**3||typeof title!=='string'||!title.trim()||title.length>100||typeof description!=='string'||description.length>5000||!['private','unlisted','public'].includes(privacy))throw Error('Invalid approved metadata');
   const r=await request(UPLOAD,{method:'POST',headers:{'Content-Type':'application/json','X-Upload-Content-Type':'video/mp4','X-Upload-Content-Length':String(total)},body:JSON.stringify({snippet:{title,description,categoryId:'15'},status:{privacyStatus:privacy,selfDeclaredMadeForKids:false}})});
   if(!r.ok)throw Error('Upload initiation rejected; no new session automatically');
   return {session:assertSession(r.headers.get('location'))};
  },
  async status({session,total}){return classify(await request(assertSession(session),{method:'PUT',headers:{'Content-Length':'0','Content-Range':'bytes */'+total},body:new Uint8Array(0)}),total)},
  async chunk({session,total,offset,bytes}){
    if(!(bytes instanceof Uint8Array)||!Number.isSafeInteger(offset)||offset<0||offset+bytes.length>total||!bytes.length||bytes.length>CHUNK||offset%(256*1024)!==0||(offset+bytes.length<total&&bytes.length%(256*1024)!==0))throw Error('Invalid upload chunk');
    const response=await request(assertSession(session),{method:'PUT',headers:{'Content-Type':'video/mp4','Content-Length':String(bytes.length),'Content-Range':'bytes '+offset+'-'+(offset+bytes.length-1)+'/'+total},body:bytes});return classify(response,total);
  }
 }
}
export {CHUNK};
