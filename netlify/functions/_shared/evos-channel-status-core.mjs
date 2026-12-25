const origin='https://xn--eliveterinerklinii-8ub94i.com';
const labels={website:'Web sitesi',facebook:'Facebook',instagram:'Instagram',youtube:'YouTube',gmb:'Google İşletme'};
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
export function makeChannelStatusHandler({getUser,channelStatus,allowedEmails=[]}){
return async request=>{
 if(new URL(request.url).origin!==origin)return json({error:'Yalnız resmi site.'},423);
 if(request.method!=='GET')return json({error:'Salt okunur.'},405);
 if(new URL(request.url).search)return json({error:'Geçersiz sorgu.'},400);
 try{
 const user=await getUser();if(!user)return json({error:'Giriş gerekli.'},401);
 if(!(Array.isArray(user.roles)&&user.roles.some(r=>['admin','editor','yayin'].includes(r)))&&!allowedEmails.includes(String(user.email||'').toLowerCase()))return json({error:'Yetki gerekli.'},403);
 const raw=await channelStatus();
 return json({channels:Object.fromEntries(Object.entries(labels).map(([k,label])=>[k,{label,ready:typeof raw?.[k]?.ready==='boolean'?raw[k].ready:null}])),mode:'read-only-configuration',externalSent:false});
 }catch{return json({error:'Kaynak doğrulanamadı.'},503)}
}}
