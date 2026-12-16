(() => {
  'use strict';

  const ADMIN_UI_VERSION = '5.10';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const main = $('#mainContent');
  const loginScreen = $('#loginScreen');
  const adminApp = $('#adminApp');
  const toastStack = $('#toastStack');
  const modalBackdrop = $('#modalBackdrop');
  const hiddenFileInput = $('#hiddenFileInput');

  const BLOG_CATEGORIES = ['Koruyucu Sağlık','Koruyucu Veteriner Hekimlik','Kedi Sağlığı','Köpek Sağlığı','Cerrahi ve Operasyonlar','Ağız ve Diş Sağlığı','İç Hastalıkları','Acil Durumlar','Beslenme ve Günlük Bakım','Davranış','Mevsimsel Sağlık','Yavru ve Yaşlı Bakımı','Klinik Duyuruları'];
  const SPECIES = ['Genel','Kedi','Köpek','Kedi ve Köpek'];
  const BLOG_TAGS = ['Aşı','Karma Aşı','Kuduz Aşısı','Lösemi Aşısı','Bronşin Aşısı','Aşı Takvimi','Hatırlatma Dozu','İç Parazit','Dış Parazit','Kene','Pire','Mikroçip','Pasaport','Check-up','Kan Tahlili','Hemogram','Biyokimya','İdrar Analizi','Hormon Testi','Hızlı Test','Sitoloji','Diyabet','Tiroid','Cushing','Addison','Böbrek Sağlığı','Karaciğer Sağlığı','İdrar Yolu','Kalp Sağlığı','Solunum','Sindirim','Kusma','İshal','İştahsızlık','Ateş','Ağrı','Acil Belirti','İlk Yardım','Zehirlenme','Travma','Sıcak Çarpması','Hipotermi','Kısırlaştırma','Anestezi','Ameliyat Öncesi','Ameliyat Sonrası','Yara Bakımı','Dikiş Bakımı','Ortopedi','Kırık','Çıkık','Fizik Tedavi','Rehabilitasyon','Diş Taşı','Ağız Kokusu','Diş Eti','Diş Çekimi','Göz Sağlığı','Kornea','Deri Sağlığı','Alerji','Mantar','Kulak Sağlığı','Doğum','Gebelik','Jinekoloji','Yavru Kedi','Yavru Köpek','Yavru Bakımı','Yaşlı Kedi','Yaşlı Köpek','Yaşlı Hayvan Bakımı','Kilo Kontrolü','Obezite','Beslenme','Mama Geçişi','Su Tüketimi','Davranış','Stres','Kedi Taşıma','Köpek Gezdirme','Tüy Bakımı','Tırnak Bakımı','Mevsim Geçişi','Yaz Bakımı','Kış Bakımı','Seyahat','Konaklama','Randevu','Muayene','Tedavi Takibi','Kontrol Muayenesi','Laboratuvar','Görüntüleme','Röntgen','Ultrason','Kedi','Köpek','Kedi ve Köpek','Klinik Duyurusu'];
  const RELATED_SERVICES = ['Muayene ve Koruyucu Sağlık','İç Hastalıkları','Kısırlaştırma ve Cerrahi','Ağız ve Diş Sağlığı','Laboratuvar','Acil Ön Değerlendirme','Doğum ve Jinekoloji','Ortopedi','Dermatoloji','Göz Sağlığı','Fizik Tedavi','Konaklama'];
  const BLOG_CATEGORY_RULES = [
    {category:'Koruyucu Sağlık',keywords:['aşı','aşılama','kuduz','karma aşı','lösemi','bronşin','parazit','kene','pire','mikroçip','pasaport','check-up','koruyucu sağlık','hatırlatma dozu']},
    {category:'Cerrahi ve Operasyonlar',keywords:['kısırlaştırma','sterilizasyon','ameliyat','operasyon','cerrahi','anestezi','yara','dikiş','ortopedi','kırık','çıkık','fizik tedavi','rehabilitasyon']},
    {category:'Ağız ve Diş Sağlığı',keywords:['diş','ağız kokusu','diş taşı','tartar','gingivit','diş eti','periodontal','diş çekimi']},
    {category:'Acil Durumlar',keywords:['acil','ilk yardım','zehirlenme','travma','kanama','nöbet','solunum güçlüğü','sıcak çarpması','hipotermi','bilinç kaybı']},
    {category:'Beslenme ve Günlük Bakım',keywords:['beslenme','mama','kilo','obezite','su tüketimi','tüy bakımı','tırnak bakımı','günlük bakım','mama geçişi']},
    {category:'Davranış',keywords:['davranış','stres','agresyon','anksiyete','tuvalet','kedi taşıma','köpek gezdirme','korku','sosyalleşme']},
    {category:'Mevsimsel Sağlık',keywords:['mevsim','yaz bakımı','kış bakımı','sıcak hava','soğuk hava','seyahat','tatil','serin kalma']},
    {category:'Yavru ve Yaşlı Bakımı',keywords:['yavru','yaşlı','geriatrik','neonatal','yeni doğan','senior']},
    {category:'Klinik Duyuruları',keywords:['duyuru','çalışma saatleri','bayram','kliniğimiz','web sitesi','yeni hizmet','kampanya']},
    {category:'İç Hastalıkları',keywords:['diyabet','tiroid','cushing','addison','böbrek','karaciğer','idrar yolu','kalp','solunum','sindirim','kusma','ishal','iştahsızlık','ateş','hormon','kan tahlili','hemogram','biyokimya','laboratuvar','göz','kornea','deri','alerji','mantar','kulak','gebelik','doğum','jinekoloji']},
  ];
  const TAG_SYNONYMS = {
    'Aşı':['aşı','aşılama'], 'Karma Aşı':['karma aşı'], 'Kuduz Aşısı':['kuduz'], 'Lösemi Aşısı':['lösemi'],
    'İç Parazit':['iç parazit'], 'Dış Parazit':['dış parazit'], 'Diş Taşı':['diş taşı','tartar'],
    'Kısırlaştırma':['kısırlaştırma','sterilizasyon'], 'Ameliyat Sonrası':['ameliyat sonrası','operasyon sonrası'],
    'Sıcak Çarpması':['sıcak çarpması'], 'İlk Yardım':['ilk yardım'], 'Kan Tahlili':['kan tahlili'],
    'Kedi':['kedi','kediler'], 'Köpek':['köpek','köpekler'], 'Kedi ve Köpek':['kedi ve köpek'],
  };
  const FAQ_CATEGORIES = ['Randevu ve Acil','Ücret ve Ödeme','Muayene ve Laboratuvar','Aşı ve Koruyucu Sağlık','Operasyonlar','Ağız ve Diş Sağlığı','Konaklama ve Klinik Süreç'];
  const BLOG_FONT_OPTIONS = [
    {label:'Manrope — modern ve kurumsal',value:'manrope'},
    {label:'Lora — sıcak ve editoryal',value:'lora'},
    {label:'Source Serif 4 — sade ve prestijli',value:'sourceSerif'},
    {label:'Merriweather — güçlü ve okunaklı',value:'merriweather'},
    {label:'Cormorant Garamond — zarif ve klasik',value:'cormorant'},
    {label:'Playfair Display — dergi tarzı',value:'playfair'},
    {label:'Georgia — klasik sistem yazı tipi',value:'georgia'},
  ];
  const BLOG_FONT_STACKS = {
    manrope:'"Manrope",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',lora:'"Lora",Georgia,serif',
    sourceSerif:'"Source Serif 4",Georgia,serif',merriweather:'"Merriweather",Georgia,serif',
    cormorant:'"Cormorant Garamond",Georgia,serif',playfair:'"Playfair Display",Georgia,serif',georgia:'Georgia,"Times New Roman",serif'
  };
  const DEFAULT_BLOG_DESIGN = {titleFont:'manrope',bodyFont:'manrope',cardTitleFont:'manrope',cardBodyFont:'manrope'};
  const safeBlogFont = value => Object.hasOwn(BLOG_FONT_STACKS,String(value||'')) ? String(value) : 'manrope';
  const normalizeBlogDesign = value => ({titleFont:safeBlogFont(value?.titleFont),bodyFont:safeBlogFont(value?.bodyFont),cardTitleFont:safeBlogFont(value?.cardTitleFont),cardBodyFont:safeBlogFont(value?.cardBodyFont)});
  const fontSelectOptions = (withDefault=false,defaultLabel='Site varsayılanını kullan') => [...(withDefault?[{label:defaultLabel,value:'default'}]:[]),...BLOG_FONT_OPTIONS];

  const COLLECTIONS = {
    blog: { label:'Blog yazıları', singular:'Blog yazısı', folder:'content/blog', icon:'fa-pen-to-square', dateField:'date', categoryField:'category', mediaFolder:'assets/img/uploads/blog' },
    announcements: { label:'Duyurular', singular:'Duyuru', folder:'content/announcements', icon:'fa-bullhorn', dateField:'publishAt' },
    faq: { label:'Sık sorulan sorular', singular:'Soru', folder:'content/faq', icon:'fa-circle-question', categoryField:'category' },
    reviews: { label:'Google yorumları', singular:'Google yorumu', folder:'content/reviews', icon:'fa-star' },
    instagram: { label:'Instagram galerisi', singular:'Galeri görseli', folder:'content/instagram', icon:'fa-instagram', dateField:'date', mediaFolder:'assets/img/uploads/instagram' },
  };

  const clone = value => JSON.parse(JSON.stringify(value ?? null));

  const state = {
    user:null, branch:'main', context:'production', gatewayReady:false,
    cache:new Map(), route:'dashboard', edit:null, calendarDate:new Date(),
    pendingImage:null, appointments:[], appointmentFilters:{}, dirty:false,
    collectionFilters:{}, calendarIdeaOffset:0, saving:false, blogDesign:clone(DEFAULT_BLOG_DESIGN), blogDesignSha:null,
  };

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const attr = esc;
  const normalize = value => String(value || '').toLocaleLowerCase('tr-TR');
  const ISTANBUL_TIME_ZONE = 'Europe/Istanbul';
  const nowIso = () => new Date().toISOString();
  const dateValue = value => {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date : null;
  };
  const istanbulParts = value => Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:ISTANBUL_TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value)).filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
  const toInputDateTime = value => {
    const date = dateValue(value); if (!date) return '';
    const part = istanbulParts(date); return `${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}`;
  };
  const fromInputDateTime = value => {
    if (!value) return ''; const match=String(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/); if (!match) return '';
    const [,year,month,day,hour,minute]=match; const guessed=Date.UTC(year,Number(month)-1,day,hour,minute);
    const part=istanbulParts(guessed); const offset=Date.UTC(part.year,Number(part.month)-1,part.day,part.hour,part.minute)-guessed;
    return new Date(guessed-offset).toISOString();
  };
  const formatDate = (value, withTime = false) => {
    const date = dateValue(value);
    if (!date) return '—';
    return date.toLocaleString('tr-TR', withTime ? {timeZone:ISTANBUL_TIME_ZONE,day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'} : {timeZone:ISTANBUL_TIME_ZONE,day:'2-digit',month:'short',year:'numeric'});
  };
  const slugify = value => String(value || '').toLocaleLowerCase('tr-TR')
    .replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ş/g,'s').replace(/ü/g,'u')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'icerik';
  const truncate = (value, length = 110) => String(value || '').length > length ? `${String(value).slice(0,length-1)}…` : String(value || '');
  const unique = values => [...new Set(values.filter(Boolean))];
  const stripOuterQuotes = value => String(value || '').trim().replace(/^["“”'‘’]+|["“”'‘’]+$/g,'').trim();
  function consumeBlogIdea() {
    try {
      const raw=sessionStorage.getItem('elci-admin-blog-idea');
      if(!raw)return null;
      sessionStorage.removeItem('elci-admin-blog-idea');
      const idea=JSON.parse(raw);
      return idea&&typeof idea==='object'?idea:null;
    } catch { return null; }
  }


  function blogDraftText(data={}) {
    const sections=(data.editorialSections||[]).flatMap(block=>{
      if(!block||typeof block!=='object')return[];
      const values=[block.heading,block.body,block.caption,block.alt];
      if(Array.isArray(block.items))values.push(...block.items.map(item=>typeof item==='string'?item:item?.item||''));
      if(Array.isArray(block.images))values.push(...block.images.flatMap(item=>[item?.alt||'',item?.caption||'']));
      if(block.type==='cards'&&Array.isArray(block.items))values.push(...block.items.flatMap(item=>[item?.title||'',item?.body||'',item?.alt||'']));
      return values;
    });
    return [data.title,data.summary,data.content,data.species,...(data.tags||[]),...sections].filter(Boolean).join(' ');
  }
  function termCount(text,term){
    const hay=normalize(text),needle=normalize(term);if(!needle)return 0;
    let count=0,start=0;while((start=hay.indexOf(needle,start))>-1&&count<4){count++;start+=needle.length;}return count;
  }
  function inferBlogCategory(data={}) {
    const title=String(data.title||''),summary=String(data.summary||''),body=blogDraftText({...data,title:'',summary:''});
    const selectedTags=Array.isArray(data.tags)?data.tags:[];
    let best={category:'',score:0,reasons:[]};
    BLOG_CATEGORY_RULES.forEach(rule=>{
      let score=0;const reasons=[];
      rule.keywords.forEach(keyword=>{
        const titleHits=termCount(title,keyword),summaryHits=termCount(summary,keyword),bodyHits=termCount(body,keyword);
        const tagHit=selectedTags.some(tag=>normalize(tag).includes(normalize(keyword))||normalize(keyword).includes(normalize(tag)));
        const value=titleHits*9+summaryHits*5+bodyHits*2+(tagHit?10:0);
        if(value){score+=value;if(reasons.length<3)reasons.push(keyword);}
      });
      if(score>best.score)best={category:rule.category,score,reasons};
    });
    if(!best.score){
      const text=normalize([title,summary,body].join(' '));
      const hasCat=/\bkedi|kediler|yavru kedi/.test(text),hasDog=/\bköpek|köpekler|yavru köpek/.test(text);
      if(hasCat&&!hasDog)best={category:'Kedi Sağlığı',score:2,reasons:['kedi']};
      else if(hasDog&&!hasCat)best={category:'Köpek Sağlığı',score:2,reasons:['köpek']};
      else if(text.trim())best={category:'İç Hastalıkları',score:1,reasons:['genel sağlık içeriği']};
    }
    return {...best,confidence:best.score>=18?'Yüksek':best.score>=7?'Orta':best.score?'Temel':'Bekleniyor'};
  }
  function inferBlogTags(data={}) {
    const title=normalize(data.title),summary=normalize(data.summary),all=normalize(blogDraftText(data));
    const category=String(data.category||inferBlogCategory(data).category||'');
    const generic=new Set(['sağlığı','bakımı','tedavi','muayene','kontrol']);
    const scored=BLOG_TAGS.map(tag=>{
      const phrases=unique([tag,...(TAG_SYNONYMS[tag]||[])]).map(normalize);let score=0;
      phrases.forEach(phrase=>{
        if(!phrase||generic.has(phrase))return;
        if(title.includes(phrase))score+=9;
        if(summary.includes(phrase))score+=5;
        if(all.includes(phrase))score+=2;
      });
      if(category==='Koruyucu Sağlık'&&['Aşı','İç Parazit','Dış Parazit','Check-up'].includes(tag))score+=1;
      if(category==='Acil Durumlar'&&['Acil Belirti','İlk Yardım'].includes(tag))score+=1;
      return{tag,score};
    }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||b.tag.length-a.tag.length);
    return unique(scored.map(item=>item.tag)).slice(0,8);
  }
  function currentBlogSnapshot(){
    const form=$('#contentForm');if(!form)return clone(state.edit?.data||{});
    const values=name=>form.elements[name]?.value||'';
    const blockText=$$('.editorial-block input[type="text"],.editorial-block textarea').map(node=>node.value).join(' ');
    return{
      title:values('title'),summary:values('summary'),content:values('content'),species:values('species')||'Genel',
      tags:$$('input[name="tags"]:checked').map(node=>node.value),editorialSections:[{body:blockText}],
      category:values('category')||'',categoryMode:values('categoryMode')||'auto'
    };
  }

  function toast(title, message = '', type = 'success') {
    const node = document.createElement('div');
    node.className = `toast ${type}`;
    node.innerHTML = `<strong>${esc(title)}</strong>${message ? `<span>${esc(message)}</span>` : ''}`;
    toastStack.appendChild(node);
    setTimeout(() => node.remove(), type === 'error' ? 6500 : 4200);
  }

  function setSaveState(text = '', mode = '') {
    const node = $('#saveState');
    if (!node) return;
    node.textContent = text;
    node.className = `save-state${mode ? ` ${mode}` : ''}`;
  }
  function showPreparingState() {
    setSaveState('Kaydedildi · Netlify yayını bekleniyor', 'preparing');
  }
  function showLoading(text = 'Hazırlanıyor…') { main.innerHTML = `<div class="page-loading"><i class="fa-solid fa-circle-notch fa-spin"></i><span>${esc(text)}</span></div>`; }
  function emptyState(icon, title, text, action = '') { return `<div class="empty-state"><i class="fa-solid ${icon}"></i><h3>${esc(title)}</h3><p>${esc(text)}</p>${action ? `<div class="button-row" style="justify-content:center;margin-top:15px">${action}</div>` : ''}</div>`; }

  function openModal({title, kicker = '', body = '', footer = ''}) {
    $('#modalTitle').textContent = title;
    $('#modalKicker').textContent = kicker;
    $('#modalBody').innerHTML = body;
    $('#modalFooter').innerHTML = footer;
    modalBackdrop.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() { modalBackdrop.classList.add('hidden'); document.body.style.overflow = ''; }
  function confirmAction({title='İşlemi onayla',message='',action='confirm',contentId=''}) {
    return new Promise(resolve => {
      openModal({title,kicker:'İŞLEM ONAYI',body:`<p>${esc(message)}</p>`,footer:`<button type="button" class="button" data-action="cancel" data-content-id="${attr(contentId)}">İptal</button><button type="button" class="button danger" data-action="${attr(action)}" data-content-id="${attr(contentId)}">Onayla</button>`});
      const done=value=>{closeModal();resolve(value);};
      $('#modalFooter [data-action="cancel"]').addEventListener('click',()=>done(false),{once:true});
      $('#modalFooter [data-action="'+action+'"]').addEventListener('click',event=>{event.currentTarget.disabled=true;done(true);},{once:true});
    });
  }
  $('#modalClose').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', event => { if (event.target === modalBackdrop) closeModal(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

  function encodeUtf8Base64(value) {
    const bytes = new TextEncoder().encode(String(value));
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    return btoa(binary);
  }
  function decodeUtf8Base64(value) {
    const binary = atob(String(value || '').replace(/\s/g,''));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer); let binary = ''; const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    return btoa(binary);
  }
  const gatewayPath = path => path.split('/').filter(Boolean).map(encodeURIComponent).join('/');

  async function authHeaders(json = true) {
    const token = await state.user?.jwt?.();
    return { ...(json ? {'Content-Type':'application/json'} : {}), ...(token ? {Authorization:`Bearer ${token}`} : {}), Accept:'application/vnd.github+json' };
  }

  async function gateway(endpoint, options = {}) {
    const response = await fetch(`/.netlify/git/github${endpoint}`, {cache:'no-store',credentials:'same-origin',...options,headers:{...(await authHeaders(options.body != null)),...(options.headers || {})}});
    let payload = null;
    const contentType = response.headers.get('content-type') || '';
    try { payload = contentType.includes('json') ? await response.json() : await response.text(); } catch { payload = {}; }
    if (!response.ok) {
      const message = payload?.message || payload?.error || `İşlem tamamlanamadı (${response.status})`;
      throw new Error(message);
    }
    return payload;
  }

  const RUNTIME_PROXY = '/.netlify/functions/admin-runtime-content';
  const RUNTIME_COLLECTIONS = new Set(['blog','announcements','faq']);

  async function runtimeRequest(path, options={}) {
    const token = await state.user?.jwt?.();
    if (!token) throw new Error('Yönetici oturumu bulunamadı');
    const response = await fetch(`${RUNTIME_PROXY}?path=${encodeURIComponent(path)}`, {
      cache:'no-store', credentials:'same-origin',
      ...options,
      headers:{Authorization:`Bearer ${token}`,Accept:'application/json',...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}
    });
    let payload={};
    try { payload = await response.json(); } catch {}
    if (!response.ok) throw new Error(payload?.error || payload?.detail || `Runtime CMS işlemi tamamlanamadı (${response.status})`);
    return payload;
  }

  function runtimePanelItem(name,item) {
    const data=clone(item?.data||{});
    const config=COLLECTIONS[name]||{};
    data.published=Boolean(item?.published);
    data.archived=Boolean(item?.archived);
    data.trashed=Boolean(item?.trashed);
    if(config.dateField && !data[config.dateField] && item?.publish_at)data[config.dateField]=item.publish_at;
    if(!data.unpublishAt && item?.unpublish_at)data.unpublishAt=item.unpublish_at;
    data._runtime=true;
    data._runtimeVersion=Number(item?.version||1);
    data._runtimeStatus=item?.status||'';
    data._slug=item?.slug||'';
    data._path=null;
    data._sha=null;
    return data;
  }

  async function listRuntimeCollection(name) {
    if(!RUNTIME_COLLECTIONS.has(name))return[];
    const payload=await runtimeRequest(`/admin/content?type=${encodeURIComponent(name)}`);
    return (payload.items||[]).map(item=>runtimePanelItem(name,item));
  }

  function runtimePayloadData(data) {
    const clean=clone(data||{});
    ['_runtime','_runtimeVersion','_runtimeStatus','_slug','_path','_sha','published','archived','trashed','trashedAt'].forEach(key=>delete clean[key]);
    return clean;
  }

  function runtimeSlug(name,data,item) {
    if(item?._slug)return item._slug;
    return slugify(data?.advanced?.slug||data?.title||data?.message||`${name}-${Date.now()}`);
  }

  async function runtimeEnsureContent(name,data,item) {
    const slug=runtimeSlug(name,data,item);
    const body={type:name,slug,data:runtimePayloadData(data)};
    if(item?._runtime){
      await runtimeRequest('/admin/update',{method:'POST',body:JSON.stringify(body)});
      return slug;
    }
    try {
      await runtimeRequest('/admin/create',{method:'POST',body:JSON.stringify(body)});
    } catch(error) {
      if(!/already exists/i.test(error.message))throw error;
      await runtimeRequest('/admin/update',{method:'POST',body:JSON.stringify(body)});
    }
    return slug;
  }

  async function runtimeSaveEditor(name,data,item,action) {
    const slug=await runtimeEnsureContent(name,data,item);
    const config=COLLECTIONS[name]||{};
    const base={type:name,slug};
    if(action==='publish'){
      await runtimeRequest('/admin/publish',{method:'POST',body:JSON.stringify({...base,publish_at:config.dateField?data[config.dateField]||null:null,unpublish_at:data.unpublishAt||null})});
    }else if(action==='schedule'){
      await runtimeRequest('/admin/schedule',{method:'POST',body:JSON.stringify({...base,publish_at:config.dateField?data[config.dateField]:null,unpublish_at:data.unpublishAt||null})});
    }else if(action==='draft'||action==='unpublish'){
      await runtimeRequest('/admin/unpublish',{method:'POST',body:JSON.stringify(base)});
    }else if(action==='archive'){
      await runtimeRequest('/admin/archive',{method:'POST',body:JSON.stringify(base)});
    }else if(action==='trash'){
      await runtimeRequest('/admin/trash',{method:'POST',body:JSON.stringify(base)});
    }
    return slug;
  }

  async function loadRuntime() {
    try {
      const response = await fetch('/.netlify/functions/admin-runtime', {cache:'no-store'});
      if (response.ok) {
        const data = await response.json();
        state.branch = data.branch || 'main'; state.context = data.context || 'production';
      }
    } catch { state.branch = 'main'; }
    const pill = $('#branchPill');
    const production = state.branch === 'main';
    pill.className = `branch-pill ${production ? 'production' : 'test'}`;
    pill.title = production ? 'Değişiklikler canlı siteye hazırlanır.' : `Ön izleme ortamı: ${state.branch}`;
    pill.innerHTML = `<i class="fa-solid ${production ? 'fa-globe' : 'fa-vial'}"></i> ${production ? 'Canlı site' : 'Test ön izlemesi'}`;
  }

  async function listDirectory(path) {
    return gateway(`/contents/${gatewayPath(path)}?ref=${encodeURIComponent(state.branch)}`);
  }
  async function readRaw(path, ref = state.branch) {
    const item = await gateway(`/contents/${gatewayPath(path)}?ref=${encodeURIComponent(ref)}`);
    return { path, sha:item.sha, content:decodeUtf8Base64(item.content), item };
  }
  async function readJson(path, fallback = null, force = false) {
    const key = `file:${state.branch}:${path}`;
    if (!force && state.cache.has(key)) return clone(state.cache.get(key));
    try {
      const raw = await readRaw(path); const data = JSON.parse(raw.content);
      const result = {data, sha:raw.sha, path}; state.cache.set(key,result); return clone(result);
    } catch (error) {
      if (fallback !== null) return {data:clone(fallback),sha:null,path};
      throw error;
    }
  }
  async function loadBlogDesign(force=false){
    const file=await readJson('settings/blog-design.json',DEFAULT_BLOG_DESIGN,force);
    state.blogDesign=normalizeBlogDesign(file.data||DEFAULT_BLOG_DESIGN);state.blogDesignSha=file.sha||null;return state.blogDesign;
  }
  function resolvePreviewDesign(data={}){
    const base=normalizeBlogDesign(state.blogDesign||DEFAULT_BLOG_DESIGN),local=data.design||{};
    const pick=(value,fallback)=>value&&value!=='default'?safeBlogFont(value):fallback;
    return {titleFont:pick(local.titleFont,base.titleFont),bodyFont:pick(local.bodyFont,base.bodyFont),cardTitleFont:pick(local.cardTitleFont,base.cardTitleFont),cardBodyFont:pick(local.cardBodyFont,base.cardBodyFont)};
  }

  async function writeRaw(path, content, message, sha = null) {
    setSaveState('Kaydediliyor…', 'saving');
    const body = {message,content:encodeUtf8Base64(content),branch:state.branch};
    if (sha) body.sha = sha;
    const result = await gateway(`/contents/${gatewayPath(path)}`, {method:'PUT',body:JSON.stringify(body)});
    state.cache.delete(`file:${state.branch}:${path}`);
    showPreparingState();
    return result;
  }
  async function deleteRaw(path, message, sha) {
    setSaveState('Siliniyor…', 'saving');
    const result = await gateway(`/contents/${gatewayPath(path)}`, {method:'DELETE',body:JSON.stringify({message,sha,branch:state.branch})});
    state.cache.delete(`file:${state.branch}:${path}`); showPreparingState(); return result;
  }
  async function writeJson(path, data, message, sha = null, createBackup = true) {
    if (createBackup && sha) {
      try {
        const previous = await readJson(path, null, true);
        if (previous?.data) await backupSave(path, previous.data, previous.sha || sha, message);
      } catch (error) { console.warn('Yedek kaydı oluşturulamadı', error); }
    }
    return writeRaw(path, `${JSON.stringify(data,null,2)}\n`, message, sha);
  }

  async function listCollection(name, force = false) {
    const config = COLLECTIONS[name]; if (!config) throw new Error('Bilinmeyen içerik bölümü');
    const key = `collection:${state.branch}:${name}`;
    if (!force && state.cache.has(key)) return clone(state.cache.get(key));
    let files = [];
    if (name !== 'blog') {
      try { files = await listDirectory(config.folder); } catch (error) { if (!/not found/i.test(error.message)) throw error; }
    }
    const jsonFiles = files.filter(file => file.type === 'file' && file.name.endsWith('.json'));
    const rows = await Promise.all(jsonFiles.map(async file => {
      try { const raw = await readRaw(file.path); return {...JSON.parse(raw.content),_path:file.path,_sha:raw.sha,_slug:file.name.replace(/\.json$/i,''),_runtime:false}; }
      catch { return null; }
    }));
    const local = name === 'blog' ? [] : rows.filter(Boolean);
    let runtime=[];
    if(RUNTIME_COLLECTIONS.has(name)){
      try { runtime=await listRuntimeCollection(name); }
      catch(error){ console.warn('Runtime CMS listesi alınamadı, Git içeriği kullanılacak',error); }
    }
    const merged=new Map(local.map(item=>[item._slug,item]));
    runtime.forEach(item=>merged.set(item._slug,item));
    const result=[...merged.values()];
    state.cache.set(key,result); return clone(result);
  }
  function clearCollection(name) { state.cache.delete(`collection:${state.branch}:${name}`); }

  async function backupSave(path, currentData, sha, action) {
    const token = await state.user?.jwt?.();
    if (!token) return;
    const response = await fetch('/.netlify/functions/admin-backups', {method:'POST',credentials:'same-origin',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({path,data:currentData,sha,action})});
    if (!response.ok) throw new Error('Yedek alınamadı');
  }
  async function backupList(path) {
    const token = await state.user?.jwt?.();
    const response = await fetch(`/.netlify/functions/admin-backups?path=${encodeURIComponent(path)}`, {headers:token?{Authorization:`Bearer ${token}`}:{},cache:'no-store'});
    if (!response.ok) return [];
    const data = await response.json(); return data.backups || [];
  }
  async function backupRead(id) {
    const token = await state.user?.jwt?.();
    const response = await fetch(`/.netlify/functions/admin-backups?id=${encodeURIComponent(id)}`, {headers:token?{Authorization:`Bearer ${token}`}:{},cache:'no-store'});
    if (!response.ok) throw new Error('Yedek okunamadı'); return response.json();
  }

  function contentStatus(item, config = {}) {
    if (item.trashed) return {key:'trash',label:'Çöp kutusunda'};
    if (item.archived) return {key:'archived',label:'Arşivde'};
    if (item.published === false) return {key:'draft',label:'Yayında değil'};
    const start = dateValue(item[config.dateField || 'date']);
    const end = dateValue(item.unpublishAt);
    if (end && end <= new Date()) return {key:'draft',label:'Süresi bitti'};
    if (start && start > new Date()) return {key:'scheduled',label:'Planlandı'};
    return {key:'published',label:'Yayında'};
  }

  function collectionTitle(name, item) {
    if (name === 'reviews') return item.author || item.title || 'Google yorumu';
    if (name === 'announcements') return item.title || truncate(item.message,60) || 'Duyuru';
    return item.title || item.petName || 'Başlıksız içerik';
  }
  function collectionDescription(name, item) {
    if (name === 'blog') return item.summary || '';
    if (name === 'announcements') return item.message || '';
    if (name === 'faq') return item.answer || '';
    if (name === 'reviews') return item.text || '';
    if (name === 'instagram') return item.alt || item.title || '';
    return '';
  }

  function updateNav(route) {
    $$('.admin-sidebar a[data-route]').forEach(link => link.classList.toggle('active', route === link.dataset.route || route.startsWith(`${link.dataset.route}/`)));
    $('#sidebar').classList.remove('open');
  }

  function routeParts() { return location.hash.replace(/^#/,'').split('/').filter(Boolean); }
  async function router() {
    const parts = routeParts(); if (!parts.length) { location.hash = '#dashboard'; return; }
    state.route = parts.join('/'); updateNav(state.route); showLoading(); main.focus({preventScroll:true});
    try {
      if (parts[0] === 'dashboard') await renderDashboard();
      else if (parts[0] === 'collection') await renderCollection(parts[1] || 'blog');
      else if (parts[0] === 'edit') await renderEditor(parts[1], parts.slice(2).join('/') || 'new');
      else if (parts[0] === 'calendar') await renderCalendar();
      else if (parts[0] === 'appointments') await renderAppointments();
      else if (parts[0] === 'home' && !parts[1]) await renderHomeOverview();
      else if (parts[0] === 'home' && parts[1] === 'faq') await renderHomeFaq();
      else if (parts[0] === 'home' && parts[1] === 'reviews') await renderHomeReviews();
      else if (parts[0] === 'services') await renderServices();
      else if (parts[0] === 'stories') await renderStories();
      else if (parts[0] === 'media') await renderMedia();
      else if (parts[0] === 'archive') await renderArchive();
      else if (parts[0] === 'settings') await renderSettings();
      else await renderDashboard();
    } catch (error) {
      console.error(error);
      main.innerHTML = emptyState('fa-triangle-exclamation','Bölüm açılamadı',error.message,`<button class="button primary" onclick="location.reload()">Tekrar dene</button>`);
      toast('İşlem tamamlanamadı', error.message, 'error');
    }
  }

  async function fetchAppointments() {
    try {
      const token = await state.user?.jwt?.();
      const response = await fetch('/.netlify/functions/appointments',{headers:token?{Authorization:`Bearer ${token}`}:{},cache:'no-store',credentials:'same-origin'});
      if (!response.ok) throw new Error('Randevular alınamadı');
      const data = await response.json(); state.appointments = Array.isArray(data.appointments) ? data.appointments : [];
      const newCount = state.appointments.filter(item => item.status === 'new').length;
      $('#appointmentNavCount').textContent = newCount; return state.appointments;
    } catch { $('#appointmentNavCount').textContent = '—'; return []; }
  }

  async function renderDashboard() {
    const [blog, announcements, faq, reviews, instagram, appointments] = await Promise.all([
      listCollection('blog'), listCollection('announcements'), listCollection('faq'), listCollection('reviews'), listCollection('instagram'), fetchAppointments()
    ]);
    const newAppointments = appointments.filter(item => item.status === 'new').length;
    const scheduled = blog.filter(item => contentStatus(item,COLLECTIONS.blog).key === 'scheduled').length;
    const drafts = blog.filter(item => contentStatus(item,COLLECTIONS.blog).key === 'draft').length;
    const activeAnnouncements = announcements.filter(item => ['published','scheduled'].includes(contentStatus(item,COLLECTIONS.announcements).key)).length;
    const recent = [...blog].sort((a,b) => String(b.date||'').localeCompare(String(a.date||''))).slice(0,5);
    main.innerHTML = `
      <section class="dashboard-hero">
        <div><span class="kicker">GÜNLÜK YÖNETİM</span><h1>Bugün ne yapmak istiyorsunuz?</h1><p>En sık kullanılan işlemlere buradan ulaşın. Kaydettiğiniz içerik, site hazırlanmayı tamamladığında ziyaretçilere görünür.</p></div>
        <div class="button-row"><a class="button primary large" href="/admin/yayin.html"><i class="fa-solid fa-paper-plane"></i> Her yerde yayınla</a><a class="button large" href="#edit/blog/new"><i class="fa-solid fa-plus"></i> Blog yayınla</a><a class="button large" href="#edit/announcements/new"><i class="fa-solid fa-bullhorn"></i> Duyuru yayınla</a></div>
      </section>
      <section class="metric-grid">
        <article class="metric-card"><span class="metric-icon"><i class="fa-solid fa-phone"></i></span><div><strong>${newAppointments}</strong><span>aranmayı bekleyen yeni randevu</span></div></article>
        <article class="metric-card"><span class="metric-icon"><i class="fa-regular fa-clock"></i></span><div><strong>${scheduled}</strong><span>ileri tarihli blog yazısı</span></div></article>
        <article class="metric-card"><span class="metric-icon"><i class="fa-regular fa-file"></i></span><div><strong>${drafts}</strong><span>yayında olmayan blog yazısı</span></div></article>
        <article class="metric-card"><span class="metric-icon"><i class="fa-solid fa-bullhorn"></i></span><div><strong>${activeAnnouncements}</strong><span>aktif veya planlı duyuru</span></div></article>
      </section>
      <section class="dashboard-grid">
        <div class="panel"><div class="panel-head"><div><h2>Hızlı işlemler</h2><p>Bir işi başlatmak için seçin</p></div></div><div class="quick-list">
          ${quickItem('fa-paper-plane','Yayın Merkezi','Web sitesi ve bağlı sosyal kanallara tek yerden yayınlayın','/admin/yayin.html')}
          ${quickItem('fa-pen-to-square','Yeni blog yazısı','Hazır metni yapıştırıp hemen veya ileri tarihte yayınlayın','#edit/blog/new')}
          ${quickItem('fa-calendar-check','Randevuları aç','Yeni talepleri arayın, durum ve klinik notu ekleyin','#appointments')}
          ${quickItem('fa-bullhorn','Yeni duyuru','Ana sayfada başlangıç ve bitiş zamanı olan duyuru yayınlayın','#edit/announcements/new')}
          ${quickItem('fa-calendar-days','İçerik planı','Planlanan blog, duyuru ve Instagram kayıtlarını görün','#calendar')}
          ${quickItem('fa-circle-question','Ana sayfadaki SSS','Ana sayfada gösterilecek altı soruyu seçin','#home/faq')}
        </div></div>
        <div class="panel"><div class="panel-head"><div><h2>Son blog yazıları</h2><p>Yayındaki ve planlanan son kayıtlar</p></div><a class="button" href="#collection/blog">Tümünü aç</a></div><div class="quick-list">
          ${recent.length ? recent.map(item => { const status=contentStatus(item,COLLECTIONS.blog); return `<a class="quick-item" href="#edit/blog/${encodeURIComponent(item._slug)}"><i class="fa-solid fa-file-lines"></i><span><strong>${esc(item.title)}</strong><small>${esc(formatDate(item.date,true))} · ${esc(status.label)}</small></span><em>Düzenle</em></a>`; }).join('') : `<div style="padding:20px">${emptyState('fa-file-circle-plus','Henüz blog yazısı yok','İlk yazınızı birkaç adımda oluşturabilirsiniz.')}</div>`}
        </div></div>
      </section>
      <section class="panel padded" style="margin-top:16px"><div class="panel-head" style="padding:0 0 16px;border:0"><div><h2>İçerik durumu</h2><p>Site içeriklerinin güncel sayıları</p></div></div><div class="metric-grid" style="margin:0">
        <article class="metric-card"><span class="metric-icon"><i class="fa-solid fa-circle-question"></i></span><div><strong>${faq.filter(x=>x.published!==false).length}</strong><span>yayındaki SSS</span></div></article>
        <article class="metric-card"><span class="metric-icon"><i class="fa-solid fa-star"></i></span><div><strong>${reviews.filter(x=>x.published!==false).length}</strong><span>kayıtlı Google yorumu</span></div></article>
        <article class="metric-card"><span class="metric-icon"><i class="fa-brands fa-instagram"></i></span><div><strong>${instagram.filter(x=>x.published!==false).length}</strong><span>galeri görseli</span></div></article>
        <article class="metric-card"><span class="metric-icon"><i class="fa-solid fa-shield-halved"></i></span><div><strong>${state.branch==='main'?'Canlı':'Test'}</strong><span>yayın ortamı</span></div></article>
      </div></section>`;
  }
  function quickItem(icon,title,text,href) { return `<a class="quick-item" href="${href}"><i class="fa-solid ${icon}"></i><span><strong>${esc(title)}</strong><small>${esc(text)}</small></span><em>Aç</em></a>`; }

  async function renderCollection(name) {
    const config = COLLECTIONS[name]; if (!config) throw new Error('İçerik bölümü bulunamadı');
    const items = await listCollection(name);
    const counts={all:0,published:0,scheduled:0,draft:0,archived:0,trash:0};
    items.forEach(item=>{const key=contentStatus(item,config).key;if(counts[key]!=null)counts[key]++;if(key!=='trash')counts.all++;});
    const selected=state.collectionFilters[name]||'all';
    main.innerHTML = `
      <header class="page-head"><div><span class="kicker">İÇERİK YÖNETİMİ</span><h1>${esc(config.label)}</h1><p>${collectionHelp(name)}</p></div><div class="page-actions"><a class="button primary large" href="#edit/${name}/new"><i class="fa-solid fa-plus"></i> Yeni ${esc(config.singular.toLocaleLowerCase('tr-TR'))}</a></div></header>
      <div class="status-tabs" role="tablist" aria-label="İçerik durumu">
        ${[['all','Tümü'],['published','Yayında'],['scheduled','Planlı'],['draft','Taslak'],['archived','Arşiv'],['trash','Çöp']].map(([key,label])=>`<button type="button" class="status-tab ${selected===key?'active':''}" data-status-tab="${key}">${label}<b>${counts[key]||0}</b></button>`).join('')}
      </div>
      <div class="toolbar compact-toolbar">
        <div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="collectionSearch" type="search" placeholder="Başlık veya içerikte ara…"></div>
        <input id="collectionStatus" type="hidden" value="${attr(selected)}">
        ${config.categoryField ? `<select id="collectionCategory"><option value="">Tüm kategoriler</option>${unique(items.map(item=>item[config.categoryField])).sort((a,b)=>a.localeCompare(b,'tr')).map(value=>`<option>${esc(value)}</option>`).join('')}</select>` : ''}
        <select id="collectionSort"><option value="newest">En yeni önce</option><option value="oldest">En eski önce</option><option value="az">A–Z</option></select>
      </div>
      <div class="content-list" id="collectionList"></div>`;
    const render = () => renderCollectionList(name, items);
    ['collectionSearch','collectionCategory','collectionSort'].forEach(id => $(`#${id}`)?.addEventListener('input',render));
    $$('[data-status-tab]').forEach(button=>button.addEventListener('click',()=>{
      state.collectionFilters[name]=button.dataset.statusTab;
      $('#collectionStatus').value=button.dataset.statusTab;
      $$('[data-status-tab]').forEach(x=>x.classList.toggle('active',x===button));
      render();
    }));
    render();
  }
  function collectionHelp(name) {
    return {
      blog:'Hazır metni yapıştırın; kapak, kategori ve etiket seçip hemen veya ileri tarihte yayınlayın.',
      announcements:'Menünün altında görünen ince duyuru bandını yönetin. Başlangıç ve bitiş zamanını seçebilir, yayından kaldırabilirsiniz.',
      faq:'Soruları ekleyin, yanıtları güncelleyin ve gerektiğinde yayından kaldırın.',
      reviews:'Google’daki gerçek yorumları ortak havuzda tutun. Sitede gösterilecek yorumları ayrı ekrandan seçin.',
      instagram:'Galeri görsellerini yükleyin; tarih sırasına göre otomatik akışta gösterilsin.'
    }[name] || '';
  }
  function renderCollectionList(name, originalItems) {
    const config = COLLECTIONS[name];
    const query = normalize($('#collectionSearch')?.value).trim();
    const statusFilter = $('#collectionStatus')?.value || 'all';
    const category = $('#collectionCategory')?.value || '';
    const sort = $('#collectionSort')?.value || 'newest';
    let items = originalItems.filter(item => {
      const status = contentStatus(item,config).key;
      if (statusFilter === 'all' && status === 'trash') return false;
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (category && item[config.categoryField] !== category) return false;
      if (query && !normalize([collectionTitle(name,item),collectionDescription(name,item),item.category,item.author,item.petName].join(' ')).includes(query)) return false;
      return true;
    });
    items.sort((a,b) => {
      if (sort === 'az') return collectionTitle(name,a).localeCompare(collectionTitle(name,b),'tr');
      const av = dateValue(a[config.dateField])?.getTime() || 0, bv = dateValue(b[config.dateField])?.getTime() || 0;
      return sort === 'oldest' ? av-bv : bv-av;
    });
    const list = $('#collectionList');
    if (!items.length) { list.innerHTML = emptyState('fa-magnifying-glass','Kayıt bulunamadı','Arama veya durum seçiminizi değiştirin.'); return; }
    list.innerHTML = items.map(item => collectionCard(name,item)).join('');
    $$('[data-quick-action]',list).forEach(button => button.addEventListener('click',() => quickContentAction(name,button.dataset.slug,button.dataset.quickAction)));
  }
  function collectionCard(name,item) {
    const config = COLLECTIONS[name], status = contentStatus(item,config);
    const date = config.dateField ? formatDate(item[config.dateField],true) : '';
    const category = item[config.categoryField] || (name==='reviews'?`${item.rating||5} yıldız`:'');
    const secondaryAction = status.key === 'published' || status.key === 'scheduled' ? `<button class="button" data-quick-action="unpublish" data-slug="${attr(item._slug)}">Yayından kaldır</button>` : `<button class="button success" data-quick-action="publish" data-slug="${attr(item._slug)}">Yayınla</button>`;
    const publicLink=name==='blog'?`<a class="button" href="${item._runtime?`/blog-post.html?slug=${encodeURIComponent(item._slug)}`:`/blog/${encodeURIComponent(slugify(item.advanced?.slug||item._slug))}.html`}" target="_blank" rel="noopener"><i class="fa-regular fa-eye"></i> Görüntüle</a>`:'';
    const actions=status.key==='trash'?`<button class="button success" data-quick-action="restore" data-slug="${attr(item._slug)}">Geri yükle</button><button class="button danger" data-quick-action="permanent-delete" data-slug="${attr(item._slug)}">Kalıcı sil</button>`:`<a class="button primary" href="#edit/${name}/${encodeURIComponent(item._slug)}"><i class="fa-solid fa-pen"></i> Düzenle</a>${publicLink}${secondaryAction}<button class="button" data-quick-action="archive" data-slug="${attr(item._slug)}">${item.archived?'Arşivden çıkar':'Arşivle'}</button><button class="button danger" data-quick-action="trash" data-slug="${attr(item._slug)}">Çöpe taşı</button>`;
    return `<article class="content-card"><div><h3>${esc(collectionTitle(name,item))}</h3><p>${esc(truncate(collectionDescription(name,item),150))}</p><div class="content-meta"><span class="status-badge ${status.key}">${esc(status.label)}</span>${date?`<span class="tag"><i class="fa-regular fa-calendar"></i>${esc(date)}</span>`:''}${category?`<span class="tag">${esc(category)}</span>`:''}</div></div><div class="card-actions">${actions}</div></article>`;
  }

  async function quickContentAction(name,slug,action) {
    const items = await listCollection(name); const item = items.find(row=>row._slug===slug); if (!item) return;
    if(action==='permanent-delete'){ await permanentDelete(name,slug); return; }
    if(action==='trash'&&!item.trashed&&!await confirmAction({title:'Çöpe taşı',message:`“${collectionTitle(name,item)}” çöp kutusuna taşınsın mı?`,action:'trash-confirm',contentId:item._slug}))return;
    const data = clone(item); delete data._path; delete data._sha; delete data._slug; delete data._runtime; delete data._runtimeVersion;
    if (action === 'publish') {
      data.published=true; data.archived=false; data.trashed=false;
      const field=COLLECTIONS[name].dateField;if(field && (!data[field] || dateValue(data[field])>new Date()))data[field]=nowIso();
      const end=dateValue(data.unpublishAt);if(end&&end<=new Date())data.unpublishAt='';
    }
    if (action === 'unpublish') data.published=false;
    if (action === 'restore') { data.published=false; data.trashed=false; data.archived=false; }
    if (action === 'archive') { data.archived=!item.archived; data.trashed=false; if(data.archived)data.published=false; }
    if (action === 'trash') { data.trashed=!item.trashed; if(data.trashed){data.published=false;data.archived=false;data.trashedAt=nowIso();}else data.trashedAt=''; }
    try {
      if(RUNTIME_COLLECTIONS.has(name)){
        const runtimeItem=item._runtime?item:{...item,_runtime:false};
        await runtimeEnsureContent(name,data,runtimeItem);
        if(action==='publish')await runtimeRequest('/admin/publish',{method:'POST',body:JSON.stringify({type:name,slug:item._slug,publish_at:COLLECTIONS[name].dateField?data[COLLECTIONS[name].dateField]||null:null,unpublish_at:data.unpublishAt||null})});
        if(action==='unpublish')await runtimeRequest('/admin/unpublish',{method:'POST',body:JSON.stringify({type:name,slug:item._slug})});
        if(action==='archive')await runtimeRequest(item.archived?'/admin/unarchive':'/admin/archive',{method:'POST',body:JSON.stringify({type:name,slug:item._slug})});
        if(action==='restore')await runtimeRequest('/admin/restore',{method:'POST',body:JSON.stringify({type:name,slug:item._slug})});
        if(action==='trash')await runtimeRequest(item.trashed?'/admin/restore':'/admin/trash',{method:'POST',body:JSON.stringify({type:name,slug:item._slug})});
        clearCollection(name); toast('İçerik kaydedildi','Runtime CMS güncellendi; Netlify deploy gerekmez.'); await renderCollection(name); return;
      }
      await writeJson(item._path,data,`Panel: ${collectionTitle(name,item)} — ${action}`,item._sha);
      clearCollection(name); toast('İçerik kaydedildi','Site yeni sürümü hazırlıyor. Üst çubuktaki durumdan takip edebilirsiniz.'); await renderCollection(name);
    } catch(error) { toast('İşlem yapılamadı',error.message,'error'); }
  }

  async function renderEditor(name, slug) {
    const config = COLLECTIONS[name]; if (!config) throw new Error('Düzenleyici bulunamadı');
    if(name==='blog')await loadBlogDesign();
    let item = null;
    if (slug !== 'new') item = (await listCollection(name)).find(row => row._slug === decodeURIComponent(slug));
    if (slug !== 'new' && !item) throw new Error('İçerik bulunamadı');
    const data = item ? clone(item) : defaultItem(name);
    state.edit = {name,slug,item,data};
    main.innerHTML = editorShell(name,data,item);
    bindEditor(name);
  }

  function defaultItem(name) {
    if (name==='blog') {
      const idea=consumeBlogIdea();
      return {published:true,featured:false,title:idea?.title||'',date:nowIso(),unpublishAt:'',category:idea?.category||'',categoryMode:'auto',species:idea?.species||'Genel',tags:Array.isArray(idea?.tags)?idea.tags.slice(0,8):[],relatedService:idea?.relatedService||'',summary:idea?.summary||'',cover:'',coverCaption:'',design:{titleFont:'default',bodyFont:'default',cardTitleFont:'default',cardBodyFont:'default'},contentMode:idea?.content?'standard':'',content:idea?.content||'',editorialSections:[],advanced:{slug:'',seoTitle:'',seoDescription:'',youtubeId:'',author:'Elçi Veteriner Kliniği'}};
    }
    if (name==='announcements') return {published:true,showOnHome:true,title:'',message:'',publishAt:nowIso(),unpublishAt:'',level:'info',priority:10,linkLabel:'',linkUrl:'',dismissible:true};
    if (name==='faq') return {published:true,title:'',category:FAQ_CATEGORIES[0],answer:''};
    if (name==='reviews') return {published:true,title:'',author:'',rating:5,time:'',text:'',sourceUrl:''};
    if (name==='instagram') return {published:true,title:'',date:nowIso(),unpublishAt:'',image:'',alt:'',instagramUrl:''};
    return {};
  }

  function editorShell(name,data,item) {
    const config=COLLECTIONS[name];
    return `<header class="page-head"><div><span class="kicker">${item?'İÇERİĞİ DÜZENLE':'YENİ İÇERİK'}</span><h1>${item?esc(collectionTitle(name,data)):`Yeni ${esc(config.singular.toLocaleLowerCase('tr-TR'))}`}</h1><p>${collectionHelp(name)}</p></div><div class="page-actions"><a class="button" href="#collection/${name}"><i class="fa-solid fa-arrow-left"></i> Listeye dön</a></div></header>
      <form id="contentForm" class="editor-layout" novalidate>
        <div class="editor-main">${name==='blog'?blogForm(data):genericForm(name,data)}</div>
        <aside class="editor-side"><div class="form-card sticky-actions">
          <button type="button" class="button primary large" data-save="publish"><i class="fa-solid fa-paper-plane"></i> Şimdi yayınla</button>
          ${['blog','announcements','instagram'].includes(name)?`<button type="button" class="button warning" data-save="schedule"><i class="fa-regular fa-clock"></i> Tarihe planla</button>`:''}
          <button type="button" class="button" data-save="draft"><i class="fa-regular fa-floppy-disk"></i> Taslak kaydet</button>
          ${name==='blog'?`<button type="button" class="button preview-button" data-action="preview"><i class="fa-regular fa-eye"></i> Yazıyı ön izle</button>`:''}
          ${item?`${name==='blog'?`<a class="button" href="/blog/${encodeURIComponent(slugify(data.advanced?.slug||item._slug))}.html" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> Sitede görüntüle</a>`:''}<button type="button" class="button" data-save="unpublish"><i class="fa-solid fa-eye-slash"></i> Yayından kaldır</button><button type="button" class="button" data-save="archive"><i class="fa-solid fa-box-archive"></i> Arşivle</button><button type="button" class="button danger" data-save="trash"><i class="fa-regular fa-trash-can"></i> Çöp kutusuna taşı</button><button type="button" class="button" data-action="history"><i class="fa-solid fa-clock-rotate-left"></i> Önceki sürümler</button>`:''}
          <div class="editor-note"><strong>Yayın süreci:</strong> Önce kaydedilir, ardından site hazırlanır. Üst çubuk, yalnızca kaydın GitHub’a ulaştığını ve Netlify yayınının beklendiğini gösterir; gerçek yayın sonucunu Netlify üzerinden doğrulayın.</div>
        </div></aside>
      </form>`;
  }

  function switchField(name,label,checked,hint='') { return `<div class="switch-field"><div class="switch-copy"><strong>${esc(label)}</strong>${hint?`<small>${esc(hint)}</small>`:''}</div><label class="switch"><input type="checkbox" name="${attr(name)}" ${checked?'checked':''}><span></span></label></div>`; }
  function inputField(name,label,value='',type='text',hint='',full=false,attrs='') { return `<div class="field ${full?'full':''}"><label for="f-${attr(name)}">${esc(label)}</label><input id="f-${attr(name)}" name="${attr(name)}" type="${attr(type)}" value="${attr(value)}" ${attrs}>${hint?`<small>${esc(hint)}</small>`:''}</div>`; }
  function textField(name,label,value='',hint='',full=true,rows=5) { return `<div class="field ${full?'full':''}"><label for="f-${attr(name)}">${esc(label)}</label><textarea id="f-${attr(name)}" name="${attr(name)}" rows="${rows}">${esc(value)}</textarea>${hint?`<small>${esc(hint)}</small>`:''}</div>`; }
  function selectField(name,label,value,options,hint='',full=false) { return `<div class="field ${full?'full':''}"><label for="f-${attr(name)}">${esc(label)}</label><select id="f-${attr(name)}" name="${attr(name)}">${options.map(option=>{const v=typeof option==='string'?option:option.value,l=typeof option==='string'?option:option.label;return `<option value="${attr(v)}" ${String(value)===String(v)?'selected':''}>${esc(l)}</option>`}).join('')}</select>${hint?`<small>${esc(hint)}</small>`:''}</div>`; }
  function imageField(name,label,value,folder,hint='') { return `<div class="field full"><label>${esc(label)}</label><div class="image-picker"><div class="image-preview" data-image-preview="${attr(name)}">${value?`<img src="${attr(value)}" alt="">`:'<i class="fa-regular fa-image"></i>'}</div><div><input type="hidden" name="${attr(name)}" value="${attr(value||'')}"><div class="button-row"><button type="button" class="button" data-pick-image="${attr(name)}" data-folder="${attr(folder)}"><i class="fa-solid fa-upload"></i> Görsel yükle</button>${value?`<button type="button" class="button danger" data-clear-image="${attr(name)}">Kaldır</button>`:''}</div>${hint?`<small>${esc(hint)}</small>`:''}</div></div></div>`; }

  function dateTimeField(name,label,value='',hint='',options={}) {
    const actions=[];
    if(options.now)actions.push(`<button type="button" class="mini-action" data-date-now="${attr(name)}"><i class="fa-regular fa-clock"></i> Şimdi</button>`);
    if(options.clear)actions.push(`<button type="button" class="mini-action" data-date-clear="${attr(name)}"><i class="fa-solid fa-xmark"></i> Temizle</button>`);
    return `<div class="field"><div class="field-label-row"><label for="f-${attr(name)}">${esc(label)}</label>${actions.length?`<span class="field-actions">${actions.join('')}</span>`:''}</div><input id="f-${attr(name)}" name="${attr(name)}" type="datetime-local" value="${attr(value)}"><small>Saat dilimi: Europe/Istanbul${hint?` · ${esc(hint)}`:''}</small></div>`;
  }
  function tagSelector(selected=[]) {
    return `<section class="form-card tag-card"><div class="item-card-head"><div><h2 style="margin:0">Etiketler</h2><small>Bir kelime yazıp “Ara”ya basın veya metinden öneri alın. En fazla 8 etiket.</small></div><strong class="tag-count" id="tagCount">${selected.length}/8</strong></div><div class="tag-tools"><label class="tag-search-label" for="tagSearch">Etiket ara</label><div class="search-box tag-search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="tagSearch" type="search" autocomplete="off" placeholder="Örn. aşı, diyabet, cerrahi, kedi…"></div><button type="button" class="button primary" id="tagSearchButton"><i class="fa-solid fa-magnifying-glass"></i> Ara</button><button type="button" class="button" id="suggestTagsButton"><i class="fa-solid fa-wand-magic-sparkles"></i> Metinden öner</button><button type="button" class="button" id="clearTags">Temizle</button></div><div class="tag-suggestions" id="tagSuggestions" hidden><strong>Yazınıza uygun öneriler</strong><div id="tagSuggestionChips"></div></div><div class="selected-tags" id="selectedTags"></div><div class="multi-select" id="tagOptions">${BLOG_TAGS.map(tag=>`<label class="choice" data-tag-label="${attr(normalize(tag))}"><input type="checkbox" name="tags" value="${attr(tag)}" ${selected.includes(tag)?'checked':''}><span>${esc(tag)}</span></label>`).join('')}</div><p class="tag-empty hidden" id="tagEmpty">Aramanızla eşleşen hazır etiket bulunamadı.</p></section>`;
  }

  function blogContentMode(data) {
    if (['standard','visual'].includes(data?.contentMode)) return data.contentMode;
    const hasText=!!String(data?.content||'').trim();
    const hasBlocks=Array.isArray(data?.editorialSections)&&data.editorialSections.length>0;
    if(hasText&&!hasBlocks)return'standard';
    if(hasBlocks&&!hasText)return'visual';
    return'';
  }
  function contentModeSelector(mode) {
    return `<section class="form-card content-mode-card" id="contentModeCard"><div class="section-heading"><span class="section-icon"><i class="fa-solid fa-wand-magic-sparkles"></i></span><div><h2>Önce yazının yapısını seçin</h2><p>Metni yazmadan önce biçimi seçin. Böylece gereksiz alanlar açılmaz ve görsel düzen bozulmaz.</p></div></div><div class="content-mode-grid"><label class="content-mode-option ${mode==='standard'?'selected':''}"><input type="radio" name="contentMode" value="standard" ${mode==='standard'?'checked':''}><span class="mode-icon"><i class="fa-solid fa-align-left"></i></span><span><strong>Sadece metin</strong><small>Tek metin kutusu kullanılır. Hazır metni hızla yapıştırmak için.</small></span><i class="fa-solid fa-circle-check mode-check"></i></label><label class="content-mode-option ${mode==='visual'?'selected':''}"><input type="radio" name="contentMode" value="visual" ${mode==='visual'?'checked':''}><span class="mode-icon"><i class="fa-regular fa-images"></i></span><span><strong>Görselli ve bölümlü yazı</strong><small>Metin, girintili görsel, görsel+metin, galeri, bilgi kutusu ve adımlar.</small></span><i class="fa-solid fa-circle-check mode-check"></i></label></div>${mode?'':`<div class="mode-required-note"><i class="fa-solid fa-arrow-up"></i><span>Devam etmek için yukarıdaki iki yapıdan birini seçin.</span></div>`}</section>`;
  }
  function standardContentSection(data) {
    return `<section class="form-card"><div class="section-heading"><span class="section-icon"><i class="fa-solid fa-align-left"></i></span><div><h2>Yazının metni</h2><p>Bu biçimde yalnızca aşağıdaki metin alanı kullanılır. Kapak görseli üstte ayrıca görünür.</p></div></div><div class="field full"><label for="f-content">Metin</label><div class="rich-toolbar"><button type="button" data-format="h2">Büyük başlık</button><button type="button" data-format="h3">Alt başlık</button><button type="button" data-format="bold">Kalın</button><button type="button" data-format="list">Madde</button><button type="button" data-format="number">Numara</button><button type="button" data-format="quote">Bilgi notu</button></div><label>Yayın planı yükle (.json)<input id="blogPlanFile" type="file" accept=".json,application/json"></label><label>Markdown dosyasından içe aktar (.md)<input id="blogMarkdownFile" type="file" accept=".md,text/markdown"></label><textarea class="rich-text" id="f-content" name="content" placeholder="Hazır metni buraya yapıştırın…">${esc(data.content||'')}</textarea><small>Görseli metnin arasına koymak istiyorsanız “Görselli ve bölümlü yazı” seçin.</small></div></section>`;
  }
  function visualContentSection(data) {
    const blocks=data.editorialSections||[];
    return `<section class="form-card editorial-card"><div class="item-card-head"><div><h2 style="margin:0">Yazı bölümleri</h2><small style="color:var(--muted)">Bölüm türünü seçin; yalnızca seçtiğiniz bölümün alanları açılır.</small></div><strong class="block-count">${blocks.length} bölüm</strong></div><div class="editorial-help"><strong>Estetik düzen nasıl korunur?</strong><span>Yazı tipi, ölçü, renk ve boşluklar sistem tarafından sabitlenir. Siz yalnızca içerik ve yerleşimi seçersiniz.</span><div class="editorial-help-grid"><span><i class="fa-solid fa-align-left"></i><b>Sadece metin</b> Başlık ve paragraf.</span><span><i class="fa-regular fa-image"></i><b>Tek görsel</b> Geniş veya girintili.</span><span><i class="fa-solid fa-table-columns"></i><b>Görsel + metin</b> Sağda veya solda.</span><span><i class="fa-solid fa-grip"></i><b>Görsel galerisi</b> 2–4 görsel birlikte.</span><span><i class="fa-regular fa-rectangle-list"></i><b>Öne çıkan kutucuklar</b> Yalnızca gerektiğinde 1–3 prestijli bilgi kartı.</span></div></div><div class="block-builder" id="editorialBuilder"><div class="block-toolbar"><button type="button" class="button" data-add-block="text"><i class="fa-solid fa-align-left"></i> Metin</button><button type="button" class="button" data-add-block="image"><i class="fa-regular fa-image"></i> Tek görsel</button><button type="button" class="button" data-add-block="split"><i class="fa-solid fa-table-columns"></i> Görsel + metin</button><button type="button" class="button" data-add-block="gallery"><i class="fa-solid fa-grip"></i> Galeri</button><button type="button" class="button" data-add-block="cards"><i class="fa-regular fa-rectangle-list"></i> Kutucuklar</button><button type="button" class="button" data-add-block="callout"><i class="fa-solid fa-circle-info"></i> Bilgi kutusu</button><button type="button" class="button" data-add-block="steps"><i class="fa-solid fa-list-ol"></i> Adımlar</button></div><div id="editorialBlocks">${blocks.map((block,index)=>renderEditorialBlock(block,index,blocks.length)).join('')}</div><p class="editorial-empty ${blocks.length?'hidden':''}" id="editorialEmpty"><i class="fa-regular fa-square-plus"></i> İlk bölümünüzü yukarıdaki düğmelerden seçin.</p></div></section>`;
  }

  function autoCategoryField(data){
    const legacyMode=data.categoryMode||(state.edit?.item?'manual':'auto');
    const inference=inferBlogCategory(data);
    const category=legacyMode==='manual'&&data.category?data.category:inference.category;
    const reason=inference.reasons.length?`Eşleşen konu: ${inference.reasons.join(', ')}`:'Başlık ve metni yazdıkça otomatik belirlenecek.';
    return `<div class="field full auto-category-field"><label>Ana kategori</label><input type="hidden" name="category" value="${attr(category||'')}"><input type="hidden" name="categoryMode" value="${attr(legacyMode)}"><div class="auto-category-card" id="autoCategoryCard"><span class="auto-category-icon"><i class="fa-solid fa-wand-magic-sparkles"></i></span><div><small>${legacyMode==='manual'?'Mevcut seçim korunuyor':'Başlık, özet, metin ve etiketlerden otomatik'}</small><strong id="autoCategoryName">${esc(category||'Metin bekleniyor')}</strong><span id="autoCategoryReason">${esc(reason)}</span></div><span class="confidence-pill" id="autoCategoryConfidence">${esc(inference.confidence)}</span></div><details class="category-override"><summary>Yanlışsa kategoriyi düzelt</summary><div class="category-override-row"><select id="manualCategorySelect">${BLOG_CATEGORIES.map(item=>`<option value="${attr(item)}" ${item===category?'selected':''}>${esc(item)}</option>`).join('')}</select><button type="button" class="button" id="useManualCategory">Bu kategoriyi kullan</button><button type="button" class="button" id="useAutoCategory">Otomatiğe dön</button></div><small>Normal kullanımda seçim yapmanız gerekmez. Yalnızca otomatik sonuç uygun değilse değiştirin.</small></details></div>`;
  }
  function readabilitySummary(data){
    const mode=blogContentMode(data),text=mode==='visual'?blogDraftText(data):String(data.content||'');
    const words=text.trim()?text.trim().split(/\s+/).length:0;
    const headings=(text.match(/^#{2,3}\s+/gm)||[]).length+(data.editorialSections||[]).filter(block=>block?.heading).length;
    const checks=[
      {ok:String(data.title||'').trim().length>=24&&String(data.title||'').trim().length<=85,label:'Başlık açık ve dengeli'},
      {ok:String(data.summary||'').trim().length>=55&&String(data.summary||'').trim().length<=220,label:'Kısa açıklama okunaklı'},
      {ok:words>=35,label:'Yeterli içerik var'},
      {ok:words<220||headings>0,label:'Uzun metin bölümlere ayrılmış'},
    ];
    return `<div class="readability-checks">${checks.map(item=>`<span class="${item.ok?'ok':'wait'}"><i class="fa-solid ${item.ok?'fa-check':'fa-minus'}"></i>${esc(item.label)}</span>`).join('')}</div>`;
  }
  function previewHasMedia(data){
    return (data.editorialSections||[]).some(block=>{
      if(['image','split'].includes(block?.type))return!!block.image;
      if(block?.type==='gallery')return Array.isArray(block.images)&&block.images.some(item=>item?.image);
      if(block?.type==='cards')return Array.isArray(block.items)&&block.items.some(item=>item?.image);
      return false;
    });
  }
  function previewReadingMinutes(data){
    const raw=[data.title,data.summary,data.content,...(data.editorialSections||[]).flatMap(block=>[block?.heading,block?.body,...(block?.items||[]).flatMap(item=>[typeof item==='string'?item:item?.item,item?.title,item?.body])])].filter(Boolean).join(' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
    return Math.max(1,Math.ceil(Math.max(raw.split(' ').filter(Boolean).length,Math.ceil(raw.length/6))/190));
  }
  function buildBlogPreviewHtml(data){
    const mode=blogContentMode(data),category=data.category||inferBlogCategory(data).category||'Kategori';
    const showCover=!!data.cover&&(mode!=='visual'||!previewHasMedia(data));
    return `<article class="health-article-preview prestige-preview" style="--preview-title-font:${attr(BLOG_FONT_STACKS[resolvePreviewDesign(data).titleFont])};--preview-body-font:${attr(BLOG_FONT_STACKS[resolvePreviewDesign(data).bodyFont])};--preview-card-title-font:${attr(BLOG_FONT_STACKS[resolvePreviewDesign(data).cardTitleFont])};--preview-card-body-font:${attr(BLOG_FONT_STACKS[resolvePreviewDesign(data).cardBodyFont])}"><div class="health-preview-breadcrumb">Ana Sayfa <i class="fa-solid fa-chevron-right"></i> Blog <i class="fa-solid fa-chevron-right"></i> Ön izleme</div><header><div class="health-preview-topline"><div><span class="health-kicker"><i class="fa-regular fa-bookmark"></i>${esc(category)}</span><span class="health-category"><i class="fa-regular fa-user"></i>${esc(data.advanced?.author||'Elçi Veteriner Kliniği')}</span></div><span class="health-read-time"><i class="fa-regular fa-clock"></i>${previewReadingMinutes(data)} dk okuma</span></div><h1>${esc(data.title||'Yazı başlığınız burada görünecek')}</h1><div class="health-title-divider"><span></span><i class="fa-solid fa-paw"></i><span></span></div>${data.summary?`<p class="health-lead">${esc(data.summary)}</p>`:''}</header>${showCover?`<figure class="health-preview-cover"><img src="${attr(data.cover)}" alt="">${data.coverCaption?`<figcaption>${esc(data.coverCaption)}</figcaption>`:''}</figure>`:''}<div class="health-preview-body">${mode==='visual'?editorialPreviewHtml(data):simpleRichPreview(data.content||'<p>Metninizi yazdıkça ön izleme burada güncellenecek.</p>')}</div><aside class="health-disclaimer"><i class="fa-solid fa-leaf"></i><div><strong>Unutmayın</strong><span>Her patinin ihtiyacı farklıdır. Bu içerik genel bilgilendirme amaçlıdır.</span></div></aside></article>`;
  }

  function blogInlinePreview(data){
    return `<section class="form-card inline-preview-card"><div class="item-card-head"><div><h2 style="margin:0">Yayın öncesi canlı ön izleme</h2><small>Yazı, ziyaretçinin göreceği okunaklı ve sıcak sağlık yazısı biçiminde gösterilir.</small></div><div class="preview-device-tools"><button type="button" class="mini-action active" data-preview-device="desktop"><i class="fa-solid fa-desktop"></i> Masaüstü</button><button type="button" class="mini-action" data-preview-device="mobile"><i class="fa-solid fa-mobile-screen"></i> Telefon</button><button type="button" class="mini-action" id="refreshInlinePreview"><i class="fa-solid fa-rotate"></i> Yenile</button></div></div><div id="writingQuality">${readabilitySummary(data)}</div><div class="inline-preview-stage" data-device="desktop" id="inlinePreviewStage"><div id="inlineBlogPreview">${buildBlogPreviewHtml(data)}</div></div></section>`;
  }

  function blogTypographySection(data){
    const design=data.design||{};const defaults=state.blogDesign||DEFAULT_BLOG_DESIGN;
    const defaultName=key=>BLOG_FONT_OPTIONS.find(x=>x.value===defaults[key])?.label||'Manrope';
    return `<section class="form-card blog-typography-card"><div class="section-heading"><span class="section-icon"><i class="fa-solid fa-font"></i></span><div><h2>Bu yazının yazı tipleri</h2><p>Seçim yapmazsanız sizin sabitlediğiniz site varsayılanları kullanılır.</p></div></div><div class="form-grid">${selectField('design.titleFont','Başlık yazı tipi',design.titleFont||'default',fontSelectOptions(true,`Site varsayılanı — ${defaultName('titleFont')}`),'',true)}${selectField('design.bodyFont','Yazı metni yazı tipi',design.bodyFont||'default',fontSelectOptions(true,`Site varsayılanı — ${defaultName('bodyFont')}`),'',true)}</div><small>Kalıcı varsayılanları “Ayarlar ve güvenlik → Blog tasarım varsayılanları” bölümünden siz belirlersiniz.</small></section>`;
  }

  function blogForm(data) {
    const adv=data.advanced||{};
    const mode=blogContentMode(data);
    return `<section class="form-card"><div class="section-heading"><span class="section-icon"><i class="fa-solid fa-paper-plane"></i></span><div><h2>Yayın ayarları</h2><p>Şimdi yayınlayabilir, ileri tarihe planlayabilir veya taslak bırakabilirsiniz.</p></div></div><div class="form-grid">${switchField('published','Yayında',data.published!==false,'Kapattığınızda yazı panelde kalır, siteden kaldırılır.')}${switchField('featured','Ana sayfada öne çıkar',!!data.featured,'Ana sayfada en fazla dört yazı gösterilir.')}${dateTimeField('date','Yayınlama zamanı',toInputDateTime(data.date),'Şimdi yayınla düğmesi bu alanı otomatik olarak günceller.',{now:true})}${dateTimeField('unpublishAt','Otomatik yayından kalkma',toInputDateTime(data.unpublishAt),'Süresiz kalacaksa boş bırakın. Bitiş zamanı yayın zamanından sonra olmalıdır.',{clear:true})}</div></section>
      <section class="form-card"><div class="section-heading"><span class="section-icon"><i class="fa-solid fa-file-pen"></i></span><div><h2>Yazının temel bilgileri</h2><p>Başlığı ve kısa açıklamayı yazın; ana kategori sistem tarafından belirlenir.</p></div></div><div class="form-grid">${inputField('title','Başlık',data.title,'text','Okuyucunun aradığı konuyu açıkça anlatan başlık.',true,'required maxlength="120"')}${autoCategoryField(data)}${selectField('species','Hayvan türü',data.species||'Genel',SPECIES,'Kategori otomatik belirlenirken hayvan türü de dikkate alınır.')}${textField('summary','Kartta görünen kısa açıklama',data.summary,'1–3 kısa ve samimi cümle. Okuyucunun yazıyı açma kararını kolaylaştırır.',true,3)}${imageField('cover','Kapak görseli',data.cover,'assets/img/uploads/blog','Blog kartında kullanılır. Sadece metin yazısında içerikte de görünür; görselli yazıda tekrar edilmez.')}${inputField('coverAlt','Kapak görseli alternatif metni',data.coverAlt||'','text','Görselde gerçekten ne görüldüğünü kısa ve doğal biçimde yazın.',true)}${inputField('coverCaption','Kapak görseli alt yazısı (isteğe bağlı)',data.coverCaption||'','text','Görselin altında küçük puntoda görünür.',true)}</div></section>
      ${blogTypographySection(data)}
      ${tagSelector(data.tags||[])}
      ${contentModeSelector(mode)}
      ${mode==='visual'?visualContentSection(data):mode==='standard'?standardContentSection(data):`<section class="form-card mode-waiting"><i class="fa-solid fa-arrow-up"></i><h2>Yazı yapısını seçin</h2><p>Seçiminizden sonra yalnızca kullanacağınız içerik alanları açılacak.</p></section>`}
      ${blogInlinePreview(data)}
      <details class="advanced"><summary>SEO ve gelişmiş ayarlar</summary><div class="advanced-body"><div class="form-grid">${selectField('relatedService','Yazı sonunda önerilecek hizmet (isteğe bağlı)',data.relatedService||'',[{label:'Hizmet önerme',value:''},...RELATED_SERVICES],'Yazıyı Hizmetler sayfasına taşımaz; yalnızca yazının sonunda bağlantı önerir.',true)}${inputField('advanced.slug','Özel bağlantı adı',adv.slug||'','text','Boş bırakırsanız başlıktan otomatik oluşturulur.',true)}${inputField('advanced.seoTitle','Google başlığı',adv.seoTitle||'','text','Boşsa yazı başlığı kullanılır.',true)}${textField('advanced.seoDescription','Google açıklaması',adv.seoDescription||'','Boşsa kısa açıklama kullanılır.',true,3)}${inputField('advanced.youtubeId','YouTube video kimliği',adv.youtubeId||'','text','İsteğe bağlı.')}${inputField('advanced.author','Yazar',adv.author||'Elçi Veteriner Kliniği')}${textField('faqDraft','Sık sorulan sorular (isteğe bağlı)',(data.faq||[]).map(x=>`${x.question} | ${x.answer}`).join('\n'),'Her satırda Soru | Yanıt. Yalnızca yazıyla ilgili, doğru ve görünür sorular ekleyin.',true,5)}</div></div></details>`;
  }

  function renderEditorialBlock(block,index,total) {
    const type=block.type||'text';
    const typeLabel={text:'Sadece metin',image:'Tek görsel',split:'Görsel + metin',gallery:'Görsel galerisi',cards:'Öne çıkan kutucuklar',callout:'Bilgi kutusu',steps:'Numaralı adımlar'}[type]||'Yazı bölümü';
    let fields='';
    if(type==='text') fields=`${inputField(`block.${index}.heading`,'Bölüm başlığı (isteğe bağlı)',block.heading||'','text','',true)}${textField(`block.${index}.body`,'Metin',block.body||'','Bu bölümde yalnızca metin görünür.',true,7)}`;
    if(type==='image') fields=`${blockImageField(`block-image-${index}`,block.image||'','Görsel')}${inputField(`block.${index}.alt`,'Görsel açıklaması',block.alt||'','text','Google ve erişilebilirlik için kısa açıklama.',true)}${inputField(`block.${index}.caption`,'Görsel alt yazısı (isteğe bağlı)',block.caption||'','text','',true)}${selectField(`block.${index}.size`,'Sunum biçimi',block.size||'wide',[{label:'Geniş',value:'wide'},{label:'Girintili / ortalı',value:'compact'}])}${selectField(`block.${index}.fit`,'Görsel görünümü',block.fit||'contain',[{label:'Tamamını göster — afiş / belge / infografik',value:'contain'},{label:'Alanı doldur — fotoğraf gibi kırp',value:'cover'}])}`;
    if(type==='split') fields=`${inputField(`block.${index}.heading`,'Bölüm başlığı (isteğe bağlı)',block.heading||'','text','',true)}${textField(`block.${index}.body`,'Metin (isteğe bağlı)',block.body||'','Yazı görselin yanından başlayıp görsel bittikten sonra tam genişlikte devam eder.',true,8)}${blockImageField(`block-image-${index}`,block.image||'','Görsel (isteğe bağlı)')}${inputField(`block.${index}.alt`,'Görsel açıklaması',block.alt||'','text','Erişilebilirlik için kısa açıklama.',true)}${inputField(`block.${index}.caption`,'Görsel alt yazısı (isteğe bağlı)',block.caption||'','text','Görselin altında küçük puntoda görünür.',true)}${selectField(`block.${index}.imageSide`,'Görsel konumu',block.imageSide||'right',[{label:'Sağda',value:'right'},{label:'Solda',value:'left'}])}${selectField(`block.${index}.fit`,'Görsel görünümü',block.fit||'cover',[{label:'Fotoğraf gibi kırp',value:'cover'},{label:'Tamamını göster',value:'contain'}])}`;
    if(type==='gallery') fields=`${selectField(`block.${index}.layout`,'Galeri düzeni',block.layout||'auto',[{label:'Otomatik',value:'auto'},{label:'İki sütun',value:'two'},{label:'Büyük görsel + küçükler',value:'feature'}],'Yalnızca yüklenen görseller gösterilir.',true)}${selectField(`block.${index}.fit`,'Görsellerin görünümü',block.fit||'cover',[{label:'Fotoğraf gibi kırp',value:'cover'},{label:'Tamamını göster — afiş / belge',value:'contain'}],'',true)}<div class="gallery-editor-grid">${[0,1,2,3].map(slot=>galleryImageField(index,slot,(block.images||[])[slot]||{})).join('')}</div>`;
    if(type==='cards') fields=`<div class="field full"><small>Bu bölüm zorunlu değildir. En fazla üç kutucuk eklenir; yalnızca doldurduklarınız yayımlanır. Renkler sitenin mevcut tema renklerinden otomatik alınır.</small></div>${selectField(`block.${index}.titleFont`,'Kutucuk başlık yazı tipi',block.titleFont||'default',fontSelectOptions(true,'Blog kutu varsayılanını kullan'))}${selectField(`block.${index}.bodyFont`,'Kutucuk metin yazı tipi',block.bodyFont||'default',fontSelectOptions(true,'Blog kutu varsayılanını kullan'))}<div class="feature-card-editor-grid">${[0,1,2].map(slot=>featureCardField(index,slot,(block.items||[])[slot]||{})).join('')}</div>`;
    if(type==='callout') fields=`${selectField(`block.${index}.tone`,'Kutu türü',block.tone||'info',[{label:'Bilgi',value:'info'},{label:'Dikkat',value:'warning'},{label:'Olumlu öneri',value:'success'}])}${inputField(`block.${index}.heading`,'Başlık',block.heading||'','text','',true)}${textField(`block.${index}.body`,'Metin',block.body||'','',true,4)}`;
    if(type==='steps') fields=`${inputField(`block.${index}.heading`,'Bölüm başlığı',block.heading||'','text','',true)}${textField(`block.${index}.items`,'Adımlar',Array.isArray(block.items)?block.items.map(x=>typeof x==='string'?x:x.item).join('\n'):'','Her satıra bir adım yazın.',true,6)}`;
    return `<article class="editorial-block" data-block-index="${index}" data-block-type="${attr(type)}"><header><div><span class="block-number">${index+1}</span><strong>${esc(typeLabel)}</strong></div><div class="block-actions"><button type="button" class="icon-button" data-move-block="-1" data-block="${index}" ${index===0?'disabled':''} aria-label="Yukarı taşı"><i class="fa-solid fa-arrow-up"></i></button><button type="button" class="icon-button" data-move-block="1" data-block="${index}" ${index===total-1?'disabled':''} aria-label="Aşağı taşı"><i class="fa-solid fa-arrow-down"></i></button><button type="button" class="icon-button" data-duplicate-block="${index}" aria-label="Bölümü çoğalt"><i class="fa-regular fa-copy"></i></button><button type="button" class="icon-button remove-block" data-remove-block="${index}" aria-label="Bölümü kaldır"><i class="fa-solid fa-trash"></i></button></div></header><div class="form-grid">${fields}</div></article>`;
  }
  function blockImageField(key,value,label) {
    return `<div class="field full"><label>${esc(label)}</label><div class="image-picker"><div class="image-preview" data-image-preview="${attr(key)}">${value?`<img src="${attr(value)}" alt="">`:'<i class="fa-regular fa-image"></i>'}</div><div><input type="hidden" name="${attr(key)}" value="${attr(value)}"><div class="button-row"><button type="button" class="button" data-pick-image="${attr(key)}" data-folder="assets/img/uploads/blog"><i class="fa-solid fa-upload"></i> Görsel yükle</button>${value?`<button type="button" class="button danger" data-clear-image="${attr(key)}">Kaldır</button>`:''}</div></div></div></div>`;
  }
  function galleryImageField(index,slot,item={}) {
    const key=`block-gallery-${index}-${slot}`;
    return `<div class="gallery-editor-item"><strong>${slot+1}. görsel</strong>${blockImageField(key,item.image||'',`Görsel ${slot+1}`)}${inputField(`block.${index}.gallery.${slot}.alt`,'Görsel açıklaması',item.alt||'','text','',true)}${inputField(`block.${index}.gallery.${slot}.caption`,'Alt yazı (isteğe bağlı)',item.caption||'','text','',true)}</div>`;
  }

  function featureCardField(index,slot,item={}) {
    const key=`block-card-${index}-${slot}`;
    const icons=[
      {label:'Pati',value:'paw'},{label:'Kalkan',value:'shield'},{label:'Aşı',value:'syringe'},
      {label:'Yaprak',value:'leaf'},{label:'Ev',value:'home'},{label:'Kalp',value:'heart'},
      {label:'Beslenme',value:'bowl'},{label:'Yıldız',value:'star'}
    ];
    return `<div class="feature-card-editor"><strong>${slot+1}. kutucuk</strong><div class="form-grid">${selectField(`block.${index}.card.${slot}.icon`,'Simge',item.icon||'paw',icons)}${selectField(`block.${index}.card.${slot}.position`,'Konum',item.position||'auto',[{label:'Otomatik',value:'auto'},{label:'Sol',value:'left'},{label:'Orta',value:'center'},{label:'Sağ',value:'right'},{label:'Tam satır',value:'full'}])}${selectField(`block.${index}.card.${slot}.size`,'Kutu büyüklüğü',item.size||'medium',[{label:'Küçük',value:'small'},{label:'Orta',value:'medium'},{label:'Büyük',value:'large'},{label:'Tam genişlik',value:'full'}])}${selectField(`block.${index}.card.${slot}.textSize`,'Metin büyüklüğü',item.textSize||'normal',[{label:'Küçük',value:'small'},{label:'Normal',value:'normal'},{label:'Büyük',value:'large'}])}${inputField(`block.${index}.card.${slot}.title`,'Başlık',item.title||'','text','',true)}${textField(`block.${index}.card.${slot}.body`,'Kısa metin',item.body||'','Metin kutudan taşmaz; gerektiğinde kutu aşağı doğru büyür.',true,4)}${blockImageField(key,item.image||'','Görsel (isteğe bağlı)')}${inputField(`block.${index}.card.${slot}.alt`,'Görsel açıklaması',item.alt||'','text','',true)}</div></div>`;
  }

  function genericForm(name,data) {
    if(name==='announcements') return `<section class="form-card"><div class="section-heading"><span class="section-icon"><i class="fa-solid fa-bullhorn"></i></span><div><h2>Duyuru bandı</h2><p>Duyuru, ziyaretçi sayfalarında menünün hemen altında ince bir bant olarak görünür.</p></div></div><div class="announcement-location"><i class="fa-solid fa-location-dot"></i><div><strong>Gösterim yeri</strong><span>Üst menünün altında, hero alanının üstünde. Aynı anda yalnızca önceliği en yüksek aktif duyuru gösterilir.</span></div></div><div class="form-grid">${switchField('published','Yayında',data.published!==false,'Kapattığınızda duyuru panelde kalır ama sitede görünmez.')}${switchField('showOnHome','Site duyuru bandında göster',data.showOnHome!==false,'Bu seçenek kapalıysa yayın durumu açık olsa bile bantta gösterilmez.')}${inputField('title','Kısa vurgu (isteğe bağlı)',data.title,'text','Örn. Bayram çalışma saatleri. Tırnak işareti yazmayın; sistem vurguyu otomatik biçimlendirir.',true)}${textField('message','Duyuru metni',data.message,'Kısa, doğrudan ve tek cümle olması önerilir.',true,4)}${dateTimeField('publishAt','Başlangıç zamanı',toInputDateTime(data.publishAt),'Şimdi yayınla düğmesi bu alanı otomatik günceller.',{now:true})}${dateTimeField('unpublishAt','Bitiş zamanı',toInputDateTime(data.unpublishAt),'Süresiz kalacaksa boş bırakın.',{clear:true})}${selectField('level','Duyuru rengi',data.level||'info',[{label:'Bilgi — açık ve sakin',value:'info'},{label:'Önemli — dikkat çekici',value:'urgent'},{label:'Standart — kurumsal',value:'standard'}])}${selectField('priority','Öncelik',String(data.priority||10),[{label:'Normal',value:'10'},{label:'Önemli',value:'50'},{label:'En üstte göster',value:'100'}],'Birden fazla aktif duyuru varsa yüksek öncelikli olan görünür.')}${inputField('linkLabel','Bağlantı düğmesi yazısı (isteğe bağlı)',data.linkLabel||'','text','Örn. Detayları gör')}${inputField('linkUrl','Bağlantı adresi (isteğe bağlı)',data.linkUrl||'','url','Site içi bağlantı için /hasta-iliskileri.html gibi yazabilirsiniz.')}${switchField('dismissible','Ziyaretçi kapatabilsin',data.dismissible!==false,'Kapatılan duyuru aynı tarayıcı oturumunda tekrar gösterilmez.')}</div></section><section class="form-card"><h2>Canlı ön izleme</h2><p class="form-intro">Bu alan yalnızca panel ön izlemesidir; site tasarım dosyalarına dokunmaz.</p><div class="announcement-preview" id="announcementPreview" data-level="${attr(data.level||'info')}"><span><strong>${esc(data.title?`${stripOuterQuotes(data.title)}: `:'')}</strong>${esc(stripOuterQuotes(data.message)||'Duyuru metniniz burada görünecek.')}</span>${data.linkLabel&&data.linkUrl?`<a href="#">${esc(data.linkLabel)}</a>`:''}<i class="fa-solid fa-xmark"></i></div></section>`;
    if(name==='faq') return `<section class="form-card"><h2>Soru ve yanıt</h2><div class="form-grid">${switchField('published','Yayında',data.published!==false)}${inputField('title','Soru',data.title,'text','',true,'required')}${selectField('category','Kategori',data.category||FAQ_CATEGORIES[0],FAQ_CATEGORIES,'',true)}${textField('answer','Kısa ve net yanıt',data.answer,'',true,7)}</div></section>`;
    if(name==='reviews') return `<section class="form-card"><h2>Google yorumu</h2><div class="form-grid">${switchField('published','Sitede kullanılabilir',data.published!==false)}${inputField('title','Panel kayıt başlığı',data.title||'','text','Örn. Ayşe K. — Temmuz 2026',true)}${inputField('author','Yorum sahibinin adı',data.author||'','text','',false,'required')}${inputField('rating','Yıldız',data.rating||5,'number','',false,'min="1" max="5"')}${inputField('time','Google’da görünen tarih',data.time||'')}${inputField('sourceUrl','Google yorum bağlantısı',data.sourceUrl||'','url')}${textField('text','Yorum metni',data.text||'','',true,7)}</div></section>`;
    if(name==='instagram') return `<section class="form-card"><h2>Galeri kaydı</h2><div class="form-grid">${switchField('published','Sitede göster',data.published!==false)}${inputField('title','Kısa açıklama',data.title||'','text','',true,'required')}${inputField('date','Yayın tarihi',toInputDateTime(data.date),'datetime-local')}${inputField('unpublishAt','Otomatik yayından kalkma',toInputDateTime(data.unpublishAt),'datetime-local','Süresizse boş bırakın.')}${inputField('instagramUrl','Instagram gönderi bağlantısı',data.instagramUrl||'','url')}${imageField('image','Görsel',data.image||'','assets/img/uploads/instagram','Hasta sahibinin kişisel verisini veya onaysız hasta fotoğrafını yüklemeyin.')}${inputField('alt','Görsel açıklaması',data.alt||'','text','Erişilebilirlik ve Google için görseli kısa anlatın.',true)}</div></section>`;
    return '';
  }

  function bindEditor(name) {
    state.dirty=false;
    $('#contentForm')?.addEventListener('input',()=>{state.dirty=true;});
    $('#contentForm')?.addEventListener('change',()=>{state.dirty=true;});
    $$('[data-save]').forEach(button => button.addEventListener('click',() => saveEditor(button.dataset.save)));
    $('[data-action="preview"]')?.addEventListener('click',previewEditor);
    $('[data-action="history"]')?.addEventListener('click',showHistory);
    $$('[data-format]').forEach(button => button.addEventListener('click',() => applyTextFormat(button.dataset.format)));
    $$('[data-pick-image]').forEach(bindImageButton);
    $$('[data-clear-image]').forEach(button => button.addEventListener('click',()=>clearImageField(button.dataset.clearImage)));
    $$('[data-add-block]').forEach(button => button.addEventListener('click',()=>addEditorialBlock(button.dataset.addBlock)));
    $$('[data-remove-block]').forEach(button => button.addEventListener('click',()=>removeEditorialBlock(Number(button.dataset.removeBlock))));
    $$('[data-move-block]').forEach(button => button.addEventListener('click',()=>moveEditorialBlock(Number(button.dataset.block),Number(button.dataset.moveBlock))));
    $$('[data-duplicate-block]').forEach(button => button.addEventListener('click',()=>duplicateEditorialBlock(Number(button.dataset.duplicateBlock))));
    bindDateHelpers();
    if(name==='blog'){bindTagSelector();bindContentModeSelector();bindAutoCategory();bindBlogInlinePreview();}
    if(name==='announcements')bindAnnouncementPreview();
  }
  function bindContentModeSelector(){
    $$('input[name="contentMode"]').forEach(radio=>radio.addEventListener('change',()=>{
      const current=collectCurrentForm();
      current.contentMode=radio.value;
      state.edit.data=current;
      main.innerHTML=editorShell(state.edit.name,state.edit.data,state.edit.item);
      bindEditor(state.edit.name);
      requestAnimationFrame(()=>$('#contentModeCard')?.scrollIntoView({behavior:'smooth',block:'start'}));
    }));
  }
  function bindDateHelpers(){
    $$('[data-date-now]').forEach(button=>button.addEventListener('click',()=>{const input=$(`[name="${CSS.escape(button.dataset.dateNow)}"]`);if(input){input.value=toInputDateTime(nowIso());input.dispatchEvent(new Event('input',{bubbles:true}));}}));
    $$('[data-date-clear]').forEach(button=>button.addEventListener('click',()=>{const input=$(`[name="${CSS.escape(button.dataset.dateClear)}"]`);if(input){input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));}}));
  }
  function bindTagSelector(){
    const search=$('#tagSearch'),options=$('#tagOptions'),count=$('#tagCount'),selected=$('#selectedTags'),empty=$('#tagEmpty'),suggestionBox=$('#tagSuggestions'),suggestionChips=$('#tagSuggestionChips');if(!options)return;
    const boxes=()=>$$('input[name="tags"]',options);
    const update=()=>{
      const checked=boxes().filter(box=>box.checked);
      count.textContent=`${checked.length}/8`;
      selected.innerHTML=checked.length?checked.map(box=>`<button type="button" class="selected-tag" data-remove-tag="${attr(box.value)}">${esc(box.value)} <i class="fa-solid fa-xmark"></i></button>`).join(''):'<span>Henüz etiket seçilmedi.</span>';
      $$('[data-remove-tag]',selected).forEach(button=>button.addEventListener('click',()=>{const box=boxes().find(x=>x.value===button.dataset.removeTag);if(box){box.checked=false;box.dispatchEvent(new Event('change',{bubbles:true}));}}));
      updateAutoCategory();
    };
    const filter=()=>{const q=normalize(search?.value);let visible=0;$$('.choice',options).forEach(label=>{const show=!q||label.dataset.tagLabel.includes(q);label.hidden=!show;if(show)visible++;});empty.classList.toggle('hidden',visible>0);};
    const showSuggestions=()=>{
      const suggestions=inferBlogTags(currentBlogSnapshot()).filter(tag=>!boxes().some(box=>box.checked&&box.value===tag)).slice(0,6);
      suggestionBox.hidden=!suggestions.length;
      suggestionChips.innerHTML=suggestions.map(tag=>`<button type="button" class="suggested-tag" data-suggest-tag="${attr(tag)}"><i class="fa-solid fa-plus"></i>${esc(tag)}</button>`).join('');
      $$('[data-suggest-tag]',suggestionChips).forEach(button=>button.addEventListener('click',()=>{const box=boxes().find(x=>x.value===button.dataset.suggestTag);if(box&&!box.checked){if(boxes().filter(x=>x.checked).length>=8){toast('En fazla 8 etiket','Bir etiketi kaldırıp tekrar deneyin.','warning');return;}box.checked=true;box.dispatchEvent(new Event('change',{bubbles:true}));showSuggestions();}}));
      if(!suggestions.length)toast('Yeni öneri yok','Başlık veya metin biraz daha ayrıntılı olduğunda yeni etiketler önerebiliriz.','warning');
    };
    boxes().forEach(box=>box.addEventListener('change',()=>{if(box.checked&&boxes().filter(x=>x.checked).length>8){box.checked=false;toast('En fazla 8 etiket','Daha önce seçtiğiniz bir etiketi kaldırın.','warning');}update();}));
    search?.addEventListener('input',filter);
    search?.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();filter();}});
    $('#tagSearchButton')?.addEventListener('click',filter);
    $('#suggestTagsButton')?.addEventListener('click',showSuggestions);
    $('#clearTags')?.addEventListener('click',()=>{boxes().forEach(x=>x.checked=false);update();});
    filter();update();
  }
  function bindAutoCategory(){
    const form=$('#contentForm');if(!form)return;
    let timer=null;
    const schedule=()=>{clearTimeout(timer);timer=setTimeout(updateAutoCategory,180);};
    form.addEventListener('input',event=>{if(event.target.matches('[name="title"],[name="summary"],[name="content"],.editorial-block input[type="text"],.editorial-block textarea'))schedule();});
    form.addEventListener('change',event=>{if(event.target.matches('[name="species"],input[name="tags"]'))schedule();});
    $('#useManualCategory')?.addEventListener('click',()=>{const select=$('#manualCategorySelect'),hidden=form.elements.category,mode=form.elements.categoryMode;if(select&&hidden&&mode){hidden.value=select.value;mode.value='manual';updateAutoCategory();toast('Kategori sabitlendi',select.value);}});
    $('#useAutoCategory')?.addEventListener('click',()=>{const mode=form.elements.categoryMode;if(mode){mode.value='auto';updateAutoCategory();toast('Otomatik kategori açıldı');}});
    updateAutoCategory();
  }
  function updateAutoCategory(){
    const form=$('#contentForm');if(!form||state.edit?.name!=='blog')return;
    const hidden=form.elements.category,mode=form.elements.categoryMode;if(!hidden||!mode)return;
    const snapshot=currentBlogSnapshot(),inference=inferBlogCategory(snapshot);
    if(mode.value!=='manual')hidden.value=inference.category||'';
    const shown=hidden.value||'Metin bekleniyor';
    const name=$('#autoCategoryName'),reason=$('#autoCategoryReason'),confidence=$('#autoCategoryConfidence'),card=$('#autoCategoryCard'),manual=$('#manualCategorySelect');
    if(name)name.textContent=shown;
    if(reason)reason.textContent=mode.value==='manual'?'Kategori sizin seçiminizle sabitlendi.':(inference.reasons.length?`Eşleşen konu: ${inference.reasons.join(', ')}`:'Başlığı ve metni yazdıkça otomatik belirlenecek.');
    if(confidence)confidence.textContent=mode.value==='manual'?'Elle seçildi':inference.confidence;
    card?.classList.toggle('manual',mode.value==='manual');
    if(manual&&hidden.value)manual.value=hidden.value;
  }
  function bindBlogInlinePreview(){
    const plan=$('#blogPlanFile');
    if(plan)plan.onchange=async()=>{
      const file=plan.files[0], editor=state.edit;
      plan.value='';
      if(!file)return;
      if(editor.item||editor.slug!=='new'||file.size>500000)return toast('Yalnızca yeni, boş yazıya 500 KB altında plan yükleyin.');
      try{
        const d=JSON.parse(await file.text());
        const fields=['title','content','summary','slug','author','seoTitle','date','category','species'];
        if(d.format!=='elci-blog-v1'||fields.some(k=>typeof d[k]!=='string'||!d[k].trim())||
           !BLOG_CATEGORIES.includes(d.category)||!SPECIES.includes(d.species)||
           !/^[a-z0-9-]{1,150}$/.test(d.slug)||d.title.length>120||
           !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(d.date)||!(Date.parse(d.date+'+03:00')>Date.now()))
          return toast('Plan biçimi veya ileri tarih geçersiz.');
        const rows=await listRuntimeCollection('blog');
        if(rows.some(r=>r._slug===d.slug||r.advanced?.slug===d.slug||normalize(r.title)===normalize(d.title)))
          return toast('Bu yazı zaten var. Mevcut kaydı kontrol edin.');
        if(editor!==state.edit||!plan.isConnected)return;
        const f=plan.form.elements;
        const values={title:d.title,content:d.content,summary:d.summary,date:d.date,category:d.category,categoryMode:'manual',species:d.species,
          'advanced.slug':d.slug,'advanced.author':d.author,'advanced.seoTitle':d.seoTitle,'advanced.seoDescription':d.summary};
        if(Object.keys(values).some(k=>!f.namedItem(k))||['title','content','summary','advanced.slug','advanced.seoTitle','advanced.seoDescription'].some(k=>f.namedItem(k).value.trim()))
          return toast('Mevcut alanlar korundu. Boş bir yazı açın.');
        const dateInput=document.createElement('input');
        dateInput.type='datetime-local';dateInput.value=d.date;
        if(!dateInput.value)return toast('Geçersiz tarih.');
        for(const [key,value] of Object.entries(values))f.namedItem(key).value=value;
        f.namedItem('content').dispatchEvent(new Event('input',{bubbles:true}));
        toast('Plan aktarıldı, henüz kaydedilmedi.',d.date.replace('T',' ')+' TSİ · Kontrol edip Tarihe planla seçin.');
      }catch{return toast('Plan okunamadı veya mevcut kayıtlar denetlenemedi.');}
    };
    const picker=$('#blogMarkdownFile');
    if(picker)picker.onchange=async()=>{
      const file=picker.files[0],area=$('#f-content'),title=$('#f-title');
      picker.value='';
      if(!file||!area||!title)return;
      if(!/\.md$/i.test(file.name)||file.size>500000)return toast('En fazla 500 KB Markdown dosyası seçin.');
      try{
        const source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()).replace(/\r\n?/g,'\n');
        const h=source.match(/^# ([^\n]+)\n+/);
        if(area.value.trim()||(h&&title.value.trim()&&title.value.trim()!==h[1].trim()))return toast('Mevcut metin veya farklı başlık korunuyor. Boş bir alana aktarın.');
        if(h)title.value=h[1].trim();
        area.value=source.slice(h?.[0].length||0);
        area.dispatchEvent(new Event('input',{bubbles:true}));
        toast('Metin aktarıldı. Kaydetmeden önce kontrol edin.');
      }catch{toast('Dosya okunamadı. UTF-8 biçimini kontrol edin.');}
    }
    const stage=$('#inlinePreviewStage'),target=$('#inlineBlogPreview'),quality=$('#writingQuality'),form=$('#contentForm');if(!stage||!target||!form)return;
    let timer=null;
    const refresh=()=>{updateAutoCategory();const data=collectCurrentForm();target.innerHTML=buildBlogPreviewHtml(data);quality.innerHTML=readabilitySummary(data);};
    const schedule=()=>{clearTimeout(timer);timer=setTimeout(refresh,260);};
    form.addEventListener('input',schedule);form.addEventListener('change',schedule);
    $('#refreshInlinePreview')?.addEventListener('click',refresh);
    $$('[data-preview-device]').forEach(button=>button.addEventListener('click',()=>{$$('[data-preview-device]').forEach(x=>x.classList.remove('active'));button.classList.add('active');stage.dataset.device=button.dataset.previewDevice;}));
    refresh();
  }
  function bindAnnouncementPreview(){
    const form=$('#contentForm'),preview=$('#announcementPreview');if(!form||!preview)return;
    const update=()=>{const title=stripOuterQuotes(form.elements.title?.value),message=stripOuterQuotes(form.elements.message?.value),label=form.elements.linkLabel?.value.trim(),url=form.elements.linkUrl?.value.trim();preview.dataset.level=form.elements.level?.value||'info';preview.innerHTML=`<span>${title?`<strong>${esc(title)}: </strong>`:''}${esc(message||'Duyuru metniniz burada görünecek.')}</span>${label&&url?`<a href="#" tabindex="-1">${esc(label)}</a>`:''}<i class="fa-solid fa-xmark"></i>`;};form.addEventListener('input',update);form.addEventListener('change',update);update();
  }
  function bindImageButton(button) {
    button.addEventListener('click',()=>{state.pendingImage={field:button.dataset.pickImage,folder:button.dataset.folder||'assets/img/uploads/genel'};hiddenFileInput.value='';hiddenFileInput.click();});
  }
  function clearImageField(name) {
    const input=$(`[name="${CSS.escape(name)}"]`); if(input) input.value='';
    const preview=$(`[data-image-preview="${CSS.escape(name)}"]`); if(preview) preview.innerHTML='<i class="fa-regular fa-image"></i>';
  }
  hiddenFileInput.addEventListener('change',async()=>{
    const file=hiddenFileInput.files?.[0], pending=state.pendingImage; if(!file||!pending)return;
    try {
      setSaveState('Görsel yükleniyor…');
      const optimized=await optimizeImage(file); const ext=optimized.type==='image/webp'?'webp':optimized.type==='image/png'?'png':'jpg';
      const base=slugify(file.name.replace(/\.[^.]+$/,'')); const path=`${pending.folder}/${Date.now()}-${base}.${ext}`;
      const content=arrayBufferToBase64(await optimized.arrayBuffer());
      await gateway(`/contents/${gatewayPath(path)}`,{method:'PUT',body:JSON.stringify({message:`Panel: görsel yüklendi — ${path}`,content,branch:state.branch})});
      const publicPath=`/${path}`; const input=$(`[name="${CSS.escape(pending.field)}"]`); if(input)input.value=publicPath;
      const preview=$(`[data-image-preview="${CSS.escape(pending.field)}"]`); if(preview)preview.innerHTML=`<img src="${attr(publicPath)}" alt="">`;
      state.cache.delete(`media:${state.branch}`); setSaveState('Görsel yüklendi'); toast('Görsel hazır', pending.field === '__general' ? 'Görsel arşive eklendi.' : 'Kaydı yayınladığınızda sitede kullanılacak.');
      if (pending.field === '__general' && state.route === 'media') await renderMedia();
    } catch(error){toast('Görsel yüklenemedi',error.message,'error');setSaveState('');}
  });
  async function optimizeImage(file) {
    if(!file.type.startsWith('image/'))throw new Error('Lütfen bir görsel dosyası seçin.');
    if(file.size>8_000_000)throw new Error('Görsel 8 MB’dan küçük olmalıdır.');
    if(file.type==='image/gif'||file.type==='image/svg+xml')return file;
    const bitmap=await createImageBitmap(file); const max=1800; const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
    if(scale===1&&file.size<1_700_000)return file;
    const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const type=file.type==='image/png'?'image/png':'image/webp';
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,type==='image/png'?undefined:.84)); return blob||file;
  }

  function applyTextFormat(type) {
    const area=$('#f-content'); if(!area)return; const start=area.selectionStart,end=area.selectionEnd,selected=area.value.slice(start,end);
    const map={h2:[`## ${selected||'Bölüm başlığı'}`,''],h3:[`### ${selected||'Alt başlık'}`,''],bold:[`**${selected||'vurgulu metin'}**`,''],list:[selected?selected.split('\n').map(x=>`- ${x.replace(/^[-*] /,'')}`).join('\n'):'- Madde',''],number:[selected?selected.split('\n').map((x,i)=>`${i+1}. ${x.replace(/^\d+[.)] /,'')}`).join('\n'):'1. İlk adım',''],quote:[`> ${selected||'Bilgi notu'}`,'']};
    const [insert]=map[type]||['']; area.setRangeText(insert,start,end,'end'); area.focus();
  }
  function syncBlocksToState() {
    if(!state.edit||state.edit.name!=='blog')return;
    const nodes=$$('.editorial-block');
    if(!nodes.length&&blogContentMode(state.edit.data)!=='visual')return;
    state.edit.data.editorialSections=nodes.map(block=>{
      const index=Number(block.dataset.blockIndex),type=block.dataset.blockType; const get=n=>block.querySelector(`[name="${CSS.escape(`block.${index}.${n}`)}"]`)?.value||'';
      if(type==='text')return{type,heading:get('heading'),body:get('body')};
      if(type==='image')return{type,image:block.querySelector(`[name="block-image-${index}"]`)?.value||'',alt:get('alt'),caption:get('caption'),size:get('size')||'wide',fit:get('fit')||'contain'};
      if(type==='split')return{type,heading:get('heading'),body:get('body'),image:block.querySelector(`[name="block-image-${index}"]`)?.value||'',alt:get('alt'),caption:get('caption'),imageSide:get('imageSide')||'right',fit:get('fit')||'cover'};
      if(type==='gallery')return{type,layout:get('layout')||'auto',fit:get('fit')||'cover',images:[0,1,2,3].map(slot=>({image:block.querySelector(`[name="block-gallery-${index}-${slot}"]`)?.value||'',alt:get(`gallery.${slot}.alt`),caption:get(`gallery.${slot}.caption`)})).filter(item=>item.image)};
      if(type==='cards')return{type,titleFont:get('titleFont')||'default',bodyFont:get('bodyFont')||'default',items:[0,1,2].map(slot=>({icon:get(`card.${slot}.icon`)||'paw',position:get(`card.${slot}.position`)||'auto',size:get(`card.${slot}.size`)||'medium',textSize:get(`card.${slot}.textSize`)||'normal',title:get(`card.${slot}.title`),body:get(`card.${slot}.body`),image:block.querySelector(`[name="block-card-${index}-${slot}"]`)?.value||'',alt:get(`card.${slot}.alt`)})).filter(item=>item.title||item.body||item.image)};
      if(type==='callout')return{type,tone:get('tone')||'info',heading:get('heading'),body:get('body')};
      if(type==='steps')return{type,heading:get('heading'),items:get('items').split('\n').map(x=>x.trim()).filter(Boolean).map(item=>({item}))};
      return{type};
    });
  }
  function collectCurrentForm() {
    const form=$('#contentForm');if(!form)return clone(state.edit?.data||{});syncBlocksToState(); const fd=new FormData(form); const name=state.edit.name; const data=clone(state.edit.data||{});
    const boolNames={blog:['published','featured'],announcements:['published','showOnHome','dismissible'],faq:['published'],reviews:['published'],instagram:['published']}[name]||[];
    boolNames.forEach(key=>data[key]=!!form.elements[key]?.checked);
    const set=(key,value)=>{if(key.includes('.')){const[a,b]=key.split('.');data[a]=data[a]||{};data[a][b]=value;}else data[key]=value;};
    [...fd.entries()].forEach(([key,value])=>{if(boolNames.includes(key)||key==='tags'||key.startsWith('block.')||key.startsWith('block-image-'))return;set(key,value);});
    if(name==='blog'){
      if(fd.has('faqDraft')){data.faq=String(fd.get('faqDraft')||'').split(/\r?\n/).map(line=>{const i=line.indexOf('|');return i<0?null:{question:line.slice(0,i).trim(),answer:line.slice(i+1).trim()};}).filter(x=>x&&x.question&&x.answer).slice(0,12);delete data.faqDraft;}
      data.tags=fd.getAll('tags').slice(0,8);data.date=fromInputDateTime(fd.get('date'));data.unpublishAt=fromInputDateTime(fd.get('unpublishAt'));
      data.contentMode=fd.get('contentMode')||blogContentMode(data);
      data.editorialSections=clone(state.edit.data.editorialSections||[]);
      data.categoryMode=fd.get('categoryMode')||data.categoryMode||'auto';
      if(data.categoryMode!=='manual')data.category=inferBlogCategory(data).category||data.category||'İç Hastalıkları';
    }
    if(name==='announcements'){data.title=stripOuterQuotes(data.title);data.message=stripOuterQuotes(data.message);data.publishAt=fromInputDateTime(fd.get('publishAt'));data.unpublishAt=fromInputDateTime(fd.get('unpublishAt'));data.priority=Number(fd.get('priority')||10);}
    if(name==='reviews')data.rating=Math.max(1,Math.min(5,Number(fd.get('rating')||5)));
    if(name==='instagram'){data.date=fromInputDateTime(fd.get('date'));data.unpublishAt=fromInputDateTime(fd.get('unpublishAt'));}
    data.archived=!!data.archived;data.trashed=!!data.trashed;return data;
  }
  function addEditorialBlock(type) {
    const current=collectCurrentForm();
    const defaults={text:{type:'text',heading:'',body:''},image:{type:'image',image:'',alt:'',caption:'',size:'wide',fit:'contain'},split:{type:'split',heading:'',body:'',image:'',alt:'',caption:'',imageSide:'right',fit:'cover'},gallery:{type:'gallery',layout:'auto',fit:'cover',images:[]},cards:{type:'cards',titleFont:'default',bodyFont:'default',items:[]},callout:{type:'callout',tone:'info',heading:'',body:''},steps:{type:'steps',heading:'',items:[]}};
    if(!defaults[type])return;
    current.editorialSections=[...(current.editorialSections||[]),clone(defaults[type])]; state.edit.data=current; rerenderEditorPreserving('bottom');
  }
  function removeEditorialBlock(index) { const current=collectCurrentForm();current.editorialSections=(current.editorialSections||[]).filter((_,i)=>i!==index);state.edit.data=current;rerenderEditorPreserving(); }
  function moveEditorialBlock(index,delta){const current=collectCurrentForm(),blocks=[...(current.editorialSections||[])],target=index+delta;if(target<0||target>=blocks.length)return;[blocks[index],blocks[target]]=[blocks[target],blocks[index]];current.editorialSections=blocks;state.edit.data=current;rerenderEditorPreserving(`block-${target}`);}
  function duplicateEditorialBlock(index){const current=collectCurrentForm(),blocks=[...(current.editorialSections||[])];if(!blocks[index])return;blocks.splice(index+1,0,clone(blocks[index]));current.editorialSections=blocks;state.edit.data=current;rerenderEditorPreserving(`block-${index+1}`);}
  function rerenderEditorPreserving(focus='top'){main.innerHTML=editorShell(state.edit.name,state.edit.data,state.edit.item);bindEditor(state.edit.name);requestAnimationFrame(()=>{if(focus==='bottom')$('#editorialBlocks')?.lastElementChild?.scrollIntoView({behavior:'smooth',block:'center'});else if(String(focus).startsWith('block-'))$$('.editorial-block')[Number(focus.split('-')[1])]?.scrollIntoView({behavior:'smooth',block:'center'});else window.scrollTo({top:0,behavior:'smooth'});});}

  function validateEditor(name,data,action) {
    const isDraft=action==='draft';
    if(name!=='announcements'&&!String(data.title||'').trim())return'Başlık alanını doldurun.';
    if(name==='announcements'&&!isDraft&&!String(data.message||'').trim())return'Duyuru metnini yazın.';
    if(name==='blog'&&!isDraft&&!String(data.summary||'').trim())return'Kısa açıklamayı yazın.';
    if(name==='blog'&&['publish','schedule'].includes(action)){
      const names=[data.title,data.advanced?.seoTitle,data.advanced?.seoDescription];
      if(names.some(x=>/meram\s+veteriner\s+klini[ğg][iı]/iu.test(String(x||''))))return'Başlıkta veya Google açıklamasında başka klinikle karışabilecek isim kullanmayın. Elçi Veteriner Kliniği — Meram / Konya biçimini kullanın.';
      const media=[];
      if(data.cover)media.push({image:data.cover,alt:data.coverAlt});
      for(const block of data.editorialSections||[]){
        if(['image','split'].includes(block.type)&&block.image)media.push(block);
        if(block.type==='gallery')media.push(...(block.images||[]).filter(x=>x?.image));
        if(block.type==='cards')media.push(...(block.items||[]).filter(x=>x?.image));
      }
      if(media.some(x=>!String(x.alt||'').trim()))return'Yayımlamadan önce her bilgi taşıyan görsel için gerçek içeriğini anlatan alternatif metin girin.';
    }
    if(name==='blog'&&!isDraft){
      const mode=blogContentMode(data);
      if(!mode)return'Önce “Sadece metin” veya “Görselli ve bölümlü yazı” yapısını seçin.';
      if(mode==='standard'&&!String(data.content||'').trim())return'Sadece metin biçiminde yazının metnini ekleyin.';
      if(mode==='visual'){
        const meaningful=(data.editorialSections||[]).some(block=>{
          if(block.type==='text')return String(block.body||'').trim();
          if(block.type==='image')return !!block.image;
          if(block.type==='split')return !!block.image||String(block.body||'').trim();
          if(block.type==='gallery')return Array.isArray(block.images)&&block.images.filter(item=>item?.image).length>=2;
          if(block.type==='cards')return Array.isArray(block.items)&&block.items.some(item=>String(item?.title||item?.body||item?.image||'').trim());
          if(block.type==='callout')return String(block.body||'').trim();
          if(block.type==='steps')return Array.isArray(block.items)&&block.items.some(item=>String(typeof item==='string'?item:item?.item||'').trim());
          return false;
        });
        if(!meaningful)return'Görselli yazıda en az bir dolu bölüm ekleyin. Galeri kullanıyorsanız en az iki görsel yükleyin.';
      }
    }
    if(name==='faq'&&!isDraft&&!String(data.answer||'').trim())return'Yanıtı yazın.';
    if(name==='reviews'&&!isDraft&&(!data.author||!data.text))return'Yorum sahibi ve yorum metni gereklidir.';
    if(name==='instagram'&&!isDraft&&!data.image)return'Instagram galerisi için görsel yükleyin.';
    const config=COLLECTIONS[name],date=config.dateField?dateValue(data[config.dateField]):null,end=dateValue(data.unpublishAt);
    if(action==='schedule'&&(!date||date<=new Date()))return'İleri tarihli yayın için gelecekte bir gün ve saat seçin.';
    if(end&&date&&end<=date)return'Otomatik yayından kalkma zamanı, yayınlama zamanından sonra olmalıdır.';
    return'';
  }

  function newPath(name,data) {
    const config=COLLECTIONS[name],date=dateValue(data[config.dateField])||new Date(),prefix=['blog','announcements','instagram'].includes(name)?`${date.toISOString().slice(0,10)}-`:'';
    const base=slugify(data.advanced?.slug||data.title||data.message||data.author||`taslak-${Date.now()}`);return`${config.folder}/${prefix}${base}.json`;
  }
  async function saveEditor(action) {
    if(state.saving)return;
    const data=collectCurrentForm(),name=state.edit.name,item=state.edit.item,config=COLLECTIONS[name];
    if(action==='publish'){
      data.published=true;data.archived=false;data.trashed=false;if(config.dateField)data[config.dateField]=nowIso();
      const end=dateValue(data.unpublishAt);if(end&&end<=new Date())data.unpublishAt='';
    }
    if(action==='schedule'){data.published=true;data.archived=false;data.trashed=false;}
    if(action==='draft'||action==='unpublish'){data.published=false;data.archived=false;data.trashed=false;}
    if(action==='archive'){data.published=false;data.archived=true;data.trashed=false;}
    if(action==='trash'){if(!await confirmAction({title:'Çöpe taşı',message:'Bu içerik çöp kutusuna taşınsın mı?',action:'trash-confirm',contentId:item?item._slug:'new'}))return;data.published=false;data.archived=false;data.trashed=true;data.trashedAt=nowIso();}
    const validation=validateEditor(name,data,action);if(validation){toast('Eksik veya hatalı bilgi',validation,'warning');return;}
    const message=`Panel: ${collectionTitle(name,data)} — ${actionLabel(action)}`;
    try{
      state.saving=true;$$('[data-save]').forEach(button=>button.disabled=true);
      if(RUNTIME_COLLECTIONS.has(name)){
        await runtimeSaveEditor(name,data,item,action);
        clearCollection(name);
        const scheduleNote=action==='schedule'&&config.dateField?` Planlandı: ${formatDate(data[config.dateField],true)} (Türkiye saati)`:'';
        state.dirty=false;
        toast('İçerik kaydedildi',`${actionLabel(action)}.${scheduleNote?` ${scheduleNote}.`:''} Runtime CMS anında güncellendi; Netlify deploy gerekmez.`);
        location.hash=`#collection/${name}`;
        return;
      }
      let path=item?item._path:newPath(name,data);
      if(!item){const existing=await listCollection(name);if(existing.some(row=>row._path===path))path=path.replace(/\.json$/i,`-${Date.now()}.json`);}
      await writeJson(path,data,message,item?item._sha:null,item!=null);clearCollection(name);
      const scheduleNote=action==='schedule'&&config.dateField?` Planlandı: ${formatDate(data[config.dateField],true)} (Türkiye saati)`:'';
      state.dirty=false;toast('İçerik kaydedildi',`${actionLabel(action)}.${scheduleNote?` ${scheduleNote}.`:''} Netlify yayını tamamlandığında sitede görünür.`);location.hash=`#collection/${name}`;
    }catch(error){if(/sha|conflict|does not match/i.test(error.message))toast('Başka bir değişiklik bulundu','Listeyi yenileyip tekrar deneyin.','error');else toast('Kaydedilemedi',error.message,'error');}
    finally{state.saving=false;$$('[data-save]').forEach(button=>button.disabled=false);}
  }

  function actionLabel(action){return{publish:'Yayın için kaydedildi',schedule:'İleri tarihe planlandı',draft:'Taslak kaydedildi',unpublish:'Yayından kaldırıldı',archive:'Arşivlendi',trash:'Çöp kutusuna taşındı'}[action]||'Güncellendi';}
  function editorialPreviewHtml(data){
    const sections=(data.editorialSections||[]).map(block=>{
      if(block.type==='text'&&(block.heading||block.body))return `<section class="admin-preview-text">${block.heading?`<h2>${esc(block.heading)}</h2>`:''}${simpleRichPreview(block.body||'')}</section>`;
      if(block.type==='image'&&block.image)return `<figure class="admin-preview-image ${block.size==='compact'?'compact':''} ${block.fit==='cover'?'cover':'contain'}"><img src="${attr(block.image)}" alt="${attr(block.alt||'')}">${block.caption?`<figcaption>${esc(block.caption)}</figcaption>`:''}</figure>`;
      if(block.type==='split'&&(block.image||block.body||block.heading)){
        if(!block.image)return `<section class="admin-preview-text">${block.heading?`<h2>${esc(block.heading)}</h2>`:''}${simpleRichPreview(block.body||'')}</section>`;
        if(!String(block.body||'').trim()&&!block.heading)return `<figure class="admin-preview-image compact ${block.fit==='contain'?'contain':'cover'}"><img src="${attr(block.image)}" alt="${attr(block.alt||'')}"></figure>`;
        return `<section class="admin-preview-flow ${block.imageSide==='left'?'image-left':'image-right'}"><figure class="admin-preview-flow-figure"><img class="${block.fit==='contain'?'contain':'cover'}" src="${attr(block.image)}" alt="${attr(block.alt||'')}">${block.caption?`<figcaption>${esc(block.caption)}</figcaption>`:''}</figure><div class="admin-preview-flow-copy">${block.heading?`<h2>${esc(block.heading)}</h2>`:''}${simpleRichPreview(block.body||'')}</div></section>`;
      }
      if(block.type==='gallery'){
        const images=(block.images||[]).filter(item=>item?.image);if(images.length<2)return'';
        return `<section class="admin-preview-gallery count-${Math.min(images.length,4)} ${block.layout||'auto'}">${images.map(item=>`<figure><img class="${block.fit==='contain'?'contain':'cover'}" src="${attr(item.image)}" alt="${attr(item.alt||'')}">${item.caption?`<figcaption>${esc(item.caption)}</figcaption>`:''}</figure>`).join('')}</section>`;
      }
      if(block.type==='cards'&&Array.isArray(block.items)){
        const iconMap={shield:'fa-shield-halved',syringe:'fa-syringe',leaf:'fa-leaf',home:'fa-house',heart:'fa-heart-pulse',paw:'fa-paw',bowl:'fa-bowl-food',star:'fa-star'};
        const items=block.items.filter(item=>item?.title||item?.body||item?.image).slice(0,3);if(!items.length)return'';
        const resolved=resolvePreviewDesign(data),titleKey=block.titleFont&&block.titleFont!=='default'?safeBlogFont(block.titleFont):resolved.cardTitleFont,bodyKey=block.bodyFont&&block.bodyFont!=='default'?safeBlogFont(block.bodyFont):resolved.cardBodyFont;
        return `<section class="admin-preview-card-list" style="--preview-card-title-font:${attr(BLOG_FONT_STACKS[titleKey])};--preview-card-body-font:${attr(BLOG_FONT_STACKS[bodyKey])}">${items.map(item=>`<article class="admin-preview-info-card card-size-${attr(item.size||'medium')} card-position-${attr(item.position||'auto')} card-text-${attr(item.textSize||'normal')} ${item.image?'has-media':''}"><div class="admin-preview-info-copy"><span><i class="fa-solid ${iconMap[item.icon]||iconMap.paw}"></i></span><div>${item.title?`<h3>${esc(item.title)}</h3>`:''}${item.body?simpleRichPreview(item.body):''}</div></div>${item.image?`<figure><img src="${attr(item.image)}" alt="${attr(item.alt||item.title||'')}"></figure>`:''}</article>`).join('')}</section>`;
      }
      if(block.type==='callout'&&block.body)return `<aside class="admin-preview-callout ${attr(block.tone||'info')}">${block.heading?`<h3>${esc(block.heading)}</h3>`:''}${simpleRichPreview(block.body)}</aside>`;
      if(block.type==='steps'&&Array.isArray(block.items)&&block.items.length)return `<section class="admin-preview-steps">${block.heading?`<h2>${esc(block.heading)}</h2>`:''}<ol>${block.items.map(item=>`<li>${esc(typeof item==='string'?item:item?.item||'')}</li>`).join('')}</ol></section>`;
      return'';
    }).filter(Boolean).join('');
    return sections||'<p>Henüz dolu bir bölüm yok.</p>';
  }
  function previewEditor(){
    const data=collectCurrentForm(),name=state.edit.name;let body='';
    if(name==='blog'){
      if(data.categoryMode!=='manual')data.category=inferBlogCategory(data).category||data.category;
      body=buildBlogPreviewHtml(data);
    }else body=`<h2>${esc(collectionTitle(name,data))}</h2><p style="line-height:1.7">${esc(collectionDescription(name,data))}</p>`;
    openModal({title:'Ön izleme',kicker:'YAYIN ÖNCESİ',body,footer:'<button class="button primary" id="previewClose">Kapat</button>'});$('#previewClose').addEventListener('click',closeModal);
  }
  function simpleRichPreview(value){return esc(value).replace(/^### (.+)$/gm,'<h3>$1</h3>').replace(/^## (.+)$/gm,'<h2>$1</h2>').replace(/^> (.+)$/gm,'<blockquote>$1</blockquote>').replace(/^[-*] (.+)$/gm,'<li>$1</li>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').split(/\n{2,}/).map(x=>/^<(h|li|block)/.test(x)?x:`<p>${x.replace(/\n/g,'<br>')}</p>`).join('');}
  async function showHistory(){const item=state.edit.item;if(!item)return;openModal({title:'Önceki sürümler',kicker:'GERİ ALMA',body:'<div class="page-loading" style="min-height:200px"><i class="fa-solid fa-circle-notch fa-spin"></i><span>Yedekler hazırlanıyor…</span></div>'});const backups=await backupList(item._path);$('#modalBody').innerHTML=backups.length?`<div class="content-list">${backups.map(b=>`<article class="content-card"><div><h3>${esc(formatDate(b.createdAt,true))}</h3><p>${esc(b.action||'Panel değişikliği')} · ${esc(b.by||'yetkili')}</p></div><button class="button" data-restore-backup="${attr(b.id)}">Bu sürüme dön</button></article>`).join('')}</div>`:emptyState('fa-clock-rotate-left','Henüz yedek yok','Bu içerik bir sonraki değişiklikten itibaren otomatik yedeklenecek.');$$('[data-restore-backup]').forEach(btn=>btn.addEventListener('click',()=>restoreBackup(btn.dataset.restoreBackup)));}
  async function restoreBackup(id){if(!await confirmAction({title:'Eski sürümü geri yükle',message:'Seçilen eski sürüm mevcut içeriğin yerine kaydedilsin mi?',action:'restore-confirm',contentId:id}))return;try{const backup=await backupRead(id);const item=state.edit.item;await writeJson(item._path,backup.data,`Panel: eski sürüm geri yüklendi — ${collectionTitle(state.edit.name,backup.data)}`,item._sha,true);clearCollection(state.edit.name);closeModal();toast('Eski sürüm geri yüklendi');location.hash=`#collection/${state.edit.name}`;}catch(error){toast('Geri yüklenemedi',error.message,'error');}}


  async function renderHomeOverview(){
    const [blog,announcements,services,homeFaq,homeReviews]=await Promise.all([
      listCollection('blog'),listCollection('announcements'),readJson('assets/data/services.json',{items:[]}),readJson('settings/home-faq.json',{items:[]}),readJson('settings/home-reviews.json',{items:[],totalCount:242})
    ]);
    const featuredBlog=blog.filter(x=>x.featured&&contentStatus(x,COLLECTIONS.blog).key==='published').length;
    const featuredServices=(services.data.items||[]).filter(x=>x.featured&&x.published!==false).length;
    const activeAnnouncements=announcements.filter(x=>x.showOnHome!==false&&['published','scheduled'].includes(contentStatus(x,COLLECTIONS.announcements).key)).length;
    main.innerHTML=`<header class="page-head"><div><span class="kicker">ANA SAYFA KONTROLÜ</span><h1>Ana sayfa vitrini</h1><p>Ana sayfanın tasarımına dokunmadan, ziyaretçiye gösterilecek duyuru, blog, hizmet, soru ve yorum seçimlerini yönetin.</p></div><div class="page-actions"><a class="button primary" href="/" target="_blank"><i class="fa-solid fa-arrow-up-right-from-square"></i> Ana sayfayı aç</a></div></header>
    <section class="dashboard-grid"><div class="panel"><div class="panel-head"><div><h2>Vitrin içerikleri</h2><p>Her alan kendi güvenli sınırında gösterilir; içerik ekledikçe sayfa yığılmaz.</p></div></div><div class="quick-list">
      ${quickItem('fa-bullhorn','Duyuru alanı',`${activeAnnouncements} aktif veya planlı duyuru`,'#collection/announcements')}
      ${quickItem('fa-file-lines','Öne çıkan bloglar',`${featuredBlog} yazı seçili · ana sayfada en fazla 3`,'#collection/blog')}
      ${quickItem('fa-stethoscope','Öne çıkan hizmetler',`${featuredServices} hizmet seçili`,'#services')}
      ${quickItem('fa-circle-question','Ana sayfa SSS',`${(homeFaq.data.items||[]).length} / 6 soru seçili`,'#home/faq')}
      ${quickItem('fa-star','Google yorumları',`${(homeReviews.data.items||[]).length} yorum seçili · toplam ${homeReviews.data.totalCount||0}`,'#home/reviews')}
    </div></div><div class="panel padded"><h2>Korunan tasarım düzeni</h2><div class="security-list" style="margin-top:14px">
      ${securityRow('fa-layer-group','İçerik sınırları','Aktif','Blog, yorum, SSS ve duyuru sayıları kontrollü gösterilir')}
      ${securityRow('fa-palette','Görsel tasarım','Donduruldu','Header, hero, animasyonlar ve sayfa hizaları panelden değişmez')}
      ${securityRow('fa-link','Tek kaynak','Aktif','Hizmetler ve SSS ilgili sayfalarda aynı kayıttan güncellenir')}
      ${securityRow('fa-shield-halved','Güvenli yayın','Aktif','Panel yalnızca onaylı içerik dosyalarını değiştirir')}
    </div></div></section>`;
  }

  async function renderHomeFaq(){
    const [faqs,settings]=await Promise.all([listCollection('faq'),readJson('settings/home-faq.json',{title:'Ana Sayfa SSS',items:[]})]);
    const selected=(settings.data.items||[]).map(x=>typeof x==='string'?x:x.faq).filter(Boolean).slice(0,6);
    main.innerHTML=`<header class="page-head"><div><span class="kicker">ANA SAYFA SEÇİMİ</span><h1>Ana sayfa SSS</h1><p>Ana sayfada gösterilecek en fazla altı soruyu seçin ve sıralayın. SSS sayfasındaki tüm sorular bu işlemden etkilenmez.</p></div><div class="page-actions"><button class="button primary large" id="saveHomeFaq"><i class="fa-regular fa-floppy-disk"></i> Seçimi kaydet</button></div></header>
      <section class="dashboard-grid"><div class="panel"><div class="panel-head"><div><h2>Ana sayfada görünenler</h2><p>Ok düğmeleriyle sıralayın.</p></div><span class="tag" id="faqSelectedCount">${selected.length}/6</span></div><div class="sortable-list" id="selectedFaqList" style="padding:13px">${selected.map(slug=>relationRow('faq',slug,faqs.find(x=>x._slug===slug)?.title||slug)).join('')}</div></div><div class="panel"><div class="panel-head"><div><h2>Soru ekle</h2><p>Yayındaki sorulardan seçim yapın.</p></div></div><div style="padding:13px"><div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="faqRelationSearch" placeholder="Sorularda ara…"></div><div class="content-list" id="availableFaqList" style="margin-top:10px"></div></div></div></section>`;
    const renderAvailable=()=>{const chosen=getRelationOrder('#selectedFaqList');const q=normalize($('#faqRelationSearch').value);const rows=faqs.filter(x=>x.published!==false&&!chosen.includes(x._slug)&&(!q||normalize([x.title,x.category]).includes(q)));$('#availableFaqList').innerHTML=rows.map(x=>`<article class="content-card"><div><h3>${esc(x.title)}</h3><p>${esc(x.category||'')}</p></div><button class="button" data-add-relation="${attr(x._slug)}">Ekle</button></article>`).join('')||emptyState('fa-check','Seçilecek soru kalmadı','Başka bir arama deneyin.');$$('[data-add-relation]').forEach(btn=>btn.addEventListener('click',()=>{if(getRelationOrder('#selectedFaqList').length>=6){toast('En fazla 6 soru','Önce bir soruyu kaldırın.','warning');return;}$('#selectedFaqList').insertAdjacentHTML('beforeend',relationRow('faq',btn.dataset.addRelation,faqs.find(x=>x._slug===btn.dataset.addRelation)?.title||''));bindRelationButtons('#selectedFaqList',renderAvailable);updateRelationCount('#selectedFaqList','#faqSelectedCount',6);renderAvailable();}));};
    bindRelationButtons('#selectedFaqList',renderAvailable);$('#faqRelationSearch').addEventListener('input',renderAvailable);renderAvailable();$('#saveHomeFaq').addEventListener('click',async()=>{try{const data={title:'Ana Sayfa SSS',items:getRelationOrder('#selectedFaqList').map(faq=>({faq}))};await writeJson('settings/home-faq.json',data,'Panel: ana sayfa SSS seçimi güncellendi',settings.sha);state.cache.delete(`file:${state.branch}:settings/home-faq.json`);toast('Ana sayfa SSS güncellendi');}catch(error){toast('Kaydedilemedi',error.message,'error');}});
  }
  function relationRow(type,slug,title){return`<div class="sortable-item" data-relation-slug="${attr(slug)}"><span class="drag-handle"><i class="fa-solid fa-grip-vertical"></i></span><div><strong>${esc(title)}</strong><small>${type==='faq'?'Sık sorulan soru':'Google yorumu'}</small></div><div class="button-row"><button class="icon-button" data-move="up" title="Yukarı"><i class="fa-solid fa-arrow-up"></i></button><button class="icon-button" data-move="down" title="Aşağı"><i class="fa-solid fa-arrow-down"></i></button><button class="icon-button" data-remove-relation title="Kaldır"><i class="fa-solid fa-xmark"></i></button></div></div>`;}
  function getRelationOrder(selector){return $$('[data-relation-slug]',$(selector)).map(x=>x.dataset.relationSlug);}
  function updateRelationCount(list,count,max){$(count).textContent=`${getRelationOrder(list).length}/${max}`;}
  function bindRelationButtons(selector,onChange){const root=$(selector);$$('[data-move]',root).forEach(btn=>{if(btn.dataset.bound)return;btn.dataset.bound='1';btn.addEventListener('click',()=>{const row=btn.closest('[data-relation-slug]');if(btn.dataset.move==='up'&&row.previousElementSibling)root.insertBefore(row,row.previousElementSibling);if(btn.dataset.move==='down'&&row.nextElementSibling)root.insertBefore(row.nextElementSibling,row);onChange?.();});});$$('[data-remove-relation]',root).forEach(btn=>{if(btn.dataset.bound)return;btn.dataset.bound='1';btn.addEventListener('click',()=>{btn.closest('[data-relation-slug]').remove();onChange?.();});});}

  async function renderHomeReviews(){
    const [reviews,settings]=await Promise.all([listCollection('reviews'),readJson('settings/home-reviews.json',{title:'Ana Sayfa Google Yorumları',totalCount:242,items:[]})]);
    const selected=(settings.data.items||[]).map(x=>typeof x==='string'?x:x.review).filter(Boolean).slice(0,12);
    main.innerHTML=`<header class="page-head"><div><span class="kicker">ORTAK YORUM SUNUMU</span><h1>Sitedeki Google yorumları</h1><p>Ana sayfa ve Hakkımızda sayfası aynı seçilmiş yorum listesini kullanır. Yorumu yalnızca bir kez eklemeniz yeterlidir.</p></div><div class="page-actions"><button class="button primary large" id="saveHomeReviews"><i class="fa-regular fa-floppy-disk"></i> Seçimi kaydet</button></div></header>
      <section class="form-card" style="margin-bottom:14px"><div class="form-grid">${inputField('totalCount','Google’daki toplam değerlendirme sayısı',settings.data.totalCount||194,'number','Hero kartındaki toplam sayı.',false,'min="0"')}</div></section>
      <section class="dashboard-grid"><div class="panel"><div class="panel-head"><div><h2>Sitede görünen yorumlar</h2><p>Ana sayfa ve Hakkımızda ortak sıralama</p></div><span class="tag" id="reviewSelectedCount">${selected.length}/12</span></div><div class="sortable-list" id="selectedReviewList" style="padding:13px">${selected.map(slug=>relationRow('review',slug,reviews.find(x=>x._slug===slug)?.author||slug)).join('')}</div></div><div class="panel"><div class="panel-head"><div><h2>Yorum ekle</h2><p>Ortak yorum havuzundan seçim yapın.</p></div></div><div style="padding:13px"><div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="reviewRelationSearch" placeholder="İsim veya yorumda ara…"></div><div class="content-list" id="availableReviewList" style="margin-top:10px"></div></div></div></section>`;
    const renderAvailable=()=>{const chosen=getRelationOrder('#selectedReviewList'),q=normalize($('#reviewRelationSearch').value);const rows=reviews.filter(x=>x.published!==false&&!chosen.includes(x._slug)&&(!q||normalize([x.author,x.text]).includes(q)));$('#availableReviewList').innerHTML=rows.map(x=>`<article class="content-card"><div><h3>${esc(x.author)}</h3><p>${esc(truncate(x.text,100))}</p></div><button class="button" data-add-review="${attr(x._slug)}">Ekle</button></article>`).join('')||emptyState('fa-check','Seçilecek yorum kalmadı','Başka bir arama deneyin.');$$('[data-add-review]').forEach(btn=>btn.addEventListener('click',()=>{if(getRelationOrder('#selectedReviewList').length>=12){toast('En fazla 12 yorum','Önce bir yorumu kaldırın.','warning');return;}$('#selectedReviewList').insertAdjacentHTML('beforeend',relationRow('review',btn.dataset.addReview,reviews.find(x=>x._slug===btn.dataset.addReview)?.author||''));bindRelationButtons('#selectedReviewList',renderAvailable);updateRelationCount('#selectedReviewList','#reviewSelectedCount',12);renderAvailable();}));};
    bindRelationButtons('#selectedReviewList',renderAvailable);$('#reviewRelationSearch').addEventListener('input',renderAvailable);renderAvailable();$('#saveHomeReviews').addEventListener('click',async()=>{try{const data={title:'Ana Sayfa Google Yorumları',totalCount:Number($('#f-totalCount').value||0),items:getRelationOrder('#selectedReviewList').map(review=>({review}))};await writeJson('settings/home-reviews.json',data,'Panel: sitedeki Google yorumları güncellendi',settings.sha);state.cache.delete(`file:${state.branch}:settings/home-reviews.json`);toast('Sitedeki yorumlar güncellendi');}catch(error){toast('Kaydedilemedi',error.message,'error');}});
  }

  async function renderServices(){const file=await readJson('assets/data/services.json',{title:'Hizmetlerimiz',items:[]});state.edit={type:'services',file,data:clone(file.data)};main.innerHTML=`<header class="page-head"><div><span class="kicker">TEK KAYNAK</span><h1>Hizmetler</h1><p>Ana sayfa ve Hizmetler sayfası aynı kayıtları kullanır. Sıra, kısa açıklama ve görünürlüğü buradan yönetin.</p></div><div class="page-actions"><button class="button" id="addService"><i class="fa-solid fa-plus"></i> Hizmet ekle</button><button class="button primary large" id="saveServices"><i class="fa-regular fa-floppy-disk"></i> Hizmetleri kaydet</button></div></header><section class="form-card"><div class="form-grid">${inputField('servicesTitle','Bölüm başlığı',file.data.title||'Hizmetlerimiz','text','',true)}</div></section><div id="serviceItems" style="margin-top:14px">${(file.data.items||[]).map((item,index)=>serviceEditorCard(item,index)).join('')}</div>`;bindServices();}
  function serviceEditorCard(item,index){return`<article class="service-card" data-service-index="${index}"><div class="item-card-head"><strong>${esc(item.title||`Hizmet ${index+1}`)}</strong><div class="button-row"><button class="icon-button" data-service-move="up"><i class="fa-solid fa-arrow-up"></i></button><button class="icon-button" data-service-move="down"><i class="fa-solid fa-arrow-down"></i></button><button class="icon-button" data-service-remove><i class="fa-solid fa-trash"></i></button></div></div><div class="form-grid">${switchField(`service.${index}.published`,'Yayında',item.published!==false)}${switchField(`service.${index}.featured`,'Ana sayfada öne çıkar',!!item.featured)}${inputField(`service.${index}.title`,'Hizmet adı',item.title||'','text','',true)}${textField(`service.${index}.summary`,'Kısa açıklama',item.summary||'','Ana sayfa kartında kullanılır.',true,3)}${textField(`service.${index}.detail`,'Detaylı açıklama',item.detail||'','Hizmetler sayfasında kullanılır.',true,4)}${inputField(`service.${index}.id`,'Kimlik',item.id||slugify(item.title||''),'text','Bağlantılar için kısa ve benzersiz ad.')}${inputField(`service.${index}.icon`,'İkon sınıfı',item.icon||'')}${inputField(`service.${index}.href`,'Bağlantı',item.href||'')}</div></article>`;}
  function collectServices(){return $$('.service-card').map(card=>{const i=card.dataset.serviceIndex,get=n=>card.querySelector(`[name="service.${i}.${n}"]`);return{published:!!get('published')?.checked,featured:!!get('featured')?.checked,order:$$('.service-card').indexOf(card)+1,title:get('title')?.value.trim()||'',summary:get('summary')?.value.trim()||'',detail:get('detail')?.value.trim()||'',id:get('id')?.value.trim()||slugify(get('title')?.value),icon:get('icon')?.value.trim()||'',href:get('href')?.value.trim()||''};});}
  function bindServices(){const rerender=items=>{state.edit.data.items=items;$('#serviceItems').innerHTML=items.map(serviceEditorCard).join('');bindServices();};$$('[data-service-move]').forEach(btn=>btn.addEventListener('click',()=>{const items=collectServices(),i=Number(btn.closest('.service-card').dataset.serviceIndex),j=btn.dataset.serviceMove==='up'?i-1:i+1;if(j<0||j>=items.length)return;[items[i],items[j]]=[items[j],items[i]];rerender(items);}));$$('[data-service-remove]').forEach(btn=>btn.addEventListener('click',async()=>{const i=Number(btn.closest('.service-card').dataset.serviceIndex);if(await confirmAction({title:'Hizmeti kaldır',message:'Bu hizmet kaydı düzenleme listesinden kaldırılsın mı?',action:'service-remove-confirm',contentId:String(i)}))rerender(collectServices().filter((_,index)=>index!==i));}));const add=$('#addService');if(add&&!add.dataset.bound){add.dataset.bound='1';add.addEventListener('click',()=>rerender([...collectServices(),{published:true,featured:false,title:'Yeni hizmet',summary:'',detail:'',id:`hizmet-${Date.now()}`,icon:'fa-solid fa-stethoscope',href:'/hizmetler.html'}]));}const save=$('#saveServices');if(save&&!save.dataset.bound){save.dataset.bound='1';save.addEventListener('click',async()=>{try{const data={title:$('#f-servicesTitle').value.trim()||'Hizmetlerimiz',items:collectServices()};await writeJson('assets/data/services.json',data,'Panel: hizmetler güncellendi',state.edit.file.sha);state.cache.delete(`file:${state.branch}:assets/data/services.json`);toast('Hizmetler kaydedildi');await renderServices();}catch(error){toast('Kaydedilemedi',error.message,'error');}});}}

  async function renderStories(){const file=await readJson('assets/data/successStories.json',{stories:[]});state.edit={type:'stories',file,data:clone(file.data)};main.innerHTML=`<header class="page-head"><div><span class="kicker">HASTA HİKÂYELERİ</span><h1>Başarı hikâyeleri</h1><p>Görsel, kısa özet ve detaylı hikâyeyi ekleyin. Hasta sahibinin açık onayı olmayan fotoğraf veya kişisel bilgi kullanmayın.</p></div><div class="page-actions"><button class="button" id="addStory"><i class="fa-solid fa-plus"></i> Hikâye ekle</button><button class="button primary large" id="saveStories"><i class="fa-regular fa-floppy-disk"></i> Hikâyeleri kaydet</button></div></header><div id="storyItems">${(file.data.stories||[]).map((item,index)=>storyEditorCard(item,index)).join('')}</div>`;bindStories();}
  function storyEditorCard(item,index){return`<article class="story-card" data-story-index="${index}"><div class="item-card-head"><strong>${esc(item.title||`Hikâye ${index+1}`)}</strong><div class="button-row"><button class="icon-button" data-story-move="up"><i class="fa-solid fa-arrow-up"></i></button><button class="icon-button" data-story-move="down"><i class="fa-solid fa-arrow-down"></i></button><button class="icon-button" data-story-remove><i class="fa-solid fa-trash"></i></button></div></div><div class="form-grid">${switchField(`story.${index}.published`,'Yayında',item.published!==false)}${switchField(`story.${index}.featured`,'Öne çıkan hikâye',!!item.featured)}${inputField(`story.${index}.title`,'Başlık',item.title||'','text','',true)}${inputField(`story.${index}.petName`,'Hayvanın adı',item.petName||'')}${selectField(`story.${index}.species`,'Tür',item.species||'Kedi',['Kedi','Köpek','Diğer'])}${inputField(`story.${index}.tagline`,'Kısa vurgu',item.tagline||'','text','',true)}${textField(`story.${index}.summary`,'Kısa özet',item.summary||'','',true,3)}${textField(`story.${index}.body`,'Detaylı hikâye',item.body||'','',true,6)}${storyImageField(index,item.image||'')}${inputField(`story.${index}.id`,'Kimlik',item.id||slugify(item.title||''))}${inputField(`story.${index}.icon`,'İkon',item.icon||'fa-solid fa-paw')}</div></article>`;}
  function storyImageField(index,value){const key=`story.${index}.image`;return`<div class="field full"><label>Görsel</label><div class="image-picker"><div class="image-preview" data-image-preview="${attr(key)}">${value?`<img src="${attr(value)}" alt="">`:'<i class="fa-solid fa-paw"></i>'}</div><div><input type="hidden" name="${attr(key)}" value="${attr(value)}"><button type="button" class="button" data-pick-image="${attr(key)}" data-folder="assets/img/uploads/basari-hikayeleri"><i class="fa-solid fa-upload"></i> Görsel yükle</button></div></div></div>`;}
  function collectStories(){return $$('.story-card').map(card=>{const i=card.dataset.storyIndex,get=n=>card.querySelector(`[name="story.${i}.${n}"]`);return{published:!!get('published')?.checked,featured:!!get('featured')?.checked,title:get('title')?.value.trim()||'',petName:get('petName')?.value.trim()||'',species:get('species')?.value||'Kedi',tagline:get('tagline')?.value.trim()||'',summary:get('summary')?.value.trim()||'',body:get('body')?.value.trim()||'',image:get('image')?.value||'',id:get('id')?.value.trim()||slugify(get('title')?.value),icon:get('icon')?.value.trim()||'fa-solid fa-paw'};});}
  function bindStories(){const rerender=items=>{state.edit.data.stories=items;$('#storyItems').innerHTML=items.map(storyEditorCard).join('');bindStories();};$$('[data-pick-image]').forEach(bindImageButton);$$('[data-story-move]').forEach(btn=>btn.addEventListener('click',()=>{const items=collectStories(),i=Number(btn.closest('.story-card').dataset.storyIndex),j=btn.dataset.storyMove==='up'?i-1:i+1;if(j<0||j>=items.length)return;[items[i],items[j]]=[items[j],items[i]];rerender(items);}));$$('[data-story-remove]').forEach(btn=>btn.addEventListener('click',async()=>{const i=Number(btn.closest('.story-card').dataset.storyIndex);if(await confirmAction({title:'Hikâyeyi kaldır',message:'Bu hikâye kaydı düzenleme listesinden kaldırılsın mı?',action:'story-remove-confirm',contentId:String(i)}))rerender(collectStories().filter((_,index)=>index!==i));}));const add=$('#addStory');if(add&&!add.dataset.bound){add.dataset.bound='1';add.addEventListener('click',()=>rerender([{published:true,featured:false,title:'Yeni başarı hikâyesi',petName:'',species:'Kedi',tagline:'',summary:'',body:'',image:'',id:`hikaye-${Date.now()}`,icon:'fa-solid fa-paw'},...collectStories()]));}const save=$('#saveStories');if(save&&!save.dataset.bound){save.dataset.bound='1';save.addEventListener('click',async()=>{try{await writeJson('assets/data/successStories.json',{stories:collectStories()},'Panel: başarı hikâyeleri güncellendi',state.edit.file.sha);state.cache.delete(`file:${state.branch}:assets/data/successStories.json`);toast('Başarı hikâyeleri kaydedildi');await renderStories();}catch(error){toast('Kaydedilemedi',error.message,'error');}});}}

  async function renderCalendar(){
    const [blog,announcements,instagram]=await Promise.all([listCollection('blog'),listCollection('announcements'),listCollection('instagram')]);
    const events=[
      ...blog.filter(x=>!x.trashed&&!x.archived).map(x=>({type:'blog',date:x.date,title:x.title,href:`#edit/blog/${encodeURIComponent(x._slug)}`,status:contentStatus(x,COLLECTIONS.blog).key})),
      ...announcements.filter(x=>!x.trashed&&!x.archived).map(x=>({type:'announcement',date:x.publishAt,title:collectionTitle('announcements',x),href:`#edit/announcements/${encodeURIComponent(x._slug)}`,status:contentStatus(x,COLLECTIONS.announcements).key})),
      ...instagram.filter(x=>!x.trashed&&!x.archived).map(x=>({type:'instagram',date:x.date,title:x.title,href:`#edit/instagram/${encodeURIComponent(x._slug)}`,status:contentStatus(x,COLLECTIONS.instagram).key})),
    ].filter(x=>dateValue(x.date));
    const current=state.calendarDate,year=current.getFullYear(),month=current.getMonth();
    const existingTitles=blog.map(x=>normalize(x.title));
    const ideas=calendarIdeas(month).filter(idea=>!existingTitles.some(title=>title.includes(normalize(idea.title))||normalize(idea.title).includes(title))).slice(0,8);
    main.innerHTML=`<header class="page-head"><div><span class="kicker">PAYLAŞIM PLANI</span><h1>İçerik takvimi</h1><p>Blog, duyuru ve Instagram galerisi kayıtlarını aynı takvimde görün. Boş günler için hazır fikirlerden yararlanın.</p></div><div class="page-actions"><a class="button primary" href="#edit/blog/new"><i class="fa-solid fa-plus"></i> Blog planla</a><a class="button" href="#edit/announcements/new">Duyuru planla</a></div></header>
      <section class="calendar-shell"><div class="panel calendar-panel"><div class="calendar-head"><button class="icon-button" id="calPrev"><i class="fa-solid fa-chevron-left"></i></button><h2>${esc(current.toLocaleDateString('tr-TR',{month:'long',year:'numeric'}))}</h2><div class="button-row"><button class="button" id="calToday">Bugün</button><button class="icon-button" id="calNext"><i class="fa-solid fa-chevron-right"></i></button></div></div>${calendarGrid(year,month,events)}</div><aside class="panel calendar-sidebar"><div class="item-card-head"><div><h2>Bu ay için içerik fikirleri</h2><p>Öneriler taslak oluşturur; siz onaylamadan yayınlanmaz.</p></div><button class="icon-button" id="shuffleIdeas" title="Başka fikirler"><i class="fa-solid fa-shuffle"></i></button></div><div class="idea-list" id="ideaList"></div></aside></section>`;
    const renderIdeas=()=>{const list=ideas.length?ideas:calendarIdeas(month);const offset=state.calendarIdeaOffset%list.length;const shown=[...list.slice(offset),...list.slice(0,offset)].slice(0,4);$('#ideaList').innerHTML=shown.map((idea,index)=>`<article class="idea-item"><span class="idea-category">${esc(idea.category)}</span><strong>${esc(idea.title)}</strong><p>${esc(idea.summary)}</p><button type="button" class="button" data-use-idea="${index}"><i class="fa-solid fa-wand-magic-sparkles"></i> Taslağa dönüştür</button></article>`).join('');$$('[data-use-idea]').forEach((button,i)=>button.addEventListener('click',()=>{sessionStorage.setItem('elci-admin-blog-idea',JSON.stringify(shown[i]));location.hash='#edit/blog/new';}));};
    renderIdeas();
    $('#shuffleIdeas').addEventListener('click',()=>{state.calendarIdeaOffset=(state.calendarIdeaOffset+4)%(ideas.length||calendarIdeas(month).length);renderIdeas();});
    $('#calPrev').addEventListener('click',()=>{state.calendarDate=new Date(year,month-1,1);state.calendarIdeaOffset=0;renderCalendar();});$('#calNext').addEventListener('click',()=>{state.calendarDate=new Date(year,month+1,1);state.calendarIdeaOffset=0;renderCalendar();});$('#calToday').addEventListener('click',()=>{state.calendarDate=new Date();state.calendarIdeaOffset=0;renderCalendar();});
  }
  function calendarGrid(year,month,events){const first=new Date(year,month,1),start=new Date(year,month,1-((first.getDay()+6)%7)),today=new Date();let cells='';for(let i=0;i<42;i++){const date=new Date(start);date.setDate(start.getDate()+i);const dayEvents=events.filter(e=>{const d=dateValue(e.date);return d&&d.getFullYear()===date.getFullYear()&&d.getMonth()===date.getMonth()&&d.getDate()===date.getDate();});const isToday=date.toDateString()===today.toDateString();cells+=`<div class="calendar-day ${date.getMonth()!==month?'outside':''} ${isToday?'today':''}"><span class="calendar-date">${date.getDate()}</span><div class="calendar-events">${dayEvents.slice(0,4).map(e=>`<a class="calendar-event ${e.type}" href="${e.href}" title="${attr(e.title)}">${esc(e.title)}</a>`).join('')}${dayEvents.length>4?`<span class="calendar-event">+${dayEvents.length-4} içerik</span>`:''}</div></div>`;}return`<div class="calendar-grid">${['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(x=>`<div class="calendar-day-name">${x}</div>`).join('')}${cells}</div>`;}
  function calendarIdeas(month){
    const all={
      0:[['Yeni yıl check-up rehberi','Yıllık kontrolün hangi hastalıkları erken yakalayabileceğini anlatın.','Koruyucu Sağlık',['Check-up','Kan Tahlili','Muayene']],['Kışın su tüketimi','Kedi ve köpeklerin kışın yeterli su içmesini sağlayacak pratik öneriler.','Beslenme ve Günlük Bakım',['Su Tüketimi','Kış Bakımı']],['Soğukta pati bakımı','Tuz, buz ve soğuk zeminin pati sağlığına etkisi.','Mevsimsel Sağlık',['Kış Bakımı','Tüy Bakımı']],['Yaşlı dostlarda kış','Senior hayvanlarda eklem, kilo ve sıcaklık yönetimi.','Yavru ve Yaşlı Bakımı',['Yaşlı Hayvan Bakımı','Ağrı']]],
      1:[['Ağız kokusu ne anlatır?','Ağız kokusunun yalnızca kozmetik bir sorun olmadığını açıklayın.','Ağız ve Diş Sağlığı',['Ağız Kokusu','Diş Taşı','Diş Eti']],['Evde diş bakımına başlangıç','Diş fırçalama ve uygun ürün seçimini sade adımlarla anlatın.','Ağız ve Diş Sağlığı',['Diş Taşı','Ağız Kokusu']],['Kış yürüyüşü güvenliği','Soğuk havada süre, kıyafet ve pati kontrolü.','Mevsimsel Sağlık',['Köpek Gezdirme','Kış Bakımı']],['Kedilerde stres belirtileri','Ev değişikliği ve rutin bozulmasında dikkat edilecek işaretler.','Davranış',['Stres','Davranış']]],
      2:[['İlkbahar parazit planı','İç-dış parazit uygulamalarının neden düzenli olması gerektiği.','Koruyucu Sağlık',['İç Parazit','Dış Parazit','Kene']],['Mevsimsel tüy dökülmesi','Normal tüy dökülmesi ile deri hastalığını ayıran işaretler.','Mevsimsel Sağlık',['Tüy Bakımı','Deri Sağlığı']],['Mikroçip neden önemli?','Kimliklendirme, kayıp hayvan ve seyahat süreçlerini anlatın.','Koruyucu Sağlık',['Mikroçip','Pasaport','Seyahat']],['Bahar alerjileri','Kaşıntı ve deri belirtilerinde ne zaman muayene gerektiği.','İç Hastalıkları',['Alerji','Deri Sağlığı']]],
      3:[['Yavru kedi ilk ziyaret','İlk muayene, aşı ve parazit planını tek rehberde toplayın.','Yavru ve Yaşlı Bakımı',['Yavru Kedi','Aşı Takvimi','İç Parazit']],['Yavru köpek ilk ziyaret','Beslenme, aşılama ve sosyalizasyonun ilk adımları.','Yavru ve Yaşlı Bakımı',['Yavru Köpek','Aşı Takvimi']],['Seyahat öncesi pasaport','Mikroçip, kuduz aşısı ve belge sürecini açıklayın.','Koruyucu Sağlık',['Pasaport','Kuduz Aşısı','Seyahat']],['Kene çıkarırken hatalar','Evde müdahale risklerini ve doğru başvuru yolunu anlatın.','Acil Durumlar',['Kene','İlk Yardım']]],
      4:[['Sıcak çarpmasına hazırlık','Yaz başlamadan risk grupları ve erken önlemler.','Mevsimsel Sağlık',['Sıcak Çarpması','Yaz Bakımı','Acil Belirti']],['Kene korumasında hatalar','Ürün seçimi ve düzenli uygulamanın önemini anlatın.','Koruyucu Sağlık',['Kene','Dış Parazit']],['Yaz seyahati kontrol listesi','Araç içi güvenlik, su ve mola planı.','Beslenme ve Günlük Bakım',['Seyahat','Su Tüketimi']],['Kulak enfeksiyonunda işaretler','Baş sallama, koku ve akıntının önemini anlatın.','İç Hastalıkları',['Kulak Sağlığı','Ağrı']]],
      5:[['Evcil hayvanla güvenli yolculuk','Taşıma çantası, mola ve sıcaklık yönetimi.','Beslenme ve Günlük Bakım',['Seyahat','Kedi Taşıma']],['Yazın su tüketimi','Susuzluk belirtileri ve su tüketimini artırma yolları.','Beslenme ve Günlük Bakım',['Su Tüketimi','Yaz Bakımı']],['Sıcak zeminde pati yanığı','Asfalt sıcaklığını kontrol etme ve ilk adımlar.','Acil Durumlar',['Sıcak Çarpması','İlk Yardım']],['Tatil öncesi sağlık kontrolü','Aşı, parazit ve ilaç planının gözden geçirilmesi.','Koruyucu Sağlık',['Check-up','Seyahat']]],
      6:[['Sıcak çarpması acil rehberi','Belirtiler, ilk yardım ve kliniğe ulaşana kadar yapılacaklar.','Acil Durumlar',['Sıcak Çarpması','İlk Yardım','Acil Belirti']],['Yaz iştahsızlığı','Hangi durumda normal, hangi durumda hastalık belirtisi olabilir?','İç Hastalıkları',['İştahsızlık','Yaz Bakımı']],['Kedilerde serinleme','Ev içinde güvenli serin alanlar ve su tüketimi.','Beslenme ve Günlük Bakım',['Kedi','Su Tüketimi','Yaz Bakımı']],['Köpeklerde sıcak yürüyüş riski','Yürüyüş saatleri ve nefes darlığı belirtileri.','Mevsimsel Sağlık',['Köpek Gezdirme','Solunum','Sıcak Çarpması']]],
      7:[['Yavru ve yetişkin aşıları','Yaşa göre aşılama ve hatırlatma dozlarını sadeleştirin.','Koruyucu Sağlık',['Aşı Takvimi','Hatırlatma Dozu']],['Yazın kulak sorunları','Nem, yüzme ve kulak enfeksiyonu ilişkisi.','İç Hastalıkları',['Kulak Sağlığı','Yaz Bakımı']],['Deri ve mantar belirtileri','Tüy dökülmesi, kızarıklık ve kaşıntıda başvuru zamanı.','İç Hastalıkları',['Deri Sağlığı','Mantar','Alerji']],['Konaklama öncesi hazırlık','Aşı, mama ve rutin bilgilerinin hazırlanması.','Beslenme ve Günlük Bakım',['Konaklama','Aşı']]],
      8:[['Sonbahar check-up','Mevsim geçişinde kilo, deri ve genel sağlık kontrolü.','Koruyucu Sağlık',['Check-up','Mevsim Geçişi']],['Kış öncesi kilo kontrolü','Obezite riskini ve ideal kilo takibini anlatın.','Beslenme ve Günlük Bakım',['Kilo Kontrolü','Obezite']],['Tüy dökülmesi mi hastalık mı?','Mevsimsel değişim ile deri hastalığını ayıran belirtiler.','Mevsimsel Sağlık',['Tüy Bakımı','Deri Sağlığı']],['Yaşlı dostlarda eklem sağlığı','Hareket azalması ve ağrı belirtileri.','Yavru ve Yaşlı Bakımı',['Yaşlı Hayvan Bakımı','Fizik Tedavi','Ağrı']]],
      9:[['Sorumlu hayvan sahipliği','Koruyucu hekimlik, kimliklendirme ve düzenli takip.','Koruyucu Sağlık',['Mikroçip','Aşı','Kontrol Muayenesi']],['Evde ağız bakımına başlangıç','Kedi ve köpeklerde doğru diş bakım rutini.','Ağız ve Diş Sağlığı',['Diş Taşı','Ağız Kokusu']],['Kısırlaştırma öncesi hazırlık','Açlık, tahlil ve randevu sürecini açıklayın.','Cerrahi ve Operasyonlar',['Kısırlaştırma','Ameliyat Öncesi','Anestezi']],['Sonbaharda parazit riski','Havalar serinlerken korumanın neden bitmediği.','Koruyucu Sağlık',['Dış Parazit','Kene']]],
      10:[['Diyabet belirtileri','Su içme, idrar ve kilo değişiminde dikkat edilecekler.','İç Hastalıkları',['Diyabet','Kan Tahlili']],['Yaşlı hayvan kontrol planı','Senior dostlarda muayene ve tahlil sıklığı.','Yavru ve Yaşlı Bakımı',['Yaşlı Hayvan Bakımı','Check-up']],['Kışa girerken deri bakımı','Kuruluk, kepek ve kaşıntı yönetimi.','Mevsimsel Sağlık',['Deri Sağlığı','Kış Bakımı']],['İdrar yolu belirtileri','Sık idrar, zorlanma ve acil başvuru işaretleri.','İç Hastalıkları',['İdrar Yolu','İdrar Analizi','Acil Belirti']]],
      11:[['Yılbaşı ev güvenliği','Süsler, yiyecekler ve gürültünün oluşturduğu riskler.','Mevsimsel Sağlık',['Zehirlenme','Stres','Kış Bakımı']],['Soğuk havada yaşlı dostlar','Eklem ağrısı ve sıcak alan düzenlemesi.','Yavru ve Yaşlı Bakımı',['Yaşlı Hayvan Bakımı','Ağrı']],['Çikolata zehirlenmesi','Belirtiler ve acil başvurunun önemini anlatın.','Acil Durumlar',['Zehirlenme','Acil Belirti']],['Yeni yıl sağlık planı','Aşı, parazit ve kontrol tarihlerini planlama önerisi.','Koruyucu Sağlık',['Aşı Takvimi','Kontrol Muayenesi']]]
    };
    return (all[month]||[]).map(([title,summary,category,tags])=>({title,summary,category,tags,species:'Kedi ve Köpek',content:`## ${title}\n\n${summary}\n\n## Nelere dikkat edilmeli?\n\n- Belirtileri ve günlük değişiklikleri takip edin.\n- İnternetten ilaç uygulamak yerine veteriner hekime danışın.\n- Acil belirtilerde beklemeden kliniğe ulaşın.\n\n> Bu içerik genel bilgilendirme amaçlıdır; muayene ve tanının yerini tutmaz.`}));
  }

  const APPOINTMENT_STATUS={new:['Yeni','status-new'],callback:['Aranacak','status-callback'],contacted:['Görüşüldü','status-contacted'],confirmed:['Randevu oluşturuldu','status-confirmed'],arrived:['Kliniğe geldi','status-arrived'],completed:['Tamamlandı','status-completed'],cancelled:['İptal','status-cancelled'],archived:['Arşiv','status-archived']};
  async function appointmentApi(method='GET',body){const token=await state.user?.jwt?.();const response=await fetch('/.netlify/functions/appointments',{method,headers:{...(token?{Authorization:`Bearer ${token}`}:{ }),'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:body?JSON.stringify(body):undefined});let data={};try{data=await response.json();}catch{}if(!response.ok)throw new Error(data.error||'Randevu işlemi tamamlanamadı');return data;}
  async function renderAppointments(){await fetchAppointments();main.innerHTML=`<header class="page-head"><div><span class="kicker">GÜVENLİ KLİNİK VERİSİ</span><h1>Randevular</h1><p>Web sitesinden gelen talepleri arayın, durumunu güncelleyin ve klinik içi not ekleyin. Randevu bilgileri GitHub’a yazılmaz.</p></div><div class="page-actions"><button class="button" id="exportAppointments"><i class="fa-solid fa-file-csv"></i> CSV dışa aktar</button></div></header>
      <section class="appointment-stats">${appointmentMetric('countNew','Yeni talepler')}${appointmentMetric('countCallback','Aranacak')}${appointmentMetric('countConfirmed','Randevu oluşturuldu')}${appointmentMetric('countToday','Bugün talep edilen')}${appointmentMetric('countTotal','Toplam kayıt')}</section>
      <div class="toolbar"><div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="appointmentSearch" placeholder="İsim, telefon, hayvan veya hizmet ara…"></div><select id="appointmentStatus"><option value="">Tüm durumlar</option>${Object.entries(APPOINTMENT_STATUS).map(([v,[l]])=>`<option value="${v}">${l}</option>`).join('')}</select><input id="appointmentDate" type="date" style="height:44px;border:1px solid var(--line);border-radius:14px;padding:0 12px"><select id="appointmentService"><option value="">Tüm hizmetler</option></select></div><div class="appointment-list" id="appointmentList"></div>`;buildAppointmentServiceFilter();['appointmentSearch','appointmentStatus','appointmentDate','appointmentService'].forEach(id=>$(`#${id}`).addEventListener('input',renderAppointmentList));$('#exportAppointments').addEventListener('click',exportAppointments);renderAppointmentList();}
  function appointmentMetric(id,label){return`<article class="metric-card"><span class="metric-icon"><i class="fa-solid fa-calendar-check"></i></span><div><strong id="${id}">0</strong><span>${label}</span></div></article>`;}
  function buildAppointmentServiceFilter(){const select=$('#appointmentService');unique(state.appointments.map(x=>x.service)).sort((a,b)=>a.localeCompare(b,'tr')).forEach(v=>select.insertAdjacentHTML('beforeend',`<option value="${attr(v)}">${esc(v)}</option>`));}
  function filteredAppointments(){const q=normalize($('#appointmentSearch')?.value),status=$('#appointmentStatus')?.value,date=$('#appointmentDate')?.value,service=$('#appointmentService')?.value;return state.appointments.filter(x=>(!status||x.status===status)&&(!date||x.requestedDate===date)&&(!service||x.service===service)&&(!q||normalize([x.ownerName,x.phone,x.email,x.petName,x.species,x.breed,x.service,x.note].join(' ')).includes(q)));}
  function renderAppointmentList(){const today=new Date().toISOString().slice(0,10);$('#countNew').textContent=state.appointments.filter(x=>x.status==='new').length;$('#countCallback').textContent=state.appointments.filter(x=>x.status==='callback').length;$('#countConfirmed').textContent=state.appointments.filter(x=>x.status==='confirmed').length;$('#countToday').textContent=state.appointments.filter(x=>x.requestedDate===today).length;$('#countTotal').textContent=state.appointments.length;const rows=filteredAppointments();$('#appointmentList').innerHTML=rows.length?rows.map(appointmentCard).join(''):emptyState('fa-calendar-xmark','Randevu bulunamadı','Arama veya filtre seçiminizi değiştirin.');$$('.appointment-card').forEach(card=>{const id=card.dataset.id;card.querySelector('[data-toggle-appointment]').addEventListener('click',()=>card.classList.toggle('open'));card.querySelector('[data-appointment-status]').addEventListener('change',e=>updateAppointment(id,{status:e.target.value}));card.querySelector('[data-save-note]').addEventListener('click',()=>updateAppointment(id,{internalNote:card.querySelector('textarea').value}));card.querySelector('[data-archive-appointment]').addEventListener('click',()=>updateAppointment(id,{status:'archived'}));});}
  function appointmentCard(item){const [label,cls]=APPOINTMENT_STATUS[item.status]||APPOINTMENT_STATUS.new;return`<article class="appointment-card ${item.status==='new'?'is-new':''}" data-id="${attr(item.id)}"><div class="appointment-summary"><div><h3>${esc(item.petName||'İsimsiz')} — ${esc(item.ownerName||'Hasta sahibi')}</h3><p>${esc(item.species||'Tür belirtilmedi')} · ${esc(item.service||'Hizmet belirtilmedi')}</p></div><div><span class="appointment-label">Talep tarihi</span><span class="appointment-value">${esc(formatDate(item.requestedDate))}</span></div><div><span class="appointment-label">Saat</span><span class="appointment-value">${esc(item.requestedTime||'—')}</span></div><div><span class="status ${cls}">${esc(label)}</span><br><button type="button" class="button" data-toggle-appointment>Detayları aç</button></div></div><div class="appointment-details"><div class="details-grid"><div class="detail-box"><span class="appointment-label">Telefon</span><a class="appointment-value" href="tel:${attr(item.phone||'')}">${esc(item.phone||'—')}</a></div><div class="detail-box"><span class="appointment-label">E-posta</span><span class="appointment-value">${esc(item.email||'—')}</span></div><div class="detail-box"><span class="appointment-label">Hayvan</span><span class="appointment-value">${esc([item.species,item.age,item.breed].filter(Boolean).join(' · ')||'—')}</span></div><div class="detail-box"><span class="appointment-label">Başvuru zamanı</span><span class="appointment-value">${esc(formatDate(item.createdAt,true))}</span></div>${item.note?`<div class="detail-box wide"><span class="appointment-label">Hasta sahibi notu</span><span class="appointment-value">${esc(item.note)}</span></div>`:''}</div><div class="field note-wrap"><label>Klinik içi not</label><textarea rows="3">${esc(item.internalNote||'')}</textarea></div><div class="appointment-actions"><a class="button primary" href="tel:${attr(item.phone||'')}"><i class="fa-solid fa-phone"></i> Ara</a><select data-appointment-status>${Object.entries(APPOINTMENT_STATUS).map(([v,[l]])=>`<option value="${v}" ${item.status===v?'selected':''}>${esc(l)}</option>`).join('')}</select><button class="button" data-save-note>Notu kaydet</button><button class="button" data-archive-appointment>Arşivle</button></div></div></article>`;}
  async function updateAppointment(id,changes){try{const data=await appointmentApi('PATCH',{id,...changes});const i=state.appointments.findIndex(x=>x.id===id);if(i>=0)state.appointments[i]=data.appointment;renderAppointmentList();toast('Randevu güncellendi');}catch(error){toast('Randevu güncellenemedi',error.message,'error');}}
  function exportAppointments(){const rows=filteredAppointments();if(!rows.length){toast('Kayıt yok','Dışa aktarılacak randevu bulunamadı.','warning');return;}const cols=[['createdAt','Başvuru zamanı'],['status','Durum'],['ownerName','Hasta sahibi'],['phone','Telefon'],['email','E-posta'],['petName','Hayvan adı'],['species','Tür'],['service','Hizmet'],['requestedDate','Tarih'],['requestedTime','Saat'],['internalNote','Klinik notu']],quote=v=>`"${String(v??'').replace(/"/g,'""')}"`;const csv='\ufeff'+[cols.map(([,l])=>quote(l)).join(';'),...rows.map(r=>cols.map(([k])=>quote(r[k])).join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`elci-randevular-${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(url);}

  async function listMediaRecursive(path='assets/img/uploads',depth=0){let rows=[];try{const items=await listDirectory(path);for(const item of items){if(item.type==='file'&&/\.(png|jpe?g|webp|gif|svg)$/i.test(item.name))rows.push(item);else if(item.type==='dir'&&depth<2)rows.push(...await listMediaRecursive(item.path,depth+1));}}catch{}return rows;}
  async function renderMedia(){const key=`media:${state.branch}`;let files=state.cache.get(key);if(!files){files=await listMediaRecursive();state.cache.set(key,files);}main.innerHTML=`<header class="page-head"><div><span class="kicker">GÖRSEL ARŞİVİ</span><h1>Görseller</h1><p>Blog, Instagram ve başarı hikâyelerinde kullanılan görselleri görün. Yeni görselleri ilgili içerik düzenleme ekranından yüklemek en hızlı yöntemdir.</p></div><div class="page-actions"><button class="button primary" id="generalUpload"><i class="fa-solid fa-upload"></i> Genel görsel yükle</button></div></header><div class="toolbar"><div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="mediaSearch" placeholder="Dosya adında ara…"></div></div><div class="media-grid" id="mediaGrid"></div>`;const render=()=>{const q=normalize($('#mediaSearch').value),rows=files.filter(x=>!q||normalize(x.name).includes(q));$('#mediaGrid').innerHTML=rows.length?rows.map(file=>`<article class="media-card"><img src="/${attr(file.path)}" alt="" loading="lazy"><div><strong title="${attr(file.name)}">${esc(file.name)}</strong><small>${Math.round((file.size||0)/1024)} KB</small><div class="button-row" style="margin-top:7px"><button class="button" data-copy-media="/${attr(file.path)}">Yolu kopyala</button></div></div></article>`).join(''):emptyState('fa-image','Görsel bulunamadı','Arama metnini değiştirin.');$$('[data-copy-media]').forEach(btn=>btn.addEventListener('click',async()=>{await navigator.clipboard.writeText(btn.dataset.copyMedia);toast('Görsel yolu kopyalandı');}));};$('#mediaSearch').addEventListener('input',render);render();$('#generalUpload').addEventListener('click',()=>{state.pendingImage={field:'__general',folder:'assets/img/uploads/genel'};hiddenFileInput.value='';hiddenFileInput.click();});}

  async function renderArchive(){const names=Object.keys(COLLECTIONS),groups=await Promise.all(names.map(async name=>({name,items:await listCollection(name)})));const rows=groups.flatMap(group=>group.items.filter(x=>x.archived||x.trashed).map(item=>({name:group.name,item})));main.innerHTML=`<header class="page-head"><div><span class="kicker">GERİ ALINABİLİR İŞLEMLER</span><h1>Arşiv ve çöp kutusu</h1><p>Arşivlenen içerikler panelde korunur. Çöp kutusundaki kayıtlar geri alınabilir veya bilinçli olarak kalıcı silinebilir.</p></div></header><div class="toolbar"><div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="archiveSearch" placeholder="Arşivde ara…"></div><select id="archiveType"><option value="">Tüm bölümler</option>${names.map(n=>`<option value="${n}">${esc(COLLECTIONS[n].label)}</option>`).join('')}</select><select id="archiveStatus"><option value="">Arşiv ve çöp</option><option value="archived">Yalnızca arşiv</option><option value="trash">Yalnızca çöp kutusu</option></select></div><div class="content-list" id="archiveList"></div>`;const render=()=>{const q=normalize($('#archiveSearch').value),type=$('#archiveType').value,status=$('#archiveStatus').value;const filtered=rows.filter(r=>(!type||r.name===type)&&(!status||(status==='archived'&&r.item.archived)||(status==='trash'&&r.item.trashed))&&(!q||normalize([collectionTitle(r.name,r.item),collectionDescription(r.name,r.item)]).includes(q)));$('#archiveList').innerHTML=filtered.length?filtered.map(({name,item})=>`<article class="content-card"><div><h3>${esc(collectionTitle(name,item))}</h3><p>${esc(COLLECTIONS[name].label)} · ${item.trashed?'Çöp kutusunda':'Arşivde'}</p></div><div class="card-actions"><button class="button success" data-archive-restore="${attr(name)}|${attr(item._slug)}">Geri yükle</button><a class="button" href="#edit/${name}/${encodeURIComponent(item._slug)}">İncele</a>${item.trashed?`<button class="button danger" data-permanent-delete="${attr(name)}|${attr(item._slug)}">Kalıcı sil</button>`:''}</div></article>`).join(''):emptyState('fa-box-open','Arşiv boş','Arşivlenen veya çöp kutusuna taşınan içerik burada görünür.');$$('[data-archive-restore]').forEach(btn=>btn.addEventListener('click',()=>archiveRestore(...btn.dataset.archiveRestore.split('|'))));$$('[data-permanent-delete]').forEach(btn=>btn.addEventListener('click',()=>permanentDelete(...btn.dataset.permanentDelete.split('|'))));};['archiveSearch','archiveType','archiveStatus'].forEach(id=>$(`#${id}`).addEventListener('input',render));render();}
  async function archiveRestore(name,slug){const item=(await listCollection(name)).find(x=>x._slug===slug);if(!item)return;const data=clone(item);['_path','_sha','_slug'].forEach(k=>delete data[k]);data.archived=false;data.trashed=false;data.published=false;try{await writeJson(item._path,data,`Panel: arşivden geri alındı — ${collectionTitle(name,item)}`,item._sha);clearCollection(name);toast('İçerik geri alındı','Yayında değil durumunda listeye taşındı.');await renderArchive();}catch(error){toast('Geri alınamadı',error.message,'error');}}
  async function permanentDelete(name,slug){const item=(await listCollection(name)).find(x=>x._slug===slug);if(!item||!item.trashed)return;if(!await confirmAction({title:'Kalıcı silme',message:`“${collectionTitle(name,item)}” kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`,action:'permanent-delete-confirm',contentId:slug}))return;try{if(RUNTIME_COLLECTIONS.has(name)&&item._runtime){await runtimeRequest('/admin/permanent-delete',{method:'POST',body:JSON.stringify({type:name,slug:item._slug})});clearCollection(name);toast('İçerik kalıcı olarak silindi');await renderCollection(name);return;}await backupSave(item._path,item,item._sha,'Kalıcı silme öncesi son yedek');await deleteRaw(item._path,`Panel: kalıcı silindi — ${collectionTitle(name,item)}`,item._sha);clearCollection(name);toast('İçerik kalıcı olarak silindi');await renderArchive();}catch(error){toast('Silinemedi',error.message,'error');}}

  async function renderSettings(){
    let backupCount='—';try{const token=await state.user?.jwt?.();const r=await fetch('/.netlify/functions/admin-backups?summary=1',{headers:token?{Authorization:`Bearer ${token}`}:{},cache:'no-store'});if(r.ok)backupCount=(await r.json()).count;}catch{}
    await loadBlogDesign(true);const d=state.blogDesign;
    main.innerHTML=`<header class="page-head"><div><span class="kicker">SİSTEM KONTROLÜ</span><h1>Ayarlar ve güvenlik</h1><p>Blog varsayılanlarını siz belirlersiniz; seçilmeyen yazılar bu ayarları kullanır.</p></div></header>
    <section class="panel padded blog-design-settings"><div class="section-heading"><span class="section-icon"><i class="fa-solid fa-font"></i></span><div><h2>Blog tasarım varsayılanları</h2><p>Bir kez seçip sabitleyin. Yazı içinde özel seçim yapılmazsa bu fontlar kullanılır.</p></div></div><div class="form-grid">${selectField('blogDefaultTitleFont','Varsayılan blog başlık yazı tipi',d.titleFont,BLOG_FONT_OPTIONS,'',true)}${selectField('blogDefaultBodyFont','Varsayılan blog metin yazı tipi',d.bodyFont,BLOG_FONT_OPTIONS,'',true)}${selectField('blogDefaultCardTitleFont','Varsayılan kutucuk başlık yazı tipi',d.cardTitleFont,BLOG_FONT_OPTIONS,'',true)}${selectField('blogDefaultCardBodyFont','Varsayılan kutucuk metin yazı tipi',d.cardBodyFont,BLOG_FONT_OPTIONS,'',true)}</div><div class="blog-font-preview" id="blogFontPreview"><h3>Hayvan Sağlığı Rehberi</h3><p>Seçtiğiniz yazı tiplerinin uzun bir sağlık yazısında nasıl görüneceğini burada kontrol edebilirsiniz.</p><article><strong>Koruyucu Bakım</strong><span>Kutucuk başlığı ve açıklaması için seçilen varsayılan görünüm.</span></article></div><div class="button-row"><button class="button primary" id="saveBlogDesign"><i class="fa-solid fa-floppy-disk"></i> Seçimleri varsayılan olarak sabitle</button></div></section>
    <section class="dashboard-grid" style="margin-top:16px"><div class="panel padded"><h2>Çalışma durumu</h2><div class="security-list" style="margin-top:14px">${securityRow('fa-globe','Site yayın modu',state.branch==='main'?'Canlı':'Test','Kaydedilen içerik site hazırlanırken üst çubukta durum gösterilir')}${securityRow('fa-user-shield','Giriş yapan hesap',state.user?.email||'—','Yalnızca davet edilmiş hesaplar kullanabilir')}${securityRow('fa-clock-rotate-left','Geri alınabilir yedekler',String(backupCount),'Değişiklik öncesi içerik sürümleri saklanır')}${securityRow('fa-calendar-check','Randevu kayıtları','Korumalı','Kişisel randevu bilgileri açık içerik dosyalarına yazılmaz')}</div></div><div class="panel padded"><h2>Günlük güvenlik</h2><div class="security-list" style="margin-top:14px">${securityRow('fa-lock','Hesap erişimi','Davetli hesap','Şifrenizi paylaşmayın ve ortak cihazda çıkış yapın')}${securityRow('fa-envelope','Randevu bildirimi','Kontrol edilmeli','Yeni talepler için bildirim ayarını düzenli sınayın')}${securityRow('fa-shield-halved','KVKK uygulaması','Kurum sorumluluğu','Saklama ve imha sürelerini kurum politikanızla eşleştirin')}</div></div></section>
    <details class="advanced-settings"><summary><i class="fa-solid fa-screwdriver-wrench"></i><span>Gelişmiş teknik bilgiler</span><i class="fa-solid fa-chevron-down"></i></summary><div class="advanced-settings-body"><p>Bu bölüm yalnızca kurulum veya teknik destek sırasında gereklidir.</p><div class="security-list">${securityRow('fa-code-branch','Teknik içerik dalı',state.branch,state.branch==='main'?'Canlı içerik dalı':'Test dalı; canlı siteye yazmaz')}${securityRow('fa-user-tag','Yetkilendirme değişkeni','ADMIN_EMAILS','Yetkili e-posta adresleri Netlify ortamında tanımlanır')}${securityRow('fa-database','Randevu deposu','Netlify Blobs','Kişisel veriler GitHub içerik dosyalarında tutulmaz')}</div></div></details>`;
    const updatePreview=()=>{const preview=$('#blogFontPreview');if(!preview)return;preview.style.setProperty('--settings-title-font',BLOG_FONT_STACKS[$('#f-blogDefaultTitleFont')?.value||'manrope']);preview.style.setProperty('--settings-body-font',BLOG_FONT_STACKS[$('#f-blogDefaultBodyFont')?.value||'manrope']);preview.style.setProperty('--settings-card-title-font',BLOG_FONT_STACKS[$('#f-blogDefaultCardTitleFont')?.value||'manrope']);preview.style.setProperty('--settings-card-body-font',BLOG_FONT_STACKS[$('#f-blogDefaultCardBodyFont')?.value||'manrope']);};
    ['blogDefaultTitleFont','blogDefaultBodyFont','blogDefaultCardTitleFont','blogDefaultCardBodyFont'].forEach(name=>$(`#f-${name}`)?.addEventListener('change',updatePreview));updatePreview();
    $('#saveBlogDesign')?.addEventListener('click',async()=>{const data=normalizeBlogDesign({titleFont:$('#f-blogDefaultTitleFont').value,bodyFont:$('#f-blogDefaultBodyFont').value,cardTitleFont:$('#f-blogDefaultCardTitleFont').value,cardBodyFont:$('#f-blogDefaultCardBodyFont').value});try{await writeJson('settings/blog-design.json',data,'Panel: blog yazı tipi varsayılanları güncellendi',state.blogDesignSha,false);state.blogDesign=data;state.blogDesignSha=(await readJson('settings/blog-design.json',DEFAULT_BLOG_DESIGN,true)).sha;toast('Blog varsayılanları sabitlendi','Yeni ve varsayılan kullanan yazılar bu fontlarla gösterilecek.');}catch(error){toast('Kaydedilemedi',error.message,'error');}});
  }
  function securityRow(icon,title,value,text){return`<div class="security-row"><i class="fa-solid ${icon}"></i><div><strong>${esc(title)}</strong><small>${esc(text)}</small></div><span class="tag">${esc(value)}</span></div>`;}


  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');
    if(!link||!state.dirty)return;
    event.preventDefault();
    confirmAction({title:'Kaydedilmemiş değişiklikler',message:'Bu sayfadan ayrılırsanız kaydedilmemiş değişiklikler kaybolur.',action:'leave-confirm',contentId:link.getAttribute('href')||''}).then(ok=>{if(ok){state.dirty=false;location.hash=link.getAttribute('href');}});
  });
  window.addEventListener('beforeunload',event=>{if(!state.dirty)return;event.preventDefault();event.returnValue='';});

  const IDENTITY_API_URL=`${window.location.origin}/.netlify/identity`;
  let identityBound=false;

  function bindIdentity(identity){
    if(!identity||identityBound)return !!identity;
    identityBound=true;
    identity.on('init',user=>user?showApp(user):showLogin());
    identity.on('login',user=>{identity.close();showApp(user);});
    identity.on('logout',showLogin);
    identity.init({APIUrl:IDENTITY_API_URL});
    return true;
  }

  function loadIdentityWidget(){
    if(window.netlifyIdentity)return Promise.resolve(window.netlifyIdentity);
    const sources=[
      'https://identity.netlify.com/v1/netlify-identity-widget.js?elci=20260726b',
      'https://unpkg.com/netlify-identity-widget@1/build/netlify-identity-widget.js'
    ];
    return new Promise((resolve,reject)=>{
      let index=0;
      const tryNext=()=>{
        if(window.netlifyIdentity)return resolve(window.netlifyIdentity);
        if(index>=sources.length)return reject(new Error('Giriş bileşeni yüklenemedi'));
        const script=document.createElement('script');
        script.src=sources[index++];script.async=true;
        script.onload=()=>window.netlifyIdentity?resolve(window.netlifyIdentity):tryNext();
        script.onerror=()=>{script.remove();tryNext();};
        document.head.appendChild(script);
      };
      tryNext();
    });
  }

  async function openIdentityLogin(){
    const button=$('#loginButton');
    if(button){button.disabled=true;button.innerHTML='<i class="fa-solid fa-circle-notch fa-spin"></i> Giriş hazırlanıyor';}
    try{
      const identity=window.netlifyIdentity||await loadIdentityWidget();
      bindIdentity(identity);
      identity.open('login');
    }catch(error){
      toast('Giriş penceresi açılamadı','Tarayıcı güvenlik veya içerik engelleme ayarını kontrol edip sayfayı yenileyin.','error');
    }finally{
      if(button){button.disabled=false;button.innerHTML='<i class="fa-solid fa-lock"></i> Güvenli giriş';}
    }
  }

  $('#mobileMenu').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
  $('#loginButton').addEventListener('click',openIdentityLogin);
  $('#logoutButton').addEventListener('click',()=>window.netlifyIdentity?.logout());
  window.addEventListener('hashchange',()=>state.user&&router());

  async function showApp(user){state.user=user;$('#userEmail').textContent=user?.email||'';loginScreen.classList.add('hidden');adminApp.classList.remove('hidden');await loadRuntime();state.gatewayReady=true;if(!location.hash)location.hash='#dashboard';else router();}
  function showLogin(){state.user=null;adminApp.classList.add('hidden');loginScreen.classList.remove('hidden');}
  if(window.netlifyIdentity)bindIdentity(window.netlifyIdentity);else showLogin();
})();
