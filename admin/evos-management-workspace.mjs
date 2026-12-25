import {contentDraftEditor} from './evos-content-draft-editor.mjs';
import {publicationComposer} from './evos-publication-composer.mjs';
export const sections=Object.freeze({
 overview:'Genel Bakış',appointments:'Randevular',publisher:'Kanal Bağlantıları',publications:'Yayın Merkezi',calendar:'İçerik Planı',
 blog:'Blog Yazıları',announcements:'Duyurular',faq:'SSS Arşivi',home:'Ana Sayfa Düzeni',homefaq:'Ana Sayfadaki SSS',services:'Hizmetler',reviews:'Yorum Arşivi',homereviews:'Ana Sayfadaki Yorumlar',stories:'Başarı Hikâyeleri',instagram:'Instagram Galerisi',media:'Görseller',finance:'Finans Yönetimi',archive:'Arşiv ve Çöp Kutusu',settings:'Ayarlar ve Güvenlik'
});
const pubRoutes=Object.freeze({services:'/assets/data/services.json',homefaq:'/assets/data/faq.json',homereviews:'/assets/data/reviews.json',stories:'/assets/data/successStories.json',instagram:'/assets/data/instagram-manual.json',home:'/assets/data/site-settings.json'});
const statusLabels={trash:'Çöp kutusu',archive:'Arşiv',published:'Yayında',scheduled:'Planlandı',draft:'Taslak / yayında değil'};
const labelChannel={website:'Web sitesi',facebook:'Facebook',instagram:'Instagram',youtube:'YouTube',gmb:'Google İşletme'};
const textValue=(x,max=200)=>String(x??'').slice(0,max);
function arr(x){if(!Array.isArray(x))throw Error('Kaynak biçimi doğrulanamadı');return x}
function make(tag,txt,cls){const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n}
function panel(host,title,note){const c=make('section',null,'card');c.append(make('h2',title));if(note)c.append(make('p',note));host.append(c);return c}
function row(c,title,detail,badge){const r=make('div',null,'row');r.append(make('b',textValue(title)||'Başlık yok'));if(detail)r.append(make('small',textValue(detail)));if(badge)r.append(make('span',textValue(badge),'badge'));c.append(r)}
function date(x){const d=new Date(x);return x&&Number.isFinite(d.getTime())?d.toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):''}
function note(c,txt){c.append(make('p',txt,'workspace-note'))}
function contentRows(c,items){if(!items.length)note(c,'Doğrulanmış kaynakta kayıt yok.');for(const x of items)row(c,x.title,date(x.date),statusLabels[x.status]||'Durum doğrulanamadı')}
async function content(read,type){const res=await read('content',{query:type});if(res.complete!==true||res.type!==type||res.source!=='runtime-cms'||res.externalSent!==false)throw Error('Kaynak doğrulanamadı');return arr(res.items)}
async function publisher(read){const res=await read('history');if(res.mode!=='one-click-publisher-v3-rules')throw Error('Yayın kaynağı doğrulanamadı');return res}
function publications(c,data){if(data.historyNotice)note(c,'Yayın geçmişi eksik veya doğrulanamadı.');else if(!arr(data.history).length)note(c,'Doğrulanmış yayın geçmişi boş.');else for(const x of arr(data.history)){row(c,x.payload?.title||'Yayın',date(x.createdAt),x.pending?'Belirsiz':x.complete?'Tamamlandı':'Kısmi');note(c,(x.results||[]).map(r=>(labelChannel[r.channel]||'Kanal')+': '+(r.ok?'başarılı':r.skipped?'atlandı':'kontrol gerekli')).join(' · ')||'Kanal sonucu yok.')}}
function schedule(c,data){note(c,data.schedulerEnabled===true?'Planlama yapılandırması etkin.':'Otomatik gönderim kapalı.');if(data.schedulerNotice)note(c,textValue(data.schedulerNotice,400));if(!arr(data.scheduled).length)note(c,'Kaynakta görünen planlı yayın yok; durum mesajını kontrol edin.');for(const x of arr(data.scheduled))row(c,x.payload?.title||x.title||'Planlanan yayın',date(x.publishAt||x.scheduledAt||x.createdAt),textValue(x.status||x.state||'Durum belirtilmedi'))}
function publicItems(section,data){if(section==='services')return arr(data.items);
 if(section==='stories')return arr(data.stories);
 if(section==='homefaq')return arr(data.items);
 if(section==='homereviews')return Array.isArray(data)?data:arr(data.items||data.reviews);
 if(section==='instagram')return Array.isArray(data)?data:arr(data.items);
 throw Error('Kaynak biçimi doğrulanamadı')}
