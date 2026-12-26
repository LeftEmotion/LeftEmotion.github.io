// YUTSING lighthouse. No location permission, network calls or third-party clocks.
(() => {
'use strict';
const DAY=86400000, HOUR=3600000, JST=9*HOUR;
const events={'0101':'new-year','0214':'valentine','0707':'tanabata','1031':'halloween',
  '1224':'christmas','1225':'christmas','1231':'eve'};
const demoHours={'0101':6,'0214':17,'0707':21,'1031':19,'1224':20,'1231':23};
const pad=n=>String(n).padStart(2,'0');
const clamp=n=>Math.max(0,Math.min(1,n));
function skyAt(ms){
  const local=new Date(ms+JST), time=(ms+JST)%DAY, hour=time/HOUR;
  const date=pad(local.getUTCMonth()+1)+pad(local.getUTCDate());
  const phase=hour<5?'midnight':hour<7?'dawn':hour<16?'day':hour<18?'sunset':hour<23?'night':'midnight';
  const holiday=events[date]||'none';
  const light=clamp(Math.min((hour-5)/2,(18-hour)/2));
  return {phase,holiday,hour,light,date,year:local.getUTCFullYear(),
    clock:pad(local.getUTCHours())+':'+pad(local.getUTCMinutes()),
    countdown:holiday==='eve' && DAY-time<=60000?Math.ceil((DAY-time)/1000):0,
    midnightShow:holiday==='new-year' && time<60000};
}
function sample(now,slot='',date='',start=now){
  const actual=skyAt(now);
  if(!slot&&!date)return actual;
  if(date==='1231'&&!slot){
    return skyAt(Date.UTC(actual.year,11,31,23,59,50)-JST+Math.min(65000,Math.max(0,now-start)));
  }
  const d=date&&date!=='none'?date:actual.date;
  const hour=slot!==''?Number(slot):demoHours[date]??actual.hour;
  const result=skyAt(Date.UTC(actual.year,+d.slice(0,2)-1,+d.slice(2))-JST+Math.round(hour*HOUR));
  if(date==='none')Object.assign(result,{holiday:'none',countdown:0,midnightShow:false});
  return result;
}
// Sky, horizon, shallow water, deep water, accent, mountains, reflected sunlight.
const colors=[
  [0,'08112c','414883','283c68','07112b','b4dfff','182447','ffdca3'],
  [5,'172552','887ca9','485881','101d41','ffe0ad','313664','ffd093'],
  [6,'576eb0','ffb4a5','b07f9a','29395e','ffe4a7','775880','ffdb92'],
  [7,'458ecd','ffdebc','82b7c1','19426c','fff1c6','69859c','fff3c8'],
  [11,'1f74bb','b6e7f3','57afc4','103f6a','fff0be','4d88a8','fff6db'],
  [15,'337ac2','c2e5ee','64b1c0','17476e','fff0bf','5486aa','fff0b5'],
  [16,'456bba','ffce9b','b88b8b','20365b','ffe0a6','766b8f','ffe0a3'],
  [17,'4b427b','ff935b','ba6462','271f46','ffd595','6a3b5e','ffc76e'],
  [18,'242658','b26b84','644d75','171c42','ffc694','3a2c53','ffc990'],
  [20,'0d1b43','536299','324876','0d1838','bde5ff','202c54','ffe2b1'],
  [23,'0b1436','3b4884','263b69','0a1331','b1dbff','19254c','ffe0ae']
];
colors.push([24,...colors[0].slice(1)]);
function mix(a,b,k){
  const rgb=i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k);
  return 'rgb('+[0,2,4].map(rgb).join(',')+')';
}
function palette(hour){
  const i=colors.findIndex(r=>r[0]>hour),a=colors[i-1],b=colors[i];
  const u=(hour-a[0])/(b[0]-a[0]);
  return a.slice(1).map((x,j)=>mix(x,b[j+1],u*u*(3-2*u)));
}
function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}
if(typeof module==='object'&&module.exports){
  module.exports={skyAt,sample,palette};return;
}
const by=id=>document.getElementById('harbor'+(id?'-'+id:''));
const host=by(''),banner=document.getElementById('banner');
if(!host||!banner)return;
const base=by('landscape').getContext('2d'),fx=by('light').getContext('2d');
if(!base||!fx)return;
const picture=new Image();
const pi=Math.PI,tau=pi*2,{sin,cos}=Math;

