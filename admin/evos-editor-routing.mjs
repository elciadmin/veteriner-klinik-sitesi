// All editing destinations are fixed same-origin paths. Never accept an arbitrary URL.
const site='/admin/evos-site-editor.html';
const routes=Object.freeze({publications:'/admin/evos-publisher-studio.html',blog:site+'#collection/blog',announcements:site+'#collection/announcements',faq:site+'#collection/faq',home:site+'#home',homefaq:site+'#home/faq',services:site+'#services',reviews:site+'#collection/reviews',homereviews:site+'#home/reviews',stories:site+'#stories',instagram:site+'#collection/instagram',media:site+'#media',archive:site+'#archive',settings:site+'#settings'});
export const editorTarget=section=>Object.hasOwn(routes,section)?routes[section]:null;
