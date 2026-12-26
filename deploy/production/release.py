"""Operator-installed publisher. Never import or execute checkout code here."""
import fcntl,hashlib,json,os,re,shutil,subprocess,sys,time,uuid
from pathlib import Path
from urllib.parse import quote

ROOT=Path('/srv/mythra')
LINK=ROOT/'current'
RELEASES=ROOT/'releases'
STATE=Path('/var/lib/mythra-publish')
HOST='yutsingleen.com'
REF='refs/heads/hexo-source'
ORIGIN='https://github.com/LeftEmotion/LeftEmotion.github.io.git'
DATA={'recent-x.json':'mythra-x/public.json','portfolio/holdings.json':'mythra-ibkr/charts.json',
      'moments.json':'mythra-extras/moments.json','activity.json':'mythra-extras/activity.json','qqq.json':'mythra-extras/qqq.json'}
FILES={'index.html':[b'id="gh-activity"',b'id="recent-x"'],'moments/index.html':[b'id="moments"'],
       'portfolio/index.html':[b'id="mythra-pf"',b'id="mp-qqq"'],'js/portfolio.js':[b'/qqq.json',b'/portfolio/holdings.json'],
       'js/moments.js':[b'/moments.json'],'js/activity.js':[b'/activity.json'],'css/portfolio.css':[],
       'css/moments.css':[],'css/extras.css':[],'local-search.xml':[],'mouse-1222/ba-click-fx.js':[],
       'mouse-1222/loc.png':[],'mouse-1222/pointer.js':[],'mouse-1222/pointer.css':[]}
def require(ok,msg):
    if not ok:
        raise RuntimeError(str(msg))

def head():
    data=subprocess.check_output(['git','ls-remote','--exit-code',ORIGIN,REF],text=True,timeout=40,
        env={'HOME':'/nonexistent','PATH':'/usr/bin:/bin','GIT_TERMINAL_PROMPT':'0'})
    sha,ref=data.split()
    require(ref==REF and re.fullmatch('[a-f0-9]{40}',sha),'unexpected branch')
    return sha

def active():
    old=LINK.resolve(strict=True)
    require(LINK.is_symlink() and old.parent==RELEASES,'unexpected webroot')
    return old

def swap(old,new):
    require(active()==old and new.resolve(strict=True).parent==RELEASES,'concurrent release')
    tmp=ROOT/('.next-'+uuid.uuid4().hex)
    tmp.symlink_to(new)
    os.replace(tmp,LINK)

def get(name):
    return subprocess.check_output(['curl','--noproxy','*','-fsS','--max-time','8','--resolve',HOST+':443:127.0.0.1','https://'+HOST+'/'+quote(name.removesuffix('index.html'))])

def check(folder,live=False):
    pages=list(folder.rglob('*.html'))
    require(len(pages)>=19,'missing pages')
    for name,marks in FILES.items():
        content=(folder/name).read_bytes()
        require(content and all(m in content for m in marks),name)
        if live:
            require(get(name)==content,'HTTPS mismatch '+name)
    for name,target in DATA.items():
        p=folder/name
        require(p.is_symlink() and p.samefile(Path('/var/lib')/target),name)
        obj=json.loads(get(name) if live else p.read_bytes())
        require(obj,'empty '+name)
        if name.startswith('portfolio/'):
            require(set(obj)<=set(['date','allocationDate','curve','holdings']) and len(obj['curve'])>=2,'portfolio contract')
            require(all(set(row)<=set(['ticker','name','return','arc']) for row in obj['holdings']),'holding contract')
    print('OK',folder.name,len(pages),'pages, 5 feeds', 'HTTPS' if live else 'offline',flush=True)

def stage(sha):
    require(re.fullmatch('[a-f0-9]{40}',sha),'expected SHA')
    tag='git-'+sha
    final=RELEASES/tag
    if final.exists():
        check(final)
        return final
    subprocess.run(['systemd-run','--wait','--quiet','--collect','--pipe','--unit=mythra-build',
      '-p','DynamicUser=yes','-p','CacheDirectory=mythra-builder','-p','CacheDirectoryMode=0700',
      '-p','PrivateTmp=yes','-p','ProtectSystem=strict','-p','ProtectHome=yes','-p','NoNewPrivileges=yes',
      '-p','InaccessiblePaths=-/etc/mythra -/var/lib/mythra-ibkr -/opt/mythra-sync -/srv/mythra',
      '-p','MemoryMax=1100M','-p','TasksMax=140','-p','RuntimeMaxSec=600',
      '/usr/bin/python3','-I','/opt/mythra-publish/build.py',sha],check=True)
    cache=Path('/var/cache/private/mythra-builder')
    public=cache/'checkout/public'
    require(public.resolve(strict=True)==public,'unexpected public directory')
    for f in public.rglob('*'):
        require(not f.is_symlink() and (f.is_dir() or f.is_file()),'non-static file')
        require(not f.name.startswith('.') and f.suffix not in ('.pem','.key','.env','.py','.sh'),f.name)
    pending=RELEASES/('.build-'+uuid.uuid4().hex)
    try:
        shutil.copytree(public,pending,copy_function=shutil.copyfile)
        for f in [pending,*pending.rglob('*')]:
            f.chmod(0o755 if f.is_dir() else 0o644)
        for name,target in DATA.items():
            (pending/name).symlink_to(Path('/var/lib')/target)
        check(pending)
        pending.rename(final)
    finally:
        if pending.exists():
            shutil.rmtree(pending)
    return final

def activate(new,probe=False):
    old=active()
    check(new)
    require(old!=new,'already active')
    (STATE/'previous').write_text(old.name)
    swap(old,new)
    try:
        if probe:
            raise RuntimeError('rollback probe')
        check(new,True)
    except BaseException:
        swap(new,old)
        print('Rolled back to',old,flush=True)
        check(old,True)
        raise
    (STATE/'last-good').write_text(new.name)
    print('Published',new.name,flush=True)
    backups=sorted((p for p in RELEASES.iterdir() if re.fullmatch('git-[0-9a-f]{40}',p.name)
                    and p not in [old,new] and not p.is_symlink() and p.is_dir()),key=lambda p:p.stat().st_mtime,reverse=True)
    for folder in backups[3:]:
        shutil.rmtree(folder)

def poll():
    if (STATE/'hold').exists():
        print('paused by operator')
        return
    sha=head()
    if active().name=='git-'+sha:
        return
    marker=STATE/'attempt'
    if marker.exists() and marker.read_text()==sha and time.time()-marker.stat().st_mtime<1200:
        print('retry deferred',sha)
        return
    marker.write_text(sha)
    candidate=stage(sha)
    if head()==sha and not (STATE/'hold').exists():
        activate(candidate)

def main():
    STATE.mkdir(exist_ok=True,mode=0o700)
    with (STATE/'lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        action=sys.argv[1]
        if action=='stage':
            stage(sys.argv[2])
        elif action=='poll':
            poll()
        elif action=='check':
            check(active(),True)
        elif action=='rollback':
            (STATE/'hold').touch()
            target=(STATE/'previous').read_text()
            require(re.fullmatch('[a-z0-9-]+',target),'backup')
            activate(RELEASES/target)
        elif action=='resume':
            (STATE/'hold').unlink(missing_ok=True)
            (STATE/'attempt').unlink(missing_ok=True)
            poll()
        else:
            raise ValueError('unknown command')
if __name__=='__main__':
    main()
