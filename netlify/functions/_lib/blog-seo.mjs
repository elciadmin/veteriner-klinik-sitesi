import { TEMPLATE } from "./blog-template.mjs";
export const ORIGIN = "https://xn--eliveterinerklinii-8ub94i.com";
export const API = "https://elci-content-api.elcivetklinik.workers.dev";
const LOGO = ORIGIN + "/assets/img/uploads/elci-logo.png";
const BRAND = "Elçi Veteriner Kliniği";
const STATIC = ["/", "/about", "/hizmetler.html", "/blog.html", "/sss.html", "/hasta-iliskileri.html", "/kvkk.html", "/kedi-kopek-kisirlastirma.html", "/laboratuvar.html", "/dogum-jinekoloji.html", "/agiz-dis-sagligi.html", "/asi-koruyucu-saglik.html", "/genel-muayene.html", "/ic-hastaliklari.html", "/cerrahi-operasyonlar.html", "/kedi-sagligi.html", "/kopek-sagligi.html"];
export const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const validSlug = s => typeof s === "string" && /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,159}$/u.test(s);
export const postUrl = s => ORIGIN + "/blog-post.html?slug=" + encodeURIComponent(s);
const date = x => typeof x === "string" && Number.isFinite(Date.parse(x)) ? new Date(x).toISOString() : undefined;
const text = x => typeof x === "string" ? x.trim() : "";
const array = x => Array.isArray(x) ? x : [];
const positive = x => Number.isInteger(Number(x)) && Number(x)>0 && Number(x)<=12000 ? Number(x) : 0;
export function safeUrl(value) {
  const s=text(value);
  if (!s || !(s.startsWith("/") && !s.startsWith("//") || /^https:\/\//i.test(s))) return "";
  try { const u=new URL(s,ORIGIN); return u.protocol==="https:"&&!u.username&&!u.password ? u.href : ""; } catch {return "";}
}
export function active(item, now=Date.now()) {
  if (!item || !validSlug(item.slug) || item.published!==true || item.trashed || item.archived || !text(item.data?.title)) return false;
  const start=Date.parse(item.publish_at||item.data?.date||"");
  const end=Date.parse(item.unpublish_at||item.data?.unpublishAt||"");
  return (!Number.isFinite(start)||start<=now)&&(!Number.isFinite(end)||end>now);
}
const INLINE_FIGURE = /^!\[([^\]\n]{1,300})\]\(((?:\/blog-figures\/[a-f0-9]{64}\/[a-z0-9-]+|\/assets\/img\/uploads\/(?:genel|blog)\/[0-9]{13}-elci-[a-z0-9-]+)\.png)\)$/;
export function images(data) {
  const out=[];
  function add(src,alt,caption,width,height){const url=safeUrl(src);if(url&&!out.some(x=>x.url===url))out.push({url,alt:text(alt),caption:text(caption),width:positive(width),height:positive(height)});}
  add(data.cover,data.coverAlt,data.coverCaption,data.coverWidth,data.coverHeight);
  for(const line of text(data.content||data.body).split(/\r?\n/)){
    const graphic=line.trim().match(INLINE_FIGURE);
    if(graphic)add(graphic[2],graphic[1],"",0,0);
  }
  for(const b of array(data.editorialSections)){
    if(!b||typeof b!=="object")continue;
    if(["image","split"].includes(b.type))add(b.image,b.alt,b.caption,b.width,b.height);
    if(b.type==="gallery")for(const x of array(b.images).filter(Boolean))add(x.image,x.alt,x.caption,x.width,x.height);
    if(b.type==="cards")for(const x of array(b.items).filter(Boolean))add(x.image,x.alt,x.caption,x.width,x.height);
  }
  return out;
}
function inline(s){
  // Parse only limited Markdown, never accept raw HTML or javascript: links.
  return String(s||"").split(/(\[[^\]\n]+\]\([^\s)]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map(part=>{
    const link=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if(link){const url=/^(?:tel:\+?[0-9]{3,15}|#[\p{L}\p{N}_-]+)$/u.test(link[2])?link[2]:safeUrl(link[2]);return url?'<a href="'+escape(url)+'">'+escape(link[1])+'</a>':escape(link[1]);}
    if(/^\*\*[^*]+\*\*$/.test(part))return "<strong>"+escape(part.slice(2,-2))+"</strong>";
    if(/^\*[^*]+\*$/.test(part))return "<em>"+escape(part.slice(1,-1))+"</em>";
    return escape(part);
  }).join("");
}
// Only parse complete, rectangular pipe tables. Escape every cell via inline().
function cells(line){
  const row=line?.trim()||"";
  if(!row.includes("|")) return [];
  return row.replace(/^\||\|$/g,"").split(/(?<!\\)\|/).map(x=>x.trim().replace(/\\\|/g,"|"));
}
function readTable(lines,i){
  const header=cells(lines[i]), rule=cells(lines[i+1]);
  if(!header.length || rule.length!==header.length || !rule.every(x=>/^:?-{3,}:?$/.test(x)))return;
  const render=(row,tag)=>"<tr>"+row.map((v,j)=>{
    const align=rule[j].endsWith(":")?(rule[j].startsWith(":")?"center":"right"):"left";
    return "<"+tag+(tag==="th"?' scope="col"':'')+' style="text-align:'+align+'">'+inline(v)+"</"+tag+">";
  }).join("")+"</tr>";
  let end=i+2;
  const rows=[];
  while(end<lines.length){
    const row=cells(lines[end]);
    if(row.length!==header.length)break;
    rows.push(render(row,"td"));
    end++;
  }
  if(!rows.length)return;
  return {end,html:'<div class="elci-table" tabindex="0" role="region" aria-label="Veri tablosu"><table><thead>'+
    render(header,"th")+"</thead><tbody>"+rows.join("")+"</tbody></table></div>"};
}
export function rich(value){
  const blocks=[];let para=[],list=[],listType="";
  function flushPara(){if(para.length)blocks.push("<p>"+para.map(inline).join(" ")+"</p>");para=[];}
  function flushList(){if(list.length)blocks.push("<"+listType+">"+list.map(x=>"<li>"+inline(x)+"</li>").join("")+"</"+listType+">");list=[];listType="";}
  const lines=text(value).split(/\r?\n/);
  for(let i=0;i<lines.length;i++){
    const raw=lines[i];
    const graphic=raw.trim().match(INLINE_FIGURE);
    if(graphic){
      flushPara();flushList();
      blocks.push('<figure style="margin:1rem 0"><img src="'+escape(graphic[2])+'" alt="'+escape(graphic[1])+'" style="display:block;width:100%;height:auto"></figure>');
      continue;
    }
    if(raw.includes("|")){
      const table=readTable(lines,i);
      if(table){flushPara();flushList();blocks.push(table.html);i=table.end-1;continue;}
    }
    if(raw.trim()==="---"){flushPara();flushList();blocks.push("<hr>");continue;}
    const line=raw.trim(), h=line.match(/^(#{1,6})\s+(.+)$/), li=line.match(/^([-*]|\d+[.)])\s+(.+)$/);
    if(!line){flushPara();flushList();continue;}
    if(h){flushPara();flushList();const n=Math.max(2,h[1].length);blocks.push("<h"+n+">"+inline(h[2])+"</h"+n+">");continue;}
    if(li){flushPara();const kind=/^\d/.test(li[1])?"ol":"ul";if(listType!==kind)flushList();listType=kind;list.push(li[2]);continue;}
    flushList();if(line.startsWith("> ")){flushPara();blocks.push("<blockquote>"+inline(line.slice(2))+"</blockquote>");continue;}para.push(line);
  }
  flushPara();flushList();return blocks.join("\n");
}
function figure(x,eager=false,cls=""){
  if(!x?.url)return "";
  const sizes=x.width&&x.height?' width="'+x.width+'" height="'+x.height+'"':"";
  return '<figure class="'+escape(cls)+'"><img src="'+escape(x.url)+'" alt="'+escape(x.alt)+'"'+sizes+' loading="'+(eager?"eager":"lazy")+'" decoding="async"'+(eager?' fetchpriority="high"':"")+'>'+(x.caption?'<figcaption>'+escape(x.caption)+'</figcaption>':"")+"</figure>";
}
const heading=(x,n=2)=>text(x)?"<h"+n+">"+escape(x)+"</h"+n+">":"";
function editorial(data,imgs){
  const img=(x)=>figure(imgs.find(i=>i.url===safeUrl(x?.image)));
  return array(data.editorialSections).filter(Boolean).map(b=>{
    const copy=heading(b.heading)+rich(b.body);
    if(b.type==="text")return "<section>"+copy+"</section>";
    if(b.type==="image")return img(b);
    if(b.type==="split")return '<section class="elci-seo-split">'+(b.imageSide==="left"?img(b)+copy:copy+img(b))+"</section>";
    if(b.type==="gallery")return '<div class="elci-seo-gallery">'+array(b.images).filter(Boolean).map(img).join("")+"</div>";
    if(b.type==="cards")return '<div class="elci-seo-gallery">'+array(b.items).filter(Boolean).map(x=>'<section class="elci-seo-callout">'+heading(x.title,3)+rich(x.body)+img(x)+"</section>").join("")+"</div>";
    if(b.type==="callout")return '<aside class="elci-seo-callout">'+copy+"</aside>";
    if(b.type==="steps")return "<section>"+heading(b.heading)+"<ol>"+array(b.items).filter(Boolean).map(x=>"<li>"+inline(typeof x==="string"?x:x.item)+"</li>").join("")+"</ol></section>";
    return "";
  }).join("");
}
function faq(data){return array(data.faq).filter(x=>x&&text(x.question)&&text(x.answer)).slice(0,12).map(x=>({question:text(x.question),answer:text(x.answer)}));}
// Explicit topic-to-guide mapping. No clinical prose is changed; no user-provided
// URL or unpublished article can become a guide link.
const GUIDE_RULES=[
 ["asi-koruyucu-saglik","Aşı ve koruyucu sağlık",/\b(?:asi(?:lama\w*|lar\w*|si\w*|nin|ya|yi|dan)?|parazit\w*|mikrocip\w*|koruyucu hekimlik)\b/],
 ["kedi-kopek-kisirlastirma","Kısırlaştırma",/\b(?:kisirlastir\w*|sterilizasyon\w*)\b/],
 ["agiz-dis-sagligi","Ağız ve diş sağlığı",/\b(?:dis (?:saglig\w*|tas\w*|eti\w*|temiz\w*|cek\w*|muayen\w*|bakim\w*)|agiz\w*|periodontal\w*|gingivit\w*|tartar\w*)\b/],
 ["dogum-jinekoloji","Doğum ve jinekoloji",/\b(?:gebelik\w*|hamile\w*|dogum\w*|jinekoloji\w*|pyometra\w*|meme enfeksiyon\w*|meme enfeksion\w*)\b/],
 ["laboratuvar","Hemogram ve biyokimya",/\b(?:laboratuvar\w*|hemogram\w*|biyokimya\w*|kan tahlil\w*|idrar tahlil\w*)\b/],
 ["cerrahi-operasyonlar","Cerrahi değerlendirme",/\b(?:cerrahi\w*|ameliyat\w*|anestezi\w*|operasyon\w*)\b/],
 ["ic-hastaliklari","İç hastalıkları",/\b(?:ic hastalik\w*|bobrek\w*|diyabet\w*|kusma\w*|ishal\w*|astim\w*|idrar yolu\w*)\b/],
 ["genel-muayene","Genel muayene",/\b(?:muayene\w*|saglik kontrol\w*|ilk ziyaret\w*)\b/],
 ["kedi-sagligi","Kedi sağlığı",/\b(?:kedi\w*)\b/],
 ["kopek-sagligi","Köpek sağlığı",/\b(?:kopek\w*)\b/]
];
const foldTopic=x=>String(x??"").toLocaleLowerCase("tr-TR").replace(/ı/g,"i").normalize("NFD").replace(/\p{M}/gu,"").replace(/[-_]+/g," ");
export function topicsForArticle(item){
  const d=item?.data??{};
  const corpus=[item?.slug,d.title,d.category].map(foldTopic).join(" ");
  return GUIDE_RULES.filter(([, ,match])=>match.test(corpus)).map(([slug,label])=>({slug,label,url:"/"+slug+".html"}));
}
export function relatedArticlesForGuide(items,guide,now=Date.now()){
  if(!GUIDE_RULES.some(([slug])=>slug===guide))return null;
  const seen=new Set();
  return array(items).filter(x=>active(x,now)&&topicsForArticle(x).some(y=>y.slug===guide))
    .sort((a,b)=>(Date.parse(b.publish_at||b.data?.date)||0)-(Date.parse(a.publish_at||a.data?.date)||0))
    .filter(x=>{if(seen.has(x.slug))return false;seen.add(x.slug);return true;})
    .slice(0,3).map(x=>({title:text(x.data.title),url:postUrl(x.slug)}));
}
export async function relatedGuidesHandler(event,fetcher=fetch){
  if(!["GET","HEAD"].includes(event.httpMethod))return response(405,"Method not allowed","text/plain");
  const guide=event.queryStringParameters?.guide;
  if(!GUIDE_RULES.some(([slug])=>slug===guide))return response(404,"Guide not found","text/plain");
  try{
    const data=await fetchPublic("/content?type=blog",fetcher);
    if(!Array.isArray(data?.items))throw Error("Invalid list");
    return response(200,event.httpMethod==="HEAD"?"":JSON.stringify({items:relatedArticlesForGuide(data.items,guide)}),"application/json; charset=utf-8");
  }catch{return response(503,"Temporarily unavailable","text/plain");}
}
export function renderArticle(item,related=[]){
  const d=item.data, url=postUrl(item.slug), imgs=images(d), questions=faq(d);
  const title=text(d.title), seoTitle=text(d.advanced?.seoTitle)||title, desc=text(d.advanced?.seoDescription)||text(d.summary), author=text(d.advanced?.author)||BRAND;
  const published=date(item.publish_at||d.date), modified=date(d.updatedAt), publishedText=published?new Date(published).toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"long",year:"numeric"}):"";
  const schema={"@context":"https://schema.org","@graph":[{"@type":"BlogPosting","@id":url+"#article",headline:title,description:desc,url,mainEntityOfPage:{"@type":"WebPage","@id":url},image:imgs.length?imgs.map(x=>x.url):undefined,datePublished:published,dateModified:modified&&(!published||modified>=published)?modified:published,inLanguage:"tr-TR",author:{"@type":author===BRAND?"Organization":"Person",name:author},publisher:{"@type":"Organization","@id":ORIGIN+"/#klinik",name:BRAND,url:ORIGIN+"/",logo:{"@type":"ImageObject",url:LOGO}}}]};
  if(questions.length)schema["@graph"].push({"@type":"FAQPage","@id":url+"#faq",mainEntity:questions.map(x=>({"@type":"Question",name:x.question,acceptedAnswer:{"@type":"Answer",text:x.answer}}))});
  schema["@graph"].push({"@type":"BreadcrumbList","@id":url+"#breadcrumb",
    itemListElement:["Ana Sayfa","Blog",title].map((name,i)=>({
      "@type":"ListItem",position:i+1,name,item:[ORIGIN+"/",ORIGIN+"/blog.html",url][i]
    }))});
  const styles=`<style>
    .blog-article-shell,.blog-article,.blog-article-content{min-width:0;overflow-wrap:anywhere}
    .blog-article-content .elci-table{max-width:100%;overflow-x:auto;margin:1.5rem 0}
    .elci-table table{width:100%;border-collapse:collapse;font-size:1rem;line-height:1.5}
    .elci-table th,.elci-table td{min-width:9rem;padding:.75rem;vertical-align:top;border:1px solid #cfdfdf}
    .elci-table th{background:#164c54;color:white}
    .elci-table tr:nth-child(even) td{background:#eff7f7;color:#153638}
  </style>`;
  const head=styles+'<link rel="canonical" href="'+escape(url)+'"><meta property="og:type" content="article"><meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(desc)+'"><meta property="og:url" content="'+escape(url)+'"><meta property="og:image" content="'+escape(imgs[0]?.url||LOGO)+'"><script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,"\\u003c")+"</script>";
  const cover=imgs.find(x=>x.url===safeUrl(d.cover));
  const visual=d.contentMode==="visual"||(!text(d.content)&&array(d.editorialSections).length>0);
  let body=visual?editorial(d,imgs):rich(d.content||d.body);
  if(!body)body=rich(d.summary);
  const video=safeUrl(d.videoUrl);
  if(video)body='<video src="'+escape(video)+'" controls playsinline preload="metadata" style="max-width:100%;height:auto"></video>'+body;
  if(questions.length)body+='<section id="faq"><h2>Sık Sorulan Sorular</h2>'+questions.map(x=>"<h3>"+escape(x.question)+"</h3><p>"+escape(x.answer)+"</p>").join("")+"</section>";
  body+='<aside class="elci-seo-local"><h2>Elçi Veteriner Kliniği — Meram / Konya</h2><p>Bu içerik bilgilendirme amaçlıdır; muayene, tanı ve hastaya özel tedavi planının yerini tutmaz.</p><p>Havzan Mah. Yeni Meram Cad. No:17/1, Meram / Konya. Her gün 09:00–21:00.</p><p><a href="tel:+903323223220">0332 322 32 20</a> · <a href="/hasta-iliskileri.html#online-randevu">Randevu talebi</a> · <a href="/hizmetler.html">Hizmetlerimiz</a></p></aside>';
  const guides=topicsForArticle(item).slice(0,4);
  if(guides.length)body+='<section class="elci-seo-local" aria-label="İlgili hizmet rehberleri"><h2>İlgili hizmet rehberleri</h2><ul>'+guides.map(x=>'<li><a href="'+escape(x.url)+'">'+escape(x.label)+'</a></li>').join("")+'</ul></section>';
  const links=related.filter(x=>active(x)&&x.slug!==item.slug).slice(0,3);
  if(links.length)body+='<section><h2>İlgili yazılar</h2><ul>'+links.map(x=>'<li><a href="'+escape(postUrl(x.slug))+'">'+escape(x.data.title)+'</a></li>').join("")+"</ul></section>";
  const values={TITLE:escape(seoTitle.includes(BRAND)||seoTitle.endsWith(" | Elçi Veteriner")?seoTitle:seoTitle+" | "+BRAND),DESCRIPTION:escape(desc),HEAD:head,H1:escape(title),CATEGORY:escape(d.category||"Genel"),DATE:escape(publishedText),AUTHOR:escape(author),SUMMARY:text(d.summary)?'<p class="elci-seo-summary">'+escape(d.summary)+'</p>':"",COVER:cover&&(!visual||!array(d.editorialSections).some(b=>["image","split","gallery","cards"].includes(b?.type)))?figure(cover,true,"blog-article-cover"):"",CONTENT:body};
  return TEMPLATE.replace(/__ELCI_([A-Z0-9]+)__/g,(_,k)=>values[k]??"");
}
export function sitemap(items,siteImages={}){
  const imgXml=url=>"<image:image><image:loc>"+escape(url)+"</image:loc></image:image>";
  const entries=STATIC.map(p=>"<url><loc>"+escape(ORIGIN+p)+"</loc>"+array(siteImages[p]).map(safeUrl).filter(Boolean).map(imgXml).join("")+"</url>");
  const seen=new Set();
  for(const item of array(items).filter(x=>active(x))){
    if(seen.has(item.slug))continue;seen.add(item.slug);
    const d=item.data,modified=date(d.updatedAt), published=date(item.publish_at||d.date), last=modified&&(!published||modified>=published)?modified:published;
    entries.push("<url><loc>"+escape(postUrl(item.slug))+"</loc>"+(last?"<lastmod>"+escape(last)+"</lastmod>":"")+images(d).slice(0,1000).map(x=>"<image:image><image:loc>"+escape(x.url)+"</image:loc></image:image>").join("")+"</url>");
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'+entries.join("\n")+"</urlset>";
}
export async function fetchPublic(path,fetcher=fetch){
  const r=await fetcher(API+path,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(6000)});
  if(r.status===404)return null;
  if(!r.ok)throw Error("Content API unavailable");
  return r.json();
}
export const response=(statusCode,body,type="text/html; charset=utf-8")=>({statusCode,headers:{"Content-Type":type,"Cache-Control":statusCode===200?"public, max-age=0, must-revalidate":"no-store","X-Content-Type-Options":"nosniff",...(statusCode===503?{"Retry-After":"60"}:{}),...(statusCode===404?{"X-Robots-Tag":"noindex"}:{})},body});
const errorPage=(heading)=>'<!doctype html><html lang="tr"><meta charset="utf-8"><title>'+heading+'</title><h1>'+heading+'</h1><a href="/blog.html">Bloga dön</a></html>';
export async function articleHandler(event,fetcher=fetch){
  if(!["GET","HEAD"].includes(event.httpMethod))return response(405,"Method not allowed","text/plain");
  const slug=event.queryStringParameters?.slug;
  if(!validSlug(slug))return response(404,errorPage("Yazı bulunamadı"));
  try{
    const item=await fetchPublic("/content/blog/"+encodeURIComponent(slug),fetcher);
    if(!item||item.slug!==slug||!active(item))return response(404,errorPage("Yazı bulunamadı"));
    // No extra API call per article: the main blog listing remains available.
    return response(200,event.httpMethod==="HEAD"?"":renderArticle(item));
  }catch{return response(503,errorPage("İçerik geçici olarak yüklenemedi"));}
}
export async function sitemapHandler(event,fetcher=fetch,siteImages={}){
  if(!["GET","HEAD"].includes(event.httpMethod))return response(405,"Method not allowed","text/plain");
  try{
    const result=await fetchPublic("/content?type=blog",fetcher);
    if(!Array.isArray(result?.items))throw Error("Invalid list");
    return response(200,event.httpMethod==="HEAD"?"":sitemap(result.items,siteImages),"application/xml; charset=utf-8");
  }catch{return response(503,"Site haritası geçici olarak kullanılamıyor.","text/plain; charset=utf-8");}
}