function gradient(c,y,h,stops){
  const g=c.createLinearGradient(0,y,0,y+h);
  for(const [n,v] of stops)g.addColorStop(n,v);
  return g;
}
function disk(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function halo(c,x,y,r,col,alpha){
  c.save();c.globalAlpha*=alpha;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col.startsWith('#')?col+'00':col.replace('rgb(','rgba(').replace(')',',0)'));
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
function line(c,x,y,a,b,width,color){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
}
function poly(c,points,color){
  c.fillStyle=color;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fill();
}
let w,h,unit,horizon,s,lampX,lampY,scene,pal,celestial,glints=[],stars=[];
function layout(){
  w=banner.clientWidth;h=banner.clientHeight;
  unit=Math.min(w,h);s=Math.min(h/1080,w/880);horizon=h*.48;
  lampX=w*.5-74*s;lampY=h*.45-129*s;
  const density=Math.min(window.devicePixelRatio||1,1.8,Math.sqrt(2400000/Math.max(1,w*h)));
  for(const c of [base,fx]){
    c.canvas.width=Math.round(w*density);c.canvas.height=Math.round(h*density);
    c.setTransform(density,0,0,density,0,0);
  }
}
function heavens(c){
  const rng=random(1601),[top,edge,,,accent]=pal;
  c.fillStyle=gradient(c,0,horizon,[[0,top],[.6,paletteAt(.34+.11*scene.light)],[1,edge]]);
  c.fillRect(0,0,w,horizon+1);
  const night=1-scene.light;
  const galaxy=scene.holiday==='tanabata';
  stars=[];
  if(night||galaxy){
    const intensity=galaxy?1:night*night;
    for(let i=0;i<Math.min(460,Math.ceil(w*h/2850));i++){
      const x=rng()*w,y=rng()*horizon*.95,r=.32+rng()**5*1.15;
      const a=(.28+rng()*.7)*intensity*(1-y/horizon*.66);
      c.globalAlpha=a;disk(c,x,y,r,'#f4faff');
      if(r>1.15){halo(c,x,y,5,accent,.33);stars.push([x,y,r,a])}
    }
    c.globalAlpha=1;
    if(galaxy){
      c.save();c.beginPath();c.rect(0,0,w,horizon);c.clip();
      for(let i=0;i<1450;i++){
        const x=rng()*w,y=(.45-x/w*.44+(rng()+rng()+rng()-1.5)*.09)*h;
        c.globalAlpha=rng()*.55;
        disk(c,x,y,rng()*.93,i%2?'#e3fcff':'#e4d6ff');
        if(i%44===0)halo(c,x,y,unit*.095,'#9d91ff',.28);
      }
      for(const [x,y] of [[.25,.28],[.6,.255]]){
        c.globalAlpha=1;halo(c,w*x,h*y,22,accent,.62);
        line(c,w*x-6,h*y,w*x+6,h*y,.8,'#fff');
        line(c,w*x,h*y-8,w*x,h*y+8,.8,'#fff');
        disk(c,w*x,h*y,2.2,'#fff');
      }
      c.restore();
    }
  }
  const day=scene.hour>=5.35&&scene.hour<17.65;
  const u=day?clamp((scene.hour-5.35)/12.3):((scene.hour+6.35)%24)/11.7;
  // Keep the celestial body clear of the lantern, even on a narrow phone.
  const x=w*(.19+.62*u),y=horizon-unit*(.015+.275*sin(pi*u));
  const light=day?'#fff6cd':'#fff4de';
  const a=clamp(Math.min(u,1-u)*13);
  celestial={x,y,a,light,day};
  c.save();c.globalAlpha=a;
  halo(c,x,y,unit*(day ? .36:.135),day?pal[6]:accent,day ? .7:.34);
  const r=unit*(day ? .033:.023);
  halo(c,x,y,r*2.2,light,.4);disk(c,x,y,r,light);
  if(!day)for(const [dx,dy,size] of [[-.3,-.23,.23],[.2,.42,.16],[.5,-.17,.1]]){
    disk(c,x+dx*r,y+dy*r,size*r,'#decfb144');
  }
  c.restore();
  // Layered, wind-stretched cloud banks.
  const cloud=random(171);
  for(let i=0;i<16;i++){
    const x=cloud()*w,y=h*(.115+cloud()*.295),r=unit*(.032+cloud()*.13);
    c.save();c.translate(x,y);c.scale(1,.095);c.globalAlpha=.085+scene.light*.17;
    for(let j=0;j<6;j++)halo(c,cloud()*r,(cloud()-.5)*r,r*(.32+cloud()*.65),i%3?edge:light,.5);
    c.restore();
  }
}
function paletteAt(t){
  const a=pal[0].match(/\d+/g),b=pal[1].match(/\d+/g);
  return 'rgb('+a.map((n,i)=>Math.round(+n*(1-t)+b[i]*t)).join(',')+')';
}

function coast(c){
  const rng=random(83),[,,near,deep,,rock,shine]=pal;
  const {x,a}=celestial;
  c.fillStyle=gradient(c,horizon,h-horizon,[[0,near],[.55,deep],[1,'#08152d']]);
  c.fillRect(0,horizon,w,h-horizon);
  // Three receding headlands, with an open channel below the sun or moon.
  for(let layer=0;layer<3;layer++){
    const baseline=horizon+layer*.012*h;
    for(const side of [0,1]){
      const extent=w*(.48-.098*layer+rng()*.16),points=[[side*w,baseline]];
      let rough=0;
      for(let i=0;i<=75;i++){
        const u=i/75,px=side*w+(side?-1:1)*extent*u;
        rough=rough*.77+(rng()-.5)*.014;
        const hill=.075+.028*sin(13*u+layer*5+side)+.014*sin(29*u+layer)+rough;
        const channel=1-.82*Math.exp(-(((px-x)/(.075*w))**2))*a;
        const py=baseline-h*hill*(1-layer*.21)*channel*(1-u)**.62;
        points.push([px,py]);
      }
      c.globalAlpha=.35+.29*layer;poly(c,points,rock);
    }
  }
  c.globalAlpha=1;
  glints=[];
  for(let i=0;i<Math.min(2450,w*1.65);i++){
    const d=rng()**1.8,py=horizon+(h-horizon)*d,px=rng()*w;
    const len=(.008+rng()*.052)*unit*(.22+d);
    c.globalAlpha=(.025+rng()*.13)*(1-d**2);
    c.fillStyle=i%3?pal[1]:deep;c.fillRect(px,py,len,.5+d);
  }
  for(let i=0;i<195;i++){
    const z=rng()**1.7,px=x+(rng()+rng()-1)*(z+.12)*unit*.35;
    const py=horizon+h*z*.385;
    const strength=a*(1-z)**1.55*(.16+.64*rng())*(.58+.42*scene.light);
    c.globalAlpha=strength;c.fillStyle=shine;
    c.fillRect(px,py,unit*(.003+.029*rng()),.6+z*.9);
    if(i%3===0)glints.push([px,py,strength]);
  }
  for(let i=0;i<85;i++){
    const x=rng()*w,d=rng();
    if(Math.abs(x/w-.5)<.24||d<.38)continue;
    c.globalAlpha=(1-scene.light)*d;
    const y=horizon*(.986+d*.026);
    disk(c,x,y,.55+rng()*.6,'#ffe3ad');
    c.globalAlpha*=.25;line(c,x,y+3,x,y+5+d*5,1,shine);
  }
  c.globalAlpha=1;
}
// The platform, ship and tower are the original Fluid banner, in its 1920×1080 coordinates.
function lighthouse(c){
  c.save();c.translate(w*.5,h*.45);c.scale(s,s);c.translate(-960,-540);
  c.save();c.translate(966,676);c.scale(1,.33);halo(c,0,0,310,'#030d22',.52);c.restore();
  // Broken contact reflections keep the platform grounded on the water.
  const wave=random(8);
  for(let i=0;i<260;i++){
    const x=765+wave()*400,dy=wave()**2;
    const y=x<1073?671+(x-765)*.166:722-(x-1073)*1.02;
    c.globalAlpha=.44*(1-dy);
    line(c,x-6,y+dy*76,x+wave()*27,y+dy*76,1+wave()*3,'#091932');
  }
  c.globalAlpha=1;
  c.save();c.beginPath();
  const outline=[[765,597],[845,562],[864,403],[861,403],[885,380],[910,402],[907,403],
    [926,536],[1032,544],[1032,537],[1044,536],[1044,529],[1033,528],[1033,520],
    [1044,520],[1044,514],[1032,512],[1032,494],[1044,495],[1044,488],[1066,490],
    [1067,483],[1073,484],[1073,490],[1099,493],[1097,509],[1090,510],[1097,517],
    [1096,541],[1104,547],[1100,553],[1166,559],[1163,628],[1073,722],[766,671]];
  for(const [x,y] of outline)c.lineTo(x,y);
  c.closePath();c.clip();c.drawImage(picture,0,0,1920,1080);
  c.globalCompositeOperation='screen';
  c.globalAlpha=.045+.24*scene.light;
  c.fillStyle=gradient(c,380,330,[[0,pal[6]],[.65,pal[2]],[1,pal[3]]]);c.fillRect(760,370,420,360);
  c.restore();
  c.globalAlpha=.33+.37*scene.light;
  line(c,765,597,844,563,1.8,pal[6]);line(c,864,404,844,578,1.6,pal[6]);
  line(c,861,403,885,380,1.5,pal[6]);
  line(c,765,597,1074,637,1.3,pal[6]);line(c,1074,637,1166,559,1.4,pal[6]);
  c.restore();
}
function light(c,t){
  const strength=1-scene.light*.94;
  c.save();
  c.translate(lampX,lampY);
  const angle=cos(t*.56+.42),end=angle*w*.62;
  c.globalAlpha=strength*(.075+.19*Math.abs(angle));
  const g=c.createLinearGradient(0,0,end,0);
  g.addColorStop(0,'#fff4b9');g.addColorStop(1,'rgba(255,241,176,0)');
  poly(c,[[0,-4*s],[end,-unit*.095],[end,unit*.04],[0,4*s]],g);
  c.globalAlpha=1;halo(c,0,0,unit*.087,'#ffce74',strength*(.45+.23*angle));
  halo(c,0,0,unit*.026,'#fff2a4',strength*.84);
  c.restore();
}
function shimmer(c,t){
  c.save();
  for(const [x,y,a] of glints){
    if(Math.abs(x-w/2)<208*s&&y<h*.45+188*s)continue;
    c.globalAlpha=a*(.5+.5*sin(t*1.5+x));c.fillStyle='#fff7df';
    c.fillRect(x+sin(t+x)*3,y,unit*.012,1.1);
  }
  for(const [x,y,r,a] of stars){
    c.globalAlpha=a*(.47+.46*sin(x+t*1.6));disk(c,x,y,r+.32,'white');
  }
  const period=scene.holiday==='tanabata'?4:32;
  const u=(t+period-2)%period;
  if((scene.phase==='midnight'||period===4)&&u<1.2){
    const x=w*(.54+.22*sin(Math.floor((t+period-2)/period)*8))-u*unit*.23,y=h*.12+u*unit*.19;
    c.globalAlpha=sin(pi*u/1.2)*.9;
    const tail=c.createLinearGradient(x,y,x+unit*.11,y-unit*.08);
    tail.addColorStop(0,'white');tail.addColorStop(1,'rgba(255,255,255,0)');
    line(c,x,y,x+unit*.11,y-unit*.08,1.35,tail);disk(c,x,y,1.4,'white');
  }
  c.restore();
}

function fireworks(c,t){
  const colors=['#ffe099','#9feaff','#ffacbc','#ffcca1'];
  const dense=scene.midnightShow;
  for(let i=0;i<(dense?5:2);i++){
    const interval=dense?3.15:5.4,life=t+i*1.64+.92;
    const cycle=Math.floor(life/interval),age=life%interval;
    if(age>2.2)continue;
    const rand=random(31+cycle*317+i*71);
    const x=(i%2 ? .78:.22)*w+(rand()-.5)*unit*.18,y=(.195+rand()*.13)*h;
    const tint=colors[(cycle+i)%colors.length];
    c.save();
    if(age<.64){
      const y1=y+(horizon-y)*(1-age/.64)**1.7;
      line(c,x,y1,x,y1+10,1.4,tint);halo(c,x,y1,6,tint,.8);
    }else{
      const u=age-.64,r=unit*(.085+rand()*.06);
      const radius=v=>(1-Math.exp(-v*2.95))*r;
      halo(c,x,y,r,tint,.25*Math.exp(-u*3));
      for(let j=0;j<60;j++){
        const a=j*2.39996,v=Math.sqrt(rand()),k=1-u/1.56;
        const pos=q=>[x+cos(a)*v*radius(q),y+sin(a)*v*radius(q)+q*q*r*.32];
        const [px,py]=pos(u),[x0,y0]=pos(Math.max(0,u-.135));
        c.globalAlpha=clamp(k*1.6)*(.73+.26*sin(14*u+j));
        line(c,x0,y0,px,py,unit*.0019,tint);disk(c,px,py,.65+k*.58,'#fff6d7');
      }
    }
    c.restore();
  }
}
function hearts(c,t){
  const rng=random(54);
  for(let i=0;i<18;i++){
    const f=(rng()+t*(.032+rng()*.045))%1;
    const x=w*rng()+sin(i+f*5)*unit*.07,y=f*h;
    const r=(.006+rng()*.008)*unit;
    if(Math.abs(x-w*.5)<unit*.32&&y>h*.3&&y<h*.8)continue;
    c.save();c.translate(x,y);c.rotate(sin(i+f*6)*.78);c.scale(r*(.66+.32*sin(t+i)),r);
    c.globalAlpha=.85*sin(pi*f);c.fillStyle=i%2?'#ffafc3':'#ffe1e6';
    c.beginPath();c.moveTo(0,.86);
    c.bezierCurveTo(-2,-.52,-.45,-1.4,0,-.51);
    c.bezierCurveTo(.45,-1.4,2,-.52,0,.86);c.fill();c.restore();
  }
}
function pumpkins(c,t){
  for(const [x,y,r] of [[.13,.77,.036],[.185,.79,.022],[.89,.74,.031]]){
    c.save();c.translate(x*w,y*h+3*sin(t+x*43));c.scale(r*unit,r*unit);
    halo(c,0,0,2.8,'#ff9a3e',.32);
    line(c,0,-.58,.11,-1,.16,'#34203f');
    for(let j=-1;j<=1;j++){
      c.beginPath();c.ellipse(.45*j,0,.55,.76,0,0,tau);
      c.fillStyle=j?'#c85c27':'#e77a2f';c.fill();
    }
    const glow=sin(t*3+x*39)>.1?'#ffef90':'#ffcf52';
    for(const d of [-1,1])poly(c,[[.25*d,-.35],[.54*d,-.05],[.12*d,-.05]],glow);
    poly(c,[[-.58,.12],[-.22,.26],[-.12,.18],[0,.29],[.16,.18],[.27,.25],[.58,.12],[.3,.44],[-.28,.44]],glow);
    c.restore();
  }
  for(let i=0;i<2;i++){
    c.save();c.translate(w*(.17+.66*i)+sin(t*.66+i)*unit*.05,h*.31+9*sin(i+t));
    const size=unit*.025;c.scale(size,size);c.globalAlpha=.82;c.fillStyle='#fff4e6';
    c.beginPath();c.arc(0,0,.7,pi,2*pi);c.lineTo(.7,1.05);
    for(let n=1;n<=6;n++)c.lineTo(.7-n*1.4/6,n%2?.77:1.05);
    c.fill();for(const x of [-.25,.25])disk(c,x,0,.12,'#272239');c.restore();
  }
}
function christmas(c,t){
  for(const side of [0,1]){
    c.save();c.translate(w*side,h*.165);c.scale(side?-1:1,1);
    const k=Math.max(5,Math.round(w/140)),span=w*.235;
    for(let i=0;i<k;i++){
      const u=i/k,v=(i+1)/k,y=unit*.047*sin(pi*u);
      line(c,u*span,y,v*span,unit*.047*sin(pi*v),1,'#182743');
      const tint=['#f7c86a','#ff8083','#91e4cd'][i%3];
      halo(c,u*span,y+5,13,tint,.53+.28*sin(i+t*2));
      disk(c,u*span,y+5,Math.max(2,unit*.004),tint);
    }
    c.restore();
  }
  // Tiny hand-drawn sleigh and two reindeer.
  c.save();
  const x=((t*.045+.32)%1*1.46-.24)*w;
  c.translate(x,h*.30-sin(x/w*pi)*unit*.11);c.scale(unit/670,unit/670);
  const ink='#12162e';
  line(c,-42,14,37,5,1.3,'#ffdc91');
  poly(c,[[-65,-4],[-54,2],[-24,3],[-18,-4],[-22,12],[-58,12]],'#962f3e');
  line(c,-62,15,-17,15,2,'#ffde8d');line(c,-17,15,-12,10,2,'#ffde8d');
  disk(c,-55,-4,9,'#ac7e47');disk(c,-39,-4,9,'#b43843');disk(c,-35,-13,6,'#ffe6c6');
  poly(c,[[-42,-16],[-46,-24],[-30,-16]],'#ed5252');disk(c,-46,-24,2,'white');
  for(let i=0;i<2;i++){
    c.save();c.translate(2+34*i,-i*4+2*sin(t*4+i));
    c.fillStyle=ink;c.beginPath();c.ellipse(0,0,10,4,0,0,tau);c.fill();
    line(c,6,0,11,-10,4,ink);disk(c,12,-10,3.6,ink);
    for(const j of [-1,1]){
      line(c,10,-12,7+j*4,-18,1.6,ink);line(c,6*j,1,(12+sin(t*5)*5)*j,8,2,ink);
    }
    disk(c,16,-10,1.7,'#ff7369');c.restore();
  }
  c.restore();
}
function drawFrame(t){
  fx.clearRect(0,0,w,h);
  shimmer(fx,t);light(fx,t);
  switch(scene.holiday){
    case 'new-year':fireworks(fx,t);break;
    case 'eve':if(!scene.countdown)fireworks(fx,t);break;
    case 'valentine':hearts(fx,t);break;
    case 'halloween':pumpkins(fx,t);break;
    case 'christmas':christmas(fx,t);break;
  }
}

const slot=by('time'),calendar=by('date'),motion=by('motion'),toggle=by('toggle'),panel=by('panel');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches, visible=true, previewStart=0, timer, frame, previous=0, elapsed=0;
let lastKey='',lastState='';
function active(){return visible&&!document.hidden&&w>0&&h>0}
function notify(){
  const preview=!!(slot.value||calendar.value);
  const mode=!active()?'hidden':paused?'still':'running';
  const sun=celestial?.day ? {x:celestial.x/w,y:celestial.y/h,strength:celestial.a} : null;
  const key=[sun?.x,sun?.y,paused,scene.date,scene.phase,scene.holiday,pal[4],mode,preview,scene.light,scene.midnightShow].join();
  if(key===lastState)return;
  lastState=key;
  const detail={sun,paused,date:scene.date,phase:scene.phase,holiday:scene.holiday,light:scene.light,accent:pal[4],motion:mode,preview};
  Object.assign(banner.dataset,{skyDate:detail.date,sky:detail.phase,holiday:detail.holiday,motion:mode,preview:String(preview)});
  banner.style.setProperty('--sky-accent',detail.accent);
  banner.style.setProperty('--sky-light',String(detail.light));
  window.dispatchEvent(new CustomEvent('yutsing:sky',{detail}));
}
function animate(now){
  frame=0;
  if(paused||!active())return;
  if(now-previous>=(w<620?49:32)){
    elapsed+=Math.min(.12,(now-previous)/1000);
    previous=now;
    drawFrame(elapsed);
  }
  frame=requestAnimationFrame(animate);
}
function update(force=false){
  clearTimeout(timer);
  const now=Date.now();
  scene=sample(now,slot.value,calendar.value,previewStart);
  const key=[scene.clock,scene.holiday,scene.midnightShow].join();
  pal=palette(scene.hour);
  if(active()&&(force||key!==lastKey)){
    lastKey=key;
    heavens(base);coast(base);lighthouse(base);
    drawFrame(paused ? .95:elapsed);
    host.hidden=false;
    host.toggleAttribute('data-night',scene.light<.4);
    const label=(slot.value||calendar.value?'预览 · ':'')+scene.clock+' JST';
    toggle.querySelector('span').textContent=label;
    toggle.setAttribute('aria-label',label+'，昼夜、季节与节日预览');
    motion.textContent=paused?'开启动效':'暂停动效';
  }
  const count=by('count');
  const words=scene.countdown?String(scene.countdown):scene.midnightShow?'Happy '+scene.year:'';
  if(count.textContent!==words)count.textContent=words;
  count.hidden=!words;
  notify();
  if(!active()||paused){
    cancelAnimationFrame(frame);frame=0;
  }else if(!frame){
    previous=performance.now();frame=requestAnimationFrame(animate);
  }
  if(active()){
    const demo=calendar.value==='1231'&&!slot.value;
    const period=scene.countdown||demo&&now-previewStart<11000?1000:60000;
    timer=setTimeout(()=>update(),period-((demo?now-previewStart:now)%period)+12);
  }
}
function choose(){
  previewStart=Date.now();update(true);
}
function showPanel(open){
  panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
  if(open)slot.focus({preventScroll:true});
}
function closePanel(){showPanel(false);toggle.focus({preventScroll:true})}
function start(){
  layout();
  slot.value=calendar.value='';
  update(true);
  toggle.onclick=()=>showPanel(panel.hidden);
  by('close').onclick=closePanel;
  slot.onchange=choose;
  calendar.onchange=()=>{slot.value='';choose()};
  by('reset').onclick=()=>{slot.value=calendar.value='';choose();closePanel()};
  motion.onclick=()=>{paused=!paused;update(true)};
  by('controls').addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)closePanel()});
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!by('controls').contains(e.target))showPanel(false)});
  document.addEventListener('focusin',e=>{if(!panel.hidden&&!by('controls').contains(e.target))showPanel(false)});
  reduce.addEventListener('change',()=>{paused=reduce.matches;update(true)});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;update(true);
  }).observe(banner);
  document.addEventListener('visibilitychange',()=>update(true));
  window.addEventListener('pageshow',()=>update(true));
  let resizing;
  function resize(){
    cancelAnimationFrame(resizing);
    resizing=requestAnimationFrame(()=>{layout();update(true)});
  }
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(banner);
  else window.addEventListener('resize',resize);
}
picture.src='/img/default.png';
// A preloaded image can paint the first scene without waiting for another task.
if(picture.complete && picture.naturalWidth)start();
else picture.onload=start;
})();
