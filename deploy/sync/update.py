"""Two isolated scheduled jobs. Only validated public fields are written."""
import datetime as dt
import decimal
import json
import math
import os
from pathlib import Path
import re
import sys
import tempfile
import time
import urllib.parse as url
import urllib.request as http
import xml.etree.ElementTree as ET

OWNER = 'YuTsingLeen'
OWNER_ID = '853428218510036992'
JST = dt.timezone(dt.timedelta(hours=9))
TW = 'https://api.fxtwitter.com/2/profile/YuTsingLeen/statuses'
IB = 'https://ndcdyn.interactivebrokers.com/AccountManagement/FlexWebService/'
class RefuseRedirect(http.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError('redirect refused')

def load(address):
    req = http.Request(address, headers={'User-Agent':'Mythra/1.0 (+https://yutsingleen.com)'})
    with http.build_opener(RefuseRedirect()).open(req, timeout=30) as r:
        data = r.read(4_000_001)
    if not data or len(data)>4_000_000:
        raise ValueError('bad length')
    return data

def publish(path, obj):
    b = json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(',',':')).encode()
    if path.exists() and path.read_bytes()==b:
        return
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        f.write(b)
        f.flush()
        os.fsync(f.fileno())
    os.chmod(f.name,0o644)
    os.replace(f.name,path)

def valid_id(s):
    return isinstance(s,str) and re.fullmatch(r'[0-9]{16,20}',s)

def entry(x, quote=False):
    if not isinstance(x,dict) or not valid_id(x.get('id')): return None
    author = x.get('author') or {}
    who = author.get('screen_name','')
    if not re.fullmatch(r'[a-zA-Z0-9_]{1,15}',who) or author.get('protected'): return None
    if not quote and (str(author.get('id')) != OWNER_ID or who.lower()!=OWNER.lower() or x.get('replying_to') or x.get('reposted_by') or x.get('retweeted_status') or x.get('type')!='status'):
        return None
    out = {'id':x['id'],'text':str(x.get('text') or '')[:1200 if quote else 5000]}
    if quote:
        out.update(author=who,name=str(author.get('name') or who)[:64])
    else:
        q = entry(x.get('quote'),True)
        if q: out['quote']=q
    media = []
    for item in (x.get('media') or {}).get('all',[])[:4]:
        video = item.get('type') in ('gif','video','animated_gif')
        u = item.get('thumbnail_url') if video else item.get('url')
        if not u: continue
        parsed=url.urlsplit(u)
        if parsed.scheme!='https' or parsed.netloc!='pbs.twimg.com' or not re.fullmatch(r'/(?:media|(?:ext_tw_|amplify_)?video_thumb|tweet_video_thumb)/[A-Za-z0-9_./-]+',parsed.path):continue
        qs = dict(url.parse_qsl(parsed.query))
        args={'name':'medium'}
        if qs.get('format') in ('jpg','png','webp','jpeg'):args['format']=qs['format']
        media.append({'type':'video' if video else 'photo','url':'https://pbs.twimg.com'+parsed.path+'?'+url.urlencode(args),'alt':str(item.get('alt_text') or '')[:240]})
    if media:out['media']=media
    return out if out['text'] or media or out.get('quote') else None

def timeline(raw):
    if raw.get('code')!=200:raise ValueError('unavailable')
    items={p['id']:p for row in raw['results'] if (p:=entry(row))}
    order=sorted(items,key=int,reverse=True)[:3]
    if len(order)!=3:raise ValueError('incomplete feed')
    return [items[i] for i in order]

def xml(data):
    if b'<!' in data:raise ValueError('non-report')
    return ET.fromstring(data)

def fetch_flex(conf):
    token=conf['token'].strip()
    query=conf['query'].strip()
    if not query.isdigit() or not token:raise ValueError('invalid configuration')
    def get(endpoint,q):
        return xml(load(IB+endpoint+'?'+url.urlencode({'v':3,'q':q,'t':token})))
    first=get('SendRequest',query)
    ref=first.findtext('ReferenceCode')
    if first.findtext('Status')!='Success' or not ref:raise ValueError('request failed')
    for wait in [5,10,15,20,30,45]:
        time.sleep(wait)
        doc=get('GetStatement',ref)
        if doc.tag=='FlexQueryResponse':return doc
        if doc.findtext('ErrorCode') not in ['1019','1001','1009']:break
    raise ValueError('report unavailable')

def clean_row(symbol,name,ret):
    if not re.fullmatch(r'[0-9A-Z][A-Z0-9 /._-]{0,16}',symbol) or re.fullmatch(r'[UDFI][0-9]{6,}',symbol):
        raise ValueError('invalid symbol')
    if not isinstance(name,str) or len(name)>100 or re.search(r'[\x00-\x1f<>@]|(?:\b[UDFI]\d{6,}\b)',name):raise ValueError('invalid name')
    if ret is not None and (isinstance(ret,bool) or not isinstance(ret,(int,float)) or not math.isfinite(ret)):raise ValueError('invalid percentage')
    return {'ticker':symbol,'name':name.strip() or symbol,'return':round(ret,2) if ret is not None else None}

def snapshot(date,rows):
    stamp=dt.date.fromisoformat(date)
    if stamp>dt.datetime.now(JST).date() or len(rows)>500:raise ValueError('invalid snapshot')
    if len({r['ticker'] for r in rows})!=len(rows):raise ValueError('duplicate')
    return {'date':stamp.isoformat(),'holdings':sorted(rows,key=lambda r:r['ticker'])}

