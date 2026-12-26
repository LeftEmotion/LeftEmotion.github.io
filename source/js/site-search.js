(() => {
  const input=document.getElementById('local-search-input');
  const results=document.getElementById('local-search-result');
  if(!input || !results)return;
  const modal=jQuery('#modalSearch');
  const status=document.createElement('div');
  status.className='search-feedback';
  status.setAttribute('role','status');
  results.before(status);
  let entries,loading;
  const norm=s=>s.normalize('NFKC').toLowerCase();
  function render(){
    const query=input.value.trim();
    status.textContent='';
    results.replaceChildren();
    input.classList.remove('valid','invalid');
    if(!query)return;
    if(!entries){
      status.textContent='正在搜索…';
      load();
      return;
    }
    const words=norm(query).split(/\s+/);
    const matches=entries.filter(e=>words.every(word=>e.key.includes(word)))
      .sort((a,b)=>Number(b.name.includes(norm(query)))-Number(a.name.includes(norm(query))));
    if(!matches.length){
      status.textContent='没有找到相关内容，试试其他关键词。';
      return;
    }
    const pattern=new RegExp(query.split(/\s+/).map(w=>w.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('|'),'giu');
    for(const row of matches){
      const link=document.createElement('a');
      link.className='list-group-item list-group-item-action font-weight-bolder search-list-title';
      link.href=row.url;
      link.textContent=row.title;
      results.append(link);
      if(!row.summary)continue;
      const para=document.createElement('p');
      para.className='search-list-content';
      const start=Math.max(0,row.summary.search(pattern)-24);
      const snippet=row.summary.slice(start,start+104);
      if(start)para.append('…');
      let cursor=0;
      for(const m of snippet.matchAll(pattern)){
        const mark=document.createElement('span');
        mark.className='search-word';
        mark.textContent=m[0];
        para.append(snippet.slice(cursor,m.index),mark);
        cursor=m.index+m[0].length;
      }
      para.append(snippet.slice(cursor));
      if(start+snippet.length<row.summary.length)para.append('…');
      results.append(para);
    }
  }
  function load(){
    if(entries || loading)return;
    loading=fetch('/site-search.json',{cache:'no-cache',credentials:'omit'})
      .then(r=>{if(!r.ok)throw Error();return r.json()})
      .then(rows=>{
        entries=rows.filter(r=>/^\/(?![\/\\])/.test(r.url)).map(r=>({
          ...r,name:norm(r.title),key:norm([r.title,r.summary,r.keywords].join(' '))
        }));
        render();
      }).catch(()=>{
        if(input.value.trim())status.textContent='搜索暂时不可用，请稍后重试。';
      }).finally(()=>{loading=null});
  }
  modal.on('show.bs.modal',load);
  modal.on('shown.bs.modal',()=>input.focus());
  modal.on('hidden.bs.modal',()=>{input.value='';render()});
  input.addEventListener('input',render);
})();
