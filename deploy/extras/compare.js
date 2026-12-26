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
