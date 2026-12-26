const test = require('node:test');
const assert = require('node:assert/strict');
const {skyAt, sample, palette} = require('../source/js/harbor.js');
const jst = s => Date.parse(s+'+09:00');

test('Japanese time boundaries and smooth palette at midnight',()=>{
  const start=jst('2026-06-01T00:00:00');
  for(const [time,from,to] of [[5,'midnight','dawn'],[7,'dawn','day'],[16,'day','sunset'],
      [18,'sunset','night'],[23,'night','midnight']]){
    const ms=start+time*3600000;
    assert.equal(skyAt(ms-1).phase,from);
    assert.equal(skyAt(ms).phase,to);
  }
  assert.deepEqual(palette(0),palette(23.9999));
  for(let m=0;m<1440;m++){
    const {hour,light}=skyAt(start+m*60000);
    assert.ok(light>=0&&light<=1);
    for(const color of palette(hour))assert.match(color,/^rgb\(\d+,\d+,\d+\)$/);
  }
});

test('JST events include both Christmas dates, not their adjacent days',()=>{
  for(const [date,event] of [['01-01','new-year'],['02-14','valentine'],['07-07','tanabata'],
    ['10-31','halloween'],['12-24','christmas'],['12-25','christmas'],['12-31','eve'],
    ['12-23','none'],['12-26','none'],['01-02','none']]){
    const ms=jst('2026-'+date+'T00:00:00');
    assert.equal(skyAt(ms).holiday,event);
    assert.equal(skyAt(ms+86399999).holiday,event);
  }
});

test('year rollover is independent of visitor timezone and dropped frames',()=>{
  const next=Date.parse('2026-12-31T15:00:00Z');
  for(const [delta,n] of [[-60001,0],[-60000,60],[-1010,2],[-1,1],[0,0]]){
    assert.equal(skyAt(next+delta).countdown,n);
  }
  assert.equal(skyAt(next).year,2027);
  assert.equal(skyAt(next+59999).midnightShow,true);
  assert.equal(skyAt(next+60000).midnightShow,false);
});

test('preview offers a short countdown, custom hour and return to live',()=>{
  const now=jst('2026-03-01T15:48:00');
  assert.equal(sample(now,'','1231',now).countdown,10);
  assert.equal(sample(now+10000,'','1231',now).midnightShow,true);
  assert.equal(sample(now+10000,'','1231',now).year,2027);
  assert.equal(sample(now,'','0707').phase,'night');
  assert.equal(sample(now,'12','0707').phase,'day');
  assert.equal(sample(now,'12','0707').date,'0707');
  assert.deepEqual(sample(now),skyAt(now));
  assert.equal(sample(jst('2026-12-31T23:59:45'),'','none').countdown,0);
});
