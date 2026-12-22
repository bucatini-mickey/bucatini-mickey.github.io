# TMDB ids and a backdrop for films the atlas has no Letterboxd page name or still for, into films/tmdb-extra.json:
#   {"Title|Year": {"id": TMDB id, "b": backdrop path}}. atlas.js links such a film to letterboxd.com/tmdb/ID/ (which
#   Letterboxd forwards to the film) in place of a boxd.it link, and shows the backdrop where a list has no still.
#   Covers the films of the For friends lists and the first film of every list without a still. Additive.
#   TMDB_TOKEN=<API Read Access Token> python3 tools/tmdb_extra.py
import json, os, sys, time, urllib.parse, urllib.request
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'films')
A = json.load(open(os.path.join(root, 'atlas.json'), encoding='utf-8'))
S = json.load(open(os.path.join(root, 'stills.json'), encoding='utf-8'))
H = {'Authorization': 'Bearer ' + os.environ.get('TMDB_TOKEN', ''), 'Accept': 'application/json'}
def get(path, **q):
    url = 'https://api.themoviedb.org/3' + path + ('?' + urllib.parse.urlencode(q) if q else '')
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=20) as r: return json.load(r)
        except Exception as e:
            if n == 2: print('failed', path, e, file=sys.stderr); return None
            time.sleep(1 + n)
key = lambda f: f"{f['t']}|{f.get('y') or ''}"
stillname = {v[0] for v in S.values()}
want = set()
for s in A['shelves']:
    if s['t'] == 'For friends':
        for li in s.get('l', []): want |= {fi for fi in A['lists'][li]['f'] if not A['F'][fi].get('lb')}
for l in A['lists']:
    if l['f']:
        f = A['F'][l['f'][0]]
        if not (S.get(f.get('lb')) or key(f) in stillname): want.add(l['f'][0])
path = os.path.join(root, 'tmdb-extra.json')
out = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
for fi in sorted(want):
    f = A['F'][fi]
    if key(f) in out: continue
    hits = (get('/search/movie', query=f['t'], year=f.get('y') or '') or {}).get('results') or []
    ok = [m for m in hits if f.get('y') and abs(int((m.get('release_date') or '0')[:4] or 0) - f['y']) <= 1] or ([] if f.get('y') else hits[:1])
    if not ok: print('no sure match:', key(f)); continue
    m = ok[0]
    im = get(f"/movie/{m['id']}/images", include_image_language='null,xx,en') or {}
    bd = sorted(im.get('backdrops') or [], key=lambda b: (-(b.get('iso_639_1') is None), -b.get('vote_average', 0)))
    out[key(f)] = {'id': m['id'], 'b': bd[0]['file_path'] if bd else m.get('backdrop_path')}
    print(key(f), '->', m['title'], m.get('release_date'), m['id'])
json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'films')
