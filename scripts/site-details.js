const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const plain = hexo.extend.helper.get('strip_html');
const xml = s => String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const text = html => plain(String(html || '').replace(/<\/(?:p|h[1-6]|li|pre)>/gi,' ')).replace(/\s+/g,' ').trim();
const route = s => '/'+s.replace(/^\/+/,'').replace(/index\.html$/,'');
const asset = name => '/'+name+'?v='+createHash('sha256').update(fs.readFileSync(path.join(hexo.source_dir,name))).digest('hex').slice(0,12);
const script = asset('js/site-search.js');
const seasonScript = asset('js/seasons.js');
const style = asset('css/site-details.css');
const thisYear = new Date().toLocaleString('en-US',{timeZone:'Asia/Tokyo',year:'numeric'});
const pages = [
  ['Home','/','首页 · 余情岂是为他人 · 最近的推文与 GitHub 动态'],
  ['Portfolio','/portfolio/','投资组合 · IBKR 收益率、QQQ 对比与持仓分布'],
  ['Moments','/moments/','动态时间线 · 按月查看 X 推文和图片'],
  ['About me','/about/','关于我 · YUTSING 的社交平台'],
  ['Blue Archives','/archives/','文章归档 · 按时间浏览'],
  ['Categories','/categories/','分类 · 按类别查找文章'],
  ['Tags','/tags/','标签 · 按主题查找文章'],
  ['Links','/links/','友情链接']
];
hexo.extend.generator.register('public-indexes',function(locals){
  const root = this.config.url.replace(/\/+$/,'')+'/';
  const posts = locals.posts.sort('-date').toArray().filter(p=>p.published!==false && !p.password);
  const entries = new Map(pages.map(([title,url,summary])=>[url,{title,url,summary}]));
  for(const p of locals.pages.toArray()){
    const url=route(p.path);
    if(!entries.has(url) && p.title && p.indexing!==false && !p.password)
      entries.set(url,{url,title:p.title,summary:text(p.content)});
  }
  for(const p of posts){
    if(p.indexing===false)continue;
    const url=route(p.path);
    const keywords=[...p.categories.toArray(),...p.tags.toArray()].map(t=>t.name).join(' ');
    entries.set(url,{url,title:p.title,summary:text(p.content),keywords});
  }
  const items=posts.filter(p=>p.feed!==false).slice(0,30).map(p=>{
    const link=xml(new URL(route(p.path),root).href);
    const chars=Array.from(text(p.excerpt||p.content));
    return '<item><title>'+xml(p.title)+'</title><link>'+link+'</link><guid isPermaLink="true">'+link+
      '</guid><pubDate>'+new Date(+p.date).toUTCString()+'</pubDate><description>'+
      xml(chars.slice(0,320).join('')+(chars.length>320?'…':''))+'</description></item>';
  });
  const feed='<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'+
    '<title>'+xml(this.config.title)+'</title><link>'+xml(root)+'</link><description>YUTSING 的最新文章</description>'+
    '<atom:link href="'+xml(root)+'rss.xml" rel="self" type="application/rss+xml"/>\n'+items.join('\n')+'\n</channel></rss>';
  return [{path:'site-search.json',data:JSON.stringify([...entries.values()])},{path:'rss.xml',data:feed}];
});
function activeNav(p){
  if(!p || p==='index.html' || p.startsWith('page/'))return '/';
  for(const seg of ['archives','categories','tags','portfolio','moments','about']){
    if(p===seg+'/index.html' || p.startsWith(seg+'/'))return '/'+seg+'/';
  }
  return '';
}
hexo.extend.filter.register('after_render:html',(html,data)=>{
  if(!html.includes('id="navbar"'))return html;
  const active=activeNav(data && data.path);
  if(active){
    html=html.replace('<a class="nav-link" href="'+active+'"','<a class="nav-link is-active" aria-current="page" href="'+active+'"');
  }
  const seasonToggle='\n          <li class="nav-item" id="season-toggle-btn">\n            <button class="nav-link season-btn" type="button" aria-label="切换季节特效" title="切换季节特效">\n              <span class="season-icon" aria-hidden="true"></span>\n              <span class="season-text">季节</span>\n            </button>\n          </li>';
  const credit='<div class="site-credit"><span>© 2024–'+thisYear+' YUTSING</span>'+
    '<span aria-hidden="true">·</span><a href="/rss.xml" type="application/rss+xml" aria-label="RSS 订阅文章">'+
    '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><circle cx="3" cy="13" r="1.7"/>'+
    '<path d="M1.5 7.5a7 7 0 0 1 7 7M1.5 2.2a12.3 12.3 0 0 1 12.3 12.3" stroke="currentColor" stroke-width="2" fill="none"/></svg>RSS</a></div>';
  return html.replace(/(<li class="nav-item" id="color-toggle-btn">[\s\S]*?<\/li>)/,'$1'+seasonToggle)
    .replace('</head>','<link rel="alternate" type="application/rss+xml" title="YUTSING" href="/rss.xml">\n<link rel="stylesheet" href="'+style+'">\n<script defer src="'+seasonScript+'"></script>\n</head>')
    .replace('src="/js/local-search.js"','src="'+script+'"')
    .replace('<div class="footer-content">',credit+'\n<div class="footer-content">')
    .replace('aria-labelledby="ModalLabel"','aria-labelledby="site-search-label"')
    .replace('<h4 class="modal-title','<h4 id="site-search-label" class="modal-title')
    .replace('id="local-search-input"','id="local-search-input" autocomplete="off" aria-controls="local-search-result"');
},30);
