import {buildCalendarSignal} from './evos-calendar-signal.mjs';
const $=id=>document.getElementById(id),status=$('status'),work=$('work');
const origin='https://xn--eliveterinerklinii-8ub94i.com';
const routes={appointments:'/.netlify/functions/appointments-desktop',publisher:'/.netlify/functions/evos-channel-status'};
const labels={new:'Yeni',callback:'Geri arama',contacted:'Görüşüldü',confirmed:'Onaylandı'};
const channelKeys=['website','facebook','instagram','youtube','gmb'];
let selected='appointments', busy=false, timer=null, generation=0;
const message=x=>{status.textContent=x};
const node=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
function identity(){return window.netlifyIdentity}
function card(title){const e=node('section',null,'card');e.append(node('h2',title));work.append(e);return e}
async function read(which){
 if(location.origin!==origin||!navigator.onLine||!Object.hasOwn(routes,which))throw Error('Unverified');
 const user=identity()?.currentUser();if(!user||typeof user.jwt!=='function')throw Error('Unauthorized');
 const token=await user.jwt();if(typeof token!=='string'||!token||token.length>16000)throw Error('Unauthorized');
 const res=await fetch(routes[which],{method:'GET',headers:{Accept:'application/json',Authorization:'Bearer '+token},redirect:'error',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('Unavailable');
 return res.json()
}
const safeId=x=>typeof x==='string'&&/^[0-9A-Za-z-]{10,140}$/.test(x);
async function publishSignal(list,g){
 const newIds=list.filter(x=>x.status==='new').map(x=>x.id);
 const hashes=await Promise.all(newIds.map(async id=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id)))).map(x=>x.toString(16).padStart(2,'0')).join('')));
 // Only hash-only list reaches the isolated desktop preload; no contacts, tokens or notes.
 const calendar=await buildCalendarSignal(list);
 if(g===generation&&identity()?.currentUser()&&navigator.onLine){document.dispatchEvent(new CustomEvent('elci-verified-appointment-summary',{detail:{available:true,complete:true,hashes}}));document.dispatchEvent(new CustomEvent('elci-verified-calendar-summary',{detail:calendar}))}
}
function unavailable(){document.dispatchEvent(new CustomEvent('elci-verified-appointment-summary',{detail:{available:false,complete:false,hashes:[]}}));document.dispatchEvent(new CustomEvent('elci-verified-calendar-summary',{detail:{state:identity()?.currentUser()?'unavailable':'signed-out',entries:[],pendingTime:null}}))}
async function refresh(){
 if(busy)return;busy=true;const g=generation,current=selected;let calendarVerified=false;
 try{
 if(!identity()?.currentUser())throw Error('Giriş gerekli');
 const x=await read('appointments');
 if(g!==generation)return;
 if(x.complete!==true||!Array.isArray(x.appointments)||x.appointments.length>250||x.appointments.some(a=>!safeId(a.id)||!Object.hasOwn(labels,a.status))||new Set(x.appointments.map(a=>a.id)).size!==x.appointments.length)throw Error('Incomplete');
 await publishSignal(x.appointments,g);calendarVerified=true;
 if(g!==generation)return;
 if(current==='appointments'){
 work.replaceChildren();const c=card('Açık randevular');message(x.appointments.length+' açık kayıt · '+x.appointments.filter(a=>a.status==='new').length+' yeni talep');
 if(!x.appointments.length)c.append(node('p','Doğrulanmış açık talep yok.'));
 for(const a of x.appointments){const r=node('div',null,'row');r.append(node('b',[a.species,a.service,a.requestedDate,a.requestedTime].filter(Boolean).join(' · ')),node('span',labels[a.status],'badge'));c.append(r)}
 c.append(node('p','Bu özet hasta sahibi iletişim bilgisini göstermez. Onay veya değişiklik için mevcut yönetim panelini kullanın.'));
 }else{
 const p=await read('publisher');if(g!==generation)return;
 if(p.mode!=='read-only-configuration'||p.externalSent!==false||!p.channels)throw Error('Invalid');
 work.replaceChildren();const c=card('Bağlı dijital kanallar');for(const k of channelKeys){const a=p.channels[k];const r=node('div',null,'row');r.append(node('b',a?.label||k),node('span',a?.ready===true?'Bağlantı hazır sinyali':a?.ready===false?'Bağlantı eksik':'Doğrulanamadı','badge'));c.append(r)}c.append(node('p','Bu durumlar hesap yapılandırmasına aittir; gerçek yayın teslimatı doğrulanmış değildir.'));message('Kanal durumu okundu.')
 }
 }catch{if(g===generation){work.replaceChildren();if(!calendarVerified)unavailable();message(calendarVerified?'Sosyal medya durumu doğrulanamadı; randevu bağlantısı korunuyor.':'Kaynak doğrulanamadı veya giriş gerekli. Sıfır talep varsayılmadı.')}}finally{busy=false;if(g!==generation&&identity()?.currentUser())queueMicrotask(refresh)}
}
function authChanged(){generation++;clearInterval(timer);work.replaceChildren();unavailable();const logged=!!identity()?.currentUser();$('login').hidden=logged;$('logout').hidden=!logged;message(logged?'Bağlantı denetleniyor...':'Giriş gerekli. Kayıt gösterilmiyor.');if(logged){refresh();timer=setInterval(refresh,60000)}}
window.addEventListener('load',()=>{const id=identity();if(!id){message('Kimlik aracı yüklenemedi.');return}id.on('init',authChanged);id.on('login',()=>{id.close();authChanged()});id.on('logout',authChanged);id.init();authChanged()});
$('login').addEventListener('click',()=>{try{identity().open('login')}catch{message('Giriş aracı yüklenemedi.')}});$('logout').addEventListener('click',()=>identity()?.logout());$('refresh').addEventListener('click',refresh);for(const k of ['appointments','publisher'])$(k).addEventListener('click',()=>{selected=k;generation++;work.replaceChildren();refresh()});
