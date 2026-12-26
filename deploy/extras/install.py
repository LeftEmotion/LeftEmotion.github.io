"""From a pinned checkout run python3 install.py stage, then python3 install.py publish."""
import sys,subprocess,os,json,uuid,shutil,hashlib
from pathlib import Path
from build import build, HERE
BASE=Path("/srv/mythra")
LINK=BASE/"current"
OLD=BASE/"releases/20261222-pointer-v3"
NEW=BASE/"releases/20261226-extras"
STATE=Path("/var/lib/mythra-extras")
JOB=Path("/opt/mythra-sync/extras.py")
UNIT=Path("/etc/systemd/system/mythra-extras.service")
TIMER=UNIT.with_suffix(".timer")
FILES=("qqq.json","activity.json","moments.json")

def run(*args):
    subprocess.run(args,check=True)

def switch(old,new):
    if not LINK.is_symlink() or LINK.resolve()!=old:
        raise RuntimeError("release changed")
    tmp=BASE/(".switch-"+uuid.uuid4().hex)
    tmp.symlink_to(new)
    os.replace(tmp,LINK)

def stage():
    if LINK.resolve()!=OLD or any(p.exists() for p in [NEW,JOB,UNIT,TIMER,STATE]):
        raise RuntimeError("unexpected release or existing installation")
    for js,sha in [('portfolio','7cd2268dbce416eae0fc37231d647d0b87d38263a5da7ea7ca75662d9e230c8b'),('recent-x','74a554d847de2400c21f4361d7693f4f214c972ba05b5f256d7ac8b28faed6e9')]:
        if hashlib.sha256((OLD/('js/'+js+'.js')).read_bytes()).hexdigest()!=sha:
            raise ValueError(js)
    build(OLD,NEW)
    for p in FILES:
        (NEW/p).symlink_to(STATE/p)
    shutil.copyfile(HERE/'feeds.py',JOB)
    JOB.chmod(0o644)
    UNIT.write_text("""[Unit]
Description=Yutsingleen public QQQ, GitHub and Moments feeds
After=network-online.target
[Service]
Type=oneshot
User=mythra-x
Group=mythra-x
ExecStart=/usr/bin/python3 -EB /opt/mythra-sync/extras.py
StateDirectory=mythra-extras
StateDirectoryMode=0755
ProtectHome=true
ProtectSystem=strict
NoNewPrivileges=yes
PrivateTmp=yes
InaccessiblePaths=-/var/lib/mythra-ibkr
TimeoutStartSec=180
""")
    TIMER.write_text("""[Unit]
Description=Refresh Yutsingleen public feeds
[Timer]
OnCalendar=*-*-* 01,07,13,19:05:00 Asia/Tokyo
Persistent=true
[Install]
WantedBy=timers.target
""")
    run("systemctl","daemon-reload")
    run("systemctl","start","mythra-extras.service")
    verify()

def verify():
    if LINK.resolve()!=OLD:
        raise RuntimeError("release changed")
    for p in FILES:
        run("runuser","-u","www-data","--","test","-r",str(NEW/p))
    data=[json.loads((NEW/p).read_bytes()) for p in FILES]
    q,g,m=data
    print("QQQ",len(q),min(q),max(q),"GH",list(g),len(g.get("levels",{})),"Moments",len(m))
    if len(q)<40 or len(g.get("levels",{}))<170 or len(m)<3:
        raise ValueError("incomplete feeds")
    for name in ['portfolio/holdings.json','recent-x.json']:
        if not (NEW/name).samefile(OLD/name):
            raise ValueError(name)
    pages=list(NEW.rglob('*.html'))
    if len(pages)!=19 or not all('href="/moments/"' in p.read_text() for p in pages):
        raise ValueError('missing navigation')
    print('Ready.',len(pages),'pages')

def check(name):
    return subprocess.check_output(["curl","--max-time","10","-fsS","--resolve","yutsingleen.com:443:127.0.0.1","https://yutsingleen.com/"+name])

def publish():
    verify()
    switch(OLD,NEW)
    try:
        for name in ("index.html","moments/index.html","portfolio/index.html","js/portfolio.js","js/moments.js","js/activity.js","css/portfolio.css","css/extras.css","css/moments.css","portfolio/holdings.json","recent-x.json",*FILES):
            if check(name.removesuffix("index.html"))!=(NEW/name).read_bytes():
                raise ValueError(name)
        run("systemctl","enable","--now","mythra-extras.timer")
    except BaseException:
        switch(NEW,OLD)
        raise
    print("Live",LINK.resolve())

if __name__=="__main__":
    {"stage":stage,"publish":publish,"verify":verify}[sys.argv[1]]()
