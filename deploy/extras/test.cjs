const test=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const compare=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../source/js/portfolio.js'),'utf8').split('function renderPortfolio')[0].replace('(()=>{','')+'\nbenchmark');
const returns=(dates,quotes)=>Array.from(compare(dates.map(d=>[d,0]),quotes),n=>Number(n.toFixed(5)));
test('first date includes first trading return and weekends',()=>{
  assert.deepEqual(returns(['20261218','20261221'],{20261217:100,20261218:105,20261221:98}),[5,-2]);
});
test('Christmas and Thanksgiving',()=>{
  assert.deepEqual(returns(['20261126','20261127'],{20261125:100,20261127:105}),[0,5]);
  assert.deepEqual(returns(['20261224','20261225'],{20261223:100,20261224:90}),[-10,-10]);
});
test('missing data and invalid quotes are not interpolated',()=>{
  for(const prices of [{20261221:100},{20261217:100,20261221:110},{20261218:100,20261221:0},{}])
    assert.deepEqual(returns(['20261221'],prices),[]);
});
test('Good Friday and Memorial Day',()=>{
  assert.deepEqual(returns(['20260403','20260406'],{20260402:80,20260406:88}),[0,10]);
  assert.deepEqual(returns(['20260525','20260526'],{20260522:80,20260526:72}),[0,-10]);
});
