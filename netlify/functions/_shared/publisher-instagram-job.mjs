// Each record is immutable. Strong reads and atomic onlyIfNew claims are
// required. Never reissue a remote create or publish on an ambiguous result.
export async function advanceInstagram({store,requestId,accountId,create,status,publish}) {
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(requestId)) throw Error("Geçersiz Instagram yayın kimliği");
  const base="instagram-v1/"+requestId+"/";
  const get=key=>store.get(base+key,{type:"json",consistency:"strong"});
  async function once(key,value) {
    const result=await store.setJSON(base+key,value,{onlyIfNew:true});
    if (result?.modified===false) return false;
    if (result?.modified!==true) throw Error("Instagram güvenli kayıt doğrulanamadı");
    const stored=await get(key);
    if (!stored || Object.entries(value).some(([k,v])=>stored[k]!==v)) throw Error("Instagram güvenli kayıt okunamadı");
    return true;
  }
  const pending=()=>({state:"processing",pending:true});
  const uncertain=()=>({state:"uncertain",uncertain:true});
  let container=await get("container");
  if (!container) {
    if (!await once("create",{accountId})) return uncertain();
    try {
      const c=await create();
      if (!/^\d+$/.test(String(c?.id||""))) return uncertain();
      container={id:String(c.id),accountId};
      if (!await once("container",container)) return uncertain();
    } catch { return uncertain(); }
  }
  if (container.accountId!==accountId) return uncertain();
  const prior=await get("result");
  if (prior) return prior;
  if (await get("publish")) return (await get("result")) || uncertain();
  let remote;
  try { remote=await status(container.id); } catch { return pending(); }
  if (remote==="PUBLISHED") return uncertain();
  if (!["FINISHED","ERROR","EXPIRED"].includes(remote)) return pending();
  if (!await once("publish",{id:container.id,accountId,action:remote==="FINISHED"?"publish":"terminal"})) return (await get("result")) || uncertain();
  if (remote!=="FINISHED") {
    const done={state:remote.toLowerCase(),failed:true};
    return await once("result",done) ? done : uncertain();
  }
  try {
    const r=await publish(container.id);
    if (!/^\d+$/.test(String(r?.id||""))) return uncertain();
    const done={state:"published",id:String(r.id)};
    return await once("result",done) ? done : uncertain();
  } catch { return uncertain(); }
}
