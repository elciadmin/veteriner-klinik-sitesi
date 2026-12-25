import {readLargeApprovedAsset} from './_shared/publisher-large-media-core.mjs';
import { schedulingEnabled } from "./_shared/publisher-schedule-flags.mjs";
import { SCHEDULED_CHANNELS } from "./_shared/publisher-scheduled-dispatch.mjs";
import { uploadYouTubeVideo } from "./_shared/publisher-youtube.mjs";
import { advanceInstagram } from "./_shared/publisher-instagram-job.mjs";
import { safeRemoteMediaUrl } from "./_shared/publisher-media-url.mjs";
import { createHash, randomUUID } from "node:crypto";
import { listSchedules, cancelSchedule, schedulePublication, validSchedule } from "./_shared/publisher-schedule.mjs";
import { getStore } from "@netlify/blobs";
import { getUser, verifyRequestOrigin } from "@netlify/identity";
import { loadOAuthSecret } from "./_shared/publisher-oauth-store.mjs";
import { PUBLISHER_RULES, effectiveChannelPayload, validatePublisherPayload } from "./_shared/publisher-rules.mjs";

const RUNTIME_API = "https://elci-content-api.elcivetklinik.workers.dev";
const MAX_REMOTE_MEDIA = 80 * 1024 * 1024;
const PUBLISH_STORE_NAME = "elci-publisher-v1";

const json = (data, status = 200) => Response.json(data, {
  status,
  headers: {
    "Cache-Control": "no-store, private",
    "X-Content-Type-Options": "nosniff"
  }
});

const clean = (value, max = 5000) => String(value ?? "")
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
  .trim()
  .slice(0, max);

const allowedEmails = () => String(process.env.ADMIN_EMAILS || "")
  .split(",").map(v => v.trim().toLowerCase()).filter(Boolean);

async function authorize() {
  const user = await getUser();
  if (!user) return { error: json({ error: "Giriş gerekli" }, 401) };
  const roles = Array.isArray(user.roles) ? user.roles : [];
  const allowed = roles.some(role => ["admin", "editor", "yayin"].includes(role))
    || allowedEmails().includes(String(user.email || "").toLowerCase());
  if (!allowed) return { error: json({ error: "Bu hesap yayın yapmaya yetkili değil" }, 403) };
  return { user };
}

const envReady = (...names) => names.every(name => Boolean(String(process.env[name] || "").trim()));
const mediaKind = url => {
  if (!url) return "none";
  let value = String(url).toLowerCase().split("?")[0];
  // The internal uploader uses ?id=<uuid>.mp4; its pathname has no extension.
  // Respect that ID only for our own media endpoint, not for arbitrary URLs.
  try {
    const parsed = new URL(String(url));
    if (parsed.origin === "https://xn--eliveterinerklinii-8ub94i.com" && parsed.pathname === "/.netlify/functions/evos-large-media") return /\.mp4$/i.test(parsed.searchParams.get("id") || "") ? "video" : "unknown";
    if (parsed.pathname === "/.netlify/functions/publisher-media") {
      const uploadedId = parsed.searchParams.get("id") || "";
      if (/^[0-9a-z._-]{8,180}$/i.test(uploadedId)) value = uploadedId.toLowerCase();
    }
  } catch { /* Keep the pathname-only fallback for malformed URLs. */ }
  if (/\.(mp4|mov|m4v|webm)$/.test(value)) return "video";
  if (/\.(jpg|jpeg|png|webp)$/.test(value)) return "image";
  return "unknown";
};

async function connectionSecrets() {
  const [meta,google] = await Promise.all([
    loadOAuthSecret("meta"),
    loadOAuthSecret("google")
  ]);
  return {meta,google};
}

