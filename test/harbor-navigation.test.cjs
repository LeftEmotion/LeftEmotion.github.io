const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');

const script = readFileSync(require.resolve('../site/harbor-navigation.js'), 'utf8');
const at = path => new URL(path, 'https://yutsingleen.com');
function page(path, {reduced=false, legacy=false, referrer=''}={}) {
  const handlers = {};
  let fade = false;
  const window = {addEventListener(type, fn) { handlers[type]=fn; }};
  if (!legacy) window.onpagereveal = null;
  const document = {referrer, documentElement:{classList:{toggle(name, value) {
    assert.equal(name,'harbor-fade');
    fade=value;
  }}}};
  vm.runInNewContext(script, {URL, window, document, location:at(path), matchMedia:()=>({matches:reduced})});
  return {
    swap(to) {
      let skipped=false;
      handlers.pageswap({activation:to && {entry:{url:at(to).href}},
        viewTransition:{skipTransition(){ skipped=true; }}});
      return !skipped;
    },
    reveal(from, native, navigationType='push') {
      let skipped=false;
      window.navigation={activation:{from:{url:at(from).href}, navigationType}};
      handlers.pagereveal({viewTransition:native ? {skipTransition(){ skipped=true; }} : null});
      return {fade, skipped};
    },
    fallback:()=>fade
  };
}

test('opt in only from a secondary page to the top of the same site home',()=>{
  const portfolio=page('/portfolio/');
  for (const url of ['/', '/index.html','/?ref=blog']) assert.ok(portfolio.swap(url));
  for (const url of ['/about/', '/#recent-x', 'https://example.com/', null])
    assert.ok(!portfolio.swap(url));
  assert.ok(!page('/').swap('/'));
  assert.ok(!page('/moments/',{reduced:true}).swap('/'));
});

test('history restoration and reduced motion never double-play the fallback',()=>{
  const home=page('/');
  assert.deepEqual(home.reveal('/moments/',true,'traverse'), {fade:false,skipped:false});
  assert.equal(home.reveal('/archives/',false).fade,true);
  assert.equal(home.reveal('/about/',true).fade,false);
  assert.equal(home.reveal('/about/',true,'reload').skipped,true);
  assert.deepEqual(page('/',{reduced:true}).reveal('/portfolio/',true), {fade:false,skipped:true});
});

test('without pagereveal use a local referrer only, never delay direct entry',()=>{
  const legacy=referrer=>page('/',{legacy:true,referrer}).fallback();
  assert.ok(legacy(at('/tags/').href));
  for(const url of ['',at('/').href,'https://example.com/post']) assert.ok(!legacy(url));
});
