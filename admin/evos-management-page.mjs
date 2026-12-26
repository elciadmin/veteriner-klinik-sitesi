import {buildCalendarSignal} from './evos-calendar-signal.mjs';
import {sections,renderWorkspace} from './evos-management-workspace.mjs';
import {editorTarget} from './evos-editor-routing.mjs';
import {composerDirty,clearComposer} from './evos-publication-composer.mjs';
import {contentDraftDirty,clearContentDrafts} from './evos-content-draft-editor.mjs';
const $=id=>document.getElementById(id),status=$('status'),work=$('work');
const origin='https://xn--eliveterinerklinii-8ub94i.com';
const routes={appointments:'/.netlify/functions/appointments-desktop',publisher:'/.netlify/functions/evos-channel-status',history:'/.netlify/functions/publisher',content:'/.netlify/functions/evos-content-summary',backups:'/.netlify/functions/admin-backups?summary=1',publication:'/.netlify/functions/evos-desktop-publisher',trash:'/.netlify/functions/evos-appointment-trash'};
const labels={new:'Yeni',callback:'Geri arama',contacted:'Görüşüldü',confirmed:'Onaylandı'};
const channelKeys=['website','facebook','instagram','youtube','gmb'];
let selected='appointments', busy=false, timer=null, generation=0, editing=false;
const message=x=>{status.textContent=x};
const node=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
function identity(){return window.netlifyIdentity}
function card(title){const e=node('section',null,'card');e.append(node('h2',title));work.append(e);return e}
async function request(which,{method='GET',body,query}={}){
 if(location.origin!==origin||!navigator.onLine)throw Error('Unverified');
 const path=which==='detail'?'/.netlify/functions/evos-appointment-detail':routes[which];
 if(!path||!['GET','PATCH','POST'].includes(method)||method==='POST'&&which!=='publication'||method==='PATCH'&&!['appointments','trash'].includes(which)||query&&!['detail','content'].includes(which))throw Error('Unverified');
 const user=identity()?.currentUser();if(!user||typeof user.jwt!=='function')throw Error('Unauthorized');
 const token=await user.jwt();if(typeof token!=='string'||!token||token.length>16000)throw Error('Unauthorized');
 const url=new URL(path,origin);if(query){if(which==='content'&&!['blog','announcements','faq'].includes(query))throw Error('Invalid collection');url.searchParams.set(which==='content'?'type':'id',query)}
 const res=await fetch(url.href,{method,headers:{Accept:'application/json',Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Object.assign(Error('Unavailable'),{status:res.status});return res.json()
}
const read=(which,options)=>request(which,options);
const publicPaths=new Set(['/assets/data/services.json','/assets/data/faq.json','/assets/data/reviews.json','/assets/data/successStories.json','/assets/data/instagram-manual.json','/assets/data/site-settings.json']);
async function readPublic(path){if(!identity()?.currentUser()||location.origin!==origin||!navigator.onLine||!publicPaths.has(path))throw Error('Unverified');const res=await fetch(new URL(path,origin).href,{method:'GET',redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Unavailable');return res.json()}

function button(label,fn){const b=node('button',label);b.type='button';b.addEventListener('click',fn);return b}
function closeDetail(){editing=false;generation++;work.replaceChildren();refresh()}
const trashReasons={spam:'Sahte / spam',mockery:'Alay / kötüye kullanım',duplicate:'Tekrarlanan talep',invalid:'Geçersiz talep',other:'Diğer'};
async function trashView(){
 if(editing||busy)return;editing=true;const g=++generation;work.replaceChildren();message('Çöp kutusu doğrulanıyor.');
 try{
 const v=await read('trash');if(g!==generation||v.ownerOnly!==true||v.complete!==true||v.externalSent!==false||!Array.isArray(v.appointments)||v.appointments.length>250||v.appointments.some(a=>!safeId(a.id)||typeof a.version!=='string'||a.status!=='trashed'||!Object.hasOwn(trashReasons,a.reason)||!Object.hasOwn(labels,a.priorStatus)))throw Error('Unavailable');
 const c=card('Randevu çöp kutusu');c.append(button('Listeye dön',closeDetail),node('p','Kalıcı silme yoktur. Geri alınan onaylı kayıtların saatleri yeniden onay gerektirir. Önceden gönderilen e-postalar değişmez.'));
 if(!v.appointments.length)c.append(node('p','Çöp kutusu boş.'));
 for(const a of v.appointments){const r=node('div',null,'row');const info=node('div');info.append(node('b',[a.species,a.service,a.requestedDate,a.requestedTime].filter(Boolean).join(' · ')),node('p',trashReasons[a.reason]+' · Önceki durum: '+labels[a.priorStatus]+' · '+a.trashedAt+' · '+a.id.slice(-12)));const restore=button('Geri al',async()=>{
 if(restore.disabled||!window.confirm(a.priorStatus==='confirmed'?'Bu kayıt geri aramaya dönecek; önceki saat için yeniden onay gerekir. Geri alınsın mı?':'Bu randevu talebi açık listeye geri alınsın mı?'))return;
 restore.disabled=true;message('Geri alma doğrulanıyor.');
 try{const result=await request('trash',{method:'PATCH',body:{id:a.id,expectedVersion:a.version,action:'restore',reason:null,requestId:crypto.randomUUID(),confirmedByUser:true}});if(result.externalSent!==false||result.action!=='restore'||result.appointment?.id!==a.id||result.appointment.status!==(a.priorStatus==='confirmed'?'callback':a.priorStatus))throw Error('Uncertain');if(g===generation){editing=false;generation++;work.replaceChildren();message('Randevu geri alındı. Dış mesaj gönderilmedi.');await refresh()}}
 catch(e){if(g===generation){message(e.status===409?'Kayıt değişti; listeyi tekrar açın.':'Geri alma doğrulanamadı; yeniden açıp durumu kontrol edin. Otomatik tekrar yok.');restore.disabled=true}}
 });r.append(info,restore);c.append(r)}message(v.appointments.length+' kayıt · yalnız klinik sahibi.');
 }catch{if(g===generation){work.replaceChildren();message('Çöp kutusu doğrulanamadı veya sahip yetkisi gerekli.');card('Randevu çöp kutusu').append(button('Listeye dön',closeDetail))}}
}
async function detail(id){
 if(editing||busy||!safeId(id))return;editing=true;const g=++generation;work.replaceChildren();message('Seçili kayıt doğrulanıyor.');
 try{
 const d=await request('detail',{query:id});if(g!==generation||d.id!==id||typeof d.version!=='string'||!d.version||!Object.hasOwn(labels,d.status))throw Error('Unverified');
 const c=card('Randevu ayrıntısı');c.append(node('p','Hasta sahibi: '+d.ownerName),node('p','Hayvan: '+d.petName+' · '+d.species),node('p','Telefon: '+d.phone),node('p',d.service+' · '+d.requestedDate+' · '+d.requestedTime),node('p','Durum: '+labels[d.status]));
 const date=node('input');date.type='date';date.value=d.confirmedDate||d.requestedDate||'';const time=node('input');time.type='time';time.value=/^\d{2}:\d{2}$/.test(d.confirmedTime)?d.confirmedTime:'';
 const dl=node('label','Onay tarihi');dl.append(date);const tl=node('label','Onay saati');tl.append(time);c.append(dl,tl);
 const confirmBox=node('input');confirmBox.type='checkbox';const cl=node('label','Bu kayıt için seçtiğim kararı doğruluyorum. Dış mesaj gönderilmez.');cl.prepend(confirmBox);c.append(cl);
 const actions=node('div',null,'row');actions.append(button('Geri dön',closeDetail));let submitting=false;
 for(const [decision,label] of [['confirmed','Onayla'],['callback','Geri arama gerekli'],['cancelled','Randevuyu reddet']])actions.append(button(label,async()=>{
 if(submitting||!confirmBox.checked){message('Karar vermeden önce doğrulama kutusunu işaretleyin.');return}
 if(decision==='confirmed'&&(!date.value||!time.value)){message('Onay tarihi ve saati gerekli.');return}
 submitting=true;for(const b of actions.querySelectorAll('button'))b.disabled=true;message('Karar işleniyor...');
 try{const v=await request('appointments',{method:'PATCH',body:{id,expectedVersion:d.version,status:decision,requestId:crypto.randomUUID(),confirmedByUser:true,confirmedDate:decision==='confirmed'?date.value:null,confirmedTime:decision==='confirmed'?time.value:null}});if(v.externalSent!==false||v.appointment?.id!==id||v.appointment?.status!==decision)throw Error('Belirsiz sonuç');if(g!==generation)return;editing=false;generation++;work.replaceChildren();message('Karar kaydedildi. Dış mesaj gönderilmedi.');await refresh()}
 catch(e){if(g===generation){message(e.status===409?'Kayıt değişti. Yeniden açıp kontrol edin.':e.status===423?'Randevu yazma bağlantısı henüz açılmadı.':'Karar doğrulanamadı. Yenileyip mevcut durumu kontrol edin; otomatik tekrar yapılmaz.');for(const b of actions.querySelectorAll('button'))b.disabled=b.textContent!=='Geri dön';}}
 }));c.append(actions);
 if(d.canTrash===true){
 const box=node('div',null,'card'),heading=node('h3','Sahte / alay amaçlı talebi çöp kutusuna taşı'),reason=node('select');for(const [value,label] of [['','Gerekçe seçin'],...Object.entries(trashReasons)]){const o=node('option',label);o.value=value;reason.append(o)}
 const rl=node('label','Gerekçe');rl.append(reason);const verify=node('input');verify.type='checkbox';const vl=node('label','Bu seçili kaydı çöp kutusuna taşımayı onaylıyorum.');vl.prepend(verify);
 const remove=button('Çöp kutusuna taşı',async()=>{if(submitting||!verify.checked||!Object.hasOwn(trashReasons,reason.value)){message('Gerekçe ve açık çöp kutusu onayı gerekli.');return}submitting=true;remove.disabled=true;for(const b of actions.querySelectorAll('button'))b.disabled=true;message('Talep çöpe taşınıyor.');
 try{const v=await request('trash',{method:'PATCH',body:{id,expectedVersion:d.version,action:'trash',reason:reason.value,requestId:crypto.randomUUID(),confirmedByUser:true}});if(v.externalSent!==false||v.action!=='trash'||v.appointment?.id!==id||v.appointment.status!=='trashed')throw Error('Uncertain');if(g===generation){editing=false;generation++;work.replaceChildren();message('Talep çöp kutusuna taşındı; dış mesaj gönderilmedi.');await refresh()}}
 catch(e){if(g===generation){message(e.status===409?'Kayıt değişti; yeniden açıp kontrol edin.':'Çöp kutusu işlemi doğrulanamadı; otomatik tekrar yok.');for(const b of actions.querySelectorAll('button'))b.disabled=b.textContent!=='Geri dön';}}
 });reason.addEventListener('change',()=>{verify.checked=false});box.append(heading,node('p','Kayıt aktif listeden ve onaylı takvimden çıkar; denetim izi kalır ve geri alınabilir.'),rl,vl,remove);c.append(box)
 }
 message('Ayrıntı gösteriliyor · yalnız bu yetkili ekran.');
 }catch{if(g===generation){editing=false;work.replaceChildren();message('Ayrıntılar doğrulanamadı.');const c=card('Randevu talebi');c.append(button('Listeye dön',closeDetail))}}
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
 if(busy||editing)return;busy=true;const g=generation,current=selected;let calendarVerified=false;
 try{
 if(!identity()?.currentUser())throw Error('Giriş gerekli');
 const x=await read('appointments');
 if(g!==generation)return;
 if(x.complete!==true||!Array.isArray(x.appointments)||x.appointments.length>250||x.appointments.some(a=>!safeId(a.id)||!Object.hasOwn(labels,a.status))||new Set(x.appointments.map(a=>a.id)).size!==x.appointments.length)throw Error('Incomplete');
 await publishSignal(x.appointments,g);calendarVerified=true;
 if(g!==generation)return;
 if(current==='appointments'){
 work.replaceChildren();const c=card('Açık randevular');if(x.canTrash===true)c.append(button('Randevu çöp kutusu',trashView));message(x.appointments.length+' açık kayıt · '+x.appointments.filter(a=>a.status==='new').length+' yeni talep');
 if(!x.appointments.length)c.append(node('p','Doğrulanmış açık talep yok.'));
 for(const a of x.appointments){const r=node('div',null,'row');r.append(node('b',[a.species,a.service,a.requestedDate,a.requestedTime].filter(Boolean).join(' · ')),node('span',labels[a.status],'badge'),button('Detayı aç',()=>detail(a.id)));c.append(r)}
 c.append(node('p','Özet kişisel iletişim bilgisi göstermez. Yetkili ayrıntı ekranından karar verilebilir; yazma bağlantısı yalnız doğrulanırsa açılır.'));
 }else if(current==='publisher'){
 const p=await read('publisher');if(g!==generation)return;
 if(p.mode!=='read-only-configuration'||p.externalSent!==false||!p.channels)throw Error('Invalid');
 work.replaceChildren();const c=card('Bağlı dijital kanallar');for(const k of channelKeys){const a=p.channels[k];const r=node('div',null,'row');r.append(node('b',a?.label||k),node('span',a?.ready===true?'Bağlantı hazır sinyali':a?.ready===false?'Bağlantı eksik':'Doğrulanamadı','badge'));c.append(r)}c.append(node('p','Bu durumlar hesap yapılandırmasına aittir; gerçek yayın teslimatı doğrulanmış değildir.'));message('Kanal durumu okundu.')
 }else{
 if(work.children.length&&(current==='publications'&&composerDirty()||contentDraftDirty(current)))return;
 const content=await renderWorkspace(current,{read,readPublic,appointments:x.appointments});if(g!==generation||!identity()?.currentUser())return;work.replaceChildren(content);if(current==='archive'&&x.canTrash===true)card('Randevu çöp kutusu').append(button('Çöp kutusunu aç',trashView));message(sections[current]+' · güvenli kaynak okuması; yazma kapalı.');
 }
 }catch{if(g===generation){work.replaceChildren();if(!calendarVerified)unavailable();message(calendarVerified?'Seçili bölüm doğrulanamadı; randevu bağlantısı korunuyor.':'Kaynak doğrulanamadı veya giriş gerekli. Sıfır talep varsayılmadı.')}}finally{busy=false;if(g!==generation&&identity()?.currentUser())queueMicrotask(refresh)}
}
function authChanged(){editing=false;generation++;clearInterval(timer);work.replaceChildren();unavailable();const logged=!!identity()?.currentUser();if(!logged){clearComposer();clearContentDrafts()}$('login').hidden=logged;$('logout').hidden=!logged;message(logged?'Bağlantı denetleniyor...':'Giriş gerekli. Kayıt gösterilmiyor.');if(logged){refresh();timer=setInterval(refresh,60000)}}
window.addEventListener('load',()=>{const id=identity();if(!id){message('Kimlik aracı yüklenemedi.');return}id.on('init',authChanged);id.on('login',()=>{id.close();authChanged()});id.on('logout',authChanged);id.init();authChanged()});
$('login').addEventListener('click',()=>{try{identity().open('login')}catch{message('Giriş aracı yüklenemedi.')}});$('logout').addEventListener('click',()=>identity()?.logout());$('refresh').addEventListener('click',refresh);for(const k of Object.keys(sections)){const b=$(k);if(!b)continue;b.addEventListener('click',()=>{const target=editorTarget(k);const desktop=/Electron/i.test(navigator.userAgent||'');if(target&&identity()?.currentUser()&&(!desktop||document.documentElement.dataset.evosEditors==='true')){location.assign(target);return}selected=k;editing=false;generation++;work.replaceChildren();for(const item of Object.keys(sections))$(item)?.setAttribute?.('aria-pressed',String(item===k));refresh()})} $('appointments')?.setAttribute?.('aria-pressed','true');
