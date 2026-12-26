import {createHash} from 'node:crypto';
import {META_ARCHIVE_TEST_FORMATS,isTestId,isHash} from './meta-archive-test-formats.mjs';
export const CLINIC_META=Object.freeze({pageId:'1400995733104701',instagramId:'17841458578371030',username:'elcivetklinigi'});
export const EXACT_META_TESTS=Object.freeze([]); // intentionally empty; replace only after owner-reviewed exact manifest list
export const MAX_TESTS=11;
export function manifestDigest(s){return createHash('sha256').update(JSON.stringify([s.id,s.platform,s.title,s.caption,s.visualMarker,s.assets.map(a=>[a.sha256,a.mime,a.bytes]),s.scheduled,s.testOnly,s.visiblePublicApproved,s.confirmed,s.aiDisclosure])).digest('hex')}
export function makeExactMetaPolicy(entries=EXACT_META_TESTS,{clock=Date.now}={}){
 if(!Array.isArray(entries)||entries.length>MAX_TESTS||new Set(entries.map(x=>x.id)).size!==entries.length||new Set(entries.map(x=>x.platform)).size!==entries.length||entries.some(e=>!isTestId(e.id)||!META_ARCHIVE_TEST_FORMATS[e.platform]||!isHash(e.digest)||!Number.isSafeInteger(e.scheduled)||!Number.isSafeInteger(e.expires)||e.expires<=e.scheduled||e.expires>e.scheduled+30*60000))throw Error('Invalid exact Meta test catalogue');
 const pinned=new Map(entries.map(e=>[e.id,Object.freeze({...e})]));
 const check=(id,action,s)=>{const e=pinned.get(id);if(!e||!['authorize','upload','advance','status','cleanup-proof'].includes(action))return false;if(s&&(s.id!==id||s.platform!==e.platform||s.scheduled!==e.scheduled||manifestDigest(s)!==e.digest))return false;if(action==='authorize')return clock()<e.scheduled;if(['upload','advance'].includes(action))return clock()>=e.scheduled&&clock()<e.expires;return true};
 return Object.freeze({check,entries:()=>[...pinned.values()]});
}

