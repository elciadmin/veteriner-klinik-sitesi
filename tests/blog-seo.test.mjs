import test from "node:test";
import assert from "node:assert/strict";
import { active, validSlug, rich, renderArticle, sitemap, articleHandler, sitemapHandler, safeUrl } from "../netlify/functions/_lib/blog-seo.mjs";
const item={slug:"kedi-sagligi",published:true,archived:false,trashed:false,publish_at:"2025-01-01T10:00:00Z",data:{title:"Kedi sağlığı",summary:"Kısa cevap.",content:"## Neden?\n\n**Önemli** bilgi.\n\n- Bir\n- İki\n\n[Hizmetler](/hizmetler.html)",cover:"/assets/img/uploads/test.webp",coverAlt:"Kedi çizimi",coverCaption:"Örnek çizim",coverWidth:800,coverHeight:500,faq:[{question:"Ne zaman?",answer:"Muayene gerekir."}]}};
const mock=(data,status=200)=>async()=>new Response(JSON.stringify(data),{status});
test("valid slug and exact active window",()=>{assert.ok(active(item));assert.ok(!active({...item,archived:true}));assert.ok(!active({...item,trashed:true}));assert.ok(!active({...item,published:false}));assert.ok(!active({...item,publish_at:"2099-01-01"}));assert.ok(!active({...item,unpublish_at:"2025-02-01"}));assert.ok(!validSlug("../admin"));});
test("rich content escapes HTML and unsafe links",()=>{assert.match(rich("<script>alert(1)</script>"),/&lt;script&gt;/);assert.equal(safeUrl("javascript:alert(1)"),"");assert.match(rich("[a](javascript:bad)"),/^<p>a<\/p>$/);assert.match(rich(item.data.content),/<h2>Neden\?<\/h2>/);assert.match(rich(item.data.content),/<ul><li>Bir<\/li><li>İki<\/li><\/ul>/);});
test("server HTML metadata and one H1, FAQ visible",()=>{const h=renderArticle(item);assert.equal((h.match(/<h1\b/g)||[]).length,1);assert.match(h,/<h1 id="runtimeTitle">Kedi sağlığı<\/h1>/);assert.match(h,/rel="canonical" href="https:\/\/xn--eliveterinerklinii-8ub94i.com\/blog-post.html\?slug=kedi-sagligi"/);assert.match(h,/alt="Kedi çizimi" width="800" height="500"/);assert.match(h,/<h3>Ne zaman\?<\/h3><p>Muayene gerekir.<\/p>/);const schema=JSON.parse(h.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);assert.equal(schema["@graph"][0]["@type"],"BlogPosting");assert.equal(schema["@graph"][1].mainEntity[0].acceptedAnswer.text,"Muayene gerekir.");assert.ok(!h.includes("__ELCI_"));});
test("editorial blocks and malicious content",()=>{const h=renderArticle({...item,data:{...item.data,title:"</script><script>evil</script>",contentMode:"visual",editorialSections:[{type:"split",heading:"Başlık",body:"Metin",image:"/cat.webp",alt:"Kedi",caption:"Çizim"},{type:"steps",items:[{item:"Adım"}]}]}});assert.match(h,/alt="Kedi"/);assert.match(h,/<ol><li>Adım<\/li><\/ol>/);assert.ok(!h.includes("</script><script>evil"));});
test("dynamic sitemap excludes inactive, includes images, no fabricated timestamps",()=>{const xml=sitemap([item,{...item,slug:"draft",published:false},item]);assert.equal((xml.match(/slug=kedi-sagligi/g)||[]).length,1);assert.ok(!xml.includes("draft"));assert.match(xml,/<image:loc>https:\/\/xn--eliveterinerklinii-8ub94i.com\/assets\/img\/uploads\/test.webp<\/image:loc>/);assert.match(xml,/<lastmod>2025-01-01T10:00:00.000Z<\/lastmod>/);assert.ok(!xml.includes("/admin"));});
test("article HTTP status and API failure",async()=>{const e={httpMethod:"GET",queryStringParameters:{slug:item.slug}};assert.equal((await articleHandler(e,mock(item))).statusCode,200);assert.equal((await articleHandler(e,mock({},404))).statusCode,404);assert.equal((await articleHandler(e,mock({},500))).statusCode,503);assert.equal((await articleHandler({...e,queryStringParameters:{slug:"../x"}},mock(item))).statusCode,404);assert.equal((await articleHandler({...e,httpMethod:"POST"},mock(item))).statusCode,405);});
test("sitemap API failure cannot erase indexed entries",async()=>{const e={httpMethod:"GET"};assert.equal((await sitemapHandler(e,mock({items:[item]}))).statusCode,200);assert.equal((await sitemapHandler(e,mock({},500))).statusCode,503);assert.equal((await sitemapHandler(e,mock({unexpected:[]}))).statusCode,503);});

