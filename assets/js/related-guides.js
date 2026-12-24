(() => {
  'use strict';
  const host=document.querySelector('[data-related-guide]');
  if(!host)return;
  const content=host.querySelector('[data-related-articles]'), list=content?.querySelector('ul');
  if(!list)return;
  const slug=host.dataset.relatedGuide;
  if(!/^[a-z0-9-]+$/.test(slug))return;
  fetch('/.netlify/functions/blog-related?guide='+encodeURIComponent(slug),{cache:'no-store'})
    .then(r=>r.ok?r.json():null)
    .then(data=>{
      for(const item of (Array.isArray(data?.items)?data.items:[]).slice(0,3)){
        if(typeof item.title!=='string'||typeof item.url!=='string')continue;
        const url=new URL(item.url,location.origin);
        if(url.origin!==location.origin||url.pathname!=='/blog-post.html'||!url.searchParams.get('slug'))continue;
        const li=document.createElement('li'),a=document.createElement('a');
        a.href=url.href;a.textContent=item.title;li.append(a);list.append(li);
      }
      if(list.children.length)content.hidden=false;
    }).catch(()=>{});
})();