export async function scheduledAccountStamp(channels) {
  const {meta,google}=await connectionSecrets();
  const m=meta?.selectedPage;
  const ids=[];
  if(channels.includes("facebook") || channels.includes("instagram")) {
    if(!m?.id || !m.pageAccessToken)throw Error("Meta hesabı bağlı değil");
    ids.push(["meta",m.id]);
    if(channels.includes("instagram")){
      if(!m.instagramBusinessAccountId)throw Error("Instagram hesabı bağlı değil");
      ids.push(["instagram",m.instagramBusinessAccountId]);
    }
  }
  if(channels.includes("youtube")){
    if(!google?.refreshToken || !google.connectedAt)throw Error("YouTube hesabı bağlı değil");
    // Moving or reconnecting the Google grant holds the job instead of
    // silently assigning it to whichever channel is now connected.
    ids.push(["youtube",google.connectedAt,google.actor||""]);
  }
  return createHash("sha256").update(JSON.stringify(ids)).digest("hex");
}

export async function channelStatus() {
  const {meta,google}=await connectionSecrets();
  const selectedMeta=meta?.selectedPage||null;
  const facebookReady=Boolean(selectedMeta?.id&&selectedMeta?.pageAccessToken);
  const instagramReady=Boolean(facebookReady&&selectedMeta?.instagramBusinessAccountId);
  const googleReady=Boolean(google?.refreshToken);
  const gbpReady=Boolean(googleReady&&google?.gbp?.ready&&google?.gbp?.selected?.accountId&&google?.gbp?.selected?.locationId);
  return {
    website: {
      ready: envReady("ELCI_RUNTIME_ADMIN_TOKEN"),
      label: "Web sitesi (Blog)",
      detail: envReady("ELCI_RUNTIME_ADMIN_TOKEN") ? "Runtime CMS bağlı" : "Runtime CMS anahtarı eksik"
    },
    facebook: {
      ready: facebookReady,
      label: "Facebook",
      detail: facebookReady ? "Meta Sayfası OAuth ile bağlı" : "Meta bağlantısı bekleniyor"
    },
    instagram: {
      ready: instagramReady,
      label: "Instagram",
      detail: instagramReady ? "Instagram Professional OAuth ile bağlı" : (facebookReady ? "Bağlı sayfada Instagram Professional hesabı yok" : "Instagram bağlantısı bekleniyor")
    },
    youtube: {
      ready: googleReady,
      label: "YouTube",
      detail: googleReady ? "Google OAuth bağlı" : "YouTube OAuth bağlantısı bekleniyor"
    },
    gmb: {
      ready: gbpReady,
      label: "Google İşletme",
      detail: gbpReady ? "GBP API ve konum bağlı" : (googleReady ? (google?.gbp?.error || "GBP API erişimi/onayı bekleniyor") : "Google OAuth bağlantısı bekleniyor")
    }
  };
}

const slugify = value => String(value || "yayin")
  .toLocaleLowerCase("tr-TR")
  .replace(/ç/g,"c").replace(/ğ/g,"g").replace(/ı/g,"i").replace(/ö/g,"o").replace(/ş/g,"s").replace(/ü/g,"u")
  .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80) || "yayin";

async function runtimeCall(path, body) {
  const token = process.env.ELCI_RUNTIME_ADMIN_TOKEN;
  if (!token) throw new Error("Runtime CMS bağlantısı yok");
  const response = await fetch(RUNTIME_API + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || "Runtime CMS işlemi başarısız");
  return data;
}

