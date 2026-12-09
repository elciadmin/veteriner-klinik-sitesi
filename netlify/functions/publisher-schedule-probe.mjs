import {getStore} from "@netlify/blobs";
import {getUser,verifyRequestOrigin} from "@netlify/identity";
import {randomUUID} from "node:crypto";
import {claimOnce} from "./_shared/publisher-atomic-claim.mjs";
import {runScheduledJob} from "./_shared/publisher-scheduled-dispatch.mjs";

const reply=(payload,status=200)=>Response.json(payload,{status,headers:{"Cache-Control":"private, no-store"}});
export default async function probe(request){
  // Always private, never references the production journal, OAuth or
  // dispatch adapters. No external publication is possible from this route.
  if(request.method!=="POST")return reply({error:"Desteklenmeyen yöntem"},405);
  const user=await getUser();
  if(!user)return reply({error:"Giriş gerekli"},401);
  const allowed=String(process.env.ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!user.roles?.includes("admin")&&!allowed.includes(String(user.email||"").toLowerCase()))return reply({error:"Yönetici gerekli"},403);
  try{verifyRequestOrigin(request);}catch{return reply({error:"Geçersiz istek kaynağı"},403);}
  const store=getStore({name:"elci-publisher-schedule-health-v2",consistency:"strong"});
  const key="probe/"+randomUUID();
  try{
    const claims=await Promise.all(Array.from({length:12},()=>claimOnce(store,key,"dispatch")));
    const unique=claims.filter(Boolean).length;
    const now=Date.now();
    const job={version:2,id:randomUUID(),status:"pending",publishAt:new Date(now).toISOString(),accountStamp:"synthetic",payload:{title:"Synthetic probe only"},channels:["youtube"]};
    let mockDeliveries=0;
    const options={store,job,now,accountStamp:async()=>"synthetic",dispatch:async()=>{
      mockDeliveries++;return [{channel:"youtube",ok:true,id:"dummy-only"}];
    }};
    const checks=await Promise.all(Array.from({length:8},()=>runScheduledJob(options)));
    const pass=unique===1&&mockDeliveries===1&&checks.some(x=>x.status==="completed");
    return reply({pass,claimWinners:unique,mockDeliveries,externalPublications:0},pass?200:503);
  }catch{return reply({pass:false,externalPublications:0,error:"Koşullu kayıt doğrulanamadı"},503);}
}
export const config={path:"/.netlify/functions/publisher-schedule-probe",rateLimit:{windowLimit:3,windowSize:60,aggregateBy:["ip","domain"]}};
