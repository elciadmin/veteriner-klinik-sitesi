const ORIGIN='https://xn--eliveterinerklinii-8ub94i.com';
const publicChannels=new Set(['website','facebook','instagram','youtube','gmb']);
const permitted=new Set(['confirmedByUser','publicationId','title','text','mediaUrl','youtubePrivacy','channelTexts','channelTitles','channelMediaUrls','channels','publishAt']);
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
export function makeDesktopPublisher({getUser,verifyRequestOrigin,enabled,dispatch,allowedEmails=[]}){
 return async req=>{
  if(new URL(req.url).origin!==ORIGIN)return json({error:'Official origin required'},423);
  if(!['GET','POST'].includes(req.method))return json({error:'Unsupported method'},405);
  let user;try{user=await getUser()}catch{return json({error:'Unauthorized'},401)}
  if(!user)return json({error:'Unauthorized'},401);
  const roles=Array.isArray(user.roles)?user.roles:[];
  if(!roles.some(r=>['admin','editor','yayin'].includes(r))&&!allowedEmails.includes(String(user.email||'').toLowerCase()))return json({error:'Forbidden'},403);
  if(req.method==='GET')return json({writeEnabled:enabled===true});
  if(enabled!==true)return json({error:'Desktop publication disabled'},423);
  try{verifyRequestOrigin(req)}catch{return json({error:'Unverified origin'},403)}
  let body;try{const raw=await req.text();if(raw.length>100000)return json({error:'Payload too large'},413);body=JSON.parse(raw)}catch{return json({error:'Invalid body'},400)}
  if(!body||Array.isArray(body)||typeof body!=='object'||Object.keys(body).some(k=>!permitted.has(k))||body.confirmedByUser!==true||
     !Array.isArray(body.channels)||!body.channels.length||body.channels.length>5||new Set(body.channels).size!==body.channels.length||body.channels.some(x=>!publicChannels.has(x))||
     typeof body.title!=='string'||!body.title.trim()||typeof body.text!=='string'||!body.text.trim()||typeof body.publicationId!=='string'||!/^[0-9a-zA-Z-]{10,100}$/.test(body.publicationId))return json({error:'Explicit publication confirmation and valid payload required'},400);
  const {confirmedByUser,...payload}=body;
  // Reuse existing publisher validation, per-channel rules, scheduling, authorization and delivery idempotency.
  const headers=new Headers(req.headers);headers.delete('content-length');headers.set('content-type','application/json');
  return dispatch(new Request(req.url,{method:'POST',headers,body:JSON.stringify(payload)}));
 }
}
