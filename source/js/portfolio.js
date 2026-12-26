(()=>{
// The first TWR point already includes the first day's return.
function benchmark(curve,prices){
  const keys=Object.keys(prices).sort();
  const date=s=>Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6));
  const before=keys.filter(k=>k<curve[0][0]).at(-1);
  if(!before||keys.some(k=>!/^\d{8}$/.test(k)||!Number.isFinite(prices[k])||prices[k]<=0))return [];
  // Carry only over scheduled US market closures, never over a missing quote.
  function closed(t){
    const d=new Date(t),m=d.getUTCMonth()+1,n=d.getUTCDate(),w=d.getUTCDay(),y=d.getUTCFullYear();
    if(w===0||w===6)return true;
    const fixed=(month,num)=>m===month&&(n===num||(w===5&&n===num-1)||(w===1&&n===num+1));
    if(fixed(1,1)||fixed(6,19)||fixed(7,4)||fixed(12,25))return true;
    if(w===1&&(((m===1||m===2)&&n>=15&&n<=21)||(m===5&&n>=25)||(m===9&&n<=7)))return true;
    if(m===11&&w===4&&n>=22&&n<=28)return true;
    // Gregorian Easter minus two days.
    const f=Math.floor,a=y%19,b=f(y/100),c=y%100,h=(19*a+b-f(b/4)-f((b-f((b+8)/25)+1)/3)+15)%30,
      l=(32+2*(b%4)+2*f(c/4)-h-c%4)%7,r=h+l-7*f((a+11*h+22*l)/451)+114;
    return t===Date.UTC(y,f(r/31)-1,r%31-1);
  }
  const out=[];
  let k=before,t=date(k);
  for(const [d] of curve){
    const end=date(d);
    if(!(end>t)||end-t>8*86400000)return [];
    while(t<end){
      t+=86400000;
      const day=new Date(t).toISOString().slice(0,10).replaceAll('-','');
      if(prices[day])k=day;
      else if(!closed(t))return [];
    }
    out.push(100*(prices[k]/prices[before]-1));
  }
  return out;
}

