// Network-free interface: graph(method,path,parameters) and upload(videoId,url)
// are injected server-side and must use the already bound account's credential.
// Do not expose this module as an endpoint until real authorization/version verification.
const id=x=>{const v=String(x||'');if(!/^[0-9_]{1,90}$/.test(v))throw Error('Invalid provider ID');return v};
const good=x=>({state:'ready',...(x?{id:id(x)}:{})});
const getId=(values,k)=>id(values[k]?.id);
export function makeMetaFormatExecutor({channel,accountId,graph,upload}){
 const account=id(accountId);if(!['instagram','facebook'].includes(channel))throw Error('Unknown channel');
 return async (s,values)=>{
 const a=s.args;
 switch(s.op){
 case 'ig.container':{
  const kind=a.kind|| (a.type==='VIDEO'||a.type==='REELS'?'video':'image');
  const body={...(a.type==='IMAGE'?{}:{media_type:a.type}),[kind==='video'?'video_url':'image_url']:a.media,...(a.carouselItem?{is_carousel_item:true}:{}),...(a.caption?{caption:a.caption}:{})};
  const r=await graph('POST',account+'/media',body);return good(r.id)}
 case 'ig.carousel':{const r=await graph('POST',account+'/media',{media_type:'CAROUSEL',caption:a.caption,children:a.children.map(k=>getId(values,k)).join(',')});return good(r.id)}
 case 'ig.publish':{const r=await graph('POST',account+'/media_publish',{creation_id:getId(values,a.ref)});return good(r.id)}
 case 'status':{
  const r=await graph('GET',getId(values,a.ref),{fields:channel==='instagram'?'status_code':'status'});
  if(channel==='instagram'){if(r.status_code==='FINISHED')return good();if(['ERROR','EXPIRED'].includes(r.status_code))return{state:'failed'};return{state:'processing'}}
  const st=r.status||{},upload=st.uploading_phase?.status,processing=st.processing_phase?.status;
  if(st.video_status==='error'||upload==='error'||processing==='error')return{state:'failed'};
  if(['complete','completed'].includes(upload)||st.video_status==='ready')return good();
  return{state:'processing'};}
 case 'fb.photo.upload':{const r=await graph('POST',account+'/photos',{url:a.url,published:false});return good(r.id)}
 case 'fb.feed.multiphoto':{const r=await graph('POST',account+'/feed',{message:a.caption,attached_media:JSON.stringify(a.photos.map(k=>({media_fbid:getId(values,k)})))});return good(r.id)}
 case 'fb.story.photo':{const r=await graph('POST',account+'/photo_stories',{photo_id:getId(values,a.ref)});if(r.success!==true)throw Error('Uncertain photo story');return good(r.post_id)}
 case 'fb.video.start':{if(!['video_reels','video_stories'].includes(a.edge))throw Error('Invalid edge');const r=await graph('POST',account+'/'+a.edge,{upload_phase:'start'});
  const url=new URL(r.upload_url);if(url.origin!=='https://rupload.facebook.com'||url.username||url.password||!url.pathname.startsWith('/video-upload/'))throw Error('Unsafe upload destination');return good(r.video_id)}
 case 'fb.video.upload':{const r=await upload(getId(values,a.ref),a.url);if(r.success!==true)throw Error('Unverified upload');return good()}
 case 'fb.video.finish':{if(!['video_reels','video_stories'].includes(a.edge))throw Error('Invalid edge');const r=await graph('POST',account+'/'+a.edge,{upload_phase:'finish',video_id:getId(values,a.ref),...(a.aiDisclosure?{is_ai_generated:true}:{}),...(a.edge==='video_reels'?{video_state:'PUBLISHED',description:a.caption}:{})});if(r.success!==true)throw Error('Unverified finish');return good(r.post_id||getId(values,a.ref))}
 case 'fb.video.verify':{const r=await graph('GET',getId(values,a.ref),{fields:'status'}),st=r.status||{},p=st.publishing_phase||{};if(st.video_status==='error'||p.status==='error'||p.publish_status==='error')return{state:'failed'};if(p.publish_status==='published')return good(getId(values,a.result));return{state:'processing'}}
 case 'fb.feed':{const m=a.media;if(!m){const r=await graph('POST',account+'/feed',{message:a.caption});return good(r.id)}const r=m.kind==='image'?await graph('POST',account+'/photos',{url:m.url,caption:a.caption,published:true}):await graph('POST',account+'/videos',{file_url:m.url,description:a.caption});return good(r.post_id||r.id)}
 default:throw Error('Unsupported operation');
 }
 };
}
