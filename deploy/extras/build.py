"""Apply to a copy of the existing static site. Preserve the original feeds."""
import re, shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
def read(p):
    return p.read_text(encoding="utf8")
def write(p,s):
    if p.is_symlink():
        raise ValueError(p)
    p.write_text(s,encoding="utf8")
def one(s,old,new):
    if s.count(old)!=1:
        raise ValueError("unexpected site version: "+old[:40])
    return s.replace(old,new)

NAV='''<li class="nav-item"><a class="nav-link" href="/moments/" target="_self">
<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="3" width="16" height="14" rx="2"/><circle cx="7" cy="8" r="1.4"/><path d="m3 15 4-4 3 3 4-5 4 5"/></svg> <span>Moments</span></a></li>
'''
GH='''<section id="gh-activity" lang="zh-CN" aria-labelledby="gh-heading" hidden>
<header><h2 id="gh-heading">GitHub 动态</h2><a href="https://github.com/LeftEmotion" rel="noopener noreferrer" target="_blank">@LeftEmotion ↗</a></header>
<div class="gh-meta"></div><div class="gh-stats"></div><div role="img" class="gh-grid"></div>
<details><summary>ChatGPT 用量</summary>'''+''.join(
    '<img loading="lazy" class="gh-'+theme+'" alt="ChatGPT 用量图" referrerpolicy="no-referrer" src="https://raw.githubusercontent.com/LeftEmotion/LeftEmotion/main/assets/codex-token-activity'+suffix+'.svg">'
    for theme,suffix in [('day',''),('night','-dark')])+'''</details></section>'''
CSS='<link rel="stylesheet" href="/css/extras.css?v=1">'
MJS='<script defer src="/js/moments.js?v=1"></script>'
PJS='<script defer src="/js/portfolio.js?v=20261222"></script>'
PCSS='<link rel="stylesheet" href="/css/portfolio.css?v=20261222">'
def compare(s):
    s=one(s,'function renderPortfolio(data) {',read(HERE/'compare.js')+'''
function renderPortfolio(data) {
  let q=[];
  fetch('/qqq.json',{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(8000)})
    .then(r=>{if(!r.ok)throw Error();return r.json()})
    .then(values=>{
      q=benchmark(data.curve,values);
      if(!q.length)throw Error();
      line.setAttribute('aria-label',line.getAttribute('aria-label')+'，同期 QQQ '+pct(q[last]));
      plot();
    }).catch(()=>{get('qqq').textContent='QQQ 暂无同期数据'});
''')
    s=one(s,'Math.min(0,...points.map','Math.min(0,...q,...points.map')
    s=one(s,'Math.max(0,...points.map','Math.max(0,...q,...points.map')
    s=one(s,'const guide=svg',"""const blue='var(--qqq)';
    if(q.length)svg(line,'path',{d:'M'+points.map((p,i)=>x(p)+' '+y(q[i])).join(' L'),fill:'none',stroke:blue,'stroke-width':2,'stroke-dasharray':'5 4'});
    const qdot=q.length&&svg(line,'circle',{r:3.6,fill:blue,stroke:'var(--paper)','stroke-width':1.5});
    const guide=svg""")
    s=one(s,"range.value=i;range.setAttribute('aria-valuetext',fmtDate(p.d)+' '+pct(p.r));","""if(qdot){
        qdot.setAttribute('cx',px);qdot.setAttribute('cy',y(q[i]));
        get('qqq').textContent='QQQ '+pct(q[i]);
      }
      range.value=i;range.setAttribute('aria-valuetext',fmtDate(p.d)+' IBKR '+pct(p.r)+(qdot?' QQQ '+pct(q[i]):''));""")
    return s

def build(src,dst):
    shutil.copytree(src,dst,symlinks=True)
    for p in dst.rglob("*.html"):
        html=read(p)
        if '/moments/' in html:
            raise ValueError("Moments already exists")
        if 'id="navbar"' not in html:
            continue
        tag='<li class="nav-item">'
        i=html.rindex(tag,0,html.index('href="/about/"'))
        write(p,html[:i]+NAV+html[i:])
    pf=dst/"portfolio/index.html"
    html=read(pf)
    a=html.index('<section id="mythra-pf"')
    b=html.index('</details>',a)
    b=html.index('</section>',b)+len('</section>')
    archive=html[:a]+'<section id="moments" lang="zh-CN" aria-label="动态时间线">正在加载动态…</section>'+html[b:]
    for old,new in [('content="Portfolio"','content="Moments"'),('https://yutsingleen.com/portfolio/','https://yutsingleen.com/moments/'),('<title>Portfolio','<title>Moments'),('data-typed-text="Portfolio"','data-typed-text="Moments"'),(PCSS,'<link rel="stylesheet" href="/css/moments.css">'+CSS),(PJS,MJS)]:
        archive=one(archive,old,new)
    (dst/'moments').mkdir()
    write(dst/'moments/index.html',archive)
    html=one(html,'<span id="mp-day"','<span id="mp-qqq">QQQ …</span><span id="mp-day"')
    html=one(html,'</details>','<p>蓝色虚线为 QQQ 美元复权收盘价累计收益，起点为区间首日前一交易日收盘，休市日沿用上次收盘。数据来自 Yahoo Finance。</p></details>')
    write(pf,one(one(html,PJS,PJS.replace('20261222','20261226')),PCSS,PCSS.replace('20261222','20261226')))
    js=dst/'js/portfolio.js'
    write(js,compare(read(js)))
    css=dst/'css/portfolio.css'
    write(css,read(css)+'''
#mythra-pf{--qqq:light-dark(#3669bd,#90bafe)}
#mp-qqq{font-weight:600;color:var(--qqq);white-space:nowrap}
#mp-qqq:before{content:"";display:inline-block;width:16px;vertical-align:middle;border-top:2px dashed;margin-right:5px}
#mythra-pf .reading{gap:4px 12px}
''')
    home=dst/'index.html'
    html=one(read(home),'<script defer src="/js/recent-x.js?v=2"></script>',CSS+MJS+'<script defer src="/js/activity.js?v=1"></script>')
    pos=html.index('</section>',html.index('<section id="recent-x"'))
    write(home,html[:pos]+'<a class="rx-more" href="/moments/">查看更多动态 →</a></section>'+GH+html[pos+10:])
    prefix=read(dst/'js/recent-x.js').split('function renderFeed(')[0]
    if 'function quote(' not in prefix or 'function body(' not in prefix or 'fetch(' in prefix:
        raise ValueError('unrecognized X renderer')
    write(dst/'js/moments.js',prefix+read(HERE/'moments.js'))
    write(dst/'css/moments.css',read(dst/'css/recent-x.css').replace('#recent-x','#moments'))
    write(dst/'css/extras.css',read(HERE/'extras.css'))
    write(dst/'js/activity.js',read(HERE/'activity.js'))
