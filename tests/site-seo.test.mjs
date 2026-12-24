import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dimensions,inspectPage,competingName,PUBLIC_PAGES,normalizeClinicSchema} from "../scripts/site-seo-guard.mjs";
import {listData,renderListing,listingHandler} from "../netlify/functions/_lib/blog-list.mjs";
import {sitemap} from "../netlify/functions/_lib/blog-seo.mjs";
const origin="https://xn--eliveterinerklinii-8ub94i.com";
const template='<html><head><title>Veteriner Blogu | Elçi Veteriner Kliniği</title><meta name="description" content="Bilgi rehberleri"><link href="'+origin+'/blog.html" rel="canonical"></head><body><h1>Blog</h1><p class="muted">Yazılar yükleniyor…</p><nav id="blogPagination"></nav></body></html>';
const item={slug:"kedi",published:true,publish_at:"2025-01-01",data:{title:"Kedi sağlığı",summary:"Bilgi",cover:"/assets/img/kedi.webp",coverAlt:"Kedi çizimi"}};
test("brand guard distinguishes geography from competing name",()=>{assert.ok(competingName("Konya Meram Veteriner Kliniği"));assert.ok(!competingName("Elçi Veteriner Kliniği | Meram / Konya"));assert.equal(inspectPage(template,"blog.html").problems.length,0);});
test("actual PNG and JPEG dimensions",()=>{const b=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(b);b.write("IHDR",12);b.writeUInt32BE(800,16);b.writeUInt32BE(400,20);assert.deepEqual(dimensions(b),{width:800,height:400});const j=Buffer.from([255,216,255,192,0,7,8,0,50,0,100]);assert.deepEqual(dimensions(j),{width:100,height:50});assert.equal(dimensions(Buffer.alloc(4)),null);});
test("server list contains crawlable links, excludes drafts and unsafe HTML",()=>{const posts=listData([item,{...item,slug:"draft",published:false},{...item,slug:"x",data:{...item.data,title:"</script><script>evil</script>"}}]);assert.equal(posts.length,2);const html=renderListing(template,posts);assert.match(html,/href="https:\/\/xn--eliveterinerklinii-8ub94i.com\/blog-post.html\?slug=kedi"/);assert.ok(html.includes('alt="Kedi çizimi"'));assert.ok(!html.includes("</script><script>evil"));assert.ok(!html.includes("slug=draft"));});
test("pagination has canonical and crawlable links",()=>{const posts=listData(Array.from({length:8},(_,i)=>({...item,slug:"kedi"+i})));const html=renderListing(template,posts,2);assert.ok(html.includes(origin+"/blog.html?page=2"));assert.ok(html.includes('href="/blog.html"'));assert.ok(html.includes("slug=kedi6"));});
test("static images and dynamic article images included",()=>{const x=sitemap([item],{"/":["/assets/img/uploads/elci-logo.png"]});assert.match(x,/<image:loc>https:\/\/xn--eliveterinerklinii-8ub94i.com\/assets\/img\/uploads\/elci-logo.png<\/image:loc>/);assert.match(x,/slug=kedi/);});
test("listing HTTP status",async()=>{const mock=(data,status=200)=>async()=>new Response(JSON.stringify(data),{status});const e={httpMethod:"GET",queryStringParameters:{}};assert.equal((await listingHandler(e,template,mock({items:[item]}))).statusCode,200);assert.equal((await listingHandler({...e,queryStringParameters:{page:"2"}},template,mock({items:[]}))).statusCode,404);assert.equal((await listingHandler(e,template,mock({},500))).statusCode,503);});

test("public site links and structured data point to the verified clinic Facebook page",()=>{
  const page="https://www.facebook.com/profile.php?id=61596914184066";
  for(const file of Object.keys(PUBLIC_PAGES)){
    const html=readFileSync(new URL("../"+file,import.meta.url),"utf8");
    assert.ok(html.includes('aria-label="Facebook" href="'+page+'"'),file+" has the correct business link");
    assert.ok(!html.includes("https://www.facebook.com/elcivetklinigi"),file+" does not link to the old personal profile");
    const normalized=normalizeClinicSchema(html,file);
    assert.ok(!normalized.includes("https://www.facebook.com/elcivetklinigi"),file+" structured data excludes the old profile");
  }
});

