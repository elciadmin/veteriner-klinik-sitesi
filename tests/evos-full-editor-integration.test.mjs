import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {editorTarget} from '../admin/evos-editor-routing.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ids=h=>new Set([...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const scripts=h=>[...h.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
test('full publisher and website editors preserve all established engine elements and scripts',()=>{
 for(const [old,current] of [['admin/yayin.html','admin/evos-publisher-studio.html'],['admin/index.html','admin/evos-site-editor.html']]){
  const original=read(old),integrated=read(current);
  for(const i of ids(original))assert.ok(ids(integrated).has(i),'missing original element '+i);
  for(const src of scripts(original))assert.ok(scripts(integrated).includes(src),'missing original engine '+src);
  assert.match(integrated,/evos-integrated-editors\.css/);assert.match(integrated,/evos-editor-session-bridge\.js/);
  assert.match(integrated,/noindex,nofollow,noarchive/);
 }
 assert.match(read('admin/evos-publisher-studio.html'),/id="confirmPublish"/);
 assert.match(read('admin/evos-publisher-studio.html'),/id="publisherScheduleButton"/);
 assert.match(read('admin/evos-publisher-studio.html'),/id="mediaFile"/);
});
test('portal maps all requested site management modules to fixed authorized editor routes',()=>{
 assert.equal(editorTarget('publications'),'/admin/evos-publisher-studio.html');
 for(const k of ['blog','announcements','faq','home','homefaq','services','reviews','homereviews','stories','instagram','media','archive','settings'])assert.match(editorTarget(k),/^\/admin\/evos-site-editor\.html#/);
 for(const k of ['appointments','finance','publisher','https://evil.example','__proto__'])assert.equal(editorTarget(k),null);
});
