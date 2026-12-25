const drafts=new Map();
const names={blog:'Blog yazısı',announcements:'Duyuru',faq:'Sık sorulan soru'};
const el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e};
const blank=()=>({title:'',summary:'',body:'',date:'',category:'',species:'Genel'});
export const contentDraftDirty=type=>drafts.has(type)&&Object.values(drafts.get(type)).some(Boolean)&&['title','summary','body','date','category'].some(k=>drafts.get(type)[k]);
export function clearContentDrafts(){drafts.clear()}
export function contentDraftEditor(type){
 if(!Object.hasOwn(names,type))throw Error('Unknown collection');
 const d=drafts.get(type)||blank();drafts.set(type,d);
 const c=el('section');c.className='card';c.append(el('h2',names[type]+' hazırla'),el('p','Taslağı ve yayın önizlemesini bu ekranda hazırlayın. Henüz mevcut site kaydına yazılmaz; oturum kapanırsa bu geçici taslak silinir.'));
 const notice=el('p');notice.className='workspace-note';const box=el('div');
 function field(key,label,area=false,inputType='text'){
  const l=el('label',label),input=el(area?'textarea':'input');if(!area)input.type=inputType;input.value=d[key];input.maxLength=area?60000:300;input.addEventListener('input',()=>{d[key]=input.value;box.replaceChildren();notice.textContent='Taslak değişti; yeniden önizleyin.'});l.append(input);c.append(l);
 }
 field('title',type==='faq'?'Soru':'Başlık');if(type==='blog')field('summary','Kısa açıklama',true);
 field('body',type==='faq'?'Yanıt':type==='announcements'?'Duyuru metni':'Makale metni',true);
 if(type!=='faq')field('date','Planlanan yayın tarihi (Türkiye saati)',false,'datetime-local');
 if(type!=='announcements'){field('category','Kategori');field('species','Hayvan türü');}
 const preview=el('button','Taslağı önizle');preview.type='button';preview.addEventListener('click',()=>{box.replaceChildren();if(!d.title.trim()||!d.body.trim()){notice.textContent='Başlık/soru ve metin gerekli.';return}const h=el('article');h.className='card';h.append(el('h2',d.title));if(d.summary)h.append(el('p',d.summary));h.append(el('p',d.body),el('small',d.date?'Planlanan: '+d.date:'Yayın zamanı belirlenmedi'));box.append(h);notice.textContent='Önizleme hazır; web sitesine gönderilmedi.'});c.append(preview,notice,box);return c;
}
