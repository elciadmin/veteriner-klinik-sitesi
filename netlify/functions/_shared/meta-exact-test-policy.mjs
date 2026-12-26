import {createHash} from 'node:crypto';
import {META_ARCHIVE_TEST_FORMATS,isTestId,isHash} from './meta-archive-test-formats.mjs';
export const CLINIC_META=Object.freeze({pageId:'1400995733104701',instagramId:'17841458578371030',username:'elcivetklinigi'});
export const EXACT_META_TESTS=Object.freeze([
  {
    "id": "50231abf-4bcd-4af8-9ba0-1b4e7a733f94",
    "platform": "instagram-reel",
    "scheduled": 1798280400000,
    "expires": 1798282200000,
    "digest": "a0738535a24acadd9ac47638eab0ce37a5e04fcb0a730071ad7ac280c41c84a5"
  },
  {
    "id": "81b5a325-f1f1-4acc-a2cf-0523414280b8",
    "platform": "facebook-reel",
    "scheduled": 1798280520000,
    "expires": 1798282320000,
    "digest": "c65e5bae1d9ea9fc9e8e89c951083949cf522a76b82fa62b99d6311d8045e2ef"
  },
  {
    "id": "f01828f1-64d4-4f63-8503-024dbb0c689d",
    "platform": "instagram-photo",
    "scheduled": 1798280640000,
    "expires": 1798282440000,
    "digest": "ae9f0c9ae223900c099e7a9db1038fb30a29afddad8e10f7324c2fe32421186b"
  },
  {
    "id": "bc8fb9d7-8fa5-4087-b8ac-a0cd838394ed",
    "platform": "facebook-photo",
    "scheduled": 1798280760000,
    "expires": 1798282560000,
    "digest": "ea8fd9343c591647a520d0dfe0bd3d3f150c391b2dd30e6446caf36ef98bda29"
  },
  {
    "id": "6e5e34aa-9028-4bb6-ba82-62887d177e02",
    "platform": "instagram-photo-story",
    "scheduled": 1798280880000,
    "expires": 1798282680000,
    "digest": "00e8cd8999d536aa06f17802b73b8cf618d94e7d69762fbf0fcb9df39f86cb14"
  },
  {
    "id": "ce76833c-0b9f-4b07-a3b5-6c0d4d03912a",
    "platform": "facebook-photo-story",
    "scheduled": 1798281000000,
    "expires": 1798282800000,
    "digest": "fe87f8a3d271b0799428fc4da8fa6fe3a6d28ca2e6409f672f118e4ee3f9e5f5"
  },
  {
    "id": "8ece7709-d795-424c-86e4-8ae955af8ed2",
    "platform": "instagram-story",
    "scheduled": 1798281120000,
    "expires": 1798282920000,
    "digest": "e77a80e345fb053d096a72b535edbc6ba4d3a652e3cff53cf2d8bebe015c4d59"
  },
  {
    "id": "86cf1312-7fab-4e14-9c18-ce111f5f5c1f",
    "platform": "facebook-story",
    "scheduled": 1798281240000,
    "expires": 1798283040000,
    "digest": "5ddf514b50282f78a742c908d8ff5520c65718ea5afc0f73868516f35b08f9f1"
  },
  {
    "id": "b4a96182-f4e4-4063-861a-ad8bc96aa277",
    "platform": "instagram-carousel",
    "scheduled": 1798281360000,
    "expires": 1798283160000,
    "digest": "60dfa5c4ca47a753b937b5602cd5c0a40518884eee8915ec4570a5afc9964915"
  },
  {
    "id": "3a88359f-c941-4ece-8307-4889aad8bcce",
    "platform": "facebook-carousel",
    "scheduled": 1798281480000,
    "expires": 1798283280000,
    "digest": "58134f32c6ba233a11997e9e16bad5400ff9120f18543f5ddd5c7822ca2891bc"
  },
  {
    "id": "5af32c3f-b583-469a-ac7f-f3f57056e9d3",
    "platform": "facebook-video",
    "scheduled": 1798281600000,
    "expires": 1798283400000,
    "digest": "1a3a884afbce6e25213cd1cfe186a7e7d62c7cb9eb3408032f2ffcb8d7bee87d"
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

