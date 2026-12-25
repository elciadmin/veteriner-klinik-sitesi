import assert from 'node:assert/strict';
import {makeYouTubeTransport,CHUNK,assertSession} from '../netlify/functions/_shared/youtube-resumable-local.mjs';
const session='https://www.googleapis.com/upload/youtube/v3/videos?upload_id=synthetic';
const total=36*1024*1024+1234;let offset=0,posted=0,requests=0,lose=true;
const fetchImpl=async(url,init)=>{requests++;assert.equal(init.headers.Authorization,'Bearer mock-only');if(init.method==='POST'){assert.equal(init.headers['X-Upload-Content-Length'],String(total));assert.equal(JSON.parse(init.body).status.privacyStatus,'private');return new Response(null,{status:200,headers:{location:session}})}
if(init.headers['Content-Range']==='bytes */'+total)return offset===total?Response.json({id:'abcdefghijk'}):new Response(null,{status:308,headers:offset?{range:'bytes=0-'+(offset-1)}:{}});
const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(init.headers['Content-Range']);assert.equal(Number(m[1]),offset);assert.equal(Number(m[3]),total);offset+=init.body.length;
if(offset===total){posted++;if(lose){lose=false;throw Error('simulated lost final response')}return Response.json({id:'abcdefghijk'},{status:201})}return new Response(null,{status:308,headers:{range:'bytes=0-'+(offset-1)}})};
const a=makeYouTubeTransport({fetchImpl,getToken:async()=>'mock-only'});assert.throws(()=>assertSession('https://example.com/upload/youtube/v3/videos?upload_id=evil'));const started=await a.start({title:'synthetic',description:'synthetic',total,privacy:'private'});
assert.equal(started.session,session);let next=0,receipt;while(next<total){const bytes=new Uint8Array(Math.min(CHUNK,total-next));try{const r=await a.chunk({session,total,offset:next,bytes});if(r.state==='complete'){receipt=r.id;break}assert.equal(r.state,'incomplete');next=r.offset}catch{const check=await a.status({session,total});assert.equal(check.state,'complete');receipt=check.id;break}}
assert.equal(receipt,'abcdefghijk');assert.equal(posted,1);assert.equal(offset,total);console.log(JSON.stringify({bytes:total,requests,mockFinals:posted,receiptRecovered:true,externalPosts:0}));
