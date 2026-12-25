// Meta first-party API docs, 2026-12-25:
// https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media
// https://developers.facebook.com/documentation/video-api/guides/reels-publishing
// https://developers.facebook.com/documentation/video-api/page-stories-api
// https://developers.facebook.com/docs/graph-api/reference/page/photos/
const MB=1024*1024;
const format=(label,min,max,media,limits={})=>Object.freeze({label,min,max,media,...limits});
export const META_FORMATS=Object.freeze({
 instagram:Object.freeze({
  photo:format('Instagram fotoğraf',1,1,['image'],{ratio:'feed',maxImage:8*MB}),
  reel:format('Instagram Reels',1,1,['video'],{ratio:'vertical',minDuration:3,maxDuration:900,maxVideo:300*MB}),
  story:format('Instagram Hikâye',1,1,['image','video'],{ratio:'vertical',maxImage:8*MB,minDuration:3,maxDuration:60,maxVideo:100*MB}),
  carousel:format('Instagram kaydırmalı',2,10,['image','video'],{ratio:'feed',maxImage:8*MB,minDuration:3,maxDuration:60,maxVideo:100*MB})
 }),
 facebook:Object.freeze({
  feed:format('Facebook gönderisi',0,1,['image','video'],{ratio:'any',maxImage:10*MB,minDuration:1,maxDuration:900,maxVideo:80*MB}),
  reel:format('Facebook Reels',1,1,['video'],{ratio:'vertical',minDuration:3,maxDuration:90,maxVideo:80*MB}),
  story:format('Facebook Hikâye',1,1,['image','video'],{ratio:'vertical',maxImage:10*MB,minDuration:3,maxDuration:60,maxVideo:80*MB}),
  multiphoto:format('Facebook çok fotoğraflı gönderi',2,10,['image'],{ratio:'feed',maxImage:10*MB})
 })
});
// Deliberate conservative app cap: 10 carousel entries until the live Graph API version and account are checked.
// A 9:16 output is a design policy for cross-platform sharing, even where the API accepts other ratios.
const validNumber=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const safeUrl=(raw,origins)=>{
 const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.hash||!origins.includes(u.origin))throw Error('Medya yalnız izinli HTTPS yayın deposundan alınabilir');return u.href;
};
export function validateMetaFormat(input,{allowedMediaOrigins=[]}={}){
 const r=META_FORMATS[input?.channel]?.[input?.format];
 if(!r)throw Error('Desteklenmeyen platform veya yayın türü');
 const caption=String(input.caption??'');if(Array.from(caption).length>(input.channel==='instagram'?2200:5000))throw Error('Metin uzunluğu geçersiz');
 if(input.format==='story'&&caption.trim())throw Error('Hikâye metni görsel/video içine hazırlanmalı; API açıklaması gönderilmez');
 if(!Array.isArray(input.media)||input.media.length<r.min||input.media.length>r.max)throw Error('Medya adedi geçersiz');
 const seen=new Set();
 const media=input.media.map(m=>{
  if(!m||!r.media.includes(m.kind)||!validNumber(m.width,320,7680)||!validNumber(m.height,320,7680)||!Number.isSafeInteger(m.bytes)||m.bytes<1)throw Error('Doğrulanmış medya bilgisi gerekli');
  const url=safeUrl(m.url,allowedMediaOrigins);if(seen.has(url))throw Error('Medya sırası yinelenen dosya içeremez');seen.add(url);
  const ratio=m.width/m.height;
  if(r.ratio==='vertical'&&Math.abs(ratio-9/16)>0.015)throw Error('Reels ve Hikâye için 9:16 dikey çıktı gerekli');
  if(r.ratio==='feed'&&(ratio<0.8-0.005||ratio>1.91+0.005))throw Error('Akış görseli 4:5 ile 1.91:1 aralığında olmalı');
  if(m.kind==='image'){if(m.mime!=='image/jpeg'||m.bytes>r.maxImage)throw Error('Görseller JPEG ve boyut sınırı içinde olmalı')}
  if(m.kind==='video'){
   if(m.mime!=='video/mp4'||m.videoCodec!=='h264'||m.audioCodec&&m.audioCodec!=='aac'||!validNumber(m.fps,24,60)||!validNumber(m.durationSeconds,r.minDuration,r.maxDuration)||m.bytes>r.maxVideo)throw Error('MP4/H.264 video, süre/FPS ve boyut sınırları gerekli');
   if(r.ratio==='vertical'&&(m.width<540||m.height<960))throw Error('Dikey video en az 540×960 olmalı');
  }
  return {kind:m.kind,url,mime:m.mime,bytes:m.bytes,width:m.width,height:m.height,...(m.kind==='video'?{durationSeconds:m.durationSeconds,fps:m.fps,videoCodec:m.videoCodec,audioCodec:m.audioCodec||null}:{})};
 });
 if(input.channel==='instagram'&&input.format==='carousel'&&media.some(m=>Math.abs(m.width/m.height-media[0].width/media[0].height)>0.015))throw Error('Kaydırmalı gönderinin tüm kartları aynı oranda olmalı');
 if(input.channel==='facebook'&&input.format==='reel'&&input.sharingDisclosureAccepted!==true)throw Error('Facebook Reels herkese açık paylaşım onayı gerekli');
 return {channel:input.channel,format:input.format,caption,media,aiDisclosure:input.aiDisclosure===true};
}
const step=(key,op,args={},kind='mutation')=>({key,op,args,kind});
export function buildMetaFormatPlan(input,policy){
 const p=validateMetaFormat(input,policy),steps=[];
 const s=(key,op,args,kind)=>steps.push(step(key,op,args,kind));
 const wait=(key,ref)=>s(key,'status',{ref},'read');
 if(p.channel==='instagram'){
  if(p.format==='carousel'){
   for(const [i,m] of p.media.entries()){
    const k='child-'+i;s(k,'ig.container',{type:m.kind==='video'?'VIDEO':'IMAGE',media:m.url,carouselItem:true});wait(k+'-ready',k);
   }
   s('parent','ig.carousel',{children:p.media.map((_,i)=>'child-'+i),caption:p.caption});wait('parent-ready','parent');s('publish','ig.publish',{ref:'parent'});
  }else{
   const m=p.media[0],type=p.format==='story'?'STORIES':p.format==='reel'?'REELS':'IMAGE';
   s('container','ig.container',{type,media:m.url,kind:m.kind,caption:p.format==='story'?'':p.caption});wait('ready','container');s('publish','ig.publish',{ref:'container'});
  }
 }else if(p.format==='multiphoto'){
  for(const [i,m] of p.media.entries())s('photo-'+i,'fb.photo.upload',{url:m.url,published:false});
  s('publish','fb.feed.multiphoto',{photos:p.media.map((_,i)=>'photo-'+i),caption:p.caption});
 }else if((p.format==='story'||p.format==='reel')&&p.media[0].kind==='video'){
  const edge=p.format==='story'?'video_stories':'video_reels';s('start','fb.video.start',{edge});s('upload','fb.video.upload',{ref:'start',url:p.media[0].url});wait('ready','start');s('publish','fb.video.finish',{edge,ref:'start',caption:p.format==='story'?'':p.caption,aiDisclosure:p.aiDisclosure});s('verify','fb.video.verify',{ref:'start',result:'publish',edge},'read');
 }else if(p.format==='story'){
  if(p.caption.trim())throw Error('Hikâye metni görsele eklenmeli');s('photo','fb.photo.upload',{url:p.media[0].url,published:false});s('publish','fb.story.photo',{ref:'photo'});
 }else{
  s('publish','fb.feed',{caption:p.caption,media:p.media[0]||null});
 }
 return {version:1,channel:p.channel,format:p.format,steps};
}