async function publishWebsite(payload) {
  const slug = slugify(payload.title) + "-" + randomUUID();
  const now = new Date().toISOString();
  const kind = mediaKind(payload.mediaUrl);
  const mediaUrl = payload.mediaUrl ? safeRemoteMediaUrl(payload.mediaUrl) : "";
  const compact = payload.text.replace(/\s+/g, " ").trim();
  const chars = Array.from(compact);
  const summary = chars.length > 180 ? chars.slice(0, 177).join("").trimEnd() + "…" : compact;
  const data = {
    title: payload.title,
    summary,
    content: payload.text,
    category: "Genel",
    species: "Genel",
    tags: [],
    featured: false,
    date: now,
    publishAt: now,
    unpublishAt: null,
    cover: kind === "image" ? mediaUrl : "",
    videoUrl: kind === "video" ? mediaUrl : "",
    source: "elci-yayin-merkezi"
  };
  await runtimeCall("/admin/create", { type: "blog", slug, data });
  await runtimeCall("/admin/publish", { type: "blog", slug, publish_at: now, unpublish_at: null });
  // Confirm that the public blog reader can actually retrieve the new post.
  const response = await fetch(RUNTIME_API + "/content/blog/" + encodeURIComponent(slug), { cache: "no-store" });
  if (!response.ok) throw new Error("Blog yayın isteği gönderildi ancak görünürlük doğrulanamadı; tekrar göndermeden blogu kontrol edin.");
  const item = await response.json().catch(() => null);
  if (item?.slug !== slug || item?.type !== "blog" || item?.published !== true) {
    throw new Error("Blog yayın sonucu doğrulanamadı; tekrar göndermeden blogu kontrol edin.");
  }
  return { id: slug, url: "/blog-post.html?slug=" + encodeURIComponent(slug) };
}

const metaBase = () => "https://graph.facebook.com/" + encodeURIComponent(clean(process.env.META_GRAPH_VERSION || "v26.0",20));

async function metaCredentials() {
  const meta=await loadOAuthSecret("meta");
  const selected=meta?.selectedPage||null;
  return {
    pageId:clean(selected?.id || process.env.META_PAGE_ID,120),
    pageAccessToken:clean(selected?.pageAccessToken || process.env.META_PAGE_ACCESS_TOKEN,5000),
    instagramBusinessAccountId:clean(selected?.instagramBusinessAccountId || process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID,120)
  };
}

