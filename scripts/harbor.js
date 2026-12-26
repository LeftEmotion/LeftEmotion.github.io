// Both documents opt in. Only the home page loads the canvas and reveal styles.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const read=file=>fs.readFileSync(path.join(hexo.base_dir,file),'utf8');
const url=file=>'/'+file+'?v='+createHash('sha256').update(read('source/'+file)).digest('hex').slice(0,12);
const navigation = '<style>@view-transition{navigation:auto}</style>\n' +
  '<script id="harbor-navigation">' + read('site/harbor-navigation.js') + '</script>\n';
hexo.extend.filter.register('after_render:html',(html,data)=>{
  if(!html.includes('id="navbar"')||html.includes('id="harbor-navigation"'))return html;
  html=html.replace('</head>',()=>navigation+'</head>');
  if(data?.path!=='index.html'||!html.includes('id="banner"'))return html;
  const scene='<link rel="stylesheet" href="'+url('css/harbor.css')+'">\n'+
    '<script defer src="'+url('js/harbor.js')+'"></script>\n';
  return html.replace('<title>','<link rel="preload" as="image" href="/img/default.png">\n<title>')
    .replace('</head>',scene+'</head>')
    .replace('<div class="full-bg-img">',()=>read('site/harbor.html')+'\n<div class="full-bg-img">');
},35);
