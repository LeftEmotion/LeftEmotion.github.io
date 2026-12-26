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
function body(text) {
  if (!text) return '';
  return '<p>'+escape(text).replace(/(^|\s)(#[\p{L}\p{M}\p{N}_]+)/gu,'$1<span>$2</span>')+'</p>';
}
function validImage(m) {
  try {
    const url = new URL(m.url);
    return url.origin === 'https://pbs.twimg.com' && !url.username && !url.password &&
      /^\/(media|(?:ext_tw_|amplify_)?video_thumb|tweet_video_thumb)\//.test(url.pathname);
  } catch { return false; }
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
function lightbox(){
  if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
  const dialog=document.createElement('dialog');
  dialog.id='rx-lightbox';
  dialog.setAttribute('aria-label','推文图片');
  dialog.innerHTML='<img referrerpolicy="no-referrer" alt=""><button type="button" aria-label="关闭图片">×</button>'+
    '<button type="button" class="rx-prev" aria-label="上一张">‹</button><button type="button" class="rx-next" aria-label="下一张">›</button>'+
    '<output aria-live="polite"></output>';
  document.body.append(dialog);
  const img=dialog.querySelector('img'),count=dialog.querySelector('output');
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
  if(posts.length>=3)home.querySelector('.rx-list').innerHTML=posts.slice(0,3).map(card).join('');
}else if(posts.length){
  const month=p=>new Date(Number(BigInt(p.id)>>22n)+1288834974657+9*3600000).toISOString().slice(0,7);
  archive.innerHTML='<div class="rx-head"><label>按月查看 <select aria-label="按月查看"><option value="">全部月份</option></select></label>'+
    '<a href="https://x.com/'+owner+'" '+out+'>@'+owner+' ↗</a></div><div class="timeline"></div>';
  const sel=archive.querySelector('select'),list=archive.querySelector('.timeline');
  for(const m of new Set(posts.map(month)))sel.add(new Option(m.replace('-',' 年 ')+' 月',m));
  function draw(){
    let last='',html='';
    for(const p of posts){
      const m=month(p);
      if(sel.value&&sel.value!==m)continue;
      if(last!==m){last=m;html+='<h2>'+m.replace('-',' 年 ')+' 月</h2>'}
      html+=card(p);
    }
    list.innerHTML=html;
  }
  sel.onchange=draw;draw();
}else{
  archive.innerHTML='<a href="https://x.com/'+owner+'" '+out+'>暂时无法加载，前往 X 查看 ↗</a>';
}
})();