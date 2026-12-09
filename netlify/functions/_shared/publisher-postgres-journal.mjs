const scopes=new Set(["production-v3","health-v3"]);
const table="elci_publisher.journal";
export function makePublisherJournal(query,scope){
 if(typeof query!=="function"||!scopes.has(scope))throw Error("Publisher journal configuration invalid");
 const keyOf=key=>{if(typeof key!=="string"||!key||key.length>240)throw Error("Publisher journal key invalid");return key;};
 return {
  async get(key){
   const rows=await query("SELECT value FROM "+table+" WHERE scope=$1 AND entry_key=$2",[scope,keyOf(key)]);
   return rows[0]?.value??null;
  },
  async setJSON(key,value,options){
   if(options?.onlyIfNew!==true)throw Error("Publisher journal writes must be immutable");
   const rows=await query("INSERT INTO "+table+" (scope,entry_key,value) VALUES ($1,$2,$3::jsonb) ON CONFLICT (scope,entry_key) DO NOTHING RETURNING entry_key",[scope,keyOf(key),JSON.stringify(value)]);
   if(rows.length>1||(rows.length===1&&rows[0].entry_key!==key))throw Error("Publisher journal write not confirmed");
   return {modified:rows.length===1};
  }
 };
}
export async function postgresPublisherJournal(scope,env=process.env){
 const url=env.ELCI_PUBLISHER_DATABASE_URL;
 if(!url)throw Error("Publisher journal unavailable");
 const {neon}=await import("@neondatabase/serverless");
 const sql=neon(url);
 return makePublisherJournal((statement,params)=>sql.query(statement,params,{fetchOptions:{signal:AbortSignal.timeout(3500)}}),scope);
}
