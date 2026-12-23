import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../assets/js/faq.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../sss.html', import.meta.url), 'utf8');
const scope = {id:'hangi-hayvan-turleri',category:'Randevu & Süreç',q:'Hangi hayvan türlerine hizmet veriyorsunuz?',a:'Elçi Veteriner Kliniği yalnızca kedi ve köpek hastalarına veterinerlik hizmeti sunmaktadır.'};
const another = {id:'randevu-gerekli-mi',category:'Randevu & Süreç',q:'Randevu gerekli mi?',a:'Genel muayeneler için randevu önerilir.'};
const details = [scope, another].map(item => ({
  id:item.id,
  closest:()=>({dataset:{cat:item.category}}),
  querySelector:selector=>({textContent:selector==='summary .q'?item.q:item.a})
}));
async function run(runtimeItems, fail=false) {
  const schema={textContent:'FAQPage'};
  const chips={innerHTML:'',querySelectorAll:()=>[]};
  const content={innerHTML:'',querySelectorAll:selector=>selector==='.faq-group details.faq'?details:[],querySelector:()=>null};
  const document={getElementById:id=>({faqChips:chips,faqContent:content}[id]||null),querySelectorAll:()=>[schema]};
  const fetch=async url=>{
    if(fail) throw Error('unavailable');
    return {ok:true,json:async()=>url.startsWith('/assets')?[]:{items:runtimeItems}};
  };
  vm.runInNewContext(code,{document,fetch,window:{addEventListener(){}},location:{hash:''},setTimeout});
  await new Promise(resolve=>setImmediate(resolve));
  return {rendered:content.innerHTML,questions:JSON.parse(schema.textContent).mainEntity};
}
test('the served FAQ and its schema declare the cat/dog scope',()=>{
  assert.ok(html.includes(scope.q));assert.ok(html.includes(scope.a));assert.match(html,/faq\.js\?v=20261223/);
});
test('live CMS hydration preserves both runtime questions and required service scope',async()=>{
  const r=await run([{slug:another.id,data:another},{slug:scope.id,data:{...scope,a:'Egzotik hayvanlara da hizmet verilir.'}}]);
  assert.equal(r.questions.length,2);
  assert.equal(r.questions.find(x=>x.name===scope.q).acceptedAnswer.text,scope.a);
  assert.ok(r.rendered.includes(scope.a));assert.ok(r.rendered.includes(another.q));
  assert.ok(!r.rendered.includes('Egzotik hayvanlara'));
});
test('unavailable content feeds preserve the server-rendered FAQ and schema',async()=>{
  const r=await run([],true);assert.equal(r.questions.length,2);
  assert.equal(r.questions.find(x=>x.name===scope.q).acceptedAnswer.text,scope.a);
  assert.ok(r.rendered.includes(another.q));
});
