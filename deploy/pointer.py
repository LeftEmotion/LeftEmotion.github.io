"""Add mouse effects to an existing static release, preserving symlinked data.
Run from a checkout with: python3 deploy/pointer.py CURRENT_LINK EXPECTED_RELEASE NEW_RELEASE HOST
"""
from pathlib import Path
import base64, hashlib, io, json, os, shutil, subprocess, sys, tarfile, urllib.request
from urllib.parse import quote
from uuid import uuid4

ASSETS = 'mouse-1222'
STYLE = b'<link rel="stylesheet" href="/mouse-1222/pointer.css?v=3">'
SCRIPT = b'<script type="module" src="/mouse-1222/pointer.js?v=3"></script>'
INTEGRITY = 'RCzOhTGy8I9epa8ER2n1UbnZ775KHJ8mfa5LM+ucXQ/dFoFSdM9ZGCcfNmKDNBDpIOFrlVuTL7bevi+uMxtJpQ=='

def package():
    url = 'https://registry.npmjs.org/ba-click-fx/-/ba-click-fx-1.3.15.tgz'
    with urllib.request.urlopen(url, timeout=20) as response:
        data = response.read(8_000_000)
    if base64.b64encode(hashlib.sha512(data).digest()).decode() != INTEGRITY:
        raise ValueError('ba-click-fx integrity check failed')
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
        return {Path(name).name: archive.extractfile('package/' + name).read()
                for name in ['dist/ba-click-fx.js', 'LICENSE', 'THIRD_PARTY_NOTICES.md']}

def build(src, dest, assets):
    old_style = STYLE.replace(b'?v=3', b'')
    old_script = SCRIPT.replace(b'?v=3', b'?v=2')
    updating = (src / ASSETS).is_dir()
    pages = list(src.rglob('*.html'))
    if not pages or src / 'index.html' not in pages:
        raise ValueError('Missing website')
    for page in pages:
        data = page.read_bytes()
        if page.is_symlink() or data.count(b'</head>') != 1 or data.count(b'</body>') != 1 or STYLE in data:
            raise ValueError(page)
        if updating and (data.count(old_style) != 1 or data.count(old_script) != 1):
            raise ValueError(page)
    shutil.copytree(src, dest, symlinks=True)
    folder = dest / ASSETS
    if folder.is_symlink():
        raise ValueError(folder)
    folder.mkdir(mode=0o755, exist_ok=updating)
    for name, raw in assets.items():
        file = folder / name
        if file.is_symlink():
            raise ValueError(file)
        file.write_bytes(raw)
        file.chmod(0o644)
    for page in pages:
        path = dest / page.relative_to(src)
        if updating:
            path.write_bytes(page.read_bytes().replace(old_style, STYLE).replace(old_script, SCRIPT))
            continue
        data = page.read_bytes().replace(b'</head>', STYLE + b'\n</head>').replace(b'</body>', SCRIPT + b'\n</body>')
        path.write_bytes(data)
    return [page.relative_to(src) for page in pages]

def switch(link, old, new):
    pending = link.with_name('.pending-' + uuid4().hex)
    if not link.is_symlink() or link.resolve(strict=True) != old:
        raise RuntimeError('Active site changed')
    pending.symlink_to(new)
    os.replace(pending, link)

def main(current, source, dest, host):
    def check(url):
        return subprocess.check_output(['curl', '-fsS', '--max-time', '8', '--resolve',
            host + ':443:127.0.0.1', 'https://' + host + '/' + quote(url)])

    if current.resolve(strict=True) != source or dest.exists() or source.parent != dest.parent:
        raise RuntimeError('Check release paths before proceeding')
    assets = package()
    folder = Path(__file__).resolve().parents[1] / 'source' / ASSETS
    assets.update({name: (folder / name).read_bytes()
                   for name in ['pointer.js', 'pointer.css', 'loc.png', 'still.png']})
    pages = build(source, dest, assets)
    feeds = ['portfolio/holdings.json', 'recent-x.json']
    for feed in feeds:
        if not (dest / feed).is_symlink() or not (dest / feed).samefile(source / feed):
            raise RuntimeError('Feed link mismatch')
    switch(current, source, dest)
    try:
        for page in pages:
            if page.name == '404.html':
                continue
            url = page.as_posix().removesuffix('index.html')
            data = check(url)
            if data.count(SCRIPT) != 1 or data.count(STYLE) != 1:
                raise RuntimeError(url)
        for name, raw in assets.items():
            if name.endswith(('.png', '.css', '.js')) and check(ASSETS + '/' + name) != raw:
                raise RuntimeError(name)
        for feed in feeds:
            if not json.loads(check(feed)):
                raise RuntimeError(feed)
    except BaseException:
        switch(current, dest, source)
        raise
    print('LIVE:', current.resolve(), len(pages), 'pages. Assets and both feeds OK.')

if __name__ == '__main__':
    main(*map(Path, sys.argv[1:4]), sys.argv[4])
