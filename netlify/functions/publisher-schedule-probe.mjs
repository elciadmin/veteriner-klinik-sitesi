import {postgresPublisherJournal} from "./_shared/publisher-postgres-journal.mjs";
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
  const key="probe/"+randomUUID();
  const tag=error=>{
    const name=String(error?.name||"Error");
    const status=Number(error?.statusCode||error?.status||error?.response?.status||0);
    const msg=String(error?.message||"");
    // Intentionally report only vetted labels/status values, never provider text.
    if(msg==="Claim not confirmed")return "readback-mismatch";
    if(msg==="Scheduled state was not recorded"||msg==="Scheduled state was not confirmed")return "result-not-confirmed";
    if(/Blobs|Netlify/.test(name))return "storage-"+name.replace(/[^a-zA-Z]/g,"").slice(0,32)+(status>=400&&status<=599?"-"+status:"");
    if([401,403,409,412,429,500,503].includes(status))return "storage-http-"+status;
    return name==="TypeError"?"storage-transport":"unexpected";
  };
  let stage="claim";
  try{
    const store=await postgresPublisherJournal("health-v3");
    const claims=await Promise.allSettled([claimOnce(store,key,"dispatch"),claimOnce(store,key,"dispatch")]);
    const unique=claims.filter(x=>x.status==="fulfilled"&&x.value===true).length;
    const losers=claims.filter(x=>x.status==="fulfilled"&&x.value===false).length;
    const rejection=claims.find(x=>x.status==="rejected");
    if(unique!==1||losers!==1||rejection)return reply({pass:false,externalPublications:0,error:"Kayıt sınaması: "+(rejection?tag(rejection.reason):"tek kazanan doğrulanmadı"),claimWinners:unique,claimLosers:losers},503);
    stage="synthetic-dispatch";
    const now=Date.now();
    const job={version:2,id:randomUUID(),status:"pending",publishAt:new Date(now).toISOString(),accountStamp:"synthetic",payload:{title:"Synthetic probe only"},channels:["facebook","instagram","youtube"]};
    let mockDeliveries=0;
    const options={store,job,now,accountStamp:async()=>"synthetic",dispatch:async(_payload,[channel])=>{
      mockDeliveries++;return [{channel,ok:true,id:"dummy-only"}];
    }};
    const checks=await Promise.allSettled([runScheduledJob(options),runScheduledJob(options)]);
    const bad=checks.find(x=>x.status==="rejected");
    const pass=!bad&&mockDeliveries===3&&checks.some(x=>x.status==="fulfilled"&&x.value.status==="completed");
    return reply({pass,claimWinners:unique,mockDeliveries,externalPublications:0,...(!pass?{error:"Gönderisiz çalışma sınaması: "+(bad?tag(bad.reason):"kanal başına tek sahte işlem doğrulanmadı")}: {})},pass?200:503);
  }catch(e){return reply({pass:false,error:"Güvenlik sınaması ("+stage+"): "+tag(e),externalPublications:0},503);}
}
export const config={path:"/.netlify/functions/publisher-schedule-probe",rateLimit:{windowLimit:3,windowSize:60,aggregateBy:["ip","domain"]}};
