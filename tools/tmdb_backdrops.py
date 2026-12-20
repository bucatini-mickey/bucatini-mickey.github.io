# Every backdrop TMDB holds for my 4½ and five-star films and favourites (and every poster of the favourites), into films/backdrops.json, for films/banners.html.
#   TMDB_TOKEN=<API Read Access Token> python3 tools/tmdb_backdrops.py ["Title|Year" ...]
# Films already in backdrops.json are kept as they are; new five-star films and favourites, and any films named on the
# command line, are added. The picks themselves live in films/banner-picks.json, which this never touches.
# Only image paths, titles and TMDB ids are written: the images themselves stay on image.tmdb.org.
import json, os, sys, time, urllib.parse, urllib.request
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'films')
A = json.load(open(os.path.join(root, 'atlas.json'), encoding='utf-8'))
H = {'Authorization': 'Bearer ' + os.environ.get('TMDB_TOKEN', ''), 'Accept': 'application/json'}
def get(path, **q):
    url = 'https://api.themoviedb.org/3' + path + ('?' + urllib.parse.urlencode(q) if q else '')
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=20) as r: return json.load(r)
        except Exception as e:
            if n == 2: print('failed', path, e, file=sys.stderr); return None
            time.sleep(1 + n)
fav = set(A['fav'])
films = [(i, f) for i, f in enumerate(A['F']) if (f.get('r') or 0) >= 4.5 or i in fav]
for arg in sys.argv[1:]:
    t, _, y = arg.partition('|'); y = int(y) if y.strip().isdigit() else None
    hit = [(i, f) for i, f in enumerate(A['F']) if f['t'].lower() == t.strip().lower() and (y is None or f.get('y') == y)]
    films += hit or [(-1, {'t': t.strip(), 'y': y})]
path = os.path.join(root, 'backdrops.json')
out = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
key = lambda f: f.get('lb') or f"{f['t']}|{f.get('y', '')}"
for i, f in films:  # ratings and favourites can change: keep them current on films already there
    if key(f) in out: out[key(f)].update(r=f.get('r'), fav=int(i in fav))
# a favourite already there without its posters gets them
for i, f in films:
    e = out.get(key(f))
    if e and i in fav and 'po' not in e:
        im = get(f"/movie/{e['id']}/images", include_image_language='null,xx,en') or {}
        e['po'] = [b['file_path'] for b in sorted(im.get('posters') or [], key=lambda b: (-(b.get('iso_639_1') == 'en'), -b.get('vote_average', 0)))][:40]
        print(f"{f['t']}: {len(e['po'])} posters")
films = [(i, f) for i, f in films if key(f) not in out]
for i, f in films:
    s = get('/search/movie', query=f['t'], year=f.get('y') or '') or {}
    hits = s.get('results') or (get('/search/movie', query=f['t']) or {}).get('results') or []
    if not hits: print('no match', f['t'], file=sys.stderr); continue
    m = hits[0]
    im = get(f"/movie/{m['id']}/images", include_image_language='null,xx,en,ja,de,hu,zh,fr,it,es') or {}
    bd = sorted(im.get('backdrops') or [], key=lambda b: (-(b.get('iso_639_1') is None), -b.get('vote_average', 0), -b.get('width', 0)))
    out[key(f)] = {'t': f['t'], 'y': f.get('y'), 'r': f.get('r'), 'fav': int(i in fav), 'id': m['id'],
        'b': [b['file_path'] for b in bd if b.get('width', 0) >= 1280][:24] or [b['file_path'] for b in bd][:24]}
    if i in fav: out[key(f)]['po'] = [b['file_path'] for b in sorted(im.get('posters') or [], key=lambda b: (-(b.get('iso_639_1') == 'en'), -b.get('vote_average', 0)))][:40]
    print(f"{f['t']}: {len(out[list(out)[-1]]['b'])}")
json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'films', sum(len(v['b']) for v in out.values()), 'backdrops')
