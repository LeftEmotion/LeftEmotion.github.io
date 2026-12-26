const test = require('node:test');
const assert = require('node:assert/strict');
const {renderFeed} = require('../lib/recent-x.cjs');
const feed = require('../source/_data/recent-x.json');
const sample = {id:'2128524139447333237',text:'<img onerror=alert(1)> & "sample"'};
const image = {url:'https://pbs.twimg.com/media/example?format=jpg&name=medium',type:'photo'};
test('sort by ID, deduplicate, limit to three and format dates in JST',()=>{
  const html = renderFeed([sample,{id:'2126536116044202265'},{id:'2122906413538394379'},
    {id:'2123329119534653482'},sample].reverse());
  assert.equal(html.match(/<article>/g).length,3);
  assert.ok(html.indexOf('2026-12-04') < html.indexOf('2026-11-28'));
  assert.ok(!html.includes('2026-11-18'));
  assert.ok(!html.includes('<img onerror'));
  assert.equal(renderFeed([]),'');
});
test('photos, videos, quotes and untrusted links',()=>{
  for(const n of [1,2,3,4]){
    const media = Array(n).fill(image);
    const html = renderFeed([{...sample,media,quote:{...sample,author:'guest',media:[{...image,type:'video'}]}}]);
    assert.ok(html.includes('rx-n'+n));
    assert.equal(html.match(/class="rx-photo"/g).length,n);
    assert.match(html,/<blockquote cite="https:\/\/x\.com\/guest\/status\/\d+">.*class="rx-video"/);
  }
  assert.doesNotMatch(renderFeed([{...sample,media:[{url:'https://pbs.twimg.com.bad.site/media/x'}],
    quote:{...sample,author:'"><script>'}}]), /bad.site|<script>/);
});
test('current snapshot contains three separate posts',()=>{
  assert.equal(new Set(feed.map(p=>p.id)).size,3);
  assert.equal(renderFeed(feed).match(/<article>/g).length,3);
});
test('linkifies safe http/https urls while keeping hashtags and rejecting unsafe urls',()=>{
  const html = renderFeed([{
    id:'2128524139447333237',
    text:'Read https://example.com/a?b=1&c=2#sec. Also #tag and javascript:alert(1) and https://user:pass@evil.test/x'
  }]);
  assert.match(html,/<a class="rx-link" href="https:\/\/example\.com\/a\?b=1&amp;c=2#sec" target="_blank" rel="noopener noreferrer">example\.com\/a\?b=1&amp;c=2#sec<\/a>\./);
  assert.ok(html.includes('<span>#tag</span>'));
  assert.ok(!html.includes('<span>#sec</span>'));
  assert.ok(!html.includes('href="javascript:'));
  assert.ok(!html.includes('href="https://user:pass@'));
});
