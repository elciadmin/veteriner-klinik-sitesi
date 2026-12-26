(() => {
  const $ = selector => document.querySelector(selector);
  const login = $("#login");
  const app = $("#app");
  const channelsEl = $("#channels");
  const statusEl = $("#channelStatus");
  const resultsEl = $("#results");
  const historyEl = $("#history");
  const icons = {
    website:"fa-solid fa-globe",
    facebook:"fa-brands fa-facebook-f",
    instagram:"fa-brands fa-instagram",
    youtube:"fa-brands fa-youtube",
    gmb:"fa-brands fa-google"
  };
  let user = null;
  let status = {};
  let connectionState = {};
  let rules = {};
  let channelTexts = {};
  let channelTitles = {};
  let draftLoaded = false;
  let pendingPublish = false;
  let draftTimer = null;
  const DRAFT_KEY = "elci-yayin-merkezi-draft-v1";

  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));

  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.remove("hidden");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.add("hidden"), 4200);
  }

  function selectedChannels() {
    return Array.from(document.querySelectorAll('input[name="channel"]:checked')).map(input => input.value);
  }

  function formSnapshot() {
    return {
      title:$("#title")?.value || "",
      text:$("#text")?.value || "",
      mediaUrl:$("#mediaUrl")?.value || "",
      youtubePrivacy:$("#youtubePrivacy")?.value || "public",
      channels:selectedChannels(),
      channelTexts:{...channelTexts},
      channelTitles:{...channelTitles},
      savedAt:new Date().toISOString()
    };
  }

  function updateCounters() {
    $("#titleCount").textContent = String(($("#title")?.value || "").length);
    $("#textCount").textContent = String(($("#text")?.value || "").length);
  }

  function saveDraft(silent=false) {
    try {
      const data=formSnapshot();
      localStorage.setItem(DRAFT_KEY,JSON.stringify(data));
      const stateEl=$("#draftState");
      if (stateEl) stateEl.textContent = "Taslak kaydedildi · " + new Date().toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"});
      if (!silent) toast("Taslak kaydedildi.");
    } catch {
      if (!silent) toast("Taslak bu tarayıcıda kaydedilemedi.");
    }
  }

  function scheduleDraftSave() {
    clearTimeout(draftTimer);
    draftTimer=setTimeout(()=>saveDraft(true),700);
  }

  function restoreDraft() {
    if (draftLoaded) return;
    draftLoaded=true;
    try {
      const raw=localStorage.getItem(DRAFT_KEY);
      if (!raw) { updateCounters(); return; }
      const data=JSON.parse(raw);
      if (data && typeof data==="object") {
        if ($("#title") && !$("#title").value) $("#title").value=data.title || "";
        if ($("#text") && !$("#text").value) $("#text").value=data.text || "";
        if ($("#mediaUrl") && !$("#mediaUrl").value) $("#mediaUrl").value=data.mediaUrl || "";
        if ($("#youtubePrivacy") && data.youtubePrivacy) $("#youtubePrivacy").value=data.youtubePrivacy;
        channelTexts=data.channelTexts && typeof data.channelTexts === "object" ? data.channelTexts : {};
        channelTitles=data.channelTitles && typeof data.channelTitles === "object" ? data.channelTitles : {};
        if (Array.isArray(data.channels)) {
          document.querySelectorAll('input[name="channel"]').forEach(input => {
            if (!input.disabled) input.checked=data.channels.includes(input.value);
          });
        }
        const stateEl=$("#draftState");
        if (stateEl && data.savedAt) stateEl.textContent="Kayıtlı taslak geri yüklendi · " + new Date(data.savedAt).toLocaleString("tr-TR");
      }
    } catch {}
    updateCounters();
    syncApplicability();
  }


  const charCount = value => Array.from(String(value || "")).length;
  const byteCount = value => new TextEncoder().encode(String(value || "")).length;
  const channelText = key => Object.hasOwn(channelTexts,key) ? channelTexts[key] : ($("#text")?.value || "");
  const channelTitle = key => Object.hasOwn(channelTitles,key) ? channelTitles[key] : ($("#title")?.value || "");
  const measure = (value,rule) => rule.maxTextBytes ? byteCount(value) : charCount(value);

  function ruleFeedback(key,field,value) {
    const rule=rules[key] || {};
    const limit=field === "title" ? rule.maxTitleChars : (rule.maxTextBytes || rule.maxTextChars);
    if (!limit) return "";
    const count=field === "title" ? charCount(value) : measure(value,rule);
    const unit=field === "text" && rule.maxTextBytes ? "bayt (UTF-8)" : "karakter";
    return {text:count + "/" + limit + " " + unit,className:count > limit ? "invalid" : ""};
  }

  function renderChannelRules() {
    const root=$("#channelRules");
    if (!root) return;
    const chosen=selectedChannels();
    if (!chosen.length) {
      root.textContent="Önce yayın yapılacak kanalları seçin.";
      return;
    }
    root.innerHTML=chosen.map(key => {
      const rule=rules[key];
      if (!rule) return '<div class="rule-notice">' + esc(key) + ' için kurallar henüz yüklenmedi.</div>';
      const text=channelText(key);
      const title=channelTitle(key);
      const feedback=ruleFeedback(key,"text",text);
      const titleFeedback=ruleFeedback(key,"title",title);
      const media=mediaKindFromInputs();
      const mediaOk=rule.media.includes(media);
      return '<div class="platform-rule" data-rule="' + esc(key) + '">' +
        '<div class="platform-rule-head"><strong>' + esc(rule.label) + '</strong><small>' + esc(rule.source || "Kural kontrolü") + '</small></div>' +
        (rule.maxTitleChars ? '<label>Bu platformun başlığı' +
          '<input type="text" data-channel-edit="' + esc(key) + '" data-edit-field="title" value="' + esc(title) + '">' +
          '<span class="rule-count ' + (titleFeedback?.className || "") + '" data-count="title">' + esc(titleFeedback?.text || "") + '</span></label>' : '') +
        '<label>Bu platformun açıklaması' +
          '<textarea data-channel-edit="' + esc(key) + '" data-edit-field="text">' + esc(text) + '</textarea>' +
          '<span class="rule-count ' + (feedback?.className || "") + '" data-count="text">' + esc(feedback?.text || "") + '</span>' +
        '</label>' +
        ((rule.maxTextChars || rule.maxTextBytes) ? '<button type="button" class="rule-shortener" data-shorten="' + esc(key) + '">Kısaltma taslağı öner</button>' : '') +
        (!mediaOk ? '<div class="rule-notice">Medya uyumsuz: ' + esc(media) + '. Bu platform için farklı bir medya seçilmesi gerekiyor.</div>' : '') +
        (media==="image" && window.ElciMediaFit?.targets[key] ?
          '<div class="rule-note">Kırpmasız görsel: ' + esc(window.ElciMediaFit.targets[key].label) + ' (' +
          window.ElciMediaFit.targets[key].width + '×' + window.ElciMediaFit.targets[key].height +
          '). Görselin tamamı korunur; kalan alan bulanık arka planla doldurulur.</div>' : '') +
        '<small>Metin yalnızca bu kanalda kullanılır. Son onaydan önce klinik ve tıbbi doğruluğunu kontrol edin.</small>' +
      '</div>';
    }).join("");
  }

  function validateLocal(chosen=selectedChannels()) {
    const issues=[];
    // Match the API's base-field limits before uploading any media or
    // asking the operator to approve a publication that the API will reject.
    const baseTitle=($("#title")?.value || "").trim();
    const baseText=($("#text")?.value || "").trim();
    if (charCount(baseTitle) > 180) issues.push("Ana başlık en fazla 180 karakter olabilir");
    if (charCount(baseText) > 5000) issues.push("Ana yayın metni en fazla 5000 karakter olabilir");
    const kind=mediaKindFromInputs();
    for (const key of chosen) {
      const rule=rules[key];
      if (!rule) {issues.push("Platform kuralları henüz yüklenmedi: "+key);continue;}
      const text=channelText(key),title=channelTitle(key);
      if (!text.trim() || !title.trim()) issues.push(rule.label+": başlık ve açıklama boş olamaz");
      if (!rule.media.includes(kind)) issues.push(rule.label+": seçilen medya türü uygun değil");
      if (rule.maxTextChars && charCount(text) > rule.maxTextChars) issues.push(rule.label+": açıklama "+rule.maxTextChars+" karakteri aşıyor");
      if (rule.maxTextBytes && byteCount(text) > rule.maxTextBytes) issues.push(rule.label+": açıklama "+rule.maxTextBytes+" baytı aşıyor");
      if (rule.maxTitleChars && charCount(title) > rule.maxTitleChars) issues.push(rule.label+": başlık "+rule.maxTitleChars+" karakteri aşıyor");
    }
    return issues;
  }

  // Non-AI draft helper: never publishes its own suggestions and cannot guarantee clinical completeness.
  function shortenSuggestion(raw,rule) {
    const max=rule.maxTextBytes || rule.maxTextChars;
    const count=value => measure(value,rule);
    const text=String(raw || "").trim().replace(/\s+/g," ");
    if (!max || count(text) <= max) return text;
    const sentences=text.match(/[^.!?]+[.!?]?/g) || [];
    let result="";
    for (const sentence of sentences) {
      const candidate=(result + " " + sentence.trim()).trim();
      if (count(candidate) > max) break;
      result=candidate;
    }
    if (result) return result;
    let part="";
    for (const char of Array.from(text)) {
      if (count(part + char + "…") > max) break;
      part+=char;
    }
    return part.replace(/\s+\S*$/u,"").trim() + "…";
  }

  function previewMediaMarkup() {
    const file=$("#mediaFile")?.files && $("#mediaFile").files[0];
    const url=file ? URL.createObjectURL(file) : ($("#mediaUrl")?.value || "").trim();
    const kind=mediaKindFromInputs();
    if (!url) return '<div class="preview-media empty">Medya eklenmedi</div>';
    if (kind==="image") return '<div class="preview-media"><img src="' + esc(url) + '" alt="Yayın görseli önizlemesi"></div>';
    if (kind==="video") return '<div class="preview-media"><video src="' + esc(url) + '" controls preload="metadata"></video></div>';
    return '<div class="preview-media empty">Medya bağlantısı önizlenemiyor; yayın sırasında bağlantı kullanılacak.</div>';
  }

  let approvedPreviewSnapshot = null;
  function currentPreviewSnapshot() {
    const file = $("#mediaFile")?.files?.[0];
    return JSON.stringify({
      draft:formSnapshot(),
      file:file ? {name:file.name,size:file.size,type:file.type,lastModified:file.lastModified} : null
    },(key,value)=>key==="savedAt" ? undefined : value);
  }

  function renderPreview() {
    const title=($("#title")?.value || "").trim();
    const text=($("#text")?.value || "").trim();
    const selected=selectedChannels();
    if (!title || !text) { toast("Önizleme için başlık ve yayın metni gerekli."); return false; }
    if (!selected.length) { toast("Önizleme için en az bir hazır kanal seçin."); return false; }
    if (!checkUploadSize()) return false;
    const issues=validateLocal(selected);
    if (issues.length) { toast(issues[0]); return false; }
    const badges=selected.map(key => {
      const item=status[key] || {label:key};
      return '<span class="preview-channel"><i class="' + (icons[key] || "fa-solid fa-share-nodes") + '"></i>' + esc(item.label) + '</span>';
    }).join("");
    $("#previewContent").innerHTML =
      '<div class="preview-channels">' + badges + '</div>' +
      '<article class="preview-post">' +
        previewMediaMarkup() +
        '<div class="preview-copy"><h3>' + esc(title) + '</h3><p>' + esc(text).replace(/\n/g,"<br>") + '</p>' +
          selected.map(key => '<div class="platform-preview"><h4>' + esc((rules[key] || {}).label || key) + '</h4>' +
            '<strong>' + esc(channelTitle(key)) + '</strong><p>' + esc(channelText(key)) + '</p></div>').join("") +
        '</div>' +
      '</article>';
    approvedPreviewSnapshot = currentPreviewSnapshot();
    $("#previewModal").classList.remove("hidden");
    return true;
  }

  function closePreview() {
    $("#previewModal").classList.add("hidden");
    pendingPublish=false;
    approvedPreviewSnapshot=null;
  }

  async function authHeaders() {
    const token = await (user && user.jwt ? user.jwt() : null);
    return token ? {Authorization:"Bearer " + token} : {};
  }

  async function oauthApi(method, action, body) {
    const response = await fetch("/.netlify/functions/publisher-oauth?action=" + encodeURIComponent(action), {
      method:method || "GET",
      cache:"no-store",
      credentials:"same-origin",
      headers:Object.assign(
        {},
        await authHeaders(),
        {Accept:"application/json"},
        body ? {"Content-Type":"application/json"} : {}
      ),
      body:body ? JSON.stringify(body) : undefined
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error || "Bağlantı işlemi başarısız"),{code:data.code||""});
    return data;
  }

  async function api(method, body) {
    const response = await fetch("/.netlify/functions/publisher", {
      method:method || "GET",
      cache:"no-store",
      credentials:"same-origin",
      headers:Object.assign(
        {},
        await authHeaders(),
        {Accept:"application/json"},
        body ? {"Content-Type":"application/json"} : {}
      ),
      body:body ? JSON.stringify(body) : undefined
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "İşlem başarısız");
    return data;
  }

  async function uploadMedia(file) {
    const allowed = ["image/jpeg","image/png","image/webp","video/mp4","video/webm","video/quicktime","video/x-m4v"];
    if (!allowed.includes(file.type)) throw new Error("Yalnız JPG, PNG, WEBP, MP4, MOV, M4V veya WEBM yüklenebilir.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Medya dosyası en fazla 5 MB olabilir.");
    const form = new FormData();
    form.append("file",file,file.name);
    const response = await fetch("/.netlify/functions/publisher-media",{
      method:"POST",
      credentials:"same-origin",
      headers:await authHeaders(),
      body:form
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Görsel yüklenemedi");
    return data;
  }

  function mediaKindFromInputs() {
    const file = $("#mediaFile")?.files && $("#mediaFile").files[0];
    if (file) return String(file.type || "").startsWith("video/") ? "video" : "image";
    const rawUrl = String($("#mediaUrl")?.value || "");
    let value = rawUrl.toLowerCase().split("?")[0];
    try {
      const parsed = new URL(rawUrl);
      if (parsed.pathname === "/.netlify/functions/publisher-media") {
        const uploadedId = parsed.searchParams.get("id") || "";
        if (/^[0-9a-z._-]{8,180}$/i.test(uploadedId)) value = uploadedId.toLowerCase();
      }
    } catch {}
    if (/\.(mp4|mov|m4v|webm)$/.test(value)) return "video";
    if (/\.(jpg|jpeg|png|webp)$/.test(value)) return "image";
    return rawUrl ? "unknown" : "none";
  }

  function isApplicable(channel) {
    const kind = mediaKindFromInputs();
    if (channel === "youtube") return kind === "video";
    if (channel === "instagram") return kind === "image" || kind === "video";
    return true;
  }

  function syncApplicability() {
    document.querySelectorAll('input[name="channel"]').forEach(input => {
      const item = status[input.value];
      if (!item?.ready) return;
      const applicable = isApplicable(input.value);
      input.disabled = !applicable;
      input.closest(".channel-choice")?.classList.toggle("disabled",!applicable);
      const note = input.closest(".channel-choice")?.querySelector("small");
      if (note) note.textContent = applicable ? "Yayına hazır" : "Bu medya türü için uygun değil";
      if (!applicable) input.checked = false;
    });
  }

  function renderConnections(data) {
    connectionState = data || {};
    const root = $("#connections");
    const google = data.google || {};
    const meta = data.meta || {};
    const setup = data.appSetup || {};

    const googleText = google.connected
      ? ((google.gbpReady ? "YouTube + Google İşletme bağlı" : "YouTube bağlı · Google İşletme erişimi bekleniyor") + (google.youtubeChannelVerified ? " · Elçi kanal kimliği doğrulandı" : " · kanal kimliği henüz doğrulanmadı"))
      : (setup.google ? "Bağlanmaya hazır" : "Google OAuth uygulama bilgileri eksik");
    const metaText = meta.connected
      ? (meta.selectedPage ? meta.selectedPage.name + (meta.selectedPage.instagramUsername ? " · @" + meta.selectedPage.instagramUsername : "") : "Hesap bağlı · Facebook Sayfası seçilmeli")
      : (setup.meta ? "Bağlanmaya hazır" : "Meta uygulama bilgileri eksik");

    const metaIds = meta.selectedPage && /^\d+$/.test(String(meta.selectedPage.id||'')) && /^\d+$/.test(String(meta.selectedPage.instagramBusinessAccountId||'')) ? ' · Kayıtlı Facebook ID: '+meta.selectedPage.id+' · Instagram ID: '+meta.selectedPage.instagramBusinessAccountId : '';

    root.innerHTML =
      '<div class="connection-row">' +
        '<i class="fa-brands fa-meta"></i>' +
        '<div><strong>Facebook + Instagram</strong><small>' + esc(metaText + metaIds) + '</small></div>' +
        (meta.connected
          ? '<button type="button" class="disconnect-btn" data-disconnect="meta">Ayır</button>'
          : '<button type="button" class="connect-btn" data-connect="meta" ' + (setup.meta ? "" : "disabled") + '>Meta’yı Bağla</button>') +
      '</div>' +
      (meta.connected ? '<button type="button" class="connect-btn" id="refreshMetaPages" style="margin:8px 0">Facebook sayfalarını yeniden tara</button>' : '') +
      '<div class="connection-row">' +
        '<i class="fa-brands fa-google"></i>' +
        '<div><strong>YouTube + Google İşletme</strong><small>' + esc(googleText) + '</small></div>' +
        (google.connected
          ? '<button type="button" class="disconnect-btn" data-disconnect="google">Ayır</button>'
          : '<button type="button" class="connect-btn" data-connect="google" ' + (setup.google ? "" : "disabled") + '>Google’ı Bağla</button>') +
      '</div>' +
      (google.connected&&!google.youtubeChannelVerified ? '<button type="button" class="connect-btn" data-google-identity-upgrade>YouTube kanal kimliği iznini yenile</button><p class="connection-note">Mevcut bağlantıyı ayırmadan salt okunur kanal doğrulama izni isteyin.</p>' : '') +
      (!setup.encryption ? '<p class="connection-note">OAuth şifreleme anahtarı eksik; bağlantılar güvenli şekilde saklanamaz.</p>' : '') +
      (setup.callbackUrl ? '<p class="connection-note"><strong>OAuth dönüş adresi:</strong><br><code>' + esc(setup.callbackUrl) + '</code></p>' : '');

    const picker = $("#metaPagePicker");
    if (meta.connected && !meta.selectedPage && Array.isArray(meta.pages) && meta.pages.length) {
      picker.classList.remove("hidden");
      picker.innerHTML =
        '<strong>Hangi Facebook Sayfası kullanılacak?</strong>' +
        '<select id="metaPageSelect">' +
          meta.pages.map(page => '<option value="' + esc(page.id) + '">' + esc(page.name + (page.instagramUsername ? " · @" + page.instagramUsername : "")) + '</option>').join("") +
        '</select>' +
        '<button type="button" class="select-page-btn" id="selectMetaPage">Bu sayfayı kullan</button>';
    } else {
      picker.classList.add("hidden");
      picker.innerHTML = "";
    }

    if (data.lastError?.message) toast(data.lastError.message);
  }

  async function refreshConnections() {
    try {
      const data = await oauthApi("GET","status");
      renderConnections(data);
    } catch (error) {
      $("#connections").innerHTML = '<div class="connection-placeholder">' + esc(error.message) + '</div>';
    }
  }

  async function startOAuth(provider) {
    const data = await oauthApi("POST","start",{provider});
    if (!data.url) throw new Error("Yetkilendirme adresi alınamadı");
    window.location.assign(data.url);
  }

  let channelChoicesRendered = false;
  function renderStatus() {
    const previouslySelected = channelChoicesRendered ? new Set(selectedChannels()) : null;
    const rows = Object.entries(status);
    statusEl.innerHTML = rows.map(([key,item]) => {
      return '<div class="status-row">' +
        '<i class="' + (icons[key] || "fa-solid fa-share-nodes") + '"></i>' +
        '<div><strong>' + esc(item.label) + '</strong><small>' + esc(item.detail) + '</small></div>' +
        '<span class="badge ' + (item.ready ? "ready" : "wait") + '">' + (item.ready ? "HAZIR" : "BEKLİYOR") + '</span>' +
      '</div>';
    }).join("");

    channelsEl.innerHTML = rows.map(([key,item]) => {
      return '<label class="channel-choice ' + (item.ready ? "" : "disabled") + '">' +
        '<input type="checkbox" name="channel" value="' + esc(key) + '" ' + (item.ready && previouslySelected?.has(key) ? "checked" : "") + ' ' + (item.ready ? "" : "disabled") + '>' +
        '<i class="' + (icons[key] || "fa-solid fa-share-nodes") + '"></i>' +
        '<span><strong>' + esc(item.label) + '</strong><small>' + esc(item.ready ? "Yayına hazır" : item.detail) + '</small></span>' +
      '</label>';
    }).join("");

    channelChoicesRendered = true;
    $("#readyCount").textContent = rows.filter(([,item]) => item.ready).length + "/" + rows.length;
    syncApplicability();
    renderChannelRules();
  }

  function renderResults(results) {
    if (!results || !results.length) {
      resultsEl.className = "results empty";
      resultsEl.textContent = "Henüz yayın yapılmadı.";
      return;
    }
    resultsEl.className = "results";
    resultsEl.innerHTML = results.map(row => {
      const item = status[row.channel] || {label:row.channel};
      const badgeClass = row.ok ? "ready" : ((row.pending || row.uncertain || row.skipped) ? "wait" : "fail");
      const label = row.ok ? "YAYINLANDI" : row.pending ? "İŞLENİYOR" : row.uncertain ? "DOĞRULANMADI" : row.skipped ? "ATLANDI" : "HATA";
      const detail = row.ok ? (row.id ? "ID: " + row.id : "Başarılı") : (row.error || "İşlem tamamlanamadı");
      return '<div class="result-row">' +
        '<i class="' + (icons[row.channel] || "fa-solid fa-share-nodes") + '"></i>' +
        '<div><strong>' + esc(item.label) + '</strong><small>' + esc(detail) + '</small></div>' +
        '<span class="badge ' + badgeClass + '">' + label + '</span>' +
      '</div>';
    }).join("");
  }

  let scheduleView="calendar";
  function switchScheduleView(view) {
    scheduleView=view;
    const calendar=$("#scheduleCalendar"), list=$("#scheduledPublications");
    if(calendar) calendar.classList.toggle("hidden",view!=="calendar");
    if(list) list.classList.toggle("hidden",view!=="list");
    $("#scheduleCalendarTab")?.setAttribute("aria-pressed",String(view==="calendar"));
    $("#scheduleListTab")?.setAttribute("aria-pressed",String(view==="list"));
  }
  $("#scheduleCalendarTab")?.addEventListener("click",()=>switchScheduleView("calendar"));
  $("#scheduleListTab")?.addEventListener("click",()=>switchScheduleView("list"));
  const scheduleLabels={pending:"Bekliyor",processing:"İşleniyor",completed:"Yayımlandı",cancelled:"İptal edildi",needs_review:"Kontrol gerekli",partial_failure:"Kısmi hata",legacy_hold:"Eski kayıt, gönderilmez",succeeded:"Yayımlandı",failed:"Başarısız",uncertain:"Doğrulanamadı",running:"Gönderiliyor",waiting:"Bekliyor"};
  const scheduleLabel=value=>scheduleLabels[value]||"Kontrol gerekli";
  function openScheduleDetail(job) {
    const dialog=$("#scheduleDetail"), body=$("#scheduleDetailBody");
    if(!dialog||!body||!job) return;
    body.replaceChildren();
    const fields=[["Yayın zamanı",new Date(job.publishAt).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})],["Başlık",job.payload?.title||"Yayın"],["Durum",scheduleLabel(job.status)],["Kanallar",(job.channels||[]).map(k=>status[k]?.label||k).join(", ")],["Yayın metni",job.payload?.text||"Metin yok"]];
    for(const [label,value] of fields) {
      const group=document.createElement("div");group.className="schedule-detail-field";
      const heading=document.createElement("strong");heading.textContent=label;
      const content=document.createElement("p");content.textContent=value;
      group.append(heading,content);body.appendChild(group);
    }
    for(const outcome of job.results||[]){
      const detail=document.createElement("p");
      detail.textContent=(status[outcome.channel]?.label||outcome.channel)+": "+scheduleLabel(outcome.status)+(outcome.remoteId?" · ID: "+outcome.remoteId:"");
      body.appendChild(detail);
    }
    const media=job.payload?.mediaUrl;
    if(media && /^https:\/\//i.test(media)) {const a=document.createElement("a");a.href=media;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Medya bağlantısını aç";body.appendChild(a);}
    dialog.showModal();
  }
  $("#scheduleDetailClose")?.addEventListener("click",()=>$("#scheduleDetail")?.close());
  function renderScheduleCalendar(jobs) {
    const root=$("#scheduleCalendar");
    if(!root) return;
    root.replaceChildren();
    const heading=document.createElement("p");
    heading.textContent="Türkiye saatiyle planlanan yayınlar"+(schedulerReady?"":" · otomatik gönderim şu anda kapalı");
    root.appendChild(heading);
    if(!jobs.length) {
      const empty=document.createElement("p");
      empty.textContent="Takvimde henüz planlanmış yayın bulunmuyor.";
      root.appendChild(empty);return;
    }
    const groups=new Map();
    for(const job of jobs) {
      const time=new Date(job.publishAt);
      if(!Number.isFinite(time.getTime())) continue;
      const dateParts=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(time).filter(p=>p.type!=="literal").map(p=>[p.type,p.value]));
      const day=`${dateParts.year}-${dateParts.month}-${dateParts.day}`;
      if(!groups.has(day)) groups.set(day,[]);
      groups.get(day).push(job);
    }
    for(const [day,items] of [...groups.entries()].sort(([a],[b])=>a.localeCompare(b))) {
      const section=document.createElement("section");
      section.className="history-item";
      const date=document.createElement("strong");date.textContent=day;
      section.appendChild(date);
      for(const job of items) {
        const row=document.createElement("button");
        row.type="button";row.className="schedule-entry";row.addEventListener("click",()=>openScheduleDetail(job));
        const hour=new Date(job.publishAt).toLocaleTimeString("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit"});
        const channelNames=(job.channels||[]).map(k=>status[k]?.label||k).join(", ");
        row.textContent=hour+" · "+(job.payload?.title||"Yayın")+" · "+channelNames+" · "+scheduleLabel(job.status);
        section.appendChild(row);
      }
      root.appendChild(section);
    }
  }
  function renderScheduled(jobs) {
    renderScheduleCalendar(jobs);
    switchScheduleView(scheduleView);
    let root=$("#scheduledPublications");
    if (!root) {
      root=document.createElement("section");
      root.id="scheduledPublications";
      root.className="history";
      root.style.cssText="padding:16px;margin-top:16px;border-radius:12px;background:white";
      const heading=document.createElement("h3");
      heading.textContent="Planlanan yayınlar";
      root.appendChild(heading);
      const parent=historyEl.parentElement;
      parent.appendChild(root);
    }
    root.querySelectorAll("[data-scheduled-row]").forEach(node=>node.remove());
    const loading=root.querySelector("p:not([data-scheduled-row])");
    if(loading) loading.remove();
    if (!jobs.length) {
      const row=document.createElement("p");
      row.dataset.scheduledRow="1";
      row.textContent="Henüz planlanmış yayın yok.";
      root.appendChild(row);return;
    }
    for(const job of jobs.slice(0,30)) {
      const row=document.createElement("article");
      row.dataset.scheduledRow="1";
      row.className="history-item";
      const when=new Date(job.publishAt).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"});
      row.innerHTML='<strong>'+esc(job.payload?.title||"Yayın")+'</strong>'+
        '<p>'+esc(when)+' · '+esc(scheduleLabel(job.status))+' · '+esc((job.channels||[]).map(k=>status[k]?.label||k).join(", "))+'</p>'+
        (job.status==="pending" ? '<button type="button" data-cancel-schedule="'+esc(job.id)+'">Planlamayı iptal et</button>' : '');
      row.tabIndex=0;
      row.setAttribute("role","button");
      row.addEventListener("click",event=>{if(event.target.closest("[data-cancel-schedule]"))return;openScheduleDetail(job);});
      row.addEventListener("keydown",event=>{if(event.target===row&&(event.key==="Enter"||event.key===" ")){event.preventDefault();openScheduleDetail(job);}});
      root.appendChild(row);
    }
  }

  function renderHistory(history) {
    if (!history || !history.length) {
      historyEl.className = "history empty";
      historyEl.textContent = "Henüz yayın geçmişi yok.";
      return;
    }
    historyEl.className = "history";
    historyEl.innerHTML = history.map(row => {
      const failed = (row.results || []).filter(item => !item.ok).map(item => item.channel);
      const channelBadges = (row.results || []).map(item => {
        const itemStatus = status[item.channel] || {label:item.channel};
        return '<span class="badge ' + (item.ok ? "ready" : (item.skipped ? "wait" : "fail")) + '">' + esc(itemStatus.label) + '</span>';
      }).join("");
      const retry = row.canResumeInstagram
        ? '<div class="history-actions"><button type="button" data-instagram-resume="' + esc(row.id) + '">Instagram durumunu kontrol et</button></div>'
        : row.pending
        ? '<div class="history-actions"><small>Bu yayının sonucu henüz kesinleşmedi. Platformları kontrol etmeden tekrar göndermeyin.</small></div>'
        : failed.length
          ? '<div class="history-actions"><small>Bir veya daha fazla kanalda sonuç belirsiz ya da başarısız. Tekrar göndermeden önce platformdaki gönderileri kontrol edin. Güvenli yeniden deneme şimdilik kapalı.</small></div>'
          : "";
      const when = row.createdAt ? new Date(row.createdAt).toLocaleString("tr-TR") : "";
      return '<article class="history-item">' +
        '<div class="history-item-head"><div><strong>' + esc(row.payload?.title || "Yayın") + '</strong><small>' + esc(when) + (row.retryOf ? " · yeniden deneme" : "") + '</small></div>' +
        '<span class="badge ' + (row.complete ? "ready" : "wait") + '">' + (row.pending ? "BELİRSİZ" : row.complete ? "TAMAM" : "KISMİ") + '</span></div>' +
        '<div class="history-channels">' + channelBadges + '</div>' +
        retry +
      '</article>';
    }).join("");
  }

  historyEl?.addEventListener("click",async event=>{
    const button=event.target.closest("[data-instagram-resume]");
    if (!button || button.disabled) return;
    button.disabled=true;
    try {
      const result=await api("POST",{resumeInstagramId:button.dataset.instagramResume});
      renderResults(result.results||[]);
      const instagram=result.results?.find(item=>item.channel==="instagram");
      toast(result.warning || (instagram?.ok ? "Instagram yayını doğrulandı." : instagram?.error || "Instagram durumu doğrulanamadı."));
      await refresh();
    } catch (error) { toast(String(error?.message||"Durum kontrol edilemedi.")); }
    finally { button.disabled=false; }
  });

  function mountScheduleProbe() {
    const card=$("#scheduleCard");
    if(!card || card.querySelector("[data-schedule-probe]"))return;
    if(!(user?.app_metadata?.roles||[]).includes("admin") && user?.email!=="elcivetklinik@gmail.com")return;
    const button=document.createElement("button");
    button.type="button";button.dataset.scheduleProbe="1";button.textContent="Zamanlayıcıyı gönderi yapmadan sına";
    const message=document.createElement("p");message.role="status";
    button.addEventListener("click",async()=>{
      button.disabled=true;
      try{
        const resp=await fetch("/.netlify/functions/publisher-schedule-probe",{method:"POST",cache:"no-store",credentials:"same-origin",headers:{...await authHeaders(),Accept:"application/json"}});
        const result=await resp.json().catch(()=>({}));
        message.textContent=resp.ok&&result.pass===true&&result.externalPublications===0
          ?"Güvenlik sınaması geçti: tek işlem hakkı, sıfır gerçek paylaşım."
          :result.error||"Zamanlayıcı güvenlik sınaması tamamlanmadı.";
      }catch{message.textContent="Güvenlik sınaması bağlantı hatası verdi.";}
      finally{button.disabled=false;}
    });
    card.append(button,message);
  }

  async function refresh() {
    try {
      const data = await api("GET");
      status = data.channels || {};
      rules = data.rules || {};
      renderStatus();
      renderHistory(data.history || []);
      if (data.historyNotice) {
        historyEl.className = "history";
        const notice = document.createElement("p");
        notice.className = "rule-notice";
        notice.textContent = data.historyNotice;
        historyEl.prepend(notice);
      }
      schedulerReady=data.schedulerEnabled===true;
      mountScheduleProbe();
      renderScheduled(data.scheduled || []);
      const scheduleButton=$("#publisherScheduleButton");
      if(scheduleButton) {
        schedulerReady=data.schedulerEnabled===true;
        scheduleButton.disabled=data.schedulerEnabled!==true;
        const dateInput=$("#publisherScheduleAt");
        // Date and time may be prepared before automatic publishing is enabled.
        // Only the actual scheduling action remains locked until backend readiness.
        if (dateInput) dateInput.disabled=false;
        scheduleButton.textContent=data.schedulerEnabled===true ? "Seçilen tarihe planla" : "Planlama geçici olarak kapalı";
        scheduleButton.title=data.schedulerEnabled===true ? "" : (data.schedulerNotice || "Otomatik yayın şu anda kapalı");
        updateSchedulePreview();
      }
      const scheduleCard=$("#scheduleCard");
      if(scheduleCard) {
        let notice=scheduleCard.querySelector("[data-scheduler-notice]");
        if(!notice) { notice=document.createElement("p");notice.dataset.schedulerNotice="1";notice.className="rule-notice";scheduleCard.insertBefore(notice,$("#scheduledPublications")); }
        notice.textContent=data.schedulerEnabled===true ? "Otomatik yayın etkin." : (data.schedulerNotice || "Otomatik yayın şu anda kapalı.");
      }
    } catch (error) {
      toast(error.message);
    }
  }

  $("#selectReady").addEventListener("click", () => {
    pendingPublish=false;
    syncApplicability();
    document.querySelectorAll('input[name="channel"]:not(:disabled)').forEach(input => {
      input.checked = true;
    });
    renderChannelRules();
    scheduleDraftSave();
  });

  $("#refresh").addEventListener("click", refresh);
  $("#refreshConnections").addEventListener("click", async () => {
    await refreshConnections();
    await refresh();
  });

  $("#connections").addEventListener("click", async event => {
    const rescan = event.target.closest("#refreshMetaPages");
    if (rescan) {
      rescan.disabled = true;
      try {
        const result = await oauthApi("POST","refresh-meta",{});
        toast(result.message || (result.count + " Facebook sayfası bulundu."));
        await refreshConnections();
        await refresh();
      } catch (error) {
        toast(error.message);
        rescan.disabled = false;
      }
      return;
    }
    const upgrade=event.target.closest("[data-google-identity-upgrade]");
    if(upgrade){
      if(document.documentElement.dataset.evosEditors==="true"){toast("Google izin ekranı için web tarayıcısındaki Elçi Yayın Merkezi'ni kullanın.");return;}
      upgrade.disabled=true;
      try{
        const data=await oauthApi("POST","start",{provider:"google",purpose:"youtube-identity"});
        const u=new URL(data.url);
        if(u.origin!=="https://accounts.google.com"||u.pathname!=="/o/oauth2/v2/auth"||u.username||u.password||u.hash)throw Error("Güvenli Google yetkilendirme adresi alınamadı.");
        const redirect=new URL(u.searchParams.get("redirect_uri"));
        if(redirect.origin!==location.origin||redirect.pathname!=="/.netlify/functions/publisher-oauth"||redirect.searchParams.get("action")!=="callback")throw Error("Geçersiz dönüş adresi.");
        window.location.assign(u.href);
      }catch(error){toast(error.message);upgrade.disabled=false;}
      return;
    }
    const connect = event.target.closest("[data-connect]");
    if (connect) {
      connect.disabled = true;
      try { await startOAuth(connect.dataset.connect); }
      catch (error) { toast(error.message); connect.disabled = false; }
      return;
    }
    const disconnect = event.target.closest("[data-disconnect]");
    if (disconnect) {
      // Disconnecting revokes the stored account link and must be intentional.
      if (!window.confirm("Bu hesabın Elçi Yayın Merkezi bağlantısını ayırmak istediğinizden emin misiniz?")) return;
      disconnect.disabled = true;
      try {
        await oauthApi("POST","disconnect",{provider:disconnect.dataset.disconnect});
        toast("Hesap bağlantısı kaldırıldı.");
        await refreshConnections();
        await refresh();
      } catch (error) {
        toast(error.message);
        disconnect.disabled = false;
      }
    }
  });

  $("#metaPagePicker").addEventListener("click", async event => {
    if (!event.target.closest("#selectMetaPage")) return;
    const pageId = $("#metaPageSelect")?.value;
    if (!pageId) return;
    event.target.disabled = true;
    try {
      await oauthApi("POST","select-meta",{pageId});
      toast("Facebook Sayfası seçildi.");
      await refreshConnections();
      await refresh();
    } catch (error) {
      toast(error.message);
      event.target.disabled = false;
    }
  });

  $("#mediaUrl").addEventListener("input", () => { pendingPublish=false; syncApplicability(); renderChannelRules(); scheduleDraftSave(); });
  $("#title").addEventListener("input", () => { pendingPublish=false; updateCounters(); renderChannelRules(); scheduleDraftSave(); });
  $("#text").addEventListener("input", () => { pendingPublish=false; updateCounters(); renderChannelRules(); scheduleDraftSave(); });
  $("#youtubePrivacy").addEventListener("change", () => { pendingPublish=false; scheduleDraftSave(); });
  $("#channels").addEventListener("change", () => { pendingPublish=false; renderChannelRules(); scheduleDraftSave(); });
  $("#saveDraft").addEventListener("click", () => saveDraft(false));
  $("#previewButton").addEventListener("click", () => { pendingPublish=renderPreview(); });
  $("#closePreview").addEventListener("click", closePreview);
  $("#cancelPreview").addEventListener("click", closePreview);
  $("#previewModal").addEventListener("click", event => { if (event.target === $("#previewModal")) closePreview(); });

  $("#mediaFile").addEventListener("change", () => {
    pendingPublish=false;
    const file = $("#mediaFile").files && $("#mediaFile").files[0];
    const help = $("#mediaHelp");
    if (!file) {
      help.textContent = "JPG, PNG, WEBP, MP4, MOV, M4V veya WEBM · en fazla 5 MB. Dosya seçerseniz yayın sırasında otomatik yüklenir.";
      help.classList.remove("uploading");
      return;
    }
    help.textContent = file.name + " · " + Math.max(1,Math.round(file.size/1024)) + " KB · yayın sırasında otomatik yüklenecek";
    help.classList.add("uploading");
    syncApplicability();
    renderChannelRules();
    scheduleDraftSave();
  });


  $("#channelRules").addEventListener("input", event => {
    pendingPublish=false;
    const field=event.target.closest("[data-channel-edit]");
    if (!field) return;
    const key=field.dataset.channelEdit;
    if (!Object.hasOwn(rules,key)) return;
    const type=field.dataset.editField;
    if (type === "title") channelTitles[key]=field.value;
    else channelTexts[key]=field.value;
    const feedback=ruleFeedback(key,type,field.value);
    const counter=field.closest("label")?.querySelector('[data-count="'+type+'"]');
    if (counter && feedback) {
      counter.textContent=feedback.text;
      counter.classList.toggle("invalid",Boolean(feedback.className));
    }
    scheduleDraftSave();
  });

  $("#generateAiVariants").addEventListener("click", async () => {
    const selected=selectedChannels();
    const title=($("#title")?.value || "").trim();
    const text=($("#text")?.value || "").trim();
    const target=$("#aiFeedback"),button=$("#generateAiVariants");
    if (!title || !text || !selected.length) {
      toast("Önce ana başlığı, metni ve yayın kanallarını seçin.");
      return;
    }
    button.disabled=true;
    button.textContent="Metin önerileri hazırlanıyor…";
    target.textContent="";
    try {
      const response=await fetch("/.netlify/functions/publisher-ai",{
        method:"POST",credentials:"same-origin",cache:"no-store",
        headers:{...await authHeaders(), "Content-Type":"application/json",Accept:"application/json"},
        body:JSON.stringify({title,text,channels:selected})
      });
      const result=await response.json().catch(()=>({}));
      if (!response.ok || !result.ok) throw new Error(result.error || "Yapay zekâ önerisi alınamadı");
      pendingPublish=false;
      for(const row of result.variants || []) {
        if (!selected.includes(row.channel)) continue;
        channelTexts[row.channel]=row.text;
        channelTitles[row.channel]=row.title;
      }
      renderChannelRules();
      const warnings=(result.warnings || []).map(x=>'<li>'+esc(x)+'</li>').join("");
      const facts=(result.keyFacts || []).map(x=>'<li>'+esc(x)+'</li>').join("");
      target.innerHTML='<strong>Önemli noktalar</strong><ul>'+facts+'</ul>'+
        (warnings ? '<strong>Kontrol gerektirenler</strong><ul>'+warnings+'</ul>' : "") +
        '<p>Öneriler düzenlenebilir. Veteriner hekim onayından önce yayınlanmaz.</p>';
      scheduleDraftSave();
      toast("Platform metinleri önerildi; tüm taslakları inceleyin.");
    }catch(error){
      target.textContent=error.message;
      toast(error.message);
    }finally{
      button.disabled=false;
      button.textContent="Yapay zekâyla platform metinleri hazırla";
    }
  });

  $("#channelRules").addEventListener("click", event => {
    const button=event.target.closest("[data-shorten]");
    if (!button) return;
    const key=button.dataset.shorten,rule=rules[key];
    if (!rule) return;
    pendingPublish=false;
    channelTexts[key]=shortenSuggestion(channelText(key),rule);
    renderChannelRules();
    scheduleDraftSave();
    toast("Kısaltma taslağı hazır. Eksilen tıbbi bilgileri ve anlamı kontrol ederek onaylayın.");
  });

  function checkUploadSize() {
    const file=$("#mediaFile")?.files?.[0];
    if (!file) return true;
    if (file.size > 5*1024*1024) {
      toast("Bu dosya 5 MB sınırını aşıyor. Şimdilik doğrudan erişilebilir medya bağlantısı kullanın.");
      return false;
    }
    return true;
  }

  let publishingInProgress=false;
  let activeSubmission=null;
  const INTENT_KEY="elci-one-click-publication-intent-v1";
  function submissionId(snapshot) {
    if (activeSubmission?.snapshot!==snapshot) {
      // Persist before submit so a lost response or page reload does not
      // generate a second dispatch for the same preview.
      const key=JSON.stringify({...formSnapshot(),savedAt:null,schedule:snapshot.startsWith("schedule:")?snapshot.slice(9,33):null,file:$("#mediaFile")?.files?.[0]?.name||""});
      let prior=null;
      try { prior=JSON.parse(localStorage.getItem(INTENT_KEY)||"null"); } catch {}
      activeSubmission={snapshot,id:prior?.key===key?prior.id:crypto.randomUUID()};
      localStorage.setItem(INTENT_KEY,JSON.stringify({key,id:activeSubmission.id}));
    }
    return activeSubmission.id;
  }
  async function publishNow() {
    if(publishingInProgress) return;
    if($("#previewModal").classList.contains("hidden") || !pendingPublish) return toast("Yayınlamak için önce önizlemeyi onaylayın.");
    if (!approvedPreviewSnapshot || approvedPreviewSnapshot !== currentPreviewSnapshot()) {
      pendingPublish=false;
      approvedPreviewSnapshot=null;
      $("#previewModal").classList.add("hidden");
      return toast("İçerik veya kanal seçimi değişti. Yayınlamadan önce yeniden önizleyin.");
    }
    const button = $("#publishButton");
    const confirmButton=$("#confirmPublish");
    const selected = selectedChannels();
    if (!checkUploadSize()) return;
    const issues=validateLocal(selected);
    if(issues.length) return toast(issues[0]);
    if (!selected.length) {
      toast("En az bir hazır kanal seçin.");
      return;
    }
    publishingInProgress=true;
    button.disabled = true;
    confirmButton.disabled=true;
    button.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i><span>YAYINLANIYOR…</span>';
    confirmButton.innerHTML='<i class="fa-solid fa-circle-notch fa-spin"></i> Yayınlanıyor…';
    try {
      const publicationId=submissionId(approvedPreviewSnapshot);
      let mediaUrl = $("#mediaUrl").value.trim();
      const channelMediaUrls = {};
      const file = $("#mediaFile").files && $("#mediaFile").files[0];
      if (file) {
        const help = $("#mediaHelp");
        help.textContent = "Medya uygun platform boyutlarına hazırlanıyor…";
        help.classList.add("uploading");
        if (file.type.startsWith("image/") && window.ElciMediaFit) {
          for (const channel of selected) {
            const adapted=await window.ElciMediaFit.adaptImage(file,channel);
            if (!adapted) {
              // Unrecognized image channel: do not silently deliver the wrong image.
              throw new Error("Bu platform için görsel boyutu tanımlanmamış: "+channel);
            }
            help.textContent=channel+" görseli yükleniyor ("+adapted.width+"×"+adapted.height+")…";
            const uploaded=await uploadMedia(adapted.file);
            channelMediaUrls[channel]=uploaded.url;
            mediaUrl ||= uploaded.url;
          }
        } else {
          // Video remains unchanged; 5 MB direct upload / external URL policy still applies.
          const uploaded = await uploadMedia(file);
          mediaUrl = uploaded.url;
        }
        help.textContent = "Medya kanallara uygun hazırlandı ✓";
      }
      const data = await api("POST", {
        publicationId,
        title:$("#title").value,
        text:$("#text").value,
        mediaUrl,
        youtubePrivacy:$("#youtubePrivacy").value,
        channelTexts:{...channelTexts},
        channelTitles:{...channelTitles},
        channelMediaUrls,
        channels:selected
      });
      renderResults(data.results || []);
      $("#previewModal").classList.add("hidden");
      pendingPublish=false;
      if (data.complete && data.historySaved !== false) {
        localStorage.removeItem(DRAFT_KEY);
        const stateEl=$("#draftState");
        if (stateEl) stateEl.textContent="Son yayın işlendi; yeni içerik için taslak alanı hazır.";
      } else {
        saveDraft(true);
      }
      toast(data.warning || (data.complete ? "Tüm seçili kanallara yayınlandı." : data.results?.some(item=>item.pending) ? "Instagram işliyor. Yayın geçmişinden aynı yüklemeyi kontrol edin." : "Bazı kanallar başarısız veya atlandı. Taslak saklandı; geçmişi kontrol edin."));
      await refresh();
    } catch (error) {
      // The request may have reached a platform even when the browser loses
      // the response. Never suggest an immediate retry of an uncertain publish.
      const message = String(error?.message || "Yayın sonucu doğrulanamadı.");
      toast(message + " Yayın isteği gönderilmiş olabilir; yeniden denemeden önce platformları ve yayın geçmişini kontrol edin.");
      saveDraft(true);
      pendingPublish=false;
      $("#previewModal").classList.add("hidden");
    } finally {
      publishingInProgress=false;
      button.disabled = false;
      confirmButton.disabled=false;
      button.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>ÖNİZLE VE YAYIN SEÇENEKLERİ</span>';
      confirmButton.innerHTML='<i class="fa-solid fa-paper-plane"></i> Şimdi yayınla';
    }
  }

  $("#publishForm").addEventListener("submit", event => {
    event.preventDefault();
    pendingPublish=true;
    if (!renderPreview()) pendingPublish=false;
  });

  $("#confirmPublish").addEventListener("click", async () => {
    if (!pendingPublish) return toast("Önce önizlemeyi açıp onaylayın.");
    await publishNow();
  });

  // Date and time are entered separately to make the day, hour and minute explicit.
  // The preview remains available even when the scheduling backend is locked.
  let schedulerReady=false;
  const updateSchedulePreview=()=>{
    const day=$("#publisherScheduleDate").value;
    const time=$("#publisherScheduleTime").value;
    const validDay=/^\d{4}-\d{2}-\d{2}$/.test(day);
    const validTime=/^([01]\d|2[0-3]):[0-5]\d$/.test(time);
    const combined=validDay&&validTime ? day+"T"+time : "";
    $("#publisherScheduleAt").value=combined;
    const preview=$("#publisherSchedulePreview");
    if (!combined) {preview.textContent="Gün, saat ve dakika seçin.";return;}
    const date=new Date(combined+":00+03:00");
    const valid=Number.isFinite(date.getTime())&&date.getTime()>=Date.now()+60000&&date.getTime()<=Date.now()+365*86400000;
    preview.textContent=valid ? "Seçim: "+day.split("-").reverse().join(".")+" "+time+" (Türkiye saati). "+(schedulerReady ? "Önizlemeyi onayladıktan sonra planlayabilirsiniz." : "Otomatik yayın henüz etkin değil.") : "En az 1 dakika, en fazla 1 yıl sonrası seçilmeli.";
  };
  const turkeyDateParts=(date)=>{ const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date); const value=Object.fromEntries(parts.filter(x=>["year","month","day"].includes(x.type)).map(x=>[x.type,x.value])); return `${value.year}-${value.month}-${value.day}`; };
  const scheduleDateInput=$("#publisherScheduleDate");
  scheduleDateInput.min=turkeyDateParts(new Date());
  scheduleDateInput.max=turkeyDateParts(new Date(Date.now()+365*86400000));
  scheduleDateInput.addEventListener("change",updateSchedulePreview);
  $("#publisherScheduleTime").addEventListener("input",updateSchedulePreview);
  updateSchedulePreview();

  // Scheduling is explicit: the user must approve the preview first.
  $("#publisherScheduleButton").addEventListener("click",async()=>{
    const input=$("#publisherScheduleAt"),button=$("#publisherScheduleButton");
    if (!schedulerReady) return toast("Otomatik yayın kapalı.");
    if ($("#previewModal").classList.contains("hidden") || !approvedPreviewSnapshot || approvedPreviewSnapshot!==currentPreviewSnapshot()) return toast("İçerik değişti. Önizlemeyi yeniden açıp onaylayın.");
    if (!input.value) return toast("Yayın tarihi ve saatini seçin.");
    // datetime-local has no timezone. Interpret it explicitly as Türkiye time (UTC+03:00),
    // independently of the browser or device timezone.
    const localDateTime=input.value;
    const scheduleSnapshot=approvedPreviewSnapshot;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localDateTime)) return toast("Geçerli tarih ve saat seçin.");
    const date=new Date(localDateTime+":00+03:00");
    if (!Number.isFinite(date.getTime()) || date.getTime()<Date.now()+60000 || date.getTime()>Date.now()+365*86400000) return toast("Türkiye saatine göre 1 dakika ile 1 yıl sonrası arasında tarih seçin.");
    const selected=selectedChannels();
    if (!selected.length || selected.some(c=>!["instagram","facebook","youtube"].includes(c))) return toast("Planlama için yalnız Facebook, Instagram veya YouTube seçin.");
    if (!checkUploadSize()) return;
    if (validateLocal(selected).length) return toast("Platform kurallarını kontrol edin.");
    button.disabled=true;
    try {
      let mediaUrl=$("#mediaUrl").value.trim();
      const channelMediaUrls={};
      const file=$("#mediaFile").files?.[0];
      if(file) {
        if(file.type.startsWith("image/") && window.ElciMediaFit) {
          for(const channel of selected) {
            const adapted=await window.ElciMediaFit.adaptImage(file,channel);
            if(!adapted) throw new Error("Görsel uyarlaması yapılamadı: "+channel);
            const uploaded=await uploadMedia(adapted.file);
            channelMediaUrls[channel]=uploaded.url;
            mediaUrl ||= uploaded.url;
          }
        } else {
          mediaUrl=(await uploadMedia(file)).url;
        }
      }
      if (scheduleSnapshot!==currentPreviewSnapshot() || localDateTime!==input.value) throw new Error("İçerik veya tarih değişti; tekrar önizleyip onaylayın.");
      const result=await api("POST",{
        publicationId:submissionId("schedule:"+date.toISOString()+":"+scheduleSnapshot),
        title:$("#title").value,text:$("#text").value,mediaUrl,
        channelMediaUrls,channelTexts:{...channelTexts},channelTitles:{...channelTitles},
        youtubePrivacy:$("#youtubePrivacy").value,channels:selected,publishAt:date.toISOString()
      });
      if(!result.scheduled) throw new Error("Planlama doğrulanamadı");
      closePreview();
      toast("Yayın planlandı: "+date.toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"}));
      await refresh();
    } catch(error){toast(error.message);}
    finally{button.disabled=false;}
  });

  document.addEventListener("click",async event=>{
    const button=event.target.closest("[data-cancel-schedule]");
    if(!button || !window.confirm("Bu planlanan yayını iptal etmek istiyor musunuz?")) return;
    button.disabled=true;
    try {
      const result=await api("POST",{cancelScheduleId:button.dataset.cancelSchedule});
      if(!result.ok) throw new Error("Planlama iptal edilemedi");
      toast("Planlanan yayın iptal edildi.");await refresh();
    } catch(error){toast(error.message);button.disabled=false;}
  });

  $("#loginButton").addEventListener("click", () => {
    if (window.netlifyIdentity) window.netlifyIdentity.open("login");
  });
  $("#logoutButton").addEventListener("click", () => {
    if (window.netlifyIdentity) window.netlifyIdentity.logout();
  });

  function showApp(nextUser) {
    user = nextUser;
    $("#userEmail").textContent = (user && user.email) || "";
    login.classList.add("hidden");
    app.classList.remove("hidden");
    // Draft restoration must not depend on network availability: a failed
    // status request should not hide the operator's locally saved work.
    refresh().finally(restoreDraft);
    refreshConnections();
    updateCounters();
    const params = new URLSearchParams(location.search);
    if (params.get("oauth") === "ok") {
      const provider = params.get("provider");
      toast(provider === "meta" ? "Meta hesabı bağlandı." : "Google hesabı bağlandı.");
      history.replaceState({}, "", location.pathname);
    } else if (params.get("oauth") === "cancelled") {
      toast("Hesap bağlantısı iptal edildi.");
      history.replaceState({}, "", location.pathname);
    } else if (params.get("oauth") === "error") {
      toast("Hesap bağlantısı tamamlanamadı; bağlantı durumunu kontrol edin.");
      history.replaceState({}, "", location.pathname);
    }
  }

  function showLogin() {
    user = null;
    app.classList.add("hidden");
    login.classList.remove("hidden");
  }

  const identity = window.netlifyIdentity;
  if (!identity) {
    showLogin();
    return;
  }
  identity.on("init", current => current ? showApp(current) : showLogin());
  identity.on("login", current => {
    identity.close();
    showApp(current);
  });
  identity.on("logout", showLogin);
  identity.init({APIUrl:window.location.origin + "/.netlify/identity"});
})();