function renderPortfolio(data) {
  let q=[];
  const root=document.getElementById('mythra-pf');
  root.removeAttribute('data-loading');
  root.removeAttribute('aria-busy');
  const get=id=>root.querySelector('#mp-'+id);
  fetch('/qqq.json',{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(8000)})
    .then(r=>{if(!r.ok)throw Error();return r.json()})
    .then(values=>{
      q=benchmark(data.curve,values);
      if(!q.length)throw Error();
      line.setAttribute('aria-label',line.getAttribute('aria-label')+'，同期 QQQ '+pct(q[last]));
      plot();
    }).catch(()=>{get('qqq').textContent='QQQ 暂无同期数据'});

  const make=(tag,cls,content)=>{
    const el=document.createElement(tag);
    el.className=cls;
    if(content!=null)el.textContent=content;
    if(tag==='button')el.type='button';
    return el;
  };
  const svg=(parent,tag,attrs,content)=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    if(content!=null)el.textContent=content;
    parent.append(el);return el;
  };
  const pct=v=>v==null?'—':(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2)+'%';
  const sign=v=>v>0?'up':v<0?'down':'neutral';
  const md=d=>d.slice(4,6)+'/'+d.slice(6);
  const fmtDate=d=>d.slice(0,4)+'.'+d.slice(4,6)+'.'+d.slice(6);
  const points=data.curve.map(([d,r])=>({d,r,x:Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6))}));
  const last=points.length-1;
  const line=get('line'),range=get('cursor'),tip=get('tip');
  range.max=last;range.value=last;
  line.setAttribute('aria-label','近一个月累计收益率，'+md(points[0].d)+' 至 '+md(points[last].d)+'，期末 '+pct(points[last].r));
  const tone=points[last].r<0?'var(--fall)':'var(--rise)';
  let activeTip=false;
  function plot(){
    const w=line.clientWidth,h=line.clientHeight;
    if(!w||!h)return;
    line.replaceChildren();line.setAttribute('viewBox','0 0 '+w+' '+h);
    const min=Math.min(0,...q,...points.map(p=>p.r)),max=Math.max(0,...q,...points.map(p=>p.r));
    const unit=Math.max(.01,(max-min)/4),scale=10**Math.floor(Math.log10(unit));
    const step=[1,2,2.5,5,10].find(v=>v*scale>=unit)*scale;
    const lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step||(min===0?step:0);
    const left=6,right=w-48,top=12,bottom=h-26;
    const x=p=>left+(right-left)*(p.x-points[0].x)/(points[last].x-points[0].x);
    const y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
    const defs=svg(line,'defs',{}),grad=svg(defs,'linearGradient',{id:'mp-fill',x1:0,x2:0,y1:0,y2:1});
    for(const [off,alpha] of [[0,.18],[1,.008]])svg(grad,'stop',{offset:off,'stop-color':tone,'stop-opacity':alpha});
    for(let j=0;j<=Math.round((hi-lo)/step);j++){
      const n=+(lo+j*step).toFixed(3);
      svg(line,'line',{x1:left,x2:right,y1:y(n),y2:y(n),stroke:n===0?'var(--hint)':'var(--rule)','stroke-opacity':n===0 ? .48 : 1,'stroke-dasharray':n===0?'4 3':'none'});
      svg(line,'text',{x:w-1,y:y(n)+4,'text-anchor':'end'},n+'%');
    }
    const count=Math.min(points.length,Math.max(2,Math.min(5,Math.floor((right-left)/62))));
    let prev=-100;
    for(let i=0;i<count;i++){
      const p=points[Math.round(last*i/(count-1))],px=x(p);
      if(i>0&&i<count-1&&(px-prev<48||right-px<48))continue;
      svg(line,'text',{x:px,y:h-4,'text-anchor':i===0?'start':i===count-1?'end':'middle'},md(p.d));prev=px;
    }
    const path='M'+points.map(p=>x(p)+' '+y(p.r)).join(' L');
    svg(line,'path',{d:path+' L'+right+' '+y(0)+' L'+left+' '+y(0)+' Z',fill:'url(#mp-fill)'});
    svg(line,'path',{d:path,fill:'none',stroke:tone,'stroke-width':2.4,'stroke-linecap':'round','stroke-linejoin':'round'});
    const blue='var(--qqq)';
    if(q.length)svg(line,'path',{d:'M'+points.map((p,i)=>x(p)+' '+y(q[i])).join(' L'),fill:'none',stroke:blue,'stroke-width':2,'stroke-dasharray':'5 4'});
    const qdot=q.length&&svg(line,'circle',{r:3.6,fill:blue,stroke:'var(--paper)','stroke-width':1.5});
    const guide=svg(line,'line',{y1:top,y2:bottom,stroke:'var(--hint)','stroke-opacity':.55,'stroke-dasharray':'3 3'});
    const halo=svg(line,'circle',{r:8,fill:tone,opacity:.18,class:'live-halo'}),dot=svg(line,'circle',{r:4,fill:tone,stroke:'var(--paper)','stroke-width':1.5});
    function inspect(i,showTip){
      const p=points[i],px=x(p),py=y(p.r);
      for(const n of [dot,halo]){n.setAttribute('cx',px);n.setAttribute('cy',py)}
      halo.classList.toggle('is-resting',!showTip&&i===last);
      guide.setAttribute('x1',px);guide.setAttribute('x2',px);guide.style.display=i===last&&!showTip?'none':'';
      get('now').textContent=pct(p.r);get('now').className='big '+sign(p.r);
      get('day').textContent=i===last&&!showTip?md(points[0].d)+' – '+md(p.d):fmtDate(p.d);
      if(qdot){
        qdot.setAttribute('cx',px);qdot.setAttribute('cy',y(q[i]));
        get('qqq').textContent='QQQ '+pct(q[i]);
      }
      range.value=i;range.setAttribute('aria-valuetext',fmtDate(p.d)+' IBKR '+pct(p.r)+(qdot?' QQQ '+pct(q[i]):''));
      if(tip){
        activeTip=!!showTip;
        if(showTip){
          tip.replaceChildren();
          tip.append(make('div','tip-date',fmtDate(p.d)));
          const r1=make('div','tip-row');
          const d1=make('i','tip-dot');d1.style.background=tone;
          r1.append(d1,make('span','','IBKR'),make('b',sign(p.r),pct(p.r)));
          tip.append(r1);
          if(qdot){
            const r2=make('div','tip-row');
            r2.append(make('i','tip-dash'),make('span','','QQQ'),make('b','qqq',pct(q[i])));
            tip.append(r2);
          }
          tip.hidden=false;
          const tw=tip.offsetWidth,th=tip.offsetHeight;
          const tx=px+12+tw<=right?px+12:Math.max(left,px-tw-12);
          const anchorY=qdot?Math.min(py,y(q[i])):py;
          const ty=Math.max(top,Math.min(bottom-th,anchorY-th/2));
          tip.style.transform='translate3d('+Math.round(tx)+'px,'+Math.round(ty)+'px,0)';
        }else{
          tip.hidden=true;
        }
      }
    }
    const move=e=>{
      const px=e.clientX-line.getBoundingClientRect().left;
      inspect(points.reduce((k,p,i)=>Math.abs(px-x(p))<Math.abs(px-x(points[k]))?i:k,0),true);
    };
    line.onpointermove=move;line.onpointerdown=move;
    line.onpointerleave=e=>{if(e.pointerType==='mouse')inspect(last,false)};
    line.onpointercancel=()=>inspect(last,false);
    range.oninput=()=>inspect(+range.value,true);range.onblur=()=>inspect(last,false);
    range.onkeydown=e=>{if(e.key==='Escape')inspect(last,false)};
    inspect(+range.value,activeTip);
  }
  new ResizeObserver(plot).observe(line.parentElement);plot();
  const colors=['#5378ac','#38958c','#9082b7','#d2a15b','#699dbb','#ce8279','#97ad83','#748399'];
  const rows=data.holdings.slice().sort((a,b)=>b.arc-a.arc||a.ticker.localeCompare(b.ticker));
  const total=rows.reduce((s,r)=>s+r.arc,0), peak=Math.max(.01,...rows.map(r=>Math.abs(r.return||0)));
  const legend=get('legend'),ring=get('ring'),tabs=get('tabs'),list=get('list');
  let locked=null,filter='all',desc=true,angle=0;
  get('asof').dateTime=data.date;get('asof').textContent='截至 '+data.date.replaceAll('-','.');
  if(data.allocationDate&&data.allocationDate!==data.date)
    root.querySelector('.alloc .sub').textContent='市值 · '+data.allocationDate.slice(5).replace('-','/');
  get('day').setAttribute('aria-label',fmtDate(points[0].d)+' 至 '+fmtDate(points[last].d));
  function highlight(hover){
    const pick=hover||locked;
    get('center').textContent=pick?pick.ticker:rows.length;
    get('caption').textContent=pick?pct(pick.return):total?'项持仓':'暂无市值数据';
    get('caption').className='sub '+(pick?sign(pick.return):'');
    for(const r of rows){
      const muted=!!pick&&pick!==r;
      if(r.arcEl)r.arcEl.classList.toggle('dim',muted);
      r.key.classList.toggle('dim',muted);r.key.setAttribute('aria-pressed',String(locked===r));
      if(r.row){r.row.dataset.on=pick===r?'yes':'no';r.row.setAttribute('aria-pressed',String(locked===r))}
    }
  }
  function bind(el,r){
    el.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(r)};
    el.onpointerleave=()=>highlight(null);
    el.onclick=()=>{locked=locked===r?null:r;if(locked&&filter!=='all'&&sign(r.return)!==filter){filter='all';draw()}highlight(null)};
  }
  for(const [i,r] of rows.entries()){
    r.color=colors[i%colors.length];
    if(total&&r.arc>0){
      const span=r.arc/total*360,gap=span===360?0:Math.min(1.8,span*.18);
      const polar=a=>[64*Math.sin(a*Math.PI/180),-64*Math.cos(a*Math.PI/180)].join(' ');
      const path='M'+polar(angle+gap/2)+' A64 64 0 '+(span-gap>180?1:0)+' 1 '+polar(angle+span-gap/2);
      r.arcEl=svg(ring,span===360?'circle':'path',{...(span===360?{cx:0,cy:0,r:64}:{d:path}),fill:'none',stroke:r.color,'stroke-width':24,class:'sector','pointer-events':'visibleStroke'});
      angle+=span;bind(r.arcEl,r);
    }
    const swatch=()=>{const el=make('i','dot');el.style.background=r.color;return el};
    r.key=make('button','');r.key.append(swatch(),r.ticker);
    r.key.setAttribute('aria-label',r.ticker+'，持仓收益率 '+pct(r.return));
    bind(r.key,r);legend.append(r.key);
    const row=r.row=make('button','item'),stock=make('span','stock');
    row.style.setProperty('--item-color',r.color);
    stock.append(swatch(),make('b','',r.ticker),make('span','sub',r.name));
    const rail=make('span','rail '+sign(r.return)),bar=make('i','');
    bar.style.width=50*Math.abs(r.return||0)/peak+'%';rail.append(bar);
    row.append(stock,rail,make('span','num '+sign(r.return),pct(r.return)));
    bind(row,r);
  }
  if(!total){get('caption').textContent='暂无市值数据'}
  function draw(){
    const items=rows.filter(r=>filter==='all'||sign(r.return)===filter).sort((a,b)=>
      (a.return===null)-(b.return===null)||(desc?-1:1)*(a.return-b.return)||a.ticker.localeCompare(b.ticker));
    list.replaceChildren(...items.map(r=>r.row));
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.key===filter));
    get('sort').textContent='收益率 '+(desc?'↓':'↑');highlight(null);
  }
  for(const [k,title] of [['all','全部'],['up','盈利'],['down','亏损'],['neutral','其他']]){
    const n=rows.filter(r=>k==='all'||sign(r.return)===k).length;if(!n)continue;
    const b=make('button','',title+' '+n);b.dataset.key=k;
    b.onclick=()=>{filter=k;locked=null;draw()};tabs.append(b);
  }
  get('sort').onclick=()=>{desc=!desc;draw()};
  root.addEventListener('keydown',e=>{if(e.key==='Escape'){locked=null;highlight(null)}});
  draw();
}

fetch('/portfolio/holdings.json',{cache:'no-store',credentials:'omit'}).then(res=>{
   if(!res.ok)throw Error('request failed');return res.json()
}).then(data=>{
   if(!Array.isArray(data.curve)||data.curve.length<2||!Array.isArray(data.holdings))throw Error('incomplete');
   renderPortfolio(data)
}).catch(()=>{
   const el=document.getElementById('mythra-pf');
   el.removeAttribute('data-loading');
   el.removeAttribute('aria-busy');
   el.textContent='暂时无法获取组合数据，请稍后刷新。';
});
})();