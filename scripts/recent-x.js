// Generate both custom routes with Fluid's common header, controls and footer.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {renderFeed} = require('../lib/recent-x.cjs');
const read = name => fs.readFileSync(path.join(hexo.base_dir,name),'utf8');
const view = name => read('site/'+name+'.html');
hexo.extend.generator.register('blog-sections',()=>{
  const descriptions={
    portfolio:'IBKR 收益率曲线、QQQ 对比与持仓分布',
    moments:'按月整理的 X 动态与图文时间线'
  };
  const sections=['portfolio','moments'].map(name=>({
    path:name+'/index.html', layout:['page'],
    data:{layout:'page',title:name[0].toUpperCase()+name.slice(1),description:descriptions[name],banner_img_height:26,content:view(name)}
  }));
  sections.push({path:'css/moments.css',data:read('source/css/recent-x.css').replaceAll('#recent-x','#moments')});
  return sections;
});
function tags(list){
  return list.map(file=>{
    const source=file==='css/moments.css'?'css/recent-x.css':file;
    const hash=createHash('sha256').update(read('source/'+source)).digest('hex').slice(0,12);
    const src='/'+file+'?v='+hash;
    return file.endsWith('.js')?'<script defer src="'+src+'"></script>':'<link rel="stylesheet" href="'+src+'">';
  }).join('\n');
}
hexo.extend.filter.register('after_render:html',function(html,data){
  if(!html.includes('id="navbar"'))return html;
  html=html.replace(/<li class="nav-item">\s*<a class="nav-link" href="\/about\/"/,s=>view('nav')+s);
  const add=files=>html.replace('</head>',tags(files)+'\n</head>');
  if(data.path==='index.html'){
    const first=html.indexOf('<div class="row mx-auto index-card">');
    if(first<0)throw Error('Home index cards missing');
    const postsHead='<div class="home-posts-head" lang="zh-CN"><h2>最近文章</h2><a href="/archives/">全部归档 ↗</a></div>';
    html=html.slice(0,first)+postsHead+html.slice(first);
    const last=[...html.matchAll(/<\/article>\s*<\/div>/g)].at(-1);
    if(!last)throw Error('Home index cards missing');
    const posts=JSON.parse(read('source/_data/recent-x.json'));
    const feed=renderFeed(posts).replace('</section>','<div class="rx-more-wrap"><a class="rx-more" href="/moments/">查看更多动态 →</a></div></section>');
    const i=last.index+last[0].length;
    html=html.slice(0,i)+feed+view('activity')+html.slice(i);
    return add(['css/recent-x.css','css/extras.css','js/moments.js','js/activity.js']);
  }
  if(['portfolio/index.html','moments/index.html'].includes(data.path)){
    const name=data.path.split('/')[0];
    html=html.replace(/<article class="page-content">[\s\S]*?<\/article>\s*<\/article>/,()=>view(name))
      .replace('height: 26vh;','height: clamp(175px, 26vh, 274px);')
      .replace('col-12 col-md-10 m-auto','col-12 col-lg-11 m-auto');
    return add(name==='portfolio'?['css/portfolio.css','js/portfolio.js']:['css/moments.css','css/extras.css','js/moments.js']);
  }
  return html;
},20);
