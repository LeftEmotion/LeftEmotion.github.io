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
module.exports = {renderFeed};
