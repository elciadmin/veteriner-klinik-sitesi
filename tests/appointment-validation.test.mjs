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
 ["Istanbul +3",{},1],["dog",{hayvan_turu:"Köpek"},1],["missing species",{hayvan_turu:""},0],["other species",{hayvan_turu:"Diğer",hayvan_turu_diger:"Hamster"},0],["unsupported species",{hayvan_turu:"Kuş"},0],["hidden species override",{hayvan_turu:"Kedi",hayvan_turu_diger:"Hamster"},0],["Istanbul +30",{tarih_iso:"2027-01-13"},1],["too early",{tarih_iso:"2026-12-16"},0],["too late",{tarih_iso:"2027-01-14"},0],["past",{tarih_iso:"2020-01-01"},0],["invalid day",{tarih_iso:"2026-12-32"},0],["invalid format",{tarih_iso:"17.12.2026"},0],["empty slot",{tercih_edilen_zaman_araligi:""},0],["invalid slot",{tercih_edilen_zaman_araligi:"23:00–23:50"},0],["empty service",{hizmet:""},0],["invalid service",{hizmet:"unknown"},0],["no consent",{randevu_kosullari_kabul:""},0],["invalid phone",{tel:"123"},0],["invalid email",{email:"bad@"},0],["email typo",{email:"test@gmial.com"},0],["other form",{"form-name":"memnuniyet"},0]
])test(name,async()=>{const{handler,writes,emails}=fixture();await handler.formSubmitted({data:{...base,...patch}});assert.equal(writes.size,count);assert.equal(emails.length,count);});
test("atomic deduplication and distinct later submission",async()=>{const{handler,writes,emails}=fixture();await Promise.all([handler.formSubmitted({data:base}),handler.formSubmitted({data:{...base}})]);assert.equal(writes.size,1);assert.equal(emails.length,1);await handler.formSubmitted({data:{...base,talep_zamani:"2026-12-13T21:31:00Z"}});assert.equal(writes.size,2);assert.equal(emails.length,2);for(const key of writes.keys())assert.match(key,/^appointment\/form-[a-f0-9]{64}$/);});
test("private publish filter",()=>{const s=readFileSync(new URL("../scripts/build-site.mjs",import.meta.url),"utf8");const body=s.slice(s.indexOf("function isPrivateBuildEntry"),s.indexOf("const escapeHtml"));const f=new Function(body+"return isPrivateBuildEntry;")();for(const n of [".env",".env.local",".ENV.PRODUCTION",".git",".npmrc","credentials.json","private.pem","private.key","id_rsa","private.pfx",".ssh"])assert.equal(f(n),true,n);for(const n of [".well-known","index.html","elci-logo.png","robots.txt","sitemap.xml"])assert.equal(f(n),false,n);assert.match(s,/if \(isPrivateBuildEntry\(entry.name\)\) continue;/);});

