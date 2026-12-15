import test from 'node:test';
import assert from 'node:assert/strict';
import {rich} from '../netlify/functions/_lib/blog-seo.mjs';
import {serveFigure} from '../netlify/functions/blog-figure.mjs';
test('Restrict figures to local PNGs and escape labels',()=>{
  assert.match(rich('![a"b](/blog-figures/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/chart.png)'), /<img .*a&quot;b/);
  for(const path of ['https://example.org/chart.png','/blog-figures/../chart.png','/blog-figures/a.svg'])
    assert.doesNotMatch(rich('![x]('+path+')'), /<img/);
});
test('Figures require a published article after release',async t=>{
  const event={httpMethod:'GET',queryStringParameters:{key:'a'.repeat(64),file:'elci-blog-002-igg-emilim.png'}};
  const fetcher=async url=>Response.json({slug:url.split('/').pop(),published:true,publish_at:'2027-01-29T07:00:00Z',data:{title:'Test'}});
  t.mock.method(Date,'now',()=>Date.parse('2027-01-29T06:59:59Z'));
  assert.equal((await serveFigure(event,fetcher)).statusCode,404);
  Date.now.mock.mockImplementation(()=>Date.parse('2027-01-29T07:00:00Z'));
  assert.equal((await serveFigure(event,async()=>new Response(null,{status:404}))).statusCode,404);
  assert.equal((await serveFigure(event,fetcher)).statusCode,404);
});
