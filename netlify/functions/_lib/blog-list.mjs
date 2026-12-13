import {active,escape,postUrl,safeUrl,ORIGIN,fetchPublic,response} from "./blog-seo.mjs";
const size=6;
const str=x=>typeof x==="string"?x:"";
export function listData(items){
  const seen=new Set();
  return items.filter(x=>active(x)&&!seen.has(x.slug)&&(seen.add(x.slug),true)).map(x=>{
    const d=x.data, date=x.publish_at||d.date||"";
    return {slug:x.slug,title:str(d.title),summary:str(d.summary),category:str(d.category)||"Genel",species:str(d.species),tags:(Array.isArray(d.tags)?d.tags:[]).filter(t=>typeof t==="string").slice(0,8),cover:safeUrl(d.cover)||"/assets/img/uploads/elci-logo.png",coverAlt:str(d.coverAlt),date,dateLabel:Number.isFinite(Date.parse(date))?new Date(date).toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul"}):"",published:true,url:postUrl(x.slug),unpublishAt:x.unpublish_at||d.unpublishAt||""};
  }).sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0));
}
export function renderListing(template,posts,page=1){
  const grid=posts.slice((page-1)*size,page*size).map(p=>'<article class="elci-blog-card"><a class="elci-blog-cover" href="'+escape(p.url)+'" aria-label="'+escape(p.title)+' yazısını oku"><img src="'+escape(p.cover)+'" alt="'+escape(p.coverAlt||(p.cover.includes("elci-logo.png")?"Elçi Veteriner Kliniği logosu":""))+'" loading="lazy" decoding="async"></a><div class="elci-blog-body"><div class="elci-blog-meta"><span class="elci-blog-category">'+escape(p.category)+'</span><span>'+escape(p.dateLabel)+'</span></div><h3><a href="'+escape(p.url)+'">'+escape(p.title)+'</a></h3><p>'+escape(p.summary)+'</p><a class="elci-blog-link" href="'+escape(p.url)+'">Yazıyı oku</a></div></article>').join("")||'<div class="blog-empty">Yeni sağlık rehberlerimiz hazırlanıyor.</div>';
  const pages=Math.ceil(posts.length/size);
  const nav=pages>1?Array.from({length:pages},(_,i)=>'<a class="btn'+(i+1===page?' primary':'')+'" href="/blog.html'+(i?('?page='+(i+1)):'')+'"'+(i+1===page?' aria-current="page"':'')+'>'+(i+1)+'</a>').join(""):"";
  const raw=JSON.stringify({posts,page}).replace(/</g,"\\u003c");
  let html=template.replace('<p class="muted">Yazılar yükleniyor…</p>',()=>grid).replace('id="blogPagination"></nav>',()=> 'id="blogPagination">'+nav+'</nav>').replace(/<\/body>/i,()=>'<script type="application/json" id="elciBlogInitial">'+raw+'</script></body>');
  if(page>1){
    html=html.replace(/<title>(.*?)<\/title>/i,(_,t)=>"<title>"+t+" — Sayfa "+page+"</title>");
    html=html.replace(/<link\b[^>]*rel="canonical"[^>]*>/i,tag=>tag.replace(ORIGIN+"/blog.html",ORIGIN+"/blog.html?page="+page));
  }
  return html;
}
export async function listingHandler(event,template,fetcher=fetch){
  if(!["GET","HEAD"].includes(event.httpMethod))return response(405,"Method not allowed","text/plain");
  const value=event.queryStringParameters?.page||"1";
  if(!/^[1-9]\d{0,5}$/.test(value))return response(404,"Sayfa bulunamadı");
  const page=Number(value);
  try{
    const result=await fetchPublic("/content?type=blog",fetcher);
    if(!Array.isArray(result?.items))throw Error("Invalid list");
    const posts=listData(result.items);
    if(page>Math.max(1,Math.ceil(posts.length/size)))return response(404,"Sayfa bulunamadı");
    return response(200,event.httpMethod==="HEAD"?"":renderListing(template,posts,page));
  }catch{return response(503,"Blog geçici olarak yüklenemedi. Lütfen tekrar deneyin.");}
}
