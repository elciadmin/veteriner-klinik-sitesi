import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const raw=readFileSync(new URL("../netlify/functions/appointment-events.mjs",import.meta.url),"utf8");
const code=raw.replace(/^import .*;\s*$/gm,"").replace("export default {","return {");
const createHandler=new Function("getStore","createHash","process","fetch","console","Date",code);
class FixedDate extends Date { constructor(...args){super(...(args.length?args:["2026-12-13T21:30:00Z"]));} }
const base={"form-name":"online-randevu",ad:"TEST",tel:"03323223220",email:"test@example.com",pet:"TEST",tarih_iso:"2026-12-17",tercih_edilen_zaman_araligi:"11:00–11:50",randevu_kosullari_kabul:"evet",hayvan_turu:"Kedi",hizmet:"Genel Muayene",talep_zamani:"2026-12-13T21:30:00Z"};
function fixture(){
 const writes=new Map(),emails=[];
 const store={async setJSON(key,value,options){assert.equal(options.onlyIfNew,true);if(writes.has(key))return{modified:false};writes.set(key,value);return{modified:true};}};
 const handler=createHandler(()=>store,createHash,{env:{RESEND_API_KEY:"mock-only",URL:"https://example.com"}},async(_url,options)=>{emails.push(JSON.parse(options.body));return{ok:true};},{warn(){},error(){}},FixedDate);
 return {writes,emails,handler};
}
for(const [name,patch,count] of [
 ["Istanbul +3",{},1],["Istanbul +30",{tarih_iso:"2027-01-13"},1],["too early",{tarih_iso:"2026-12-16"},0],["too late",{tarih_iso:"2027-01-14"},0],["past",{tarih_iso:"2020-01-01"},0],["invalid day",{tarih_iso:"2026-12-32"},0],["invalid format",{tarih_iso:"17.12.2026"},0],["empty slot",{tercih_edilen_zaman_araligi:""},0],["invalid slot",{tercih_edilen_zaman_araligi:"23:00–23:50"},0],["empty service",{hizmet:""},0],["invalid service",{hizmet:"unknown"},0],["no consent",{randevu_kosullari_kabul:""},0],["invalid phone",{tel:"123"},0],["invalid email",{email:"bad@"},0],["email typo",{email:"test@gmial.com"},0],["other form",{"form-name":"memnuniyet"},0]
])test(name,async()=>{const{handler,writes,emails}=fixture();await handler.formSubmitted({data:{...base,...patch}});assert.equal(writes.size,count);assert.equal(emails.length,count);});
test("atomic deduplication and distinct later submission",async()=>{const{handler,writes,emails}=fixture();await Promise.all([handler.formSubmitted({data:base}),handler.formSubmitted({data:{...base}})]);assert.equal(writes.size,1);assert.equal(emails.length,1);await handler.formSubmitted({data:{...base,talep_zamani:"2026-12-13T21:31:00Z"}});assert.equal(writes.size,2);assert.equal(emails.length,2);for(const key of writes.keys())assert.match(key,/^appointment\/form-[a-f0-9]{64}$/);});
test("private publish filter",()=>{const s=readFileSync(new URL("../scripts/build-site.mjs",import.meta.url),"utf8");const body=s.slice(s.indexOf("function isPrivateBuildEntry"),s.indexOf("const escapeHtml"));const f=new Function(body+"return isPrivateBuildEntry;")();for(const n of [".env",".env.local",".ENV.PRODUCTION",".git",".npmrc","credentials.json","private.pem","private.key","id_rsa","private.pfx",".ssh"])assert.equal(f(n),true,n);for(const n of [".well-known","index.html","elci-logo.png","robots.txt","sitemap.xml"])assert.equal(f(n),false,n);assert.match(s,/if \(isPrivateBuildEntry\(entry.name\)\) continue;/);});