test("public appointment form offers only cat and dog species",()=>{const h=readFileSync(new URL("../hasta-iliskileri.html",import.meta.url),"utf8");const select=h.match(/<select\b[^>]*id="hayvanTuru"[^>]*>([\s\S]*?)<\/select>/i);assert.ok(select);assert.deepEqual([...select[1].matchAll(/<option[^>]*value="([^"]*)"/g)].map(x=>x[1]),["","Kedi","Köpek"]);assert.ok(!/hayvan_turu_diger|digerHayvanTuru/.test(h));});

test("breed selector is optional and scoped to the selected species",()=>{
 const h=readFileSync(new URL("../hasta-iliskileri.html",import.meta.url),"utf8");
 const select=h.match(/<select\b[^>]*id="hayvanIrki"[^>]*>/i);
 assert.ok(select);assert.match(select[0],/name="irk_cins"/);assert.doesNotMatch(select[0],/\brequired\b/);
 const code=h.slice(h.indexOf("    const breedChoices = {"),h.indexOf("    hayvanTuru?.addEventListener('change', syncBreedChoices);"));
 class OptionMock {constructor(label,value){this.label=label;this.value=value}}
 const species={value:""};
 const breed={disabled:false,options:[],replaceChildren(...opts){this.options=opts;this.value="";},add(opt){this.options.push(opt);}};
 const sync=new Function("hayvanTuru","hayvanIrki","Option",code+"return syncBreedChoices;")(species,breed,OptionMock);
 sync();assert.equal(breed.disabled,true);
 species.value="Kedi";sync();assert.equal(breed.disabled,false);assert.ok(breed.options.some(o=>o.value==="Tekir"));assert.ok(!breed.options.some(o=>o.value==="Kangal"));
 breed.value="Tekir";species.value="Köpek";sync();assert.equal(breed.value,"");assert.ok(breed.options.some(o=>o.value==="Kangal"));assert.ok(!breed.options.some(o=>o.value==="Tekir"));assert.ok(breed.options.some(o=>o.value==="Bilinmiyor"));
 species.value="Kuş";sync();assert.equal(breed.disabled,true);assert.equal(breed.options.length,1);
 assert.match(h,/appointmentForm\.reset\(\);syncBreedChoices\(\)/);
});

test("legacy test URL no longer accepts appointment submissions",()=>{
 const h=readFileSync(new URL("../test-form.html",import.meta.url),"utf8");
 assert.doesNotMatch(h,/<form\b/i);
 assert.match(h,/\/hasta-iliskileri\.html#online-randevu/);
});

test("jinekoloji appointment category accepted in the private intake",async()=>{
 const {handler,writes}=fixture();await handler.formSubmitted({data:{...base,hizmet:"Doğum ve Jinekoloji"}});assert.equal(writes.size,1);
});
test("service-link selection only uses the fixed allowed values",()=>{
 const h=readFileSync(new URL("../hasta-iliskileri.html",import.meta.url),"utf8");
 const code=h.slice(h.indexOf("const query=new URLSearchParams(window.location.search);"),h.indexOf("      if(query.get('form')"));
 const opts=["Kısırlaştırma Operasyonu","Laboratuvar (Kan/İdrar)","Doğum ve Jinekoloji","Diş & Ağız Sağlığı","Aşı & Koruyucu Sağlık","Genel Muayene","Genel Muayene","Cerrahi Değerlendirme"];
 const select={value:"",options:opts.map(value=>({value}))},doc={getElementById:()=>select};
 const run=new Function("window","document",code);
 for(const [i,slug] of ["kedi-kopek-kisirlastirma","laboratuvar","dogum-jinekoloji","agiz-dis-sagligi","asi-koruyucu-saglik","genel-muayene","ic-hastaliklari","cerrahi-operasyonlar"].entries()){
  select.value="";run({location:{search:"?hizmet="+slug}},doc);assert.equal(select.value,opts[i]);
 }
 select.value="";run({location:{search:"?hizmet=constructor"}},doc);assert.equal(select.value,"");
});
test("accepted request analytics require consent and contain no form values",()=>{
 const h=readFileSync(new URL("../hasta-iliskileri.html",import.meta.url),"utf8");
 const source=readFileSync(new URL("../assets/js/elci-system.js",import.meta.url),"utf8");
 const start=source.indexOf("  window.addEventListener('elci:appointment-request-accepted'");
 const end=source.indexOf("  // Hasta kazanımında",start);
 let handler,consent="denied",events=[];
 const win={__elciGa4Loaded:true,addEventListener:(name,callback)=>{assert.equal(name,"elci:appointment-request-accepted");handler=callback},gtag:(...args)=>events.push(args)};
 new Function("window","getAnalyticsConsent","location",source.slice(start,end))(win,()=>consent,{pathname:"/hasta-iliskileri.html"});
 handler();assert.equal(events.length,0);consent="granted";handler();assert.deepEqual(events,[["event","appointment_request_accepted",{page_path:"/hasta-iliskileri.html"}]]);
 assert.match(h,/if\(!response.ok\)throw new Error[^\n]+\n\s*window.dispatchEvent\(new Event\('elci:appointment-request-accepted'\)\)/);
 assert.match(h,/if\(appointmentForm.getAttribute\('aria-busy'\)==='true'\)return;/);
});

test("cat and dog links preselect species and refresh breed choices without bypassing validation",()=>{
 const h=readFileSync(new URL("../hasta-iliskileri.html",import.meta.url),"utf8");
 const code=h.slice(h.indexOf("const query=new URLSearchParams(window.location.search);"),h.indexOf("      if(query.get('form')"));
 const service={value:"",options:[{value:"Genel Muayene"}]},species={value:""};
 let changes=0; const run=new Function("window","document","hayvanTuru","syncBreedChoices",code);
 for(const [key,value] of [["kedi","Kedi"],["kopek","Köpek"]]){
  run({location:{search:"?hizmet=genel-muayene&tur="+key}},{getElementById:()=>service},species,()=>changes++);
  assert.equal(service.value,"Genel Muayene");assert.equal(species.value,value);
 }
 assert.equal(changes,2);
 species.value="";run({location:{search:"?tur=constructor"}},{getElementById:()=>service},species,()=>changes++);
 assert.equal(species.value,"");assert.equal(changes,2);
});

test("email is optional but invalid supplied email is rejected",async()=>{
 for(const [email,count] of [["",1],[undefined,1],["test@example.com",1],["bad@",0],["test@gmial.com",0]]){
  const {handler,writes,emails}=fixture();await handler.formSubmitted({data:{...base,email}});assert.equal(writes.size,count);assert.equal(emails.length,count);
  if(count)assert.equal([...writes.values()][0].email,email||"");
 }
});
test("email optional UI and blank-email validation agree with intake",()=>{
 const h=readFileSync(new URL("../hasta-iliskileri.html",import.meta.url),"utf8");
 const input=h.match(/<input\b[^>]*id="appointmentEmail"[^>]*>/)[0];
 assert.doesNotMatch(input,/\brequired\b/);assert.match(input,/isteğe bağlı/);
 const code=h.slice(h.indexOf("    function validateEmail("),h.indexOf("    appointmentPhone?.addEventListener('blur'"));
 let validity="?",calls=0;const email={value:"",setCustomValidity(v){validity=v},closest(){return {classList:{remove(){}}}}};
 const help={textContent:""};
 const fn=new Function("appointmentEmail","emailHelp","updateEmailSuggestion","COMMON_EMAIL_TYPOS","isPlausibleEmail","setFieldState",code+"return validateEmail;")(email,help,()=>{},{"gmial.com":"gmail.com"},v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),()=>calls++);
 assert.equal(fn(),true);assert.equal(validity,"");assert.match(help.textContent,/İsteğe bağlı/);
 email.value="bad@";assert.equal(fn(),false);assert.ok(validity);
 email.value="test@gmial.com";assert.equal(fn(),false);assert.ok(validity);
 email.value="test@example.com";assert.equal(fn(),true);assert.equal(validity,"");
});
