/* Blog-only, user-activated YouTube embeds. No autoplay rotation, no player before a click. */
(() => {
  'use strict';
  const section=document.getElementById('youtube');
  const strip=document.getElementById('ytStrip');
  if(!section||!strip)return;
  const controls=document.getElementById('ytControls');
  const prev=document.getElementById('ytPrev');
  const next=document.getElementById('ytNext');
  const label=document.getElementById('ytPage');
  let started=false, ids=[], page=0;
  const validIds=values=>Array.isArray(values)?[...new Set(values.filter(id=>typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id)))].slice(0,9):[];
  function render(){
    strip.replaceChildren();
    const visible=ids.slice(page*3,page*3+3);
    visible.forEach((id,index)=>{
      const box=document.createElement('div');
      box.className='yt-box';
      const button=document.createElement('button');
      button.type='button';
      button.className='yt-preview';
      button.setAttribute('aria-label','Elçi Veteriner Kliniği videosu '+(page*3+index+1)+' — oynat');
      const image=document.createElement('img');
      image.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';
      image.width=480;image.height=360;image.alt='';
      image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';
      image.addEventListener('error',()=>image.remove(),{once:true});
      const caption=document.createElement('span');
      caption.className='yt-preview-label';
      caption.textContent='▶ Videoyu oynat';
      button.append(image,caption);
      button.addEventListener('click',()=>{
        const frame=document.createElement('iframe');
        frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1';
        frame.title='Elçi Veteriner Kliniği videosu '+(page*3+index+1);
        frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        frame.referrerPolicy='strict-origin-when-cross-origin';
        frame.allowFullscreen=true;
        box.replaceChildren(frame);
        frame.focus();
      },{once:true});
      box.appendChild(button);
      strip.appendChild(box);
    });
    if(controls)controls.hidden=ids.length<=3;
    if(prev)prev.disabled=page===0;
    if(next)next.disabled=(page+1)*3>=ids.length;
    if(label)label.textContent=(page+1)+' / '+Math.ceil(ids.length/3);
  }
  async function read(url){
    try{
      const r=await fetch(url,{cache:'default',signal:AbortSignal.timeout(8000)});
      return r.ok?await r.json():null;
    }catch{return null;}
  }
  async function init(){
    if(started)return;started=true;
    const data=section.dataset.fn?await read(section.dataset.fn):null;
    ids=validIds(data?.youtubeIds);
    if(!ids.length)ids=validIds((await read('/assets/data/index.json'))?.youtubeIds);
    if(!ids.length)ids=validIds((section.dataset.youtubeIds||'').split(',').map(x=>x.trim()));
    if(!ids.length){
      strip.replaceChildren();
      const note=document.createElement('p');
      note.className='youtube-placeholder';
      note.textContent='Videolar şu anda yüklenemiyor. Yukarıdaki Kanalı Aç bağlantısıyla videolarımızı izleyebilirsiniz.';
      strip.appendChild(note);
      return;
    }
    render();
  }
  prev?.addEventListener('click',()=>{if(page>0){page--;render();}});
  next?.addEventListener('click',()=>{if((page+1)*3<ids.length){page++;render();}});
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){observer.disconnect();init();}
    },{rootMargin:'200px 0px'});
    observer.observe(section);
  }else{
    // No eager external request on older browsers; the user can still visit the channel.
    const button=document.createElement('button');
    button.type='button';button.className='btn ghost';button.textContent='Videoları yükle';
    button.addEventListener('click',init,{once:true});
    strip.appendChild(button);
  }
})();
