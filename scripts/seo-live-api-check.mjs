// Read-only check against the real public CMS. No draft or test post is published.
const r=await fetch("https://elci-content-api.elcivetklinik.workers.dev/content?type=blog",{headers:{Accept:"application/json"},signal:AbortSignal.timeout(10000)});
if(!r.ok)throw Error("Public CMS request returned "+r.status);
const data=await r.json();
if(!Array.isArray(data?.items))throw Error("Unexpected CMS response");
console.log("[seo-api] Public CMS reachable, "+data.items.length+" public blog entries.");
