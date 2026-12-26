(async()=>{
  const block=document.getElementById('gh-activity');
  if(!block)return;
  try{
    const response=await fetch('/activity.json',{credentials:'omit',cache:'no-cache'});
    if(!response.ok)return;
    const {levels,push,languages}=await response.json();
    const meta=block.querySelector('.gh-meta');
    const add=s=>{const item=document.createElement('span');item.textContent=s;meta.append(item)};
    if(push&&Number.isFinite(Date.parse(push)))add('最近公开推送 · '+new Date(push).toLocaleString('sv-SE',{timeZone:'Asia/Tokyo'}).slice(0,16)+' JST');
    if(languages?.length)add('近期语言 · '+languages.join(' / '));
    const cal=block.querySelector('.gh-cal');
    const foot=block.querySelector('.gh-foot');
    if(levels){
      const days=Object.entries(levels).sort(([a],[b])=>a.localeCompare(b));
      const grid=block.querySelector('.gh-grid');
      const months=block.querySelector('.gh-months');
      const tip=block.querySelector('.gh-tip');
      const names=['无贡献','较少','中等','较多','活跃'];
      const active=days.filter(([,n])=>n>0).length;
      const label='近 '+days.length+' 天中有 '+active+' 天有贡献';
      block.querySelector('.gh-stats').textContent=label;
      grid.setAttribute('aria-label',label);
      if(days.length){
        const startDay=new Date(days[0][0]+'T00:00:00Z').getUTCDay();
        const cols=Math.ceil((startDay+days.length)/7);
        cal.style.setProperty('--gh-cols',String(cols));
        let prevMonth='',prevCol=-10;
        days.forEach(([d,n],idx)=>{
          const col=Math.floor((startDay+idx)/7)+1;
          const m=d.slice(0,7);
          if(m!==prevMonth){
            const skipPartialFirst=!idx&&Number(d.slice(8))>15;
            if(!skipPartialFirst&&(col-prevCol>=3||prevCol<0)){
              const span=document.createElement('span');
              span.textContent=Number(m.slice(5))+'月';
              span.style.gridColumn=String(col);
              months.append(span);
              prevCol=col;
            }
            prevMonth=m;
          }
          const cell=document.createElement('i');
          cell.dataset.level=n;
          cell.dataset.tip=d+' · '+(names[n]||'');
          if(!idx)cell.style.gridRow=String(startDay+1);
          grid.append(cell);
        });
        let current=null;
        const showTip=cell=>{
          if(!cell||!cell.dataset.tip)return;
          if(current&&current!==cell)current.classList.remove('is-on');
          current=cell;
          cell.classList.add('is-on');
          tip.textContent=cell.dataset.tip;
          tip.hidden=false;
          const cr=cal.getBoundingClientRect(),r=cell.getBoundingClientRect();
          const tw=tip.offsetWidth,th=tip.offsetHeight;
          const x=Math.max(4,Math.min(cr.width-tw-4,r.left-cr.left+r.width/2-tw/2));
          const y=Math.max(0,r.top-cr.top-th-8);
          tip.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
        };
        const hideTip=()=>{
          if(current){current.classList.remove('is-on');current=null}
          tip.hidden=true;
        };
        grid.addEventListener('pointerover',e=>{
          if(e.pointerType==='mouse'){
            const c=e.target.closest('i');
            if(c)showTip(c);
          }
        });
        grid.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hideTip()});
        grid.addEventListener('click',e=>{
          const c=e.target.closest('i');
          if(!c)return;
          if(current===c&&!tip.hidden)hideTip();
          else showTip(c);
        });
        document.addEventListener('click',e=>{if(!cal.contains(e.target))hideTip()});
      }
    }else{
      if(cal)cal.hidden=true;
      if(foot)foot.hidden=true;
    }
    if(levels||push||languages?.length)block.hidden=false;
  }catch{}
})();
