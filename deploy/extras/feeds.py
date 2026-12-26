"""Build three isolated public feeds. No access to broker credentials required."""
import datetime as dt
import json, math, os, re, tempfile, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

STATE = Path(os.environ.get("STATE_DIRECTORY", "/var/lib/mythra-extras"))
ROOT = Path("/srv/mythra/current")
PROFILE = "LeftEmotion"
NY = ZoneInfo("America/New_York")

def fetch(url):
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; Yutsingleen/1.0; +https://yutsingleen.com/)"})
    with urlopen(req, timeout=16) as response:
        raw = response.read(4000001)
    if not raw or len(raw)>4000000:
        raise ValueError("invalid response size")
    return raw

def publish(name, data):
    path = STATE/name
    raw = json.dumps(data, separators=(',',':'), ensure_ascii=False, allow_nan=False).encode()
    if path.exists() and path.read_bytes()==raw:
        return
    with tempfile.NamedTemporaryFile(dir=STATE,delete=False) as f:
        f.write(raw)
        f.flush()
        os.fsync(f.fileno())
    os.chmod(f.name,0o644)
    os.replace(f.name, path)

def adjusted(raw):
    block = raw["chart"]["result"][0]
    if block["meta"]["symbol"]!="QQQ" or block["meta"]["currency"]!="USD":
        raise ValueError("unexpected instrument")
    prices = block["indicators"]["adjclose"][0]["adjclose"]
    stamps = block["timestamp"]
    if len(stamps)!=len(prices):
        raise ValueError("mismatched series")
    series = {}
    now = dt.datetime.now(NY)
    for stamp,p in zip(stamps,prices):
        day = dt.datetime.fromtimestamp(stamp,NY).date()
        if day>now.date() or (day==now.date() and now.hour<17):
            continue
        if not isinstance(p,(int,float)) or not math.isfinite(p) or p<=0:
            raise ValueError("invalid adjusted close")
        series[day.strftime("%Y%m%d")] = p
    if len(series)<40 or (now.date()-dayof(max(series))).days>5:
        raise ValueError("insufficient quotes")
    return series

def dayof(key):
    return dt.datetime.strptime(key,"%Y%m%d").date()

def quotes():
    for host in ("query1","query2"):
        try:
            data = adjusted(json.loads(fetch("https://"+host+".finance.yahoo.com/v8/finance/chart/QQQ?range=3mo&interval=1d&includeAdjustedClose=true")))
            publish("qqq.json",data)
            return
        except Exception as e:
            print(host,type(e).__name__,file=sys.stderr)
    raise RuntimeError("quotes unavailable")

class Calendar(HTMLParser):
    def __init__(self):
        super().__init__()
        self.days={}
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if re.fullmatch(r"\d{4}-\d\d-\d\d",a.get("data-date") or "") and a.get("data-level") in ("0","1","2","3","4"):
            self.days[a["data-date"]]=int(a["data-level"])

def activity():
    api="https://api.github.com/users/"+PROFILE
    data={}
    try:
        cal=Calendar()
        cal.feed(fetch("https://github.com/users/"+PROFILE+"/contributions").decode())
        if len(cal.days)>=180:
            data["levels"]=dict(sorted(cal.days.items())[-182:])
    except Exception:
        pass
    try:
        rows=json.loads(fetch(api+"/events/public?per_page=100"))
        pushes=[e["created_at"] for e in rows if e.get("type")=="PushEvent" and e.get("public") and e["actor"]["login"].lower()==PROFILE.lower()]
        if pushes:
            data["push"]=max(pushes)
    except Exception:
        pass
    try:
        rows=json.loads(fetch(api+"/repos?type=owner&sort=pushed&per_page=100"))
        languages={}
        for r in rows:
            if r["private"] or r["fork"] or r["archived"] or not r["language"]:
                continue
            lang=r["language"]
            languages[lang]=languages.get(lang,0)+1
            if sum(languages.values())==10:
                break
        if languages:
            data["languages"]=sorted(languages,key=languages.get,reverse=True)[:4]
    except Exception:
        pass
    if not data or ("levels" not in data and (STATE/"activity.json").exists()):
        raise ValueError("incomplete contributions")
    publish("activity.json",data)

def merge(old,new):
    rows={p["id"]:p for p in old+new if isinstance(p,dict) and re.fullmatch(r"\d{16,20}",str(p.get("id","")))}
    return [rows[k] for k in sorted(rows,key=int,reverse=True)]

def moments():
    # The weekly feed is already filtered for original, public posts and quotes.
    current=ROOT/"recent-x.json"
    path=STATE/"moments.json"
    old=json.loads(path.read_bytes()) if path.exists() else []
    latest=json.loads(current.read_bytes())
    if len(latest)!=3:
        raise ValueError("incomplete recent feed")
    posts=merge(old,latest)
    if not path.exists() or path.stat().st_mtime<current.stat().st_mtime:
        try:
            from update import TW, entry
            for addr in (TW+"?with_replies=1",TW):
                raw=json.loads(fetch(addr))
                more=[p for item in raw["results"] if (p:=entry(item))]
                if more:
                    posts=merge(posts,more)
                    break
        except Exception:
            pass
    publish("moments.json",posts)

if __name__=="__main__":
    failures=[]
    for fn in [moments,quotes,activity]:
        try:
            fn()
            print(fn.__name__,"OK")
        except Exception as e:
            print(fn.__name__,type(e).__name__,file=sys.stderr)
            failures.append(fn.__name__)
    sys.exit(bool(failures))