async function metaPost(path, params, accessToken) {
  const body = new URLSearchParams({ ...params, access_token: accessToken || "" });
  const response = await fetch(metaBase() + "/" + path, { method:"POST", body, cache:"no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) throw new Error((data.error && data.error.message) || "Meta API işlemi başarısız");
  return data;
}

async function publishFacebook(payload) {
  const credentials=await metaCredentials();
  const pageId = credentials.pageId;
  if(!pageId||!credentials.pageAccessToken) throw new Error("Facebook bağlantısı yok");
  const kind = mediaKind(payload.mediaUrl);
  if (kind === "image") {
    const data = await metaPost(pageId + "/photos", { url:payload.mediaUrl, caption:payload.text },credentials.pageAccessToken);
    return { id:data.post_id || data.id || "" };
  }
  if (kind === "video") {
    const data = await metaPost(pageId + "/videos", { file_url:payload.mediaUrl, description:payload.text, title:payload.title },credentials.pageAccessToken);
    return { id:data.id || "" };
  }
  const params = { message:payload.text };
  if (payload.mediaUrl) params.link = payload.mediaUrl;
  const data = await metaPost(pageId + "/feed", params,credentials.pageAccessToken);
  return { id:data.id || "" };
}

async function publishInstagram(payload, context = {}) {
  const { publicationId }=context;
  if (!publicationId) throw new Error("Instagram güvenli yayın kaydı gerekli; planlanmış yayın kapalı.");
  const credentials=await metaCredentials();
  const accountId=credentials.instagramBusinessAccountId;
  const accessToken=credentials.pageAccessToken;
  if (!accountId || !accessToken) throw new Error("Instagram bağlantısı yok");
  const kind=mediaKind(payload.mediaUrl);
  if (!payload.mediaUrl || !["image","video"].includes(kind)) throw new Error("Instagram için görsel veya video URL'si gerekli");
  const result=await advanceInstagram({
    store:context.scheduledJournal??publicationStore(),requestId:publicationId,accountId,
    create:()=>metaPost(accountId+"/media",kind==="video"
      ?{media_type:"REELS",video_url:payload.mediaUrl,caption:payload.text}
      :{image_url:payload.mediaUrl,caption:payload.text},accessToken),
    status:async id=>{
      const query=new URLSearchParams({fields:"status_code,status",access_token:accessToken});
      const response=await fetch(metaBase()+"/"+encodeURIComponent(id)+"?"+query,{cache:"no-store"});
      const data=await response.json().catch(()=>({}));
      if(!response.ok || data.error) throw new Error("Instagram medya durumu sorgulanamadı");
      return data.status_code;
    },
    publish:id=>metaPost(accountId+"/media_publish",{creation_id:id},accessToken)
  });
  if (result.id) return result;
  return {...result,ok:false,error:result.pending
    ?"Instagram videoyu işliyor; aynı yüklemenin durumunu kontrol edin."
    :result.uncertain?"Instagram sonucu doğrulanamadı; tekrar göndermeden önce Instagram’ı kontrol edin."
    :"Instagram yüklemesi başarısız oldu veya süresi doldu."};
}

async function googleAccessToken() {
  const google=await loadOAuthSecret("google");
  const refreshToken=clean(google?.refreshToken || process.env.GOOGLE_OAUTH_REFRESH_TOKEN,5000);
  if(!refreshToken) throw new Error("Google hesabı bağlı değil");
  const body = new URLSearchParams({
    client_id:process.env.GOOGLE_OAUTH_CLIENT_ID || "",
    client_secret:process.env.GOOGLE_OAUTH_CLIENT_SECRET || "",
    refresh_token:refreshToken,
    grant_type:"refresh_token"
  });
  const response = await fetch("https://oauth2.googleapis.com/token",{method:"POST",body,cache:"no-store"});
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) throw new Error(data.error_description || data.error || "Google OAuth yenilenemedi");
  return data.access_token;
}

async function publishGmb(payload) {
  const token = await googleAccessToken();
  const google=await loadOAuthSecret("google");
  const accountId = clean(google?.gbp?.selected?.accountId || process.env.GBP_ACCOUNT_ID,120);
  const locationId = clean(google?.gbp?.selected?.locationId || process.env.GBP_LOCATION_ID,120);
  if(!accountId||!locationId) throw new Error("Google İşletme konumu bağlı değil");
  const body = { languageCode:"tr-TR", summary:payload.text.slice(0,1500), topicType:"STANDARD" };
  if (payload.mediaUrl && mediaKind(payload.mediaUrl) === "image") {
    body.media = [{ mediaFormat:"PHOTO", sourceUrl:payload.mediaUrl }];
  }
  const url = "https://mybusiness.googleapis.com/v4/accounts/" + encodeURIComponent(accountId) + "/locations/" + encodeURIComponent(locationId) + "/localPosts";
  const response = await fetch(url,{
    method:"POST",
    headers:{Authorization:"Bearer " + token,"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify(body),
    cache:"no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data.error && data.error.message) || "Google İşletme yayını başarısız");
  return { id:data.name || data.searchUrl || "" };
}

// Restrict server-side media fetches to public HTTPS hosts.
// DNS-level private-address protection still requires an egress proxy.

async function publishYouTube(payload) {
  if (mediaKind(payload.mediaUrl) !== "video") throw new Error("YouTube için video URL'si gerekli");
  return uploadYouTubeVideo(payload,{
    accessToken:googleAccessToken,
    validatedMediaUrl:safeRemoteMediaUrl(payload.mediaUrl),
    maxBytes:MAX_REMOTE_MEDIA
  });
}

export const adapters = {
  website:publishWebsite,
  facebook:publishFacebook,
  instagram:publishInstagram,
  youtube:publishYouTube,
  gmb:publishGmb
};

export async function dispatchPublisher(payload,channels,context={}) {
  const status=await channelStatus();
  return Promise.all(channels.map(async channel => {
    if (!status[channel]?.ready) return {channel,ok:false,skipped:true,error:status[channel]?.detail || "Kanal bağlı değil"};
    try {return {channel,ok:true,...await adapters[channel](effectiveChannelPayload(payload,channel),context)};}
    catch(error){return {channel,ok:false,error:clean(error?.message || "Yayın başarısız",500)};}
  }));
}

const isPublicationId = id=>typeof id==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const publicationStore = () => getStore({name:PUBLISH_STORE_NAME,consistency:"strong"});

async function publicationHistory(limit=12) {
  const store = publicationStore();
  const {blobs} = await store.list({prefix:"publication/"});
  const rows = (await Promise.all(blobs.slice(-100).map(async item => {
    try { return await store.get(item.key,{type:"json",consistency:"strong"}); }
    catch { return null; }
  }))).filter(Boolean);
  return rows.sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||""))).slice(0,limit);
}

async function publicationSave(record) {
  await publicationStore().setJSON("publication/" + record.id,record,{
    metadata:{createdAt:record.createdAt,actor:record.actor || "",complete:Boolean(record.complete)}
  });
}

export default async request => {
  const auth = await authorize();
  if (auth.error) return auth.error;

  if (request.method === "GET") {
    let history = [];
    let historyNotice = null;
    try { history = await publicationHistory(12); }
    catch (error) {
      console.error("Publisher history unavailable",String(error?.message || error));
      historyNotice = "Yayın geçmişi şu anda yüklenemiyor. Tekrar yayınlamadan önce platformdaki gönderileri kontrol edin.";
    }
    let scheduled=[];
    let schedulerNotice=schedulingEnabled()?"Planlanan gönderiler Türkiye saatiyle yürütülür. Belirsiz sonuçlar otomatik tekrar edilmez.":"Otomatik gönderim güvenlik doğrulaması tamamlanana kadar devre dışı.";
    try { scheduled=await listSchedules(); }
    catch(error) {
      console.error("Publisher schedule history unavailable",String(error?.message || error));
      schedulerNotice+=" Planlama kayıtları şu anda okunamıyor.";
    }
    return json({
      channels:await channelStatus(),
      rules:PUBLISHER_RULES,
      mode:"one-click-publisher-v3-rules",
      history:history.map(({owner,...record})=>({...record,canResumeInstagram:owner===(auth.user.id || auth.user.email) && record.dispatchFinished && record.results?.some(item=>item.channel==="instagram" && item.state==="processing")})),
      historyNotice,
      scheduled:scheduled.map(({owner,accountStamp,...job})=>job),
      schedulerEnabled:schedulingEnabled(),
      schedulerNotice
    });
  }
  if (request.method !== "POST") return json({error:"Desteklenmeyen yöntem"},405);

  try { verifyRequestOrigin(request); }
  catch { return json({error:"Geçersiz istek kaynağı"},403); }

  let body;
  try { body = await request.json(); }
  catch { return json({error:"Geçersiz veri"},400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({error:"Yayın verisi bir JSON nesnesi olmalı"},400);

  const actor=auth.user.id || auth.user.email || "";
  if (body.resumeInstagramId) {
    const id=String(body.resumeInstagramId);
    if (!isPublicationId(id)) return json({error:"Geçersiz yayın kaydı"},400);
    const record=await publicationStore().get("publication/"+id,{type:"json",consistency:"strong"});
    if (!actor || !record || record.owner!==actor || !record.dispatchFinished) return json({error:"Yayın kaydı bulunamadı veya henüz hazır değil."},404);
    const original=record.results.find(item=>item.channel==="instagram");
    if (!original || original.state!=="processing") return json({results:record.results,complete:record.complete,publicationId:id});
    const [outcome]=await dispatchPublisher(record.payload,["instagram"],{publicationId:id});
    // Only write authoritative terminal outcomes. Concurrent checks may be
    // uncertain while the winner is logging the platform's response.
    if (outcome.ok || outcome.failed) {
      record.results=record.results.map(item=>item.channel==="instagram"?outcome:item);
      record.complete=record.results.every(item=>item.ok);
      record.ok=record.results.some(item=>item.ok);
      record.pending=false;
      try { await publicationSave(record); }
      catch { return json({results:record.results,complete:record.complete,publicationId:id,warning:"Sonuç alındı ancak geçmişe yazılamadı; yeniden göndermeyin."}); }
      return json({results:record.results,complete:record.complete,publicationId:id});
    }
    return json({results:record.results.map(item=>item.channel==="instagram"?outcome:item),complete:false,publicationId:id});
  }

  if (body.cancelScheduleId) {
    const cancelled=await cancelSchedule(clean(body.cancelScheduleId,80),actor);
    return json({ok:cancelled},cancelled?200:409);
  }

  // Retrying an external publish is unsafe without an atomic per-channel claim.
  // A timeout may mean the remote platform accepted the post even if no result was saved.
  if (body.retryPublicationId) return json({
    error:"Yeniden yayınlama güvenli tekrar önleme altyapısı tamamlanana kadar kapalı. Önce platformdaki gönderileri ve yayın geçmişini kontrol edin."
  },409);
  const payload = {
    // Do not silently truncate a veterinary explanation: validate first.
    title:clean(body.title,1000),
    text:clean(body.text,50000),
    mediaUrl:clean(body.mediaUrl,2000),
    youtubePrivacy:["public","unlisted","private"].includes(body.youtubePrivacy) ? body.youtubePrivacy : "public",
    channelTexts:Object.fromEntries(Object.entries(body.channelTexts && typeof body.channelTexts === "object" ? body.channelTexts : {})
      .filter(([key]) => Object.hasOwn(PUBLISHER_RULES,key))
      .map(([key,value]) => [key,clean(value,50000)])),
    channelTitles:Object.fromEntries(Object.entries(body.channelTitles && typeof body.channelTitles === "object" ? body.channelTitles : {})
      .filter(([key]) => Object.hasOwn(PUBLISHER_RULES,key))
      .map(([key,value]) => [key,clean(value,1000)])),
    channelMediaUrls:Object.fromEntries(Object.entries(body.channelMediaUrls && typeof body.channelMediaUrls === "object" ? body.channelMediaUrls : {})
      .filter(([key]) => Object.hasOwn(PUBLISHER_RULES,key))
      .map(([key,value]) => [key,clean(value,2000)]))
  };
  if (!payload.title || !payload.text) return json({error:"Başlık ve yayın metni gerekli"},400);

  const validChannels = Array.isArray(body.channels)
    ? [...new Set(body.channels.filter(x => typeof x === "string" && Object.hasOwn(adapters,x)))]
    : [];
  // A retry may only target channels that actually failed in the original record.
  // Never let a crafted retry request republish an already successful channel.
  const requested = validChannels;
  if (!requested.length) return json({error:"En az bir yayın kanalı seçin"},400);

  // Temporary large video URLs are owner-scoped and cannot silently enter long-lived web content or expired schedules.
  try {for(const ch of requested){const local=effectiveChannelPayload(payload,ch);if(!local.mediaUrl)continue;let u;try{u=new URL(local.mediaUrl)}catch{continue}
    if(u.origin==="https://xn--eliveterinerklinii-8ub94i.com"&&u.pathname==="/.netlify/functions/evos-large-media"){
      if(ch==="website")return json({error:"Geçici video bağlantısı web sitesi içeriğine kaydedilemez; yayımlanmış YouTube bağlantısı kullanın."},400);
      const asset=await readLargeApprovedAsset({store:getStore({name:"elci-evos-large-media-v1",consistency:"strong"}),id:u.searchParams.get("id")||"",secret:u.searchParams.get("t")||"",actor});
      if(body.publishAt&&(!Number.isFinite(Date.parse(body.publishAt))||Date.parse(body.publishAt)>asset.expiresAt-3600000))return json({error:"Geçici video bağlantısı planlanan tarihe kadar geçerli değil; uzun süreli medya deposu gerekli."},400);
    }
  }}catch{return json({error:"Büyük video kaynağı, sahibi veya süresi doğrulanamadı."},400)}
  const validationErrors = validatePublisherPayload(payload,requested,mediaKind);
  if (validationErrors.length) return json({
    error:"Yayın koşulları karşılanmıyor: "+validationErrors[0].message,
    validationErrors
  },400);

  if (body.publishAt) {
    if (!schedulingEnabled()) return json({error:"Otomatik yayın güvenlik doğrulaması tamamlanana kadar kapalı."},503);
    if (!actor || !isPublicationId(body.publicationId) || typeof body.publishAt!=="string" ||
       !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/.test(body.publishAt) ||
       !validSchedule(body.publishAt) || new Date(body.publishAt).toISOString()!==body.publishAt ||
       requested.some(c=>!SCHEDULED_CHANNELS.includes(c))) return json({error:"Geçerli tarih ve desteklenen sosyal yayın kanalları gerekli."},400);
    try {
      const accountStamp=await scheduledAccountStamp(requested);
      const job=await schedulePublication({payload,channels:requested,publishAt:body.publishAt,actor:auth.user.email||actor,owner:actor,id:body.publicationId,accountStamp});
      return json({scheduled:true,id:job.id,publishAt:job.publishAt});
    } catch {return json({error:"Planlama doğrulanamadı. Hesap bağlantılarını ve planlama geçmişini kontrol edin."},409);}
  }
  // Persist the publication intent before contacting external platforms.
  // If a worker terminates mid-request, the history retains an unresolved
  // record for manual reconciliation rather than silently losing the attempt.
  const createdAt = new Date().toISOString();
  const id=body.publicationId;
  if (!isPublicationId(id) || !actor) return json({error:"Güvenli yayın kimliği gerekli. Yayın Merkezi’ni yenileyin."},400);
  const record = {
    id,
    owner:actor,
    actor:auth.user.email || auth.user.id || "yetkili",
    payload,
    channels:requested,
    results:requested.map(channel => ({channel,ok:false,pending:true,error:"Yayın sonucu henüz doğrulanmadı"})),
    ok:false,
    complete:false,
    pending:true,
    createdAt
  };
  try {
    const store=publicationStore();
    const claim=await store.setJSON("publication/"+record.id,record,{onlyIfNew:true,metadata:{createdAt,complete:false}});
    if (claim?.modified===false) {
      const previous=await store.get("publication/"+record.id,{type:"json",consistency:"strong"});
      if (!previous || previous.owner!==actor) return json({error:"Yayın kaydı doğrulanamadı."},409);
      return json({results:previous.results,complete:previous.complete,publicationId:id,warning:"Bu yayın daha önce alındı; platformlara tekrar gönderilmedi."});
    }
    if (claim?.modified!==true) throw new Error("Yayın kaydı atomik olarak doğrulanamadı");
  } catch (error) {
    console.error("Publisher intent persistence failed",String(error?.message || error));
    return json({error:"Yayın girişimi kaydedilemedi; güvenliğiniz için hiçbir platforma gönderim yapılmadı."},503);
  }

  const results=await dispatchPublisher(payload,requested,{publicationId:id});
  record.results=results;
  record.ok=results.some(x => x.ok);
  record.complete=results.every(x => x.ok);
  record.pending=results.some(item=>item.pending);
  record.dispatchFinished=true;
  // External platforms may already have accepted the post. A history-store
  // failure must not turn a completed dispatch into an HTTP 500 that encourages
  // the operator to submit the same post again.
  let historySaved = true;
  try {
    await publicationSave(record);
  } catch (error) {
    historySaved = false;
    console.error("Publisher history persistence failed", {
      publicationId:record.id,
      message:String(error?.message || error)
    });
  }

  return json({
    ok:record.ok,
    complete:record.complete,
    results,
    publicationId:record.id,
    publishedAt:createdAt,
    historySaved,
    warning:historySaved ? null : "Yayın sonuçları alındı ancak geçmiş kaydı saklanamadı. Tekrar göndermeden önce platformları kontrol edin."
  });
};

export const config = {
  path:"/.netlify/functions/publisher",
  rateLimit:{windowLimit:30,windowSize:60,aggregateBy:["ip","domain"]}
};