export async function renderWorkspace(section,{read,readPublic,appointments}){
 if(!Object.hasOwn(sections,section))throw Error('Bilinmeyen bölüm');
 const host=make('div',null,'workspace-stack');
 const c=panel(host,sections[section]);
 if(section==='overview'){
  note(c,'Tek merkez · yetkili oturum. Klinik kayıtları ayrı kalır.');
  if(appointments)row(c,'Bekleyen randevu talepleri','Canlı web kaynağı',String(appointments.filter(x=>x.status==='new').length));
  else row(c,'Randevu kaynağı','Bağlantı doğrulanamadı','Bilinmiyor');
  row(c,'Yayın ve içerik','Geçmiş, planlama ve üç içerik koleksiyonu','Okuma');
  row(c,'Web sitesi','Hizmetler, SSS, hikâye, yorum ve galeri','Okuma / taşıma');
  row(c,'Finans, medya ve güvenlik','Eski işlevler korunuyor; yetki ve yazma doğrulaması ayrı','Taşıma aşaması');
 }else if(['blog','announcements','faq'].includes(section)){
  note(c,'Runtime CMS kayıtları. Eski arşivdeki kayıtlar ayrı olabilir; bu görünümde yayın/değişiklik yapılmaz.');
  host.prepend(contentDraftEditor(section));try{const items=await content(read,section);contentRows(c,items.filter(x=>!['trash','archive'].includes(x.status)))}catch{note(c,'Mevcut içerik kaynağı doğrulanamadı; boş kabul edilmez.')}
 }else if(section==='publications'){
  let enabled=false;try{enabled=(await read('publication')).writeEnabled===true}catch{}
  host.prepend(publicationComposer({enabled,publish:body=>read('publication',{method:'POST',body})}));
  const d=await publisher(read);note(c,'Mevcut Yayın Merkezi geçmişi. Medya yükleme ve hesap yetki değişiklikleri ayrıca taşınacak.');publications(c,d);const q=panel(host,'Planlanmış yayınlar');schedule(q,d);
 }else if(section==='calendar'){
  const rs=await Promise.allSettled([publisher(read),content(read,'blog'),content(read,'announcements')]);
  if(rs[0].status==='fulfilled')schedule(c,rs[0].value);else note(c,'Sosyal yayın takvimi doğrulanamadı.');
  for(const [i,name] of [[1,'Blog yayın takvimi'],[2,'Duyuru takvimi']]){
   const q=panel(host,name);if(rs[i].status==='fulfilled')contentRows(q,rs[i].value.filter(x=>x.date&&!['trash','archive'].includes(x.status)).sort((a,b)=>a.date.localeCompare(b.date)));else note(q,'Kaynak doğrulanamadı.');
  }
 }else if(Object.hasOwn(pubRoutes,section)){
  const d=await readPublic(pubRoutes[section]);note(c,'Yalnızca mevcut yayımlanan site verisinin okunur görünümü; taslaklar ve düzenleme henüz taşınmadı.');
  if(section==='home'){if(!Number.isFinite(d.totalGoogleReviews))throw Error('Ayarlar doğrulanamadı');row(c,'Sitede kayıtlı Google yorum toplamı','Canlı Google sayımı değildir',String(d.totalGoogleReviews));note(c,'Ana sayfa bileşen seçimi ve sıralama ayrı taşınacak.')}
  else{const items=publicItems(section,d);row(c,'Yayımlanan kaynakta görünen kayıtlar','Güncel kaynak yanıtı',String(items.length));if(!['homereviews','instagram'].includes(section))for(const x of items.slice(0,100))row(c,typeof x==='string'?x:x.title||x.question||x.name||x.heading||'Kayıt','','Yayımlanan veri');if(items.length>100)note(c,'İlk 100 kayıt listelendi.')}
 }else if(section==='archive'){
  note(c,'Runtime CMS arşivi. Eski Git arşivi henüz birleştirilmedi; geri al/sil işlemi kapalı.');
  for(const [type,title] of [['blog','Blog'],['announcements','Duyurular'],['faq','SSS']]){const q=panel(host,title);try{contentRows(q,(await content(read,type)).filter(x=>['archive','trash'].includes(x.status)))}catch{note(q,'Kaynak doğrulanamadı.')}}
 }else if(section==='settings'){
  note(c,'Giriş ve rol koruması sürüyor. Şifreler ve anahtarlar gösterilmez; bağlantı yetkisi değiştirilmez.');
  try{const d=await read('backups');if(!Number.isInteger(d.count)||d.count<0)throw Error('Invalid');row(c,'İçerik yedekleri','Mevcut yedek servisi',String(d.count))}catch{note(c,'Yedek servisi doğrulanamadı.')}
 }else if(section==='finance'){
  note(c,'EVOS klinik finansı ve eski web finans sistemi ayrı kaynaklardır. Hesap ve işlem verileri yetki doğrulaması ve güvenli geçiş olmadan birleştirilmez. Bu bölüm henüz taşınmış değildir.');
 }else if(section==='reviews'){
  note(c,'Eski yorum arşivi ile ana sayfaya seçilen yorumlar ayrı tutulur. Arşiv yetkili veri kaynağı henüz taşınmadı; Ana Sayfadaki Yorumlar mevcut site kaynağını gösterir.');
 }else if(section==='media'){
  note(c,'Görsel arşivi ve yükleme işlemleri eski yönetimde korunuyor. Dosya listesi ve yükleme güvenli doğrulama tamamlanmadan bu bölümde açılamaz.');
 }else throw Error('Bölüm doğrulanamadı');
 return host;
}
