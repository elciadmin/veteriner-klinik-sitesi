const API='/.netlify/functions/evos-large-media';
const LIMIT=18*1024*1024;
async function api(url,{body,headers={}}={}){const user=window.netlifyIdentity?.currentUser();if(!user)throw Error('Yetkili giriş gerekli.');const token=await user.jwt();const r=await fetch(url,{method:'POST',body,headers:{Authorization:'Bearer '+token,Accept:'application/json',...headers},cache:'no-store',redirect:'error',credentials:'same-origin'});let x;try{x=await r.json()}catch{throw Error('Yükleme sonucu doğrulanamadı.')};if(!r.ok)throw Error(x.error||'Yükleme doğrulanamadı.');return x}
export async function uploadLargeVideo(file,onProgress=()=>{}){
 if(file.type!=='video/mp4'||file.size<=4*1024*1024||file.size>LIMIT)throw Error('Büyük video 4–18 MiB MP4 olmalı.');
 const init=await api(API+'?action=init',{body:JSON.stringify({approved:true,mime:'video/mp4',bytes:file.size}),headers:{'Content-Type':'application/json'}});
 if(!init.id||!init.secret||init.chunkBytes!==4*1024*1024||init.parts!==Math.ceil(file.size/init.chunkBytes))throw Error('Yükleme planı doğrulanamadı.');
 const base=API+'?id='+encodeURIComponent(init.id);
 const headers={'Content-Type':'application/octet-stream','X-EVOS-Media-Token':init.secret};
 for(let i=0;i<init.parts;i++){const data=file.slice(i*init.chunkBytes,Math.min(file.size,(i+1)*init.chunkBytes));let done;for(let attempt=0;attempt<2;attempt++){try{done=await api(base+'&action=chunk&index='+i,{body:data,headers});break}catch(e){if(attempt===1)throw e}}
 if(done?.verified!==true||done.index!==i)throw Error('Video parçası doğrulanamadı.');onProgress({part:i+1,total:init.parts})}
 const result=await api(base+'&action=finalize',{headers:{'X-EVOS-Media-Token':init.secret}});
 if(result.id!==init.id||result.media?.bytes!==file.size||typeof result.url!=='string'||!result.secret)throw Error('Birleşen video doğrulanamadı.');return result;
}
const root=document.getElementById('evosLargeVideo');
if(root){
 const el=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e};
 const label=el('label','4–18 MiB MP4 video seç'),file=el('input');file.type='file';file.accept='video/mp4';label.append(file);
 const agreed=el('label','Bu video paylaşım için onaylı. Geçici 24 saatlik yayın kopyası oluşturulmasını kabul ediyorum.'),check=el('input');check.type='checkbox';agreed.prepend(check);
 const btn=el('button','Videoyu yükle ve yayın taslağına ekle');btn.type='button';btn.disabled=true;btn.className='outline';const status=el('p','Video kendi dosyanızda korunur. Bu düğme paylaşım yapmaz. Geçici videolar ileri tarihli yayınlarda geçerlilik süresiyle sınırlıdır.');
 root.append(label,agreed,btn,status);file.addEventListener('change',()=>{check.checked=false;btn.disabled=true});check.addEventListener('change',()=>btn.disabled=!check.checked||!file.files.length);
 btn.addEventListener('click',async()=>{if(!check.checked||file.files.length!==1)return;btn.disabled=true;file.disabled=true;check.disabled=true;try{const result=await uploadLargeVideo(file.files[0],p=>{status.textContent='Yüklenen parçalar '+p.part+'/'+p.total+'…'});const field=document.getElementById('mediaUrl'),oldFile=document.getElementById('mediaFile');if(oldFile)oldFile.value='';if(field){field.value=result.url;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}))}status.textContent='Video doğrulandı: '+Math.round(result.media.durationSeconds)+' saniye, '+result.media.width+'×'+result.media.height+'. Mevcut yayın önizlemesi ve son onayı kullanın.'}catch(e){status.textContent=String(e.message||'Video yüklemesi doğrulanamadı.')}finally{file.disabled=false;check.disabled=false;check.checked=false}});
}
