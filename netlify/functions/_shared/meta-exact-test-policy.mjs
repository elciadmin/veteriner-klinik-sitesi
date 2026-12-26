import {createHash} from 'node:crypto';
import {META_ARCHIVE_TEST_FORMATS,isTestId,isHash} from './meta-archive-test-formats.mjs';
export const CLINIC_META=Object.freeze({pageId:'1400995733104701',instagramId:'17841458578371030',username:'elcivetklinigi'});
export const EXACT_META_TESTS=Object.freeze([
  {
    "id": "a3bb3d3e-ac5d-46a9-8c8f-73692639b1a7",
    "platform": "instagram-reel",
    "scheduled": 1798282800000,
    "expires": 1798284600000,
    "digest": "fd32044ac8846d0f8219ac92618aa4c525299715b431def7fa75c3d50f0e112f"
  },
  {
    "id": "677a4360-2148-44ae-a69b-fc47c52e1211",
    "platform": "facebook-reel",
    "scheduled": 1798282920000,
    "expires": 1798284720000,
    "digest": "d381e2e2a2bcdea0fff2925a30083cb10b95fa0d2aa3bd4efa38c68881dc431b"
  },
  {
    "id": "f93c1a51-2fd3-4801-9199-1985ec681273",
    "platform": "instagram-photo",
    "scheduled": 1798283040000,
    "expires": 1798284840000,
    "digest": "ec9d5fc12bbdc1ae90b64d12f92afdb50bfcdc89f745e24359519b57adc163b9"
  },
  {
    "id": "cc63caa6-2560-4d1b-b81d-82ce99f38b5b",
    "platform": "facebook-photo",
    "scheduled": 1798283160000,
    "expires": 1798284960000,
    "digest": "039ef71b1af53c28eae7267d782aa71f9d59ace74dd2c1ec31ebae0a30c17ccb"
  },
  {
    "id": "ff103d0a-72ac-4641-923e-08d85897a04e",
    "platform": "instagram-photo-story",
    "scheduled": 1798283280000,
    "expires": 1798285080000,
    "digest": "5d8fe27cb4cc3e38d068699a9719c251b053ed015fe0e9845be357299dc552a7"
  },
  {
    "id": "47975d07-7e04-43b5-b6b5-3361d5cf7ee2",
    "platform": "facebook-photo-story",
    "scheduled": 1798283400000,
    "expires": 1798285200000,
    "digest": "424b9bc4894d597b9a80c409c81505a92e29edd55b4b6ed282230071e7e4df6a"
  },
  {
    "id": "a7efe1d4-36d7-4d5c-8ff1-5ceaf0629dea",
    "platform": "instagram-story",
    "scheduled": 1798283520000,
    "expires": 1798285320000,
    "digest": "1d1c23e01aacd2de5c5bd38f917f781a1d935ecf86a37ef5275bef9175a076e4"
  },
  {
    "id": "9be503ff-e327-42ab-8dc5-42e56b21fc40",
    "platform": "facebook-story",
    "scheduled": 1798283640000,
    "expires": 1798285440000,
    "digest": "9a856b2f3f555c78c54f8f42c497d886bd1d04ba971fccdad587abb9c3016f33"
  },
  {
    "id": "76b8bba4-d652-4446-a7d1-fec3bbf6b848",
    "platform": "instagram-carousel",
    "scheduled": 1798283760000,
    "expires": 1798285560000,
    "digest": "de7d4ff81afbaec5899bc5f96fadc49c5d04f22dc7ecd9d1a20df260d6e32ae8"
  },
  {
    "id": "bfb11c66-6861-4a7e-83a4-9b46899e4cc6",
    "platform": "facebook-carousel",
    "scheduled": 1798283880000,
    "expires": 1798285680000,
    "digest": "f7b670ec7447f53af9a9dcf98df8f324d23a474fd7d734b192b2487dcd27e639"
  },
  {
    "id": "a001dd68-8925-49fb-bb18-a58210b103f8",
    "platform": "facebook-video",
    "scheduled": 1798284000000,
    "expires": 1798285800000,
    "digest": "e2351798081a1ca894339bcc335920a85c46eaac45a0a52bd5c5f4b042d414f2"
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

