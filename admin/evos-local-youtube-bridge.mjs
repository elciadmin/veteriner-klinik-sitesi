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
