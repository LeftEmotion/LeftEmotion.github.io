const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const checks={
 'index.html':['id="recent-x"','id="gh-activity"','/js/activity.js','/js/moments.js'],
 'portfolio/index.html':['id="mythra-pf"','id="mp-qqq"','/js/portfolio.js','/css/portfolio.css'],
 'moments/index.html':['id="moments"','/css/moments.css','/js/moments.js'],
 'js/portfolio.js':['/qqq.json','/portfolio/holdings.json'],
 'js/moments.js':['/moments.json','/recent-x.json'],
 'js/activity.js':['/activity.json'],
 'mouse-1222/pointer.js':['BAClickFX']
};
for(const [file,marks] of Object.entries(checks)){
 const s=fs.readFileSync(path.join('public',file),'utf8');
 for(const m of marks)assert(s.includes(m),file+' missing '+m);
}
for(const f of ['mouse-1222/loc.png','mouse-1222/still.png','css/portfolio.css','css/extras.css','css/moments.css','images/momoi.jpg','img/kei_sample.jpg','local-search.xml','archives/index.html','about/index.html','404.html'])
 assert(fs.statSync(path.join('public',f)).size>0,f);
let pages=0;
for(const f of fs.readdirSync('public',{recursive:true})){
 if(!f.endsWith('.html'))continue;
 const s=fs.readFileSync(path.join('public',f),'utf8');
 if(!s.includes('id="navbar"'))continue;
 for(const route of ['portfolio','moments']){
  assert(s.includes('href="/'+route+'/"'),f+' missing '+route);
 }
 assert.equal(s.split('/mouse-1222/pointer.js').length,2,f);
 pages++;
}
assert(pages>=19,'missing existing routes');
console.log('Verified '+pages+' pages including Portfolio, Moments, GitHub activity and cursor.');
