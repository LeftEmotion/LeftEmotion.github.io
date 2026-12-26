// Home only. Keep time effects independent of the theme, content and seasonal renderer.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const read=file=>fs.readFileSync(path.join(hexo.base_dir,file),'utf8');
const url=file=>'/'+file+'?v='+createHash('sha256').update(read('source/'+file)).digest('hex').slice(0,12);
hexo.extend.filter.register('after_render:html',(html,data)=>{
  if(data?.path!=='index.html'||!html.includes('id="banner"')||html.includes('id="harbor"'))return html;
  return html.replace('</head>','<link rel="stylesheet" href="'+url('css/harbor.css')+'">\n</head>')
    .replace('<div class="full-bg-img">',()=>read('site/harbor.html')+'\n<div class="full-bg-img">')
    .replace('</body>','<script defer src="'+url('js/harbor.js')+'"></script>\n</body>');
},35);
