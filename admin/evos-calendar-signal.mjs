// The official web approval store is authoritative. Only non-identifying calendar fields cross into EVOS.
const services=new Set(['Genel Muayene','Aşı & Koruyucu Sağlık','Kısırlaştırma Operasyonu','Diş & Ağız Sağlığı','Laboratuvar & Görüntüleme Yönlendirme','Laboratuvar (Kan/İdrar)','Cerrahi Değerlendirme','Doğum ve Jinekoloji','Diğer']);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const time=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const minute=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
function slot(value){if(typeof value!=='string')return null;const parts=value.trim().split(/\s*[–—-]\s*/);if(!time(parts[0])||parts.length>2)return null;if(parts.length===1)return{time:parts[0],duration:null};if(!time(parts[1]))return null;const duration=minute(parts[1])-minute(parts[0]);if(duration<5||duration>720)return null;return{time:parts[0],duration}}
const hash=async id=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ELCI-CALENDAR-V1:'+id)))).map(x=>x.toString(16).padStart(2,'0')).join('');
export async function buildCalendarSignal(list){
 if(!Array.isArray(list)||list.length>250||list.some(x=>!x||typeof x.id!=='string'||!/^[0-9A-Za-z-]{10,140}$/.test(x.id))||new Set(list.map(x=>x.id)).size!==list.length)throw Error('Incomplete calendar source');
 const entries=[];let pendingTime=0;
 for(const x of list){if(x.status!=='confirmed')continue;
  // The existing admin marks the visible requested slot as approved, without separate confirmed fields.
  // When both explicit confirmed fields are absent, approved requested slot is legitimate; never mix partial fields.
  const explicit=!!(x.confirmedDate||x.confirmedTime),day=explicit?x.confirmedDate:x.requestedDate,s=slot(explicit?x.confirmedTime:x.requestedTime);
  if(!date(day)||!s){pendingTime++;continue}
  entries.push({key:await hash(x.id),date:day,time:s.time,duration:s.duration,species:['Kedi','Köpek'].includes(x.species)?x.species:'Belirsiz',service:services.has(x.service)?x.service:'Diğer',basis:explicit?'confirmed':'approved-request'});
 }
 entries.sort((a,b)=>(a.date+' '+a.time).localeCompare(b.date+' '+b.time)||a.key.localeCompare(b.key));
 return{state:'verified',entries,pendingTime}
}
