(async () => {
'use strict';
const owner = 'YuTsingLeen';
const escape = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const out = 'target="_blank" rel="noopener noreferrer"';
const valid = id => typeof id === 'string' && /^\d{16,20}$/.test(id);
const postUrl = (id, user=owner) => 'https://x.com/'+user+'/status/'+id;
function date(id) {
  const instant = new Date(Number(BigInt(id) >> 22n) + 1288834974657);
  const day = new Date(+instant + 9*3600000).toISOString().slice(0,10);
  return '<time datetime="'+instant.toISOString()+'">'+day+'</time>';
}
function formatSegment(segment) {
  return escape(segment).replace(/(^|\s)(#[\p{L}\p{M}\p{N}_]+)/gu,'$1<span>$2</span>');
}
function linkify(raw) {
  let urlText = raw, trail = '';
  while (urlText.length) {
    const ch = urlText.slice(-1);
    if (/[.,;:!?'"\]」】》〉。，、；：！？]/.test(ch)) {
      trail = ch + trail;
      urlText = urlText.slice(0,-1);
    } else if (ch === ')' && (urlText.match(/\(/g)||[]).length < (urlText.match(/\)/g)||[]).length) {
      trail = ch + trail;
      urlText = urlText.slice(0,-1);
    } else break;
  }
  try {
    const u = new URL(urlText);
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password) {
      return formatSegment(raw);
    }
    const clean = urlText.replace(/^https?:\/\//i,'').replace(/\/$/,'');
    const label = clean.length > 42 ? clean.slice(0,41) + '…' : clean;
    return '<a class="rx-link" href="'+escape(u.href)+'" '+out+'>'+escape(label)+'</a>'+formatSegment(trail);
  } catch {
    return formatSegment(raw);
  }
}
function body(text) {
  if (!text) return '';
  const str = String(text);
  const re = /https?:\/\/[^\s<>"'`]+/gi;
  let html = '', last = 0;
  for (const m of str.matchAll(re)) {
    if (m.index > last) html += formatSegment(str.slice(last, m.index));
    html += linkify(m[0]);
    last = m.index + m[0].length;
  }
  if (last < str.length) html += formatSegment(str.slice(last));
  return '<p>'+html+'</p>';
}
function validImage(m) {
  try {
    const url = new URL(m.url);
    return url.origin === 'https://pbs.twimg.com' && !url.username && !url.password &&
      /^\/(media|(?:ext_tw_|amplify_)?video_thumb|tweet_video_thumb)\//.test(url.pathname);
  } catch { return false; }
}
function hasMedia(p) {
  return (Array.isArray(p.media) && p.media.some(validImage)) ||
    (p.quote && Array.isArray(p.quote.media) && p.quote.media.some(validImage));
}
function media(items, url) {
  const list = Array.isArray(items) ? items.filter(validImage).slice(0,4) : [];
  if (!list.length) return '';
  return '<div class="rx-media rx-n'+list.length+'">'+list.map((m,i)=>{
    const video = m.type === 'video' || m.type === 'gif';
    const href = video ? url : url+'/photo/'+(i+1);
    const size = [m.width,m.height].every(n=>Number.isInteger(n) && n>0 && n<=20000)
      ? ' width="'+m.width+'" height="'+m.height+'"' : '';
    return '<a href="'+href+'" '+out+' class="'+(video?'rx-video':'rx-photo')+
      '" aria-label="'+(video?'在 X 播放视频':'查看配图 '+(i+1))+'"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+
      escape(m.url)+'" alt="'+escape(m.alt || (video?'视频封面':'推文配图 '+(i+1)))+'"'+size+'>'+
      (video?'<span aria-hidden="true"></span>':'')+'</a>';
  }).join('')+'</div>';
}
function quote(q) {
  if (!q || !valid(q.id) || !/^[A-Za-z0-9_]{1,15}$/.test(q.author)) return '';
  const url = postUrl(q.id,q.author);
  return '<blockquote cite="'+url+'"><a class="rx-author" href="'+url+'" '+out+'><b>'+
    escape(q.name || q.author)+'</b> @'+q.author+'</a>'+body(q.text)+media(q.media,url)+'</blockquote>';
}
// Shared post rendering and media validation are supplied by the site's X feed.
const archive=document.getElementById('moments');
const home=document.getElementById('recent-x');
const feed=archive||home;
if(!feed)return;
function card(p){
  const url=postUrl(p.id);
  return '<article><a class="rx-date" href="'+url+'" '+out+' aria-label="在 X 打开推文 '+p.id+'">'+date(p.id)+
    '<span aria-hidden="true">↗</span></a>'+body(p.text)+media(p.media,url)+quote(p.quote)+'</article>';
}
function hydrateImages(scope){
  for(const img of scope.querySelectorAll('.rx-media img')){
    const mark=()=>img.classList.add('rx-ready');
    if(img.complete&&img.naturalWidth>0)mark();
    else img.addEventListener('load',mark,{once:true});
  }
}
feed.classList.add('rx-enhanced');
hydrateImages(feed);
function lightbox(){
  if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
  const dialog=document.createElement('dialog');
  dialog.id='rx-lightbox';
  dialog.setAttribute('aria-label','推文图片');
  dialog.innerHTML='<img referrerpolicy="no-referrer" alt=""><button type="button" class="rx-close" aria-label="关闭图片">×</button>'+
    '<button type="button" class="rx-prev" aria-label="上一张">‹</button><button type="button" class="rx-next" aria-label="下一张">›</button>'+
    '<div class="rx-bar"><output aria-live="polite"></output><a class="rx-origin" '+out+'>在 X 查看原帖 ↗</a></div>';
  document.body.append(dialog);
  const img=dialog.querySelector('img'),count=dialog.querySelector('output'),origin=dialog.querySelector('.rx-origin');
  const [close,prev,next]=dialog.querySelectorAll('button');
  let images=[],index=0,start;
  function show(i){
    index=(i+images.length)%images.length;
    const ref=images[index],url=new URL(ref.src);
    img.alt=ref.alt;
    img.src=ref.src;
    if(url.searchParams.get('name')==='medium'){
      url.searchParams.set('name','large');
      const probe=new Image();
      probe.referrerPolicy='no-referrer';
      probe.onload=()=>{if(images[index]===ref&&dialog.open)img.src=probe.src};
      probe.src=url.href;
    }
    prev.hidden=next.hidden=count.hidden=images.length<2;
    count.textContent=(index+1)+' / '+images.length;
  }
  close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog||e.target===img)dialog.close()};
  prev.onclick=()=>show(index-1);
  next.onclick=()=>show(index+1);
  dialog.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))}
  };
  img.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
  img.addEventListener('touchend',e=>{
    if(!start||images.length<2)return;
    const p=e.changedTouches[0],dx=p.clientX-start.clientX;
    if(Math.abs(dx)>Math.max(40,Math.abs(p.clientY-start.clientY))){
      e.preventDefault();show(index+(dx<0?1:-1));
    }
    start=null;
  },{passive:false});
  feed.addEventListener('click',e=>{
    const photo=e.target.closest('.rx-photo');
    if(!photo||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button)return;
    const pic=photo.querySelector('img');
    if(!pic?.naturalWidth)return;
    e.preventDefault();
    const quoteEl=photo.closest('blockquote');
    const sourceHref=(quoteEl&&quoteEl.getAttribute('cite'))||photo.closest('article')?.querySelector('.rx-date')?.href||photo.href;
    origin.href=sourceHref;
    images=[...photo.closest('.rx-media').querySelectorAll('.rx-photo img')];
    show(images.indexOf(pic));dialog.showModal();
  });
}
lightbox();
feed.addEventListener('error',e=>{
  const a=e.target.closest?.('.rx-media a');
  if(a){a.classList.add('rx-failed');a.textContent='在 X 查看原文 ↗'}
},true);
async function load(path){
  try{
    const r=await fetch(path,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(8000)});
    const data=r.ok&&await r.json();
    return Array.isArray(data)?data.filter(p=>p&&valid(p.id)):[];
  }catch{return []}
}
const [recent,history]=await Promise.all([load('/recent-x.json'),archive?load('/moments.json'):[]]);
const posts=[...new Map([...history,...recent].map(p=>[p.id,p])).values()].sort((a,b)=>Number(BigInt(b.id)-BigInt(a.id)));
if(home){
  if(posts.length>=3){
    const list=home.querySelector('.rx-list');
    list.innerHTML=posts.slice(0,3).map(card).join('');
    hydrateImages(list);
  }
}else if(posts.length){
  archive.removeAttribute('aria-busy');
  const month=p=>new Date(Number(BigInt(p.id)>>22n)+1288834974657+9*3600000).toISOString().slice(0,7);
  const counts=new Map();
  for(const p of posts){const m=month(p);counts.set(m,(counts.get(m)||0)+1)}
  const mediaTotal=posts.filter(hasMedia).length;
  const hasMediaToggle=mediaTotal>0&&mediaTotal<posts.length;
  let activeMonth='',onlyMedia=false;
  archive.innerHTML='<div class="rx-head"><div class="mm-controls">'+
    '<div class="mm-months" role="group" aria-label="按月筛选"></div>'+
    '<div class="mm-actions">'+(hasMediaToggle?'<button type="button" class="mm-pill mm-media-btn" aria-pressed="false">仅看带图 <small>'+mediaTotal+'</small></button>':'')+
    '<a class="mm-profile" href="https://x.com/'+owner+'" '+out+'>@'+owner+' ↗</a></div></div></div><div class="timeline" aria-live="polite"></div>';
  const monthsBar=archive.querySelector('.mm-months');
  const mediaBtn=archive.querySelector('.mm-media-btn');
  const list=archive.querySelector('.timeline');
  const addTab=(val,label,n)=>{
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='mm-pill';
    btn.dataset.month=val;
    btn.setAttribute('aria-pressed',String(val===activeMonth));
    btn.innerHTML=escape(label)+' <small>'+n+'</small>';
    btn.onclick=()=>{activeMonth=val;draw()};
    monthsBar.append(btn);
  };
  addTab('','全部',posts.length);
  for(const [m,n] of counts)addTab(m,m.replace('-',' 年 ')+' 月',n);
  if(mediaBtn){
    mediaBtn.onclick=()=>{
      onlyMedia=!onlyMedia;
      mediaBtn.setAttribute('aria-pressed',String(onlyMedia));
      draw();
    };
  }
  function draw(){
    for(const b of monthsBar.children)b.setAttribute('aria-pressed',String(b.dataset.month===activeMonth));
    const filtered=posts.filter(p=>(!activeMonth||month(p)===activeMonth)&&(!onlyMedia||hasMedia(p)));
    if(!filtered.length){
      list.innerHTML='<div class="mm-empty"><p>当前筛选下暂无动态</p><button type="button" class="mm-pill mm-reset">重置筛选</button></div>';
      list.querySelector('.mm-reset').onclick=()=>{
        activeMonth='';onlyMedia=false;
        if(mediaBtn)mediaBtn.setAttribute('aria-pressed','false');
        draw();
      };
      return;
    }
    const groups=new Map();
    for(const p of filtered){
      const m=month(p);
      if(!groups.has(m))groups.set(m,[]);
      groups.get(m).push(p);
    }
    let html='';
    for(const [m,items] of groups){
      html+='<h2><span>'+m.replace('-',' 年 ')+' 月</span><small>'+items.length+' 条</small></h2>';
      html+=items.map(card).join('');
    }
    list.innerHTML=html;
    hydrateImages(list);
  }
  draw();
}else{
  archive.removeAttribute('aria-busy');
  archive.innerHTML='<a href="https://x.com/'+owner+'" '+out+'>暂时无法加载，前往 X 查看 ↗</a>';
}
})();