def flex(doc):
    statements=doc.findall('./FlexStatements/FlexStatement')
    if len(statements)!=1:raise ValueError('one account expected')
    st=statements[0]
    positions=st.find('OpenPositions')
    if positions is None:raise ValueError('missing section')
    rows=[]
    for e in positions.findall('OpenPosition'):
        a=e.attrib
        if a.get('levelOfDetail','SUMMARY').upper()!='SUMMARY':raise ValueError('expected summary')
        if a['assetCategory'] not in ('STK','ETF'):continue
        side=a.get('side','').upper()
        if side not in ('LONG','SHORT'):
            size=decimal.Decimal(a['position'])
            if not size:continue
            side='SHORT' if size<0 else 'LONG'
        cost=decimal.Decimal(a['costBasisPrice'])
        mark=decimal.Decimal(a['markPrice'])
        value=float((mark/cost-1)*(-100 if side=='SHORT' else 100)) if cost>0 and mark>0 else None
        rows.append(clean_row(a['symbol'].strip(),a['description'],value))
    date=st.attrib.get('toDate','').replace('-','')
    return snapshot(dt.datetime.strptime(date,'%Y%m%d').date().isoformat(),rows)

# Extends the existing IBKR job; no changes to the X job or credential file.
import calendar

def asdate(key):
    return dt.datetime.strptime(key,'%Y%m%d').date()

def month_window(daily):
    last=asdate(max(daily))
    prior=last.replace(day=1)-dt.timedelta(days=1)
    anchor=prior.replace(day=min(last.day,prior.day))
    growth=1.
    points=[]
    for day,r in sorted(daily.items()):
        if asdate(day)<=anchor:continue
        if not math.isfinite(r) or r < -100:raise ValueError('invalid return')
        growth*=1+r/100
        points.append([day,round(100*(growth-1),2)])
    if len(points)<2:raise ValueError('insufficient series')
    return points

def daily_twr(statement):
    records=[n for n in statement.iter() if n.tag in ('ChangeInNAV','ChangeInNAVDetail','ChangeInNAVs') and n.get('twr','').strip()]
    if not records:return None
    if len(records)!=1:raise ValueError('expected single TWR')
    record=records[0]
    start=record.get('fromDate') or statement.get('fromDate','')
    end=record.get('toDate') or statement.get('toDate','')
    if not start or start!=end or end!=statement.get('toDate'):raise ValueError('expected one day')
    value=float(record.get('twr').rstrip('%'))
    if not math.isfinite(value) or value < -100:raise ValueError('invalid daily return')
    return value

def arcs(statement):
    items={}
    for e in statement.findall('./OpenPositions/OpenPosition'):
        if e.get('assetCategory') not in ('STK','ETF'):continue
        fx=e.get('fxRateToBase')
        value=e.get('positionValue')
        if not fx or not value:return {}
        rate=decimal.Decimal(fx)
        if not rate.is_finite() or rate<=0:raise ValueError('bad exchange rate')
        amt=abs(decimal.Decimal(value))*rate
        if not amt.is_finite():raise ValueError('bad valuation')
        items[e.attrib['symbol'].strip()]=amt
    total=sum(items.values())
    return {k:max(1,round(v*360/total)) if v else 0 for k,v in items.items()} if total else {}

def save_history(path,daily):
    raw=json.dumps(sorted(daily.items())[-65:],allow_nan=False).encode()
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        f.write(raw)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name,path)

def merge_report(path,doc):
    old=json.loads(path.read_text())
    data=flex(doc)
    st=doc.find('./FlexStatements/FlexStatement')
    allocations=arcs(st)
    history=path.with_name('daily.json')
    daily=dict(json.loads(history.read_text()))
    key=data['date'].replace('-','')
    val=daily_twr(st)
    previous=max(daily)
    if val is not None and key>=previous:
        gap=(asdate(key)-asdate(previous)).days
        if any((asdate(previous)+dt.timedelta(days=i)).weekday()<5 for i in range(1,gap)):
            print('Gap in TWR history. Curve retained.')
        else:
            daily[key]=val
            save_history(history,daily)
    if data['date']<old['date']:
        data={'date':old['date'],'holdings':old['holdings']}
        allocations={}
    data['curve']=month_window(daily)
    symbols={r['ticker'] for r in data['holdings']}
    if allocations and set(allocations)==symbols:
        data['allocationDate']=data['date']
    else:
        before={r['ticker']:r.get('arc',0) for r in old['holdings']}
        allocations=before if set(before)==symbols else {}
        data['allocationDate']=old.get('allocationDate',old['date']) if allocations else None
    for r in data['holdings']:r['arc']=allocations.get(r['ticker'],0)
    publish(path,data)
    print('Holdings',data['date'],'curve',data['curve'][-1][0],'allocation',data['allocationDate'],'Flex TWR',val is not None,'Flex market values',bool(arcs(st)))

def run(job):
    path=Path(os.environ['STATE_DIRECTORY'])/'public.json'
    if job=='x':
        for addr in [TW+'?with_replies=1',TW]:
            try:
                posts=timeline(json.loads(load(addr)))
                break
            except Exception:
                continue
        else: raise ValueError('no valid feed')
        publish(path,posts)
        print('X updated',len(posts),posts[0]['id'])
    elif job=='ibkr':
        conf=json.loads((Path(os.environ['CREDENTIALS_DIRECTORY'])/'flex').read_text())
        merge_report(path.with_name('charts.json'),fetch_flex(conf))
    else:raise ValueError('unknown job')
if __name__=='__main__':
    try:run(sys.argv[1])
    except Exception as e:
        print('Update failed; previous public data retained.',type(e).__name__,file=sys.stderr)
        sys.exit(1)
