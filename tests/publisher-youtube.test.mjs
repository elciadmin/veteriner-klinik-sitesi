import assert from "node:assert/strict";
import test from "node:test";
import {uploadYouTubeVideo} from "../netlify/functions/_shared/publisher-youtube.mjs";

const path = "https://www.googleapis.com/upload/youtube/v3/videos?upload_id=opaque-session";
const init = () => new Response(null,{status:200,headers:{location:path}});
const bytes = Uint8Array.of(1, 3, 5, 7);
const media = (body=bytes,headers={}) => new Response(body,{headers:{"content-type":"video/mp4",...headers}});
const job = {title:"Elçi | Yayın Testi",text:"Teknik test.",youtubePrivacy:"unlisted"};
const reason = (http, code, message="provider unrestricted text") => Response.json({error:{message,errors:[{reason:code}]}},{status:http});
function start(steps,overrides={}) {
  let i=0;
  const run=uploadYouTubeVideo(job,{accessToken:async()=>"secret-access-token",validatedMediaUrl:"https://clinic.example/test.mp4",maxBytes:16,
    fetchImpl:async(url,opts) => {
      assert.ok(i<steps.length,"unexpected second attempt");
      const step=steps[i++];
      return typeof step==="function" ? step(url,opts) : step;
    },...overrides});
  return {run, count:()=>i};
}

test("known byte count, opaque session, right visibility and video id",async()=>{
  const t=start([media(),(url,opts)=>{
    assert.ok(url.includes("uploadType=resumable"));
    assert.equal(opts.method,"POST");
    assert.equal(opts.headers["X-Upload-Content-Type"],"video/mp4");
    assert.equal(opts.headers["X-Upload-Content-Length"],"4");
    assert.equal(JSON.parse(opts.body).status.privacyStatus,"unlisted");
    return init();
  },async(url,opts)=>{
    assert.equal(url,path);
    assert.equal(opts.method,"PUT");
    assert.equal(opts.headers["Content-Length"],"4");
    assert.equal(opts.headers.Authorization,"Bearer secret-access-token");
    assert.deepEqual(new Uint8Array(await opts.body.arrayBuffer()),bytes);
    return Response.json({id:"vid_1234567"},{status:201});
  }]);
  assert.deepEqual(await t.run,{id:"vid_1234567"});
  assert.equal(t.count(),3);
});

test("initialization rejection includes vetted reason but never provider text",async()=>{
  const t=start([media(),reason(400,"invalidTitle","sensitive https://secret.example/?token=private")]);
  await assert.rejects(t.run,e=>/yükleme oturumu.*HTTP 400 \/ invalidTitle/.test(e.message)&&!/secret|token|private/.test(e.message));
  assert.equal(t.count(),2);
});
test("upload rejection identifies the PUT phase, no automatic replay",async()=>{
  const t=start([media(),init(),reason(400,"mediaBodyRequired")]);
  await assert.rejects(t.run,/dosya aktarımı.*HTTP 400 \/ mediaBodyRequired/);
  assert.equal(t.count(),3);
});
test("authorization failure does not leak its raw provider description",async()=>{
  const t=start([],{accessToken:async()=>{throw Error("access-token private");}});
  await assert.rejects(t.run,e=>/bağlantı/.test(e.message)&&!/token|private/.test(e.message));
  assert.equal(t.count(),0);
});
test("provider unknown reason or long text cannot escape redaction",async()=>{
  const t=start([media(),reason(403,"maskmedata-123","Unexpected server text")]);
  await assert.rejects(t.run,e=>/HTTP 403/.test(e.message)&&!/maskme|Unexpected/.test(e.message));
});
test("successful HTTP response with no valid video id is not published",async()=>{
  const t=start([media(),init(),Response.json({status:"ok"},{status:201})]);
  await assert.rejects(t.run,/yayın teyidi.*Video kimliği dönmedi/);
});
test("incomplete session (308) is not reported as success or repeated",async()=>{
  const t=start([media(),init(),new Response(null,{status:308})]);
  await assert.rejects(t.run,/dosya aktarımı.*tamamlanmadı.*308/);
  assert.equal(t.count(),3);
});
test("oversized, empty, mismatched or wrong-MIME media never initializes",async()=>{
  for (const response of [
    media(new Uint8Array(32)),media(bytes,{"content-length":"17"}),
    media(new Uint8Array()),media(bytes,{"content-length":"5"}),
    media(bytes,{"content-type":"text/html"})
  ]) {
    const t=start([response]);
    await assert.rejects(t.run,/video hazırlama/);
    assert.equal(t.count(),1);
  }
});
test("unexpected upload session host cannot receive the file",async()=>{
  const t=start([media(),new Response(null,{headers:{location:"https://notgoogle.test/upload/youtube/v3/videos?upload_id=A"}})]);
  await assert.rejects(t.run,/Geçerli bir YouTube yükleme oturumu/);
  assert.equal(t.count(),2);
});


test("EVOS SEO closed test policy and exact provider metadata/cover validation",async()=>{
 const {makeSeoExactPolicy}=await import("../netlify/functions/_shared/youtube-seo-manifest.mjs");
 const {validateYoutubeDelivery,makeYoutubeMetadataTransport}=await import("../netlify/functions/_shared/youtube-metadata-v2.mjs");
 const {createHash}=await import("node:crypto");
 const policy=makeSeoExactPolicy([]);assert.equal(policy.size,0);assert.equal(policy.allows({privacy:"private"},"authorize"),false);
 const channel="UCj2kiAEEF2LyKko9P78RGPQ",meta={title:"EVOS SEO TEST",description:"Technical check",tags:["veteriner","test"],categoryId:"27",defaultLanguage:"tr",madeForKids:false};
 const cover=Uint8Array.from({length:20},(_,i)=>i),coverAsset={sha256:createHash("sha256").update(cover).digest("hex"),mime:"image/jpeg",bytes:cover.length},job={platform:"youtube",privacy:"private"};
 const opts={categoryIds:["27"],channel,job,coverAsset};
 assert.throws(()=>validateYoutubeDelivery(meta,{...opts,channel:"wrong"}));
 assert.throws(()=>validateYoutubeDelivery({...meta,categoryId:"99"},opts));
 const approved=validateYoutubeDelivery(meta,opts);assert.equal(approved.status.privacyStatus,"private");assert.deepEqual(approved.snippet.tags,meta.tags);
 let requests=0;const id="abcdefghijk";
 const transport=makeYoutubeMetadataTransport({getToken:async()=>"mock",fetchImpl:async(raw,init)=>{requests++;const u=new URL(raw);if(u.pathname.endsWith("/videos"))return Response.json({items:[{id,snippet:{...approved.snippet,channelId:channel},status:approved.status,processingDetails:{processingStatus:"succeeded"}}]});assert.equal(u.pathname,"/upload/youtube/v3/thumbnails/set");assert.equal(init.method,"POST");return Response.json({items:[{default:{url:"https://example.test/mock"}}]})}});
 await assert.rejects(transport.setCover(id,approved,cover,{ok:true,processing:"processing"}));assert.equal(requests,0);
 const verified=await transport.verify(id,approved);assert.equal(verified.ok,true);assert.equal(verified.processing,"succeeded");
 await assert.rejects(transport.setCover(id,approved,new Uint8Array(20),verified));assert.equal(requests,1);
 const receipt=await transport.setCover(id,approved,cover,verified);assert.equal(receipt.visualVerificationRequired,true);assert.equal(requests,2);
});
