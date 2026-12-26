const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const checks={
 'js/harbor.js':['yutsing:sky','/img/default.png'],
 'css/harbor.css':['#harbor-controls','::view-transition-new(root)','harbor-tide','prefers-reduced-motion'],
 'index.html':['<title>YUTSING</title>','class="home-posts-head"','id="recent-x"','id="gh-activity"','class="gh-legend"','/js/activity.js','/js/moments.js','aria-current="page" href="/"'],
 'portfolio/index.html':['data-native-cursor','id="mythra-pf"','id="mp-qqq"','id="mp-tip"','/js/portfolio.js','/css/portfolio.css','aria-current="page" href="/portfolio/"'],
 'moments/index.html':['id="moments"','/css/moments.css','/js/moments.js','aria-current="page" href="/moments/"'],
 'about/index.html':['following platforms','class="about-note"','aria-current="page" href="/about/"'],
 'js/portfolio.js':['/qqq.json','/portfolio/holdings.json'],
 'js/moments.js':['/moments.json','/recent-x.json','mm-months','rx-origin'],
 'rss.xml':['<rss version="2.0"','<link>https://yutsingleen.com/','<item>','</channel></rss>'],
 'js/site-search.js':['/site-search.json','local-search-result'],
 'js/seasons.js':['mythra-season','season-toggle-btn','prefers-reduced-motion','yutsing:sky'],
 'css/site-details.css':['.site-credit','.is-active','#mythra-season'],
 'js/activity.js':['/activity.json','gh-tip'],
 'mouse-1222/pointer.js':['BAClickFX']
};
for(const [file,marks] of Object.entries(checks)){
 const s=fs.readFileSync(path.join('public',file),'utf8');
 for(const m of marks)assert(s.includes(m),file+' missing '+m);
}
for(const f of ['mouse-1222/loc.png','mouse-1222/still.png','css/portfolio.css','css/extras.css','css/moments.css','images/momoi.jpg','img/kei_sample.jpg','local-search.xml','archives/index.html','about/index.html','404.html'])
 assert(fs.statSync(path.join('public',f)).size>0,f);
const index=JSON.parse(fs.readFileSync('public/site-search.json','utf8'));
for(const url of ['/portfolio/','/moments/','/about/'])assert(index.some(row=>row.url===url),url);
assert(index.some(row=>row.url.startsWith('/20') && row.summary),'missing searchable articles');
for(const {url} of index){
 assert(url.startsWith('/') && !url.startsWith('//'),url);
 assert(fs.existsSync(path.join('public',decodeURIComponent(url),url.endsWith('/')?'index.html':'')),url);
}
let pages=0;
for(const f of fs.readdirSync('public',{recursive:true})){
 if(!f.endsWith('.html'))continue;
 const s=fs.readFileSync(path.join('public',f),'utf8');
 if(!s.includes('id="navbar"'))continue;
 for(const route of ['portfolio','moments']){
  assert(s.includes('href="/'+route+'/"'),f+' missing '+route);
 }
 assert.equal(s.split('/mouse-1222/pointer.js').length,2,f);
 const head=s.slice(0,s.indexOf('</head>'));
 for(const mark of ['@view-transition{navigation:auto}','id="harbor-navigation"'])
  assert.equal(head.split(mark).length,2,f+' missing or duplicate transition setup');
 if(f==='index.html'){
  assert(head.includes('rel="preload" as="image" href="/img/default.png"'));
  assert(head.indexOf('/js/harbor.js?v=')>head.indexOf('/js/seasons.js?v='));
 }
 for(const mark of ['/js/site-search.js?v=','/js/seasons.js?v=','id="season-toggle-btn"','/css/site-details.css?v=','class="site-credit"','href="/rss.xml"']){
  assert(s.includes(mark),f+' missing '+mark);
 }
 assert(!s.includes('https://leftemotion.github.io/'),f+' stale domain');
 for(const mark of ['id="harbor"','id="harbor-season"','id="harbor-weather"','/js/harbor.js?v=','/css/harbor.css?v=']){
  assert.equal(s.split(mark).length,f==='index.html'?2:1,f+' inconsistent home scene: '+mark);
 }
 pages++;
}
assert(pages>=19,'missing existing routes');
console.log('Verified '+pages+' pages including Portfolio, Moments, GitHub activity and cursor.');