test("eight service pages are crawlable, distinct and connected to the live appointment form",()=>{
 const files=["kedi-kopek-kisirlastirma","laboratuvar","dogum-jinekoloji","agiz-dis-sagligi","asi-koruyucu-saglik","genel-muayene","ic-hastaliklari","cerrahi-operasyonlar"];
 const urls=sitemap([]), hub=readFileSync(new URL("../hizmetler.html",import.meta.url),"utf8"),home=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const titles=new Set(),descriptions=new Set();
 for(const slug of files){
   const file=slug+".html", h=readFileSync(new URL("../"+file,import.meta.url),"utf8");
   const result=inspectPage(h,file);assert.deepEqual(result.problems,[]);
   titles.add(result.title);descriptions.add(result.description);
   assert.ok(urls.includes("<loc>"+origin+"/"+file+"</loc>"));
   assert.ok(hub.includes('href="/'+file+'"')&&home.includes('href="/'+file+'"'));
   assert.ok(h.includes("hasta-iliskileri.html?hizmet="+slug+"#online-randevu"));
   assert.ok(h.includes("24 saat kesintisiz acil servis değildir"));
   const data=JSON.parse(h.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
   assert.equal(data["@graph"][0].url,origin+"/"+file);
 }
 assert.equal(titles.size,8);assert.equal(descriptions.size,8);
});

test("service graph links every guide to the actual Elçi entity, no competing identity",()=>{
 const files=["kedi-kopek-kisirlastirma","laboratuvar","dogum-jinekoloji","agiz-dis-sagligi","asi-koruyucu-saglik","genel-muayene","ic-hastaliklari","cerrahi-operasyonlar"];
 const source=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
 for(const file of Object.keys(PUBLIC_PAGES))assert.equal(competingName(source(file)),false,file);
 for(const file of ["index.html","hizmetler.html"]){
  const h=normalizeClinicSchema(source(file),file);
  const json=[...h.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>JSON.parse(m[1]));
  const clinic=json.flatMap(x=>x["@graph"]||[x]).find(x=>x["@id"]===origin+"/#klinik");
  assert.ok(clinic);assert.deepEqual(clinic.geo,{"@type":"GeoCoordinates",latitude:37.8693662,longitude:32.4734638});
  for(const slug of files){
   const id=origin+"/"+slug+".html#service",offer=clinic.hasOfferCatalog.itemListElement.find(o=>o.itemOffered?.["@id"]===id);
   assert.ok(offer,slug);assert.equal(offer.itemOffered.provider["@id"],origin+"/#klinik");
   const h=normalizeClinicSchema(source(slug+".html"),slug+".html");
   assert.ok(h.includes(JSON.stringify("@id")+":"+JSON.stringify(id)));
  }
 }
});

test("dedicated cat and dog guides expose genuine patient-specific booking paths",()=>{
 const files=[["kedi-sagligi","kedi"],["kopek-sagligi","kopek"]],xml=sitemap([]);
 const source=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
 for(const [slug,species] of files){
  const h=source(slug+".html");assert.deepEqual(inspectPage(h,slug+".html").problems,[]);
  assert.ok(xml.includes("<loc>"+origin+"/"+slug+".html</loc>"));
  assert.ok(source("index.html").includes('href="/'+slug+'.html"'));
  assert.ok(source("hizmetler.html").includes('href="/'+slug+'.html"'));
  assert.ok(h.includes("hizmet=genel-muayene&amp;tur="+species+"#online-randevu"));
  const schema=JSON.parse(h.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
  assert.equal(schema["@graph"][0]["@type"],"WebPage");
 }
});
