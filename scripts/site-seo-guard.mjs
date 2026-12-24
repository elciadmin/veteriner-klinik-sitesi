import { promises as fs } from "node:fs";
import path from "node:path";
export const ORIGIN="https://xn--eliveterinerklinii-8ub94i.com";
export const PUBLIC_PAGES={"index.html":"/","about.html":"/about","hizmetler.html":"/hizmetler.html","blog.html":"/blog.html","sss.html":"/sss.html","hasta-iliskileri.html":"/hasta-iliskileri.html","kedi-kopek-kisirlastirma.html":"/kedi-kopek-kisirlastirma.html","laboratuvar.html":"/laboratuvar.html","dogum-jinekoloji.html":"/dogum-jinekoloji.html","agiz-dis-sagligi.html":"/agiz-dis-sagligi.html","asi-koruyucu-saglik.html":"/asi-koruyucu-saglik.html","genel-muayene.html":"/genel-muayene.html","ic-hastaliklari.html":"/ic-hastaliklari.html","cerrahi-operasyonlar.html":"/cerrahi-operasyonlar.html","kedi-sagligi.html":"/kedi-sagligi.html","kopek-sagligi.html":"/kopek-sagligi.html"};
export const competingName=value=>/meram\s+veteriner\s+klini[ğg][iı]/iu.test(String(value||""));
const attr=(tag,key)=>tag.match(new RegExp("\\b"+key+"\\s*=\\s*([\"'])(.*?)\\1","i"))?.[2]||"";
const htmlEscape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function dimensions(b){
  if(b.length>=24&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.toString("ascii",12,16)==="IHDR")return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
  if(b.length>=4&&b[0]===255&&b[1]===216){
    let i=2;
    while(i+4<=b.length){
      if(b[i++]!==255)break;
      while(i<b.length&&b[i]===255)i++;
      const marker=b[i++];
      if(marker===217||marker===218)break;
      if(marker===1||(marker>=208&&marker<=215))continue;
      if(i+2>b.length)break;
      const n=b.readUInt16BE(i);
      if(n<2||i+n>b.length)break;
      if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&n>=7)return{height:b.readUInt16BE(i+3),width:b.readUInt16BE(i+5)};
      i+=n;
    }
  }
  return null;
}
const imagePath=src=>/^\/assets\/img\/[A-Za-z0-9/_\-.]+\.(?:png|jpe?g|webp|gif|svg)(?:\?[^"' ]*)?$/i.test(src)&&!src.includes("..")?src.split("?")[0]:null;
export function inspectPage(html,file){
  const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||"";
  const title=head.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  const metas=[...head.matchAll(/<meta\b[^>]*>/gi)].map(x=>x[0]);
  const description=metas.find(t=>attr(t,"name").toLowerCase()==="description");
  const canonical=[...head.matchAll(/<link\b[^>]*>/gi)].map(x=>x[0]).filter(t=>attr(t,"rel")==="canonical");
  const headings=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const problems=[];
  if(!title||!title.includes("Elçi Veteriner Kliniği"))problems.push("Missing branded title");
  if(!description||!attr(description,"content"))problems.push("Missing description");
  if(canonical.length!==1||attr(canonical[0]||"","href")!==ORIGIN+PUBLIC_PAGES[file])problems.push("Incorrect canonical");
  if(headings.length!==1)problems.push("Expected one H1");
  if([title,attr(description||"","content"),...headings.map(x=>x[1].replace(/<[^>]*>/g,"")),...metas.filter(t=>["og:title","og:description"].includes(attr(t,"property"))).map(t=>attr(t,"content"))].some(competingName))problems.push("Competing clinic name in page identity");
  return{title,description:attr(description||"","content"),problems};
}

const CLINIC_ID=ORIGIN+"/#klinik";
const CLINIC_PROFILES=[
  "https://www.facebook.com/profile.php?id=61596914184066",
  "https://www.instagram.com/elcivetklinigi",
  "https://www.youtube.com/channel/UCj2kiAEEF2LyKko9P78RGPQ",
  "https://www.google.com/maps?cid=6877761339064229587",
  "https://yandex.com.tr/maps/org/elci_veteriner_klinigi/19011128459/"
];
const DIRECT_GUIDES=[
 ["Kedi ve Köpek Kısırlaştırma","kedi-kopek-kisirlastirma.html"],
 ["Hemogram, Biyokimya ve Laboratuvar","laboratuvar.html"],
 ["Kedi ve Köpek Doğum ve Jinekoloji","dogum-jinekoloji.html"],
 ["Kedi ve Köpek Ağız ve Diş Sağlığı","agiz-dis-sagligi.html"],
 ["Kedi ve Köpek Aşı ve Koruyucu Sağlık","asi-koruyucu-saglik.html"],
 ["Kedi ve Köpek Genel Muayene", "genel-muayene.html"],
 ["Kedi ve Köpek İç Hastalıkları", "ic-hastaliklari.html"],
 ["Kedi ve Köpek Cerrahi Değerlendirme", "cerrahi-operasyonlar.html"]
];
const serviceId=file=>ORIGIN+"/"+file+"#service";
const SERVICE_ANCHORS=[
 ["Cerrahi Operasyonlar ve Kısırlaştırma","cerrahi"],
 ["İç Hastalıkları","ic-hastaliklari"],
 ["Muayene ve Koruyucu Hekimlik","koruyucu"],
 ["Ağız ve Diş Sağlığı","agiz-dis"],
 ["Laboratuvar ve Görüntüleme Yönlendirmesi","ic-hastaliklari"],
 ["Endokrinoloji","endokrinoloji"],["Üroloji","uroloji"],
 ["Kardiyoloji Değerlendirmesi","kardiyoloji"],["Dermatoloji","dermatoloji"],
 ["Göz Hastalıkları","goz"],["Ortopedi","ortopedi"],
 ["Doğum ve Jinekoloji","dogum-jinekoloji"],
 ["Fizik Tedavi ve Rehabilitasyon","ftr"],
 ["Acil Ön Değerlendirme ve İlk Müdahale","acil"],["Konaklama","konaklama"]
];
// A single, stable clinic entity across public pages. Existing clinical content and
// consent controls are untouched; only confirmed public business details are used.
export function normalizeClinicSchema(html,file){
  const serviceAnchors=new Map(SERVICE_ANCHORS);
  function visit(node){
    if(Array.isArray(node)){node.forEach(visit);return;}
    if(!node||typeof node!=="object")return;
    if(node["@id"]===ORIGIN+"/#clinic")node["@id"]=CLINIC_ID;
    const types=Array.isArray(node["@type"])?node["@type"]:[node["@type"]];
    const isClinic=types.includes("VeterinaryCare")&&node.name==="Elçi Veteriner Kliniği";
    if(isClinic){
      node["@id"]=CLINIC_ID;
      if(node.url||node.address)node.url=ORIGIN+"/";
      if(node.telephone)node.telephone="+903323223220";
      if(node.address?.["@type"]==="PostalAddress"){
        node.address.streetAddress="Havzan Mah. Yeni Meram Cad. No:17/1";
        node.address.postalCode="42090";
      }
      if(node.address){
        // Coordinates are the public Google Maps marker we verified for the clinic.
        node.geo={"@type":"GeoCoordinates",latitude:37.8693662,longitude:32.4734638};
        node.sameAs=[...new Set([...(Array.isArray(node.sameAs)?node.sameAs:[]),...CLINIC_PROFILES])];
        node.hasMap="https://www.google.com/maps?cid=6877761339064229587";
      }
      if(file==="hizmetler.html"){
        for(const offer of node.hasOfferCatalog?.itemListElement||[]){
          const service=offer.itemOffered, anchor=serviceAnchors.get(service?.name);
          if(!anchor)continue;
          if(!html.includes('id="'+anchor+'"'))throw Error("Missing service anchor: "+anchor);
          service.url=ORIGIN+"/hizmetler.html#"+anchor;
          service.provider={"@id":CLINIC_ID};
        }
      }
      if(file==="index.html"||file==="hizmetler.html"){
        node.hasOfferCatalog??={"@type":"OfferCatalog",name:"Kedi ve Köpek Hizmetleri",itemListElement:[]};
        node.hasOfferCatalog.itemListElement??=[];
        for(const [name,guide] of DIRECT_GUIDES){
          if(!html.includes('href="/'+guide+'"'))throw Error("Missing public guide link: "+guide);
          if(!node.hasOfferCatalog.itemListElement.some(o=>o.itemOffered?.["@id"]===serviceId(guide))){
            node.hasOfferCatalog.itemListElement.push({"@type":"Offer",itemOffered:{"@type":"Service","@id":serviceId(guide),name,url:ORIGIN+"/"+guide,provider:{"@id":CLINIC_ID}}});
          }
        }
      }
    }
    if(types.includes("Service")&&DIRECT_GUIDES.some(([,guide])=>file===guide)&&node.url===ORIGIN+"/"+file){
      node["@id"]=serviceId(file);
      node.provider={"@id":CLINIC_ID};
    }
    for(const value of Object.values(node))visit(value);
  }
  return html.replace(/(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi,(tag,open,raw,close)=>{
    let data;
    try{data=JSON.parse(raw);}catch(error){throw Error(file+": invalid JSON-LD: "+error.message);}
    visit(data);
    // The clinic's identifier and primary URL should not become the services page.
    // Represent that existing page separately, linked to the same clinic entity.
    if(file==="hizmetler.html"&&data["@type"]==="VeterinaryCare"){
      const {"@context":context,...clinic}=data;
      data={"@context":context,"@graph":[clinic,{
        "@type":"WebPage","@id":ORIGIN+"/hizmetler.html#webpage",url:ORIGIN+"/hizmetler.html",
        name:"Hizmetlerimiz | Elçi Veteriner Kliniği",inLanguage:"tr-TR",
        isPartOf:{"@id":ORIGIN+"/#website"},about:{"@id":CLINIC_ID}
      }]};
    }
    return open+"\n"+JSON.stringify(data).replace(/</g,"\\u003c")+"\n"+close;
  });
}

export async function optimizePublicPage(html,file,dist){
  html=normalizeClinicSchema(html,file);
  if(competingName(html))throw Error(file+": competing business name in public HTML");
  const imageTags=[...html.matchAll(/<img\b[^>]*>/gi)];
  const known=new Map();
  for(const m of imageTags){
    const tag=m[0],src=imagePath(attr(tag,"src"));
    if(!src||known.has(src))continue;
    const b=await fs.readFile(path.join(dist,src.slice(1)));
    known.set(src,dimensions(b));
  }
  // Preserve existing responsive/logo layout: only add intrinsic dimensions where both are absent.
  html=html.replace(/<img\b[^>]*>/gi,tag=>{
    const src=imagePath(attr(tag,"src"));
    if(!src)return tag;
    if(!/\balt\s*=/i.test(tag))throw Error(file+": missing alt on "+src);
    const d=known.get(src);
    if(d?.width&&d?.height&&!/\b(?:width|height)\s*=/i.test(tag))tag=tag.replace(/\/?>$/,end=>' width="'+d.width+'" height="'+d.height+'"'+end);
    return tag;
  });
  const logo="/assets/img/uploads/elci-logo.png", logoUrl=ORIGIN+logo, d=known.get(logo);
  // Social metadata accurately identifies the actual brand logo, without altering its file or design.
  if(/property=["']og:image["']/i.test(html)&&html.includes(logoUrl)){
    const extra=[];
    if(!/property=["']og:image:alt["']/i.test(html))extra.push('<meta property="og:image:alt" content="Elçi Veteriner Kliniği logosu">');
    if(d?.width&&d?.height){
      if(!/property=["']og:image:width["']/i.test(html))extra.push('<meta property="og:image:width" content="'+d.width+'">');
      if(!/property=["']og:image:height["']/i.test(html))extra.push('<meta property="og:image:height" content="'+d.height+'">');
    }
    html=html.replace(/<\/head>/i,extra.join("\n")+"\n</head>");
  }
  if(file==="hasta-iliskileri.html"&&!/property=["']og:title["']/i.test(html)){
    const title="Randevu ve Hasta İlişkileri | Elçi Veteriner Kliniği";
    html=html.replace(/<\/head>/i,'<meta property="og:type" content="website"><meta property="og:title" content="'+htmlEscape(title)+'"><meta property="og:description" content="Online randevu talebi, iletişim ve hasta ilişkileri."><meta property="og:url" content="'+ORIGIN+'/hasta-iliskileri.html"><meta property="og:image" content="'+logoUrl+'"><meta property="og:image:alt" content="Elçi Veteriner Kliniği logosu">'+(d?.width&&d?.height?'<meta property="og:image:width" content="'+d.width+'"><meta property="og:image:height" content="'+d.height+'">':'')+'</head>');
  }
  const check=inspectPage(html,file);
  if(check.problems.length)throw Error(file+": "+check.problems.join("; "));
  return{html,images:[...known.keys()],title:check.title,description:check.description};
}
