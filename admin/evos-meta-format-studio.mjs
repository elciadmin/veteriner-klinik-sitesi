import {uploadLargeVideo} from './evos-large-video-uploader.mjs';
import {adaptFormatPhoto} from './evos-meta-media-fit.mjs';
const ROOT=document.getElementById('evosMetaStudio');
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
let epoch=0, active=false, urls=[];
const revoke=()=>{for(const u of urls)URL.revokeObjectURL(u);urls=[]};
async function api(path,{method='GET',body,headers={}}={}){
 const user=window.netlifyIdentity?.currentUser();if(!user)throw Error('Giriş gerekli.');
 const token=await user.jwt(),res=await fetch(path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/json',...headers},...(body?{body}:{}),credentials:'same-origin',cache:'no-store',redirect:'error'});
 let value;try{value=await res.json()}catch{throw Error('Sonuç doğrulanamadı.');}
 if(!res.ok)throw Error(value.error||'Sonuç doğrulanamadı.');return value;
}
const statusPath='/.netlify/functions/evos-meta-format-publish',mediaPath='/.netlify/functions/evos-approved-media';
function control(parent,label,tag='select',type){const wrap=el('label',label),e=el(tag);if(type)e.type=type;wrap.append(e);parent.append(wrap);return e}
function button(parent,label,fn){const b=el('button',label,'outline');b.type='button';b.addEventListener('click',fn);parent.append(b);return b}
function option(select,value,label){const o=el('option',label);o.value=value;select.append(o)}
function showError(n,e){n.textContent=String(e?.message||'İşlem doğrulanamadı').slice(0,250)}
async function init(){
 if(!ROOT)return;const my=++epoch;revoke();active=false;ROOT.replaceChildren(el('h2','Reels · Hikâye · Kaydırmalı gönderi'),el('p','Instagram ve Facebook için yayın biçimini ayrı seç. Dosyalar yalnızca açık onay verildikten sonra yüklenir.'));
 if(!window.netlifyIdentity?.currentUser()){ROOT.append(el('p','Yetkili giriş gerekli.'));return}
 let cfg;try{cfg=await api(statusPath)}catch(e){if(my===epoch)ROOT.append(el('p','Format bağlantısı doğrulanamadı.'));return}if(my!==epoch)return;
 const form=el('div',null,'evos-meta-form'),channel=control(form,'Platform'),fmt=control(form,'Yayın biçimi');
 option(channel,'instagram','Instagram');option(channel,'facebook','Facebook');
 const caption=control(form,'Gönderi metni (Hikâyede boş bırakın)','textarea');caption.maxLength=5000;
 const files=control(form,'JPG/PNG/WEBP (4 MiB) veya MP4 (18 MiB)','input','file');files.multiple=true;files.accept='image/jpeg,image/png,image/webp,video/mp4';
 const label=el('label','Bu video yapay zekâ ile oluşturuldu/düzenlendi.'),ai=el('input');ai.type='checkbox';label.prepend(ai);form.append(label);
 const disclosure=el('label','Facebook Reels herkese açık olarak paylaşılacaktır; paylaşım koşullarını ve hedef kitleyi kabul ediyorum.'),sharing=el('input');sharing.type='checkbox';disclosure.prepend(sharing);form.append(disclosure);
 const note=el('div',null,'publisher-advanced-note');const previews=el('div',null,'evos-meta-preview-grid'),actions=el('div');form.append(note,previews,actions);ROOT.append(form);
 let prepared=null,journal=null;
 const controls=[channel,fmt,caption,files,ai,sharing];
 function lock(value){active=value;for(const e of controls)e.disabled=value||!!journal}
 function invalid(){if(active)return;prepared=null;previews.replaceChildren();revoke();submit.disabled=true;approved.checked=false;approved.disabled=true;resume.hidden=true;journal=null}
 function fs(){return cfg.formats[channel.value]||[]}
 function update(){fmt.replaceChildren();for(const x of fs())option(fmt,x.key,x.label);changed()}
 function changed(){invalid();const f=fs().find(x=>x.key===fmt.value);note.textContent=(f?'Medya: '+f.min+'–'+f.max+' adet. ':'')+(cfg.ready[channel.value]?'Hesap bağlantısı hazır sinyali. ':'Hesap bağlantısı eksik. ')+(cfg.enabled?'Onay sonrası gönderilebilir.':'Canlı format gönderimi henüz kapalı.');disclosure.hidden=!(channel.value==='facebook'&&fmt.value==='reel')}
 const preview=button(actions,'Dosyaları önizle',async()=>{
  invalid();const f=fs().find(x=>x.key===fmt.value),selected=[...files.files];if(!f||selected.length<f.min||selected.length>f.max){note.textContent='Seçilen medya adedi yanlış.';return}
  if(fmt.value==='story'&&caption.value.trim()){note.textContent='Hikâye yazısı görsel/video içine hazırlanmalı.';return}
  if(channel.value==='facebook'&&fmt.value==='reel'&&!sharing.checked){note.textContent='Facebook Reels paylaşım onayı gerekli.';return}
  const ready=[];lock(true);preview.disabled=true;try{for(const m of selected){const kind=['image/jpeg','image/png','image/webp'].includes(m.type)?'image':m.type==='video/mp4'?'video':'';if(!f.media.includes(kind)||m.size<1||kind==='video'&&m.size>18*1024*1024)throw Error('Medya türü veya video için 18 MiB sınırı uygun değil.');ready.push(kind==='image'?await adaptFormatPhoto(m,channel.value,fmt.value):m)}}catch(e){showError(note,e);return}finally{lock(false);preview.disabled=false}
  prepared={channel:channel.value,format:fmt.value,caption:caption.value.trim(),media:ready,sharingDisclosureAccepted:sharing.checked,aiDisclosure:ai.checked};
  for(const [i,m] of ready.entries()){const card=el('div',null,'card'),u=URL.createObjectURL(m);urls.push(u);const media=el(m.type==='image/jpeg'?'img':'video');media.src=u;media.style.maxWidth='100%';media.style.maxHeight='220px';if(m.type==='video/mp4'){media.controls=true;media.muted=true;media.preload='metadata'}else media.alt='Önizleme '+(i+1);card.append(el('b',String(i+1)+'. '+m.name),media,el('small',(m.size/1024/1024).toFixed(2)+' MiB'));previews.append(card)}
  note.textContent='Önizleme hazır. Son onaydan önce hiçbir dosya gönderilmedi.';
  approved.disabled=!cfg.enabled||!cfg.ready[prepared.channel];
 });
 const aLabel=el('label','Seçilen dosyaların yayın izni tamam. Bu dosyaları yükle ve seçilen platformda şimdi yayınla.'),approved=el('input');approved.type='checkbox';approved.disabled=true;aLabel.prepend(approved);actions.append(aLabel);
 const submit=button(actions,'Onayla ve yayınla',async()=>{
  if(!prepared||!approved.checked||!cfg.enabled||active)return;
  const p=prepared;submit.disabled=true;approved.disabled=true;lock(true);preview.disabled=true;note.textContent='Onaylanmış medya doğrulanıyor…';
  try{
   const assets=[];for(const m of p.media){const a=m.size>4*1024*1024?await uploadLargeVideo(m,p=>note.textContent='Video parçaları '+p.part+'/'+p.total+'…'):await api(mediaPath,{method:'POST',body:m,headers:{'Content-Type':m.type,'X-EVOS-Media-Approved':'yes'}});assets.push({id:a.id,secret:a.secret})}
   journal={publicationId:crypto.randomUUID(),channel:p.channel,format:p.format,caption:p.caption,assets,confirmedByUser:true,sharingDisclosureAccepted:p.sharingDisclosureAccepted,aiDisclosure:p.aiDisclosure};
   const p=journal;try{const r=await api(statusPath,{method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'application/json'}});journal={publicationId:p.publicationId,resume:true};showResult(r)}finally{if(journal)journal={publicationId:p.publicationId,resume:true}}
  }catch(e){showError(note,e);if(journal){note.textContent+=' Sonuç belirsizse yeni yayın başlatmayın.';resume.hidden=false}}
  finally{lock(false);preview.disabled=!!journal}
 });
 submit.disabled=true;approved.addEventListener('change',()=>submit.disabled=!prepared||!approved.checked||!cfg.enabled||active);
 const resume=button(actions,'Aynı yayının durumunu kontrol et',async()=>{if(!journal||active)return;lock(true);submit.disabled=true;resume.disabled=true;try{const r=await api(statusPath,{method:'POST',body:JSON.stringify(journal),headers:{'Content-Type':'application/json'}});showResult(r)}catch(e){showError(note,e)}finally{lock(false);resume.disabled=false}});
 resume.hidden=true;
 const history=el('section',null,'card');history.append(el('h3','Formatlı yayın geçmişi'));if(cfg.historyComplete!==true)history.append(el('p','Yayın geçmişi tam doğrulanamadı.'));for(const x of cfg.history||[]){const row=el('div',null,'row');row.append(el('b',String(x.channel)+' · '+String(x.format)),el('small',String(x.createdAt||'')+' · '+String(x.state||'')));if(['prepared','processing'].includes(x.state)){button(row,'Aynı yayını kontrol et',()=>{if(active)return;journal={publicationId:x.publicationId,resume:true};lock(false);resume.hidden=false;resume.click()})}history.append(row)}ROOT.append(history);
 function showResult(r){if(r.state==='published'){note.textContent='Yayın doğrulandı. Platform kayıt kimliği: '+r.id;resume.hidden=true;journal=null}else if(r.state==='processing'){note.textContent='Platform işliyor. Aynı yayın için durumu kontrol edin; yeniden gönderim yok.';resume.hidden=false}else{note.textContent='Yayın sonucu doğrulanmadı veya inceleme gerekiyor. Platform geçmişini kontrol etmeden yeniden gönderim yapmayın.';resume.hidden=true;if(r.state==='failed')journal=null}}
 channel.addEventListener('change',update);fmt.addEventListener('change',changed);caption.addEventListener('input',invalid);files.addEventListener('change',invalid);ai.addEventListener('change',invalid);sharing.addEventListener('change',invalid);update();
}
window.addEventListener('load',()=>{const id=window.netlifyIdentity;if(id){id.on('login',init);id.on('logout',()=>{epoch++;revoke();ROOT?.replaceChildren(el('p','Yetkili giriş gerekli.'))})}init()});
