"""Run only as the transient builder. Input is the pinned GitHub commit."""
import base64,hashlib,json,os,re,shutil,subprocess,sys,tarfile,tempfile,urllib.request
from pathlib import Path

CACHE=Path(os.environ['CACHE_DIRECTORY'])
SRC=CACHE/'checkout'
SHA=sys.argv[1]
if not re.fullmatch('[a-f0-9]{40}',SHA) or os.geteuid()==0:
    raise RuntimeError("Expected unprivileged build of a commit")
def download(url,cap=90000000):
    with urllib.request.urlopen(url,timeout=60) as r:
        data=r.read(cap+1)
    if not data or len(data)>cap:
        raise ValueError(url)
    return data

def package(name,version,files,integrity=None):
    at=CACHE/(name+'-'+version)
    if all((at/f).is_file() for f in files):
        return at
    dist=json.loads(download('https://registry.npmjs.org/'+name+'/'+version,3000000))['dist']
    if not dist['tarball'].startswith('https://registry.npmjs.org/'+name+'/'):
        raise ValueError(name)
    raw=download(dist['tarball'])
    if 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()!=(integrity or dist['integrity']):
        raise ValueError('integrity: '+name)
    import io
    with tarfile.open(fileobj=io.BytesIO(raw),mode='r:gz') as tar:
        for info in tar:
            if not info.isfile() or not info.name.startswith('package/'):
                continue
            info.name=info.name[8:]
            tar.extract(info,at,filter='data')
    return at

node=package('node-linux-x64','22.22.0',['bin/node'])
pnpm=package('pnpm','10.32.1',['bin/pnpm.cjs'])
fx=package('ba-click-fx','1.3.15',['dist/ba-click-fx.js','LICENSE','THIRD_PARTY_NOTICES.md'],
           'sha512-RCzOhTGy8I9epa8ER2n1UbnZ775KHJ8mfa5LM+ucXQ/dFoFSdM9ZGCcfNmKDNBDpIOFrlVuTL7bevi+uMxtJpQ==')
os.environ.update(PATH=str(node/'bin')+':/usr/bin:/bin',HOME=str(CACHE),CI='true',TZ='Asia/Tokyo')
if SRC.exists():
    shutil.rmtree(SRC)
SRC.mkdir()
import io
with tarfile.open(fileobj=io.BytesIO(download('https://codeload.github.com/LeftEmotion/LeftEmotion.github.io/tar.gz/'+SHA)),mode='r:gz') as tar:
    for item in tar:
        if item.isdir():
            continue
        if not item.isfile() or not item.name.startswith('LeftEmotion.github.io-'+SHA+'/'):
            raise ValueError(item.name)
        item.name=item.name.split('/',1)[1]
        tar.extract(item,SRC,filter='data')
os.chdir(SRC)
def run(*argv):
    subprocess.run(argv,check=True)
run('node',pnpm/'bin/pnpm.cjs','install','--frozen-lockfile','--ignore-scripts','--reporter=append-only','--fetch-retries=2')
run('node',pnpm/'bin/pnpm.cjs','run','test')
run('node',pnpm/'bin/pnpm.cjs','run','build')
for name in ('dist/ba-click-fx.js','LICENSE','THIRD_PARTY_NOTICES.md'):
    shutil.copyfile(fx/name,SRC/'public/mouse-1222'/Path(name).name)
for name in ('portfolio','moments','activity'):
    run('node','--check','public/js/'+name+'.js')
print('BUILD OK',SHA,flush=True)
