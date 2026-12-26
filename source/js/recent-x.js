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
function renderFeed(posts) {
  const seen = new Set();
  const recent = posts.filter(p=>p && valid(p.id) && !seen.has(p.id) && seen.add(p.id))
    .sort((a,b)=>Number(BigInt(b.id)-BigInt(a.id))).slice(0,3);
  if (!recent.length) return '';
  return '<section id="recent-x" lang="zh-CN" aria-labelledby="rx-heading">'+
    '<div class="rx-head"><h2 id="rx-heading">最近的推文</h2><a href="https://x.com/'+owner+'" '+out+'>'+
    '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.4 8.5L23.3 22h-6.8l-5.3-7-6.1 7H2l7.7-8.9L1.3 2h7l4.8 6.4L18.9 2Zm-1.1 18h1.9L7.2 3.9H5.1Z"/></svg> @'+owner+'</a></div>'+
    '<div class="rx-list">'+recent.map(p=>{
      const url = postUrl(p.id);
      return '<article><a class="rx-date" href="'+url+'" '+out+' aria-label="在 X 打开推文 '+p.id+'">'+date(p.id)+
        '<span aria-hidden="true">↗</span></a>'+body(p.text)+media(p.media,url)+quote(p.quote)+'</article>';
    }).join('')+'</div></section>';
}

  const prev=document.querySelector('#recent-x');
  if(!prev) return;
  try {
    const r=await fetch('/recent-x.json',{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(6000)});
    if(r.ok) {
      const posts=await r.json();
      if(Array.isArray(posts)&&posts.length===3&&posts.every(p=>valid(p.id))) {
        const html=renderFeed(posts);
        if(html) prev.outerHTML=html;
      }
    }
  } catch (_) {}
(() => {
  const feed = document.getElementById('recent-x');
  if (!feed) return;
  for (const img of feed.querySelectorAll('.rx-media img')) {
    const fallback = () => {
      const link = img.closest('a');
      if (!link) return;
      link.classList.add('rx-failed');
      link.textContent = link.classList.contains('rx-video') ? '在 X 查看视频 ↗' : '在 X 查看图片 ↗';
    };
    img.addEventListener('error', fallback, { once: true });
    if (img.complete && !img.naturalWidth) fallback();
  }
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'rx-lightbox';
  dialog.setAttribute('aria-label', '推文图片');
  const full = new Image();
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label','关闭图片');
  close.textContent = '×';
  dialog.append(full,close);
  document.body.append(dialog);
  dialog.addEventListener('click', () => dialog.close());
  feed.addEventListener('click', event => {
    const photo = event.target.closest('.rx-photo');
    if (!photo || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
    const img = photo.querySelector('img');
    if (!img || !img.naturalWidth) return;
    event.preventDefault();
    full.alt = img.alt;
    full.referrerPolicy = 'no-referrer';
    full.src = img.currentSrc || img.src;
    dialog.showModal();
    const larger = new URL(full.src);
    if (larger.searchParams.get('name') === 'medium') {
      larger.searchParams.set('name','large');
      const probe = new Image();
      probe.referrerPolicy = 'no-referrer';
      probe.onload = () => { if (dialog.open && full.src === img.src) full.src = probe.src; };
      probe.src = larger.href;
    }
  });
})();

})();