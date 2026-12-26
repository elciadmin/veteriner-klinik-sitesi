import {createHash} from 'node:crypto';
import {META_ARCHIVE_TEST_FORMATS,isTestId,isHash} from './meta-archive-test-formats.mjs';
export const CLINIC_META=Object.freeze({pageId:'1400995733104701',instagramId:'17841458578371030',username:'elcivetklinigi'});
export const EXACT_META_TESTS=Object.freeze([
  {
    "id": "4d3b8404-51ce-4787-9a30-1618a84aacaf",
    "platform": "facebook-photo",
    "scheduled": 1798287000000,
    "expires": 1798288800000,
    "digest": "826840d2c5fba52b51c1e12f182b7e86732ae9c62dec598cb5fce5d7890b7faf"
  },
  {
    "id": "8ec2a37a-287a-4bf1-8664-b47ccc048ba5",
    "platform": "instagram-photo-story",
    "scheduled": 1798287240000,
    "expires": 1798289040000,
    "digest": "5fa626c661c64919df39232c239f67d8e19b38aafd34c88ef76845b319db3c1e"
  },
  {
    "id": "415d24ec-672c-4249-b360-0009c1b16e55",
    "platform": "facebook-carousel",
    "scheduled": 1798287480000,
    "expires": 1798289280000,
    "digest": "8e0ea0832340a20d00090bf3dbe9a0657aac56f93584a919e2c0563c25275b87"
  },
  {
    "id": "a56da513-38bc-415b-bdcc-d58f7171f234",
    "platform": "facebook-video",
    "scheduled": 1798287720000,
    "expires": 1798289520000,
    "digest": "196e5dd8bccf43c76669108cddb2870aac9536a13e96048bd6447b88d36c5973"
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

