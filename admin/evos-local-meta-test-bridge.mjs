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
function mount(){if(document.documentElement.dataset.evosEditors!=='true'||document.getElementById('evosMetaReadiness'))return;const root=document.getElementById('connections');if(!root)return;const wrap=document.createElement('div'),button=document.createElement('button'),status=document.createElement('p');button.id='evosMetaReadiness';button.type='button';button.textContent='Yerel Facebook ve Instagram hesabını doğrula';status.role='status';button.onclick=async()=>{button.disabled=true;try{const results=[];for(const platform of ['instagram-reel','facebook-reel']){const r=await authFetch(ROOT+'?action=readiness&platform='+platform);const x=await r.json();results.push(platform+': '+(r.ok&&x.ready===true?'Hesap ve yetki doğrulandı':'Hesap veya yetki doğrulanamadı'));}status.textContent=results.join(' · ')}catch{status.textContent='Meta doğrulaması tamamlanamadı.'}finally{button.disabled=false}};wrap.append(button,status);root.parentElement.append(wrap)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();window.addEventListener('load',mount);