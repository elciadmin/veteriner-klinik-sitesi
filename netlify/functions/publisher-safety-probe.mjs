import {getStore} from "@netlify/blobs";
import {getUser,verifyRequestOrigin} from "@netlify/identity";
import {randomUUID} from "node:crypto";
import {claimOnce} from "./_shared/publisher-atomic-claim.mjs";

const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private"}});
export default async request=>{
  if(request.method!=="POST")return json({error:"Method not allowed"},405);
  const user=await getUser();
  if(!user)return json({error:"Giriş gerekli"},401);
  const admins=String(process.env.ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!user.roles?.includes("admin")&&!admins.includes(String(user.email||"").toLowerCase()))return json({error:"Yönetici yetkisi gerekli"},403);
  try{verifyRequestOrigin(request)}catch{return json({error:"Geçersiz istek kaynağı"},403)}
  // Separate store and random key: never touches the publication journal,
  // platform credentials or actual media. No external dispatch is imported.
  const store=getStore({name:"elci-publisher-safety-probes-v1",consistency:"strong"});
  const key="probe/"+randomUUID();
  try{
    const attempts=await Promise.allSettled(Array.from({length:12},()=>claimOnce(store,key,"dispatch")));
    const winners=attempts.filter(x=>x.status==="fulfilled"&&x.value===true).length;
    const losers=attempts.filter(x=>x.status==="fulfilled"&&x.value===false).length;
    const failures=attempts.length-winners-losers;
    const replay=await claimOnce(store,key,"cancel");
    const passed=winners===1&&losers===11&&failures===0&&replay===false;
    return json({passed,winners,losers,failures,replayBlocked:!replay,externalPublications:0},passed?200:503);
  }catch{return json({passed:false,error:"Depolama güvenlik testi doğrulanamadı",externalPublications:0},503)}
};
export const config={path:"/.netlify/functions/publisher-safety-probe",rateLimit:{windowLimit:3,windowSize:60,aggregateBy:["ip","domain"]}};
