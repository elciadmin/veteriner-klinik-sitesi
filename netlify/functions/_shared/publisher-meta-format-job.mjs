import {createHash} from 'node:crypto';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const keyOk=/^[a-z0-9-]{1,40}$/;
const mediaId=/^[0-9_]{1,90}$/;
// Only normalized IDs or status markers are persisted. Credentials never enter the journal.
const get=(store,key)=>store.get(key,{type:'json',consistency:'strong'});
async function once(store,key,value){
 const r=await store.setJSON(key,value,{onlyIfNew:true});
 if(r?.modified===false)return false;
 if(r?.modified!==true)throw Error('Unverified durable claim');
 const x=await get(store,key);
 if(!x||Object.keys(x).length!==Object.keys(value).length||Object.entries(value).some(([k,v])=>x[k]!==v))throw Error('Unverified durable read');
 return true;
}
export async function advanceMetaPlan({store,publicationId,accountStamp,readAccountStamp,plan,confirmedByUser,execute}){
 if(confirmedByUser!==true||!uuid.test(publicationId)||typeof accountStamp!=='string'||!accountStamp||!plan||plan.version!==1||!Array.isArray(plan.steps)||plan.steps.length>30||!plan.steps.length||plan.steps.some(s=>!keyOk.test(s.key)||!['read','mutation'].includes(s.kind))||new Set(plan.steps.map(s=>s.key)).size!==plan.steps.length||!['publish','verify'].includes(plan.steps.at(-1).key)||!plan.steps.some(s=>s.key==='publish'&&s.kind==='mutation'))throw Error('Explicit approval and valid plan required');
 const prefix='meta-format-v1/'+publicationId+'/';
 const hash=createHash('sha256').update(JSON.stringify(plan)).digest('hex'),manifest={hash,accountStamp};
 const hold=reason=>({state:'needs_review',reason});
 if(!await once(store,prefix+'manifest',manifest)){const old=await get(store,prefix+'manifest');if(old?.hash!==hash||old?.accountStamp!==accountStamp)return hold('changed_plan_or_account')}
 const values={};
 for(const s of plan.steps){
  const saved=await get(store,prefix+'result/'+s.key);
  if(saved){if(saved.state==='failed')return {state:'failed',step:s.key};if(saved.state!=='ready')return hold('invalid_journal');values[s.key]=saved;continue}
  if(await readAccountStamp()!==accountStamp)return hold('account_changed');
  if(s.kind==='mutation'){
   // Any interrupted or ambiguous mutation remains blocked; never retry an unknown remote publish.
   if(!await once(store,prefix+'claim/'+s.key,{key:s.key,hash}))return hold('ambiguous_'+s.key);
  }
  let response;try{response=await execute(s,values)}catch{return s.kind==='read'?{state:'processing',step:s.key}:hold('ambiguous_'+s.key)}
  if(response?.state==='processing'&&s.kind==='read')return {state:'processing',step:s.key};
  if(response?.state==='failed'){if(!await once(store,prefix+'result/'+s.key,{state:'failed'}))return hold('concurrent_result');return {state:'failed',step:s.key}}
  if(response?.state!=='ready'||response.id!=null&&!mediaId.test(String(response.id))||s.key==='publish'&&!response.id)return hold('unverified_'+s.key);
  const final={state:'ready',...(response.id?{id:String(response.id)}:{})};
  if(!await once(store,prefix+'result/'+s.key,final))return hold('concurrent_result');
  values[s.key]=final;
 }
 return {state:'published',id:values.publish.id};
}
