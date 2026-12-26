// Owner-authenticated app diagnostics; no publishing is started by readiness.
const ROOT='/.netlify/functions/evos-local-meta-format-test';
const idOk=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const capOk=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const formats=['instagram-photo','instagram-photo-story','instagram-story','instagram-reel','instagram-carousel','facebook-photo','facebook-photo-story','facebook-story','facebook-reel','facebook-carousel','facebook-video'];
async function authFetch(path,opts={}){
 const user=window.netlifyIdentity?.currentUser();if(!user)throw Error('Owner sign-in required');
 const jwt=await user.jwt();return fetch(path,{...opts,credentials:'same-origin',cache:'no-store',headers:{...opts.headers,Authorization:'Bearer '+jwt}});
}
window.addEventListener('elci-local-meta-test-authorize',async e=>{
 if(document.documentElement.dataset.evosEditors!=='true')return;
 const {nonce,spec}=e.detail||{};if(!idOk(nonce)||!idOk(spec?.id)||spec.confirmed!==true||spec.testOnly!==true||spec.visiblePublicApproved!==true||!formats.includes(spec.platform))return;
 const reply=v=>window.dispatchEvent(new CustomEvent('elci-local-meta-test-authorized',{detail:{nonce,id:spec.id,...v}}));
 try{const r=await authFetch(ROOT+'?action=authorize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(spec)});const x=await r.json();if(!r.ok||x.id!==spec.id||!capOk(x.cap))throw Error('Binding denied');reply({ok:true,cap:x.cap})}catch{reply({ok:false})}
});
const readinessLabels=Object.freeze({
 META_RATE_LIMIT:'Meta istek sınırı; bekleyip kontrol edin',META_TOKEN_REJECTED:'Meta erişim anahtarı geçersiz',META_PERMISSION_DENIED:'Meta yayın yetkisi reddedildi',META_UPSTREAM_5XX:'Meta hizmeti geçici hata veriyor',META_RESPONSE_REJECTED:'Meta yanıtı reddedildi',META_TIMEOUT:'Meta yanıtı zaman aşımına uğradı',CONFIG_MISSING:'Sunucu yapılandırması eksik',ACCOUNT_CHANGED:'Seçili hesap uyuşmuyor',SCOPE_OR_TOKEN:'Yayın izni veya erişim süresi geçersiz',ACCOUNT_IDENTITY_MISMATCH:'Facebook / Instagram hesap kimliği uyuşmuyor',PAGE_TASK_MISSING:'Sayfada içerik oluşturma yetkisi bulunamadı',USERNAME_MISMATCH:'Instagram kullanıcı adı uyuşmuyor',UNCLASSIFIED:'Nedeni belirlenemedi'
});
function readinessMessage(r,x){
 if(r.ok&&x.ready===true)return 'Hesap ve yetki doğrulandı';
 if(r.status===401)return 'Yönetim Merkezi oturumu gerekli';
 const code=Object.hasOwn(readinessLabels,x.diagnostic)?x.diagnostic:'UNCLASSIFIED';
 return readinessLabels[code]+' ['+code+']';
}
function mount(){if(document.documentElement.dataset.evosEditors!=='true'||document.getElementById('evosMetaReadiness'))return;const root=document.getElementById('connections');if(!root)return;const wrap=document.createElement('div'),button=document.createElement('button'),status=document.createElement('p');button.id='evosMetaReadiness';button.type='button';button.textContent='Yerel Facebook ve Instagram hesabını doğrula';status.role='status';button.onclick=async()=>{button.disabled=true;try{const results=[];for(const platform of ['instagram-reel','facebook-reel']){const r=await authFetch(ROOT+'?action=readiness&platform='+platform);const x=await r.json();results.push(platform+': '+readinessMessage(r,x));}status.textContent=results.join(' · ')}catch{status.textContent='Meta doğrulaması tamamlanamadı.'}finally{button.disabled=false}};wrap.append(button,status);root.parentElement.append(wrap)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();window.addEventListener('load',mount);