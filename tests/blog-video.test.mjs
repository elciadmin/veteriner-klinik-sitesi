import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(new URL("../assets/js/blog-video.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../blog.html",import.meta.url),"utf8");
function setup({observer=true,ids=["abcdefghijk","lmnopqrstuv","12345678901","ABCDEFGHIJK"],fail=false}={}){
  const elements=[],calls=[];
  class Element{
    constructor(tag){this.tag=tag;this.children=[];this.events={};this.dataset={};this.hidden=false;elements.push(this);}
    append(...x){this.children.push(...x);}appendChild(x){this.append(x);return x;}
    replaceChildren(...x){this.children=x;}
    setAttribute(k,v){this[k]=v;}addEventListener(k,fn){this.events[k]=fn;}
    focus(){}remove(){}
    click(){this.events.click?.();}
  }
  const section=new Element("section"),strip=new Element("div"),controls=new Element("div"),prev=new Element("button"),next=new Element("button"),label=new Element("span");
  section.dataset.fn="/.netlify/functions/youtube-latest?limit=9";
  const map={youtube:section,ytStrip:strip,ytControls:controls,ytPrev:prev,ytNext:next,ytPage:label};
  let trigger;
  class Observer{constructor(fn){trigger=fn;}observe(){}disconnect(){}}
  const sandbox={document:{getElementById:k=>map[k]||null,createElement:t=>new Element(t)},window:observer?{IntersectionObserver:Observer}:{},IntersectionObserver:Observer,AbortSignal,fetch:async u=>{calls.push(u);return {ok:!fail,json:async()=>({youtubeIds:ids})};}};
  vm.runInNewContext(source,sandbox);
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  return{elements,calls,strip,prev,next,controls,trigger:async()=>{trigger([{isIntersecting:true}]);await tick();},tick};
}
test("blog uses lightweight script instead of eager shared player",()=>{
  assert.match(html,/src="\/assets\/js\/blog-video\.js/);
  assert.doesNotMatch(html,/src="\/assets\/js\/main\.js/);
  assert.doesNotMatch(source,/setInterval\s*\(/);
  assert.match(html,/id="ytControls"/);
});
test("no feed request or iframe at startup; thumbnails only when near viewport",async()=>{
  const x=setup();assert.equal(x.calls.length,0);assert.equal(x.elements.filter(e=>e.tag==="iframe").length,0);
  await x.trigger();
  assert.equal(x.calls.length,1);assert.equal(x.strip.children.length,3);assert.equal(x.elements.filter(e=>e.tag==="iframe").length,0);
  x.strip.children[0].children[0].click();
  const frame=x.strip.children[0].children[0];assert.equal(frame.tag,"iframe");
  assert.equal(frame.src,"https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1");
  assert.equal(x.elements.filter(e=>e.tag==="iframe").length,1);
});
test("manual paging preserves video browsing without extra iframe",async()=>{
  const x=setup();await x.trigger();x.next.click();assert.equal(x.strip.children.length,1);assert.equal(x.next.disabled,true);x.prev.click();assert.equal(x.strip.children.length,3);assert.equal(x.elements.filter(e=>e.tag==="iframe").length,0);
});
test("invalid video identifiers rejected; feed failures keep channel fallback",async()=>{
  const x=setup({ids:["bad","https://example.com","abcdefghijk","abcdefghijk"]});await x.trigger();assert.equal(x.strip.children.length,1);
  const y=setup({fail:true});await y.trigger();assert.equal(y.strip.children[0].tag,"p");assert.match(y.strip.children[0].textContent,/Kanalı Aç/);
});
test("older browser fallback is explicitly activated",async()=>{
  const x=setup({observer:false});assert.equal(x.calls.length,0);x.strip.children[0].click();await x.tick();assert.equal(x.calls.length,1);assert.equal(x.elements.filter(e=>e.tag==="iframe").length,0);
});
