// Read-only local preview. Only the five public feeds come from the live site.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const feeds=new Set(['/recent-x.json','/portfolio/holdings.json','/activity.json','/moments.json','/qqq.json']);
const root=path.resolve('public');
const types={html:'text/html',css:'text/css',js:'text/javascript',xml:'application/xml',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',woff2:'font/woff2'};
http.createServer(async(req,res)=>{
 try{
  const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(feeds.has(p)){
    const r=await fetch('https://yutsingleen.com'+p,{signal:AbortSignal.timeout(7500),redirect:'error'});
    if(!r.ok)throw Error();
    res.setHeader('Content-Type','application/json');
    return res.end(JSON.stringify(await r.json()));
  }
  const file=fs.realpathSync(path.join(root,p,p.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();
  res.setHeader('Content-Type',types[path.extname(file).slice(1)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end('Not available')}
}).listen(Number(process.env.PORT||4000),'127.0.0.1',function(){console.log('Preview http://127.0.0.1:'+this.address().port)});
