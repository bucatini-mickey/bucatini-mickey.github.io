# The pictures to choose banners from on films/banners.html: every backdrop TMDB holds for the films I have watched this
# year or rated 4 and up, my favourites (and every poster of those), into films/backdrops.json.
#   TMDB_TOKEN=<API Read Access Token> python3 tools/tmdb_backdrops.py [--since YYYY-MM-DD] ["Title|Year" ...]
# Run it after tools/atlas_update.py, once per Letterboxd export. Films first watched since the export before are the
# "New" ones on the page; --since moves that date by hand. Films already there keep their pictures (name one to fetch it
# again); ratings and dates are brought up to date. The picks live in films/banner-picks.json, which this only touches
# to follow a film whose Letterboxd page name has become known.
# Only image paths, titles and TMDB ids are written: the images themselves stay on image.tmdb.org.
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'films')
here = lambda n: os.path.join(root, n)
read = lambda n, d=None: json.load(open(here(n), encoding='utf-8')) if os.path.exists(here(n)) else d
H = {'Authorization': 'Bearer ' + os.environ.get('TMDB_TOKEN', ''), 'Accept': 'application/json'}
def get(path, **q):
    url = 'https://api.themoviedb.org/3' + path + ('?' + urllib.parse.urlencode(q) if q else '')
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=20) as r: return json.load(r)
        except Exception as e:
            if n == 2: print('failed', path, e, file=sys.stderr); return None
            time.sleep(1 + n)
flat = lambda t: re.sub(r'\W+', '', unicodedata.normalize('NFKD', t or '').encode('ascii', 'ignore').decode().lower())
def match(f):
    """the TMDB film of that name within a year of ours, by the same director where we know one; else only an exact title"""
    y = f.get('y') or 0; hits = {}
    for q in ({'year': y}, {}):
        for m in (get('/search/movie', query=f['t'], **q) or {}).get('results') or []:
            my = int((m.get('release_date') or '0')[:4] or 0)
            if not y or abs(my - y) <= 1: hits.setdefault(m['id'], (flat(f['t']) not in (flat(m['title']), flat(m['original_title'])), abs(my - y), m))
    hits = sorted(hits.values(), key=lambda h: h[:2])
    who = flat(f.get('dir') or (FACTS.get(f"{f['t']}|{f.get('y')}") or [0, ''])[1])
    if who and (len(hits) > 1 or hits and hits[0][0]):
        for h in hits[:5]:
            crew = (get(f"/movie/{h[2]['id']}/credits") or {}).get('crew') or []
            if any(c['job'] == 'Director' and any(w in who for w in map(flat, c['name'].split()) if len(w) > 2) for c in crew): return h[2]
    return next((h[2] for h in hits if not h[0]), None)
def pictures(f, fav, id=None):
    m = {'id': id} if id else match(f)
    if not m: return None
    im = get(f"/movie/{m['id']}/images") or {}
    # frames without lettering first, then the best liked and the sharpest
    bd = sorted(im.get('backdrops') or [], key=lambda b: (b.get('iso_639_1') is not None, -b.get('vote_average', 0), -b.get('width', 0)))
    e = {'id': m['id'], 'b': [b['file_path'] for b in bd if b.get('width', 0) >= 1280][:24] or [b['file_path'] for b in bd][:24]}
    if fav: e['po'] = [b['file_path'] for b in sorted(im.get('posters') or [], key=lambda b: (b.get('iso_639_1') not in (None, 'xx', 'en'), b.get('iso_639_1') != 'en', -b.get('vote_average', 0)))][:40]
    return e

args = sys.argv[1:]; since = None
if '--since' in args: i = args.index('--since'); since = args[i + 1]; del args[i:i + 2]
FACTS = read('facts.json', {}); A = read('atlas.json'); F = A['F']; fav = set(A['fav'])
out = read('backdrops.json', {}); picks = read('banner-picks.json', {}); meta = out.pop('_', {})
if A['built'] > meta.get('built', ''): meta = {'built': A['built'], 'since': meta.get('built', A['built'])}
if since: meta['since'] = since
slug = {(r['t'], str(r['y'])): r['slug'] for r in read('recent.json', {}).get('films', []) if r.get('slug')}
name = lambda f: f"{f['t']}|{f.get('y', '')}"
key = lambda f: f.get('lb') or slug.get((f['t'], str(f.get('y')))) or name(f)
first, last = {}, {}
for d in A['diary']:
    first[d['f']] = min(first.get(d['f'], '9'), d['d']); last[d['f']] = max(last.get(d['f'], ''), d['d'])
want = {i for i, f in enumerate(F) if i in fav or f.get('seen') and (f.get('r') or 0) >= 4 or last.get(i, '') >= meta['built'][:4]}
again = set()
for a in args:
    t, _, y = a.partition('|')
    hit = {i for i, f in enumerate(F) if f['t'].lower() == t.strip().lower() and y.strip() in ('', str(f.get('y')))}
    print('not in the atlas:', a) if not hit else None
    want |= hit; again |= hit
moved = 0
for i, f in enumerate(F):  # a film filed under its title before its page name was known
    k = key(f)
    for d in (out, picks):
        if k != name(f) and name(f) in d: d[k] = d.pop(name(f)); moved += d is picks
    if k in out: want.add(i)
def one(i):
    f = F[i]; e = out.get(key(f))
    if e and i not in again and not (i in fav and 'po' not in e): return i, e
    return i, pictures(f, i in fav, e and e['id'])
none, bare = [], []
with ThreadPoolExecutor(8) as pool: got = list(pool.map(one, sorted(want)))
for i, e in got:
    f = F[i]
    if not e: none.append(name(f)); continue
    if not e['b']: bare.append(name(f))
    old = out.get(key(f), {})
    out[key(f)] = {'t': f['t'], 'y': f.get('y'), 'r': f.get('r'), 'fav': int(i in fav), 'id': e['id'], 'b': e['b'], **({'po': e['po']} if e.get('po') or old.get('po') else {}),
        **({'w': last[i]} if i in last else {}), **({'new': 1} if first.get(i, '') > meta['since'] else {})}
json.dump({'_': meta, **out}, open(here('backdrops.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if moved: open(here('banner-picks.json'), 'w', encoding='utf-8').write(json.dumps(picks, ensure_ascii=False, indent=1) + '\n')
print(len(out), 'films,', sum(len(v['b']) for v in out.values()), 'backdrops; new since', meta['since'] + ':', '; '.join(f"{v['t']} ({len(v['b'])})" for v in out.values() if v.get('new')))
print('not found on TMDB:', '; '.join(none)); print('found, but no backdrops:', '; '.join(bare))
