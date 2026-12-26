import {createHash} from 'node:crypto';
import {META_ARCHIVE_TEST_FORMATS,isTestId,isHash} from './meta-archive-test-formats.mjs';
export const CLINIC_META=Object.freeze({pageId:'1400995733104701',instagramId:'17841458578371030',username:'elcivetklinigi'});
export const EXACT_META_TESTS=Object.freeze([
  {
    "id": "72b7a27c-9724-40c3-8935-abd30e87ef2a",
    "platform": "facebook-photo",
    "scheduled": 1798289400000,
    "expires": 1798291200000,
    "digest": "12d0b52fa6fa596bffd1377178e7d4cbedfa332f4c8f943d890d0549c2e317a1"
  },
  {
    "id": "122ce4fc-ec75-4711-88d7-01d4d91066e3",
    "platform": "instagram-photo-story",
    "scheduled": 1798289700000,
    "expires": 1798291500000,
    "digest": "a07c06dff81f5f251aa6b07cbc1a631f309a9764aa287437fdcf7b277ed57d6b"
  },
  {
    "id": "fa51c632-0e41-4ac5-8056-4bde4e569305",
    "platform": "facebook-carousel",
    "scheduled": 1798290000000,
    "expires": 1798291800000,
    "digest": "768e7c0f518e1ff6b85a2b986c461da88ddc5409f91571315332d9d57906b309"
  },
  {
    "id": "ea7d83f9-87c8-4b7d-bccd-7c0c7398b086",
    "platform": "facebook-video",
    "scheduled": 1798290300000,
    "expires": 1798292100000,
    "digest": "0b7ada5d0a6d44faf0ebe555ddd7f424bfb4c7c1708149012d3a32053732ace3"
  }
]); // intentionally empty; replace only after owner-reviewed exact manifest list
export const MAX_TESTS=11;
export function manifestDigest(s){return createHash('sha256').update(JSON.stringify([s.id,s.platform,s.title,s.caption,s.visualMarker,s.assets.map(a=>[a.sha256,a.mime,a.bytes]),s.scheduled,s.testOnly,s.visiblePublicApproved,s.confirmed,s.aiDisclosure])).digest('hex')}
export function makeExactMetaPolicy(entries=EXACT_META_TESTS,{clock=Date.now}={}){
 if(!Array.isArray(entries)||entries.length>MAX_TESTS||new Set(entries.map(x=>x.id)).size!==entries.length||new Set(entries.map(x=>x.platform)).size!==entries.length||entries.some(e=>!isTestId(e.id)||!META_ARCHIVE_TEST_FORMATS[e.platform]||!isHash(e.digest)||!Number.isSafeInteger(e.scheduled)||!Number.isSafeInteger(e.expires)||e.expires<=e.scheduled||e.expires>e.scheduled+30*60000))throw Error('Invalid exact Meta test catalogue');
 const pinned=new Map(entries.map(e=>[e.id,Object.freeze({...e})]));
 const check=(id,action,s)=>{const e=pinned.get(id);if(!e||!['authorize','upload','advance','status','cleanup-proof'].includes(action))return false;if(s&&(s.id!==id||s.platform!==e.platform||s.scheduled!==e.scheduled||manifestDigest(s)!==e.digest))return false;if(action==='authorize')return clock()<e.scheduled;if(['upload','advance'].includes(action))return clock()>=e.scheduled&&clock()<e.expires;return true};
 return Object.freeze({check,entries:()=>[...pinned.values()]});
}

