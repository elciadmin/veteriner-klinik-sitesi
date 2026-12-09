const INIT_URL = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status";
const GOOGLE_REASONS = new Set([
  "badRequest", "invalidArgument", "invalidCategoryId", "invalidDescription",
  "invalidPublishAt", "invalidTags", "invalidTitle", "invalidVideoMetadata",
  "mediaBodyRequired", "uploadLimitExceeded", "forbidden", "insufficientPermissions",
  "quotaExceeded", "rateLimitExceeded", "userRateLimitExceeded", "youtubeSignupRequired",
  "authenticatedUserAccountClosed", "authenticatedUserAccountSuspended", "channelNotFound",
  "unauthorized", "authError", "required", "notFound", "backendError", "internalError",
  "invalidContentLength", "invalid_grant", "invalid_client", "INVALID_ARGUMENT",
  "FAILED_PRECONDITION", "PERMISSION_DENIED", "UNAUTHENTICATED", "RESOURCE_EXHAUSTED",
  "NOT_FOUND", "INTERNAL", "UNAVAILABLE"
]);
const PHASE = Object.freeze({
  authorization:"bağlantı", media:"video hazırlama", init:"yükleme oturumu",
  upload:"dosya aktarımı", receipt:"yayın teyidi"
});
class UploadPhaseError extends Error {}
const fail = (phase, message, status, reason) => {
  const details = [Number.isInteger(status) && status >= 100 && status <= 599 ? "HTTP " + status : null,
    GOOGLE_REASONS.has(reason) ? reason : null].filter(Boolean);
  return new UploadPhaseError("YouTube [" + PHASE[phase] + "]: " + message +
    (details.length ? " (" + details.join(" / ") + ")" : ""));
};
async function providerFailure(response, phase) {
  const data = await response.json().catch(() => ({}));
  const codes = data?.error?.errors;
  const reason = (Array.isArray(codes) ? codes.find(x => GOOGLE_REASONS.has(x?.reason))?.reason : null)
    || data?.error?.status || data?.error?.reason;
  return fail(phase,"YouTube isteği reddetti",response.status,reason);
}
async function boundedVideo(response, type, maxBytes) {
  const rawLength = response.headers.get("content-length");
  const length = rawLength !== null && /^\d+$/.test(rawLength) ? Number(rawLength) : null;
  if (length !== null && (!Number.isSafeInteger(length) || length > maxBytes)) {
    throw fail("media","Video boyutu izin verilen sınırı aşıyor");
  }
  if (!response.body) throw fail("media","Video içeriği alınamadı");
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      bytes += item.value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel().catch(() => {});
        throw fail("media","Video boyutu izin verilen sınırı aşıyor");
      }
      chunks.push(item.value);
    }
  } finally {
    reader.releaseLock();
  }
  if (bytes === 0) throw fail("media","Video dosyası boş");
  // Fetch decodes encoded media; the transfer's exact byte count is the decoded body size.
  const encoded = response.headers.get("content-encoding");
  if (length !== null && (!encoded || encoded.toLowerCase() === "identity") && length !== bytes) {
    throw fail("media","Video boyutu sunucunun bildirdiği değerle uyuşmuyor");
  }
  return new Blob(chunks,{type});
}
function sessionUrl(location) {
  try {
    const u = new URL(location);
    if (u.protocol === "https:" && u.hostname === "www.googleapis.com" && !u.port &&
        !u.username && !u.password && !u.hash && u.pathname === "/upload/youtube/v3/videos" &&
        u.searchParams.get("upload_id")) return u.href;
  } catch {}
  throw fail("init","Geçerli bir YouTube yükleme oturumu dönmedi");
}
export async function uploadYouTubeVideo(payload,{accessToken,validatedMediaUrl,maxBytes,fetchImpl=globalThis.fetch}) {
  let phase = "authorization";
  try {
    const token = await accessToken();
    phase = "media";
    const media = await fetchImpl(validatedMediaUrl,{cache:"no-store",redirect:"error"});
    if (!media.ok) throw fail(phase,"Video indirilemedi",media.status);
    const type = (media.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!/^video\/(mp4|webm|quicktime|x-m4v)$/.test(type)) throw fail(phase,"Bağlantı geçerli bir video dosyası döndürmedi");
    const body = await boundedVideo(media,type,maxBytes);
    const size = String(body.size);
    phase = "init";
    const init = await fetchImpl(INIT_URL,{
      method:"POST",cache:"no-store",redirect:"error",
      headers:{Authorization:"Bearer " + token,"Content-Type":"application/json; charset=UTF-8",
        "X-Upload-Content-Type":type,"X-Upload-Content-Length":size},
      body:JSON.stringify({snippet:{title:payload.title.slice(0,100),description:payload.text,categoryId:"15"},
        status:{privacyStatus:payload.youtubePrivacy || "public",selfDeclaredMadeForKids:false}})
    });
    if (!init.ok) throw await providerFailure(init,phase);
    const target = sessionUrl(init.headers.get("location"));
    phase = "upload";
    const uploaded = await fetchImpl(target,{method:"PUT",redirect:"manual",
      headers:{Authorization:"Bearer " + token,"Content-Type":type,"Content-Length":size},body});
    if (uploaded.status === 308) throw fail(phase,"Yükleme tamamlanmadı; tekrar göndermeden önce YouTube Studio’yu kontrol edin",308);
    if (!uploaded.ok) throw await providerFailure(uploaded,phase);
    phase = "receipt";
    const data = await uploaded.json().catch(() => ({}));
    if (typeof data.id !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(data.id)) {
      throw fail(phase,"Video kimliği dönmedi; tekrar göndermeden önce YouTube Studio’yu kontrol edin");
    }
    return {id:data.id};
  } catch (error) {
    if (error instanceof UploadPhaseError) throw error;
    throw fail(phase,phase === "authorization" ? "Bağlantı anahtarı yenilenemedi" : "İşlem tamamlanamadı");
  }
}
