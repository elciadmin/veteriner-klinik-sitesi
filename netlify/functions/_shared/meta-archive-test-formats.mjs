export const META_ARCHIVE_TEST_FORMATS=Object.freeze({
 'instagram-photo':{channel:'instagram',format:'photo',kinds:['image/jpeg'],min:1,max:1},
 'instagram-photo-story':{channel:'instagram',format:'story',kinds:['image/jpeg'],min:1,max:1},
 'instagram-story':{channel:'instagram',format:'story',kinds:['video/mp4'],min:1,max:1},
 'instagram-reel':{channel:'instagram',format:'reel',kinds:['video/mp4'],min:1,max:1},
 'instagram-carousel':{channel:'instagram',format:'carousel',kinds:['image/jpeg','video/mp4'],min:2,max:10},
 'facebook-photo':{channel:'facebook',format:'feed',kinds:['image/jpeg'],min:1,max:1},
 'facebook-photo-story':{channel:'facebook',format:'story',kinds:['image/jpeg'],min:1,max:1},
 'facebook-story':{channel:'facebook',format:'story',kinds:['video/mp4'],min:1,max:1},
 'facebook-reel':{channel:'facebook',format:'reel',kinds:['video/mp4'],min:1,max:1},
 'facebook-carousel':{channel:'facebook',format:'multiphoto',kinds:['image/jpeg'],min:2,max:10},
 'facebook-video':{channel:'facebook',format:'feed',kinds:['video/mp4'],min:1,max:1,long:true}
});
export const TEST_ASSET_MAX=3*1024*1024,TEST_JOB_MAX=12*1024*1024;
export const isTestId=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
export const isHash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
export const marker=id=>'EVOS TEST / '+id;
export const title=platform=>'EVOS TEST '+platform;
export function validateManifest(s,now=Date.now()){
 const f=META_ARCHIVE_TEST_FORMATS[s?.platform],exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k.split(',').sort().join(',');
 if(!exact(s,'id,platform,title,caption,visualMarker,assets,scheduled,testOnly,visiblePublicApproved,confirmed,aiDisclosure')||!isTestId(s.id)||!f||s.title!==title(s.platform)||s.visualMarker!==marker(s.id)||s.caption!==(f.format==='story'?'':marker(s.id))||s.testOnly!==true||s.visiblePublicApproved!==true||s.confirmed!==true||typeof s.aiDisclosure!=='boolean'||!Number.isSafeInteger(s.scheduled)||s.scheduled<now+60000||s.scheduled>now+86400000||!Array.isArray(s.assets)||s.assets.length<f.min||s.assets.length>f.max||new Set(s.assets.map(x=>x?.sha256)).size!==s.assets.length||s.assets.some(a=>!exact(a,'sha256,mime,bytes')||!isHash(a.sha256)||!f.kinds.includes(a.mime)||!Number.isSafeInteger(a.bytes)||a.bytes<12||a.bytes>TEST_ASSET_MAX)||s.assets.reduce((n,a)=>n+a.bytes,0)>TEST_JOB_MAX)throw Error('Approved small test manifest required');
 return f;
}
