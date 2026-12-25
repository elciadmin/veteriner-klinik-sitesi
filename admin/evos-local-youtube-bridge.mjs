// Trusted first-party desktop bridge, never passes provider credentials to the desktop.
const ROOT='/.netlify/functions/evos-local-youtube-dispatch';
const idOk=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const capOk=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
window.addEventListener('elci-local-youtube-authorize',async e=>{
 if(document.documentElement.dataset.evosEditors!=='true')return;
 const {nonce,spec}=e.detail||{};if(!idOk(nonce)||!idOk(spec?.id)||spec.confirmed!==true)return;
 const reply=value=>window.dispatchEvent(new CustomEvent('elci-local-youtube-authorized',{detail:{nonce,id:spec.id,...value}}));
 try{
  const user=window.netlifyIdentity?.currentUser();if(!user)throw Error('Owner sign-in required');
  const jwt=await user.jwt();const response=await fetch(ROOT+'?action=authorize',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{Authorization:'Bearer '+jwt,'Content-Type':'application/json'},body:JSON.stringify(spec)});
  const result=await response.json().catch(()=>({}));if(!response.ok||result.id!==spec.id||!capOk(result.cap))throw Error('Secure job binding not available');
  reply({ok:true,cap:result.cap});
 }catch{reply({ok:false,error:'Güvenli yayın bağlantısı henüz hazır değil.'})}
});

function mountReadiness(){
 if(document.documentElement.dataset.evosEditors!=='true'||document.getElementById('evosLocalYoutubeCheck'))return;
 const root=document.getElementById('connections');if(!root)return;
 const block=document.createElement('div'),button=document.createElement('button'),status=document.createElement('p');
 button.id='evosLocalYoutubeCheck';button.type='button';button.textContent='Yerel YouTube kanal kimliğini doğrula';status.role='status';
 button.addEventListener('click',async()=>{
    button.disabled=true;
    try{const user=window.netlifyIdentity?.currentUser();if(!user)throw Error('No session');const jwt=await user.jwt();const r=await fetch(ROOT+'?action=readiness',{headers:{Authorization:'Bearer '+jwt},cache:'no-store',credentials:'same-origin'});const v=await r.json();status.textContent=r.ok&&v.ready===true?'Elçi Veteriner YouTube kanal kimliği doğrulandı. Otomatik gönderim açılmadı.':'Elçi Veteriner YouTube kanal kimliği doğrulanamadı.'}catch{status.textContent='Kanal kontrolü tamamlanamadı.'}finally{button.disabled=false}
 });
 block.append(button,status);root.parentElement.append(block);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountReadiness);else mountReadiness();
window.addEventListener('load',mountReadiness);