test("Scientific tables, inline emphasis and safe contact links",()=>{
  const html=rich("|Tür|Sayı|\n|---|---:|\n|*Köpek*|**2**|\n|Kedi|3|\n\n[Ara](tel:+903323223220)");
  assert.equal(html.match(/<tr>/g).length,3);
  for(const s of ['scope="col"','<em>Köpek</em>','<strong>2</strong>','href="tel:+903323223220"','text-align:right'])assert.ok(html.includes(s));
  assert.doesNotMatch(rich("|A|\n|---|\n|<img>|\n\n[bad](tel:invalid)"),/<img|href=/);
});
test("Article and breadcrumb share the canonical URL",()=>{
  const html=renderArticle(item);
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])["@graph"];
  const crumbs=graph.find(x=>x["@type"]==="BreadcrumbList").itemListElement;
  assert.deepEqual(crumbs.map(x=>x.position),[1,2,3]);
  assert.equal(crumbs[2].item,graph[0].url);
  assert.ok(html.includes('rel="canonical" href="'+crumbs[2].item+'"'));
});

test("guide links are based on editorial topic and do not rewrite article content",async()=>{
 const {topicsForArticle,relatedArticlesForGuide,relatedGuidesHandler}=await import("../netlify/functions/_lib/blog-seo.mjs");
 const article={...item,slug:"kedi-kopek-asi-takvimi-gecikmesi",data:{...item.data,title:"Kedi ve köpek aşı takvimi gecikmesi",content:"## Değerlendirme\n\nDeğişmemesi gereken orijinal metin."}};
 const topics=topicsForArticle(article).map(x=>x.slug);
 assert.ok(topics.includes("asi-koruyucu-saglik")&&topics.includes("kedi-sagligi")&&topics.includes("kopek-sagligi"));
 assert.ok(!topics.includes("dogum-jinekoloji"));
 assert.ok(!topicsForArticle({...article,slug:"ic-dis-parazit",data:{title:"İç dış parazit uygulaması"}}).some(x=>x.slug==="agiz-dis-sagligi"));
 assert.ok(topicsForArticle({...article,slug:"kopeklerde-dis-tasi-temizligi",data:{title:"Köpeklerde diş taşı temizliği"}}).some(x=>x.slug==="agiz-dis-sagligi"));
 const h=renderArticle(article);assert.ok(h.includes("Değişmemesi gereken orijinal metin."));assert.ok(h.includes('href="/asi-koruyucu-saglik.html"'));
 const list=[article,{...article,slug:"draft",published:false},{...article,slug:"future",publish_at:"2099-01-01"},{...article,slug:"archived",archived:true},article];
 const links=relatedArticlesForGuide(list,"asi-koruyucu-saglik");assert.equal(links.length,1);assert.match(links[0].url,/slug=kedi-kopek-asi-takvimi-gecikmesi/);
 assert.deepEqual(relatedArticlesForGuide(list,"dogum-jinekoloji"),[]);
 const event={httpMethod:"GET",queryStringParameters:{guide:"asi-koruyucu-saglik"}};
 assert.equal((await relatedGuidesHandler(event,mock({items:list}))).statusCode,200);
 assert.equal(JSON.parse((await relatedGuidesHandler(event,mock({items:list}))).body).items.length,1);
 assert.equal((await relatedGuidesHandler({...event,queryStringParameters:{guide:"../admin"}},mock({items:list}))).statusCode,404);
 assert.equal((await relatedGuidesHandler(event,mock({},500))).statusCode,503);
});
