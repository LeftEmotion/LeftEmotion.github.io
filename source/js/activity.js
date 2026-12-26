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
    if(levels){
      const days=Object.entries(levels).sort(([a],[b])=>a.localeCompare(b));
      const grid=block.querySelector('.gh-grid');
      const active=days.filter(([,n])=>n>0).length;
      const label='近 '+days.length+' 天中有 '+active+' 天有贡献';
      block.querySelector('.gh-stats').textContent=label;
      grid.setAttribute('aria-label',label);
      for(const [d,n] of days){
        const cell=document.createElement('i');
        cell.dataset.level=n;
        cell.title=d+' · '+['无贡献','较少','中等','较多','活跃'][n];
        if(!grid.childElementCount)cell.style.gridRow=new Date(d).getUTCDay()+1;
        grid.append(cell);
      }
    }
    if(levels||push||languages?.length)block.hidden=false;
  }catch{}
})();
