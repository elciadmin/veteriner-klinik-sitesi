// Narrow, fail-closed local private technical-test gate. Not a normal publishing release.
const CHUNK=3*1024*1024,MAX=256*1024*1024;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const dateStart=Date.parse('2026-12-26T00:00:00+03:00'),dateEnd=Date.parse('2026-12-27T00:00:00+03:00');
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k.split(',').sort().join(',');
const entriesValid=(data)=>{
 if(!keys(data,'notBefore,expiresAt,entries')||!Number.isSafeInteger(data.notBefore)||!Number.isSafeInteger(data.expiresAt)||data.notBefore<dateStart||data.expiresAt>dateEnd||data.expiresAt<=data.notBefore||data.expiresAt-data.notBefore>90*60000||!Array.isArray(data.entries)||data.entries.length!==2||new Set(data.entries.map(e=>e?.id)).size!==2||new Set(data.entries.map(e=>e?.mediaHash)).size!==2)return false;
 return data.entries.every(e=>keys(e,'id,mediaHash,total,title,description,scheduled,parts')&&uuid(e.id)&&hash(e.mediaHash)&&Number.isSafeInteger(e.total)&&e.total>=12&&e.total<=MAX&&typeof e.title==='string'&&e.title.startsWith('EVOS')&&/test/i.test(e.title)&&e.title.length<=100&&typeof e.description==='string'&&e.description.length<=5000&&Number.isSafeInteger(e.scheduled)&&e.scheduled>=data.notBefore&&e.scheduled<data.expiresAt&&Array.isArray(e.parts)&&e.parts.length===Math.ceil(e.total/CHUNK)&&e.parts.every(hash)&&(e.parts.length!==1||e.parts[0]===e.mediaHash));
};
export function makePrivateTestPolicy(data,clock=Date.now){
 const valid=entriesValid(data);
 const active=()=>valid&&clock()>=data.notBefore&&clock()<data.expiresAt;
 const entry=id=>active()&&uuid(id)?data.entries.find(x=>x.id===id)||null:null;
 const allowed=spec=>{const expected=entry(spec?.id);return !!expected&&spec.platform==='youtube'&&spec.privacy==='private'&&spec.confirmed===true&&spec.mediaHash===expected.mediaHash&&spec.total===expected.total&&spec.title===expected.title&&spec.description===expected.description&&spec.scheduled===expected.scheduled&&Array.isArray(spec.parts)&&spec.parts.length===expected.parts.length&&spec.parts.every((p,i)=>p===expected.parts[i])};
 return Object.freeze({active,allowed,allowedId:id=>!!entry(id)});
}
