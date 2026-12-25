const channels=[['website','Web sitesi'],['facebook','Facebook'],['instagram','Instagram'],['youtube','YouTube'],['gmb','Google İşletme']];
const blank=()=>({title:'',text:'',mediaUrl:'',publishAt:'',youtubePrivacy:'public',channels:[],channelTexts:{},channelTitles:{},channelMediaUrls:{}});
let draft=blank(),dirty=false;
export const composerDirty=()=>dirty;
export function clearComposer(){draft=blank();dirty=false}
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
function field(host,name,value,onInput,{type='text',area=false,max=5000}={}){const label=el('label',name),input=el(area?'textarea':'input');if(!area)input.type=type;input.maxLength=max;input.value=value||'';input.addEventListener('input',()=>onInput(input.value));label.append(input);host.append(label);return input}
export function buildPublishPayload(value){
 if(!value.title?.trim()||!value.text?.trim()||!Array.isArray(value.channels)||!value.channels.length)throw Error('Başlık, metin ve en az bir kanal gerekli.');
 const payload={...value,title:value.title.trim(),text:value.text.trim(),publicationId:crypto.randomUUID()};
 if(value.publishAt){if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value.publishAt))throw Error('Tarih ve saat geçersiz.');const d=new Date(value.publishAt+':00+03:00');if(!Number.isFinite(d.getTime())||d.getTime()<=Date.now())throw Error('İleri bir tarih seçin.');payload.publishAt=d.toISOString()}
 else delete payload.publishAt;
 return payload;
}
export function publicationComposer({enabled,publish}){
 const card=el('section',null,'card');card.append(el('h2','Yeni yayın hazırlığı'),el('p','Başlık, kanal metinleri, medya bağlantısı ve Türkiye saatiyle planı düzenleyin. Önizleme onay olmadan gönderim yapmaz.'));
 const previews=el('div'),notice=el('p',enabled?'Yayın gönderimi yalnız son onaydan sonra çalışır.':'Güvenli gönderim henüz kapalı; taslak ve önizleme yapılabilir.','workspace-note');
 let snapshot=null,submitting=false;
 function changed(){dirty=true;snapshot=null;previews.replaceChildren();notice.textContent='Taslak değişti. Tekrar önizleme oluşturun.'}
 const set=(key,value)=>{draft[key]=value;changed()};
 field(card,'Başlık',draft.title,v=>set('title',v),{max:180});field(card,'Ortak yayın metni',draft.text,v=>set('text',v),{area:true,max:5000});field(card,'Ortak medya bağlantısı (isteğe bağlı)',draft.mediaUrl,v=>set('mediaUrl',v),{type:'url',max:3000});
 const selectors=el('div',null,'channel-picks');for(const [key,title] of channels){const label=el('label',title),box=el('input');box.type='checkbox';box.checked=draft.channels.includes(key);box.addEventListener('change',()=>{draft.channels=box.checked?[...draft.channels,key]:draft.channels.filter(k=>k!==key);changed()});label.prepend(box);selectors.append(label)}card.append(selectors);
 const custom=el('details');custom.append(el('summary','Kanala özel başlık, metin ve medya'));for(const [key,title] of channels){const item=el('section',null,'card');item.append(el('h3',title));for(const [prop,label,area] of [['channelTitles','Başlık',false],['channelTexts','Metin',true],['channelMediaUrls','Medya bağlantısı',false]])field(item,label,draft[prop][key],v=>{draft[prop][key]=v;changed()},{area,max:area?5000:3000});custom.append(item)}card.append(custom);
 field(card,'Planlama zamanı (Türkiye; boşsa şimdi)',draft.publishAt,v=>set('publishAt',v),{type:'datetime-local'});
 const privacy=el('label','YouTube görünürlüğü'),select=el('select');for(const [key,title] of [['public','Herkese açık'],['unlisted','Liste dışı'],['private','Özel']]){const o=el('option',title);o.value=key;select.append(o)}select.value=draft.youtubePrivacy;select.addEventListener('change',()=>set('youtubePrivacy',select.value));privacy.append(select);card.append(privacy);
 const preview=el('button','Önizle');preview.type='button';preview.addEventListener('click',()=>{
  previews.replaceChildren();snapshot=null;try{snapshot=buildPublishPayload(draft)}catch(e){notice.textContent=e.message;return}
  let p=snapshot;for(const [key,title] of channels.filter(([k])=>p.channels.includes(k))){const r=el('section',null,'card');r.append(el('h3',title),el('b',p.channelTitles[key]||p.title),el('p',p.channelTexts[key]||p.text),el('small',p.channelMediaUrls[key]||p.mediaUrl||'Medya seçilmedi'));previews.append(r)}
  const l=el('label',p.publishAt?'Bu içeriği seçilen tarih ve kanallarda yayımlanmak üzere planlamayı onaylıyorum.':'Bu içeriği seçilen kanallarda şimdi yayımlamayı onaylıyorum.'),box=el('input');box.type='checkbox';l.prepend(box);const submit=el('button',p.publishAt?'Onayla ve planla':'Onayla ve yayınla');submit.type='button';submit.disabled=true;box.disabled=!enabled;box.addEventListener('change',()=>submit.disabled=!enabled||!box.checked);
  submit.addEventListener('click',async()=>{if(!enabled||!box.checked||submitting||snapshot!==p)return;submitting=true;submit.disabled=true;preview.disabled=true;try{const result=await publish({...p,confirmedByUser:true});notice.textContent=result.scheduled===true?'Planlı yayın kaydedildi.':'Yayın yanıtı alındı; geçmişten kanal sonuçlarını kontrol edin.';clearComposer();snapshot=null;box.disabled=true;dirty=false}catch{notice.textContent='Sonuç doğrulanamadı. Geçmişi kontrol etmeden yeniden göndermeyin.'}finally{submitting=false;preview.disabled=false}});
  previews.append(l,submit);notice.textContent=enabled?'Önizleme hazır. Ayrı onay gerekli.':'Önizleme hazır. Canlı gönderim kapalı.';
 });card.append(preview,notice,previews);return card;
}
