# Bring films/atlas.json up to date from a Letterboxd data export (Settings > Data > Export your data, a zip).
#
#   python3 tools/atlas_update.py path/to/letterboxd-export.zip [--add list-id,list-id] [--dry]
#
# Then run tools/tmdb_backdrops.py, so films/banners.html opens on the films that are new.
#
# Films seen, ratings, likes, reviews, tags, the diary, events and every list already on the site. Films keep their place
# in the file and new ones go on the end, because the lists, the diary and links point at them by number.
# Two things are never published by themselves:
#   - a list the site doesn't have yet. The export does not say which lists are private, so new ones are only named in the
#     output; pass the public ones to --add. (HELD below are known and left out on purpose.)
#   - diary tags of a personal kind (who I was with, how I felt, where): only the kinds in TAGS are kept.
import csv, io, json, os, re, sys, zipfile
from datetime import date
ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'films')
TAGS = {'opinion', 'tone', 'format', 'feat', 'genre', 'style', 'culture', 'label', 'owned', 'event', 'shortfilm', 'challenge', 'story', 'directors-cut'}
RENAMED = {'monument-moments': 'movie-monuments'}
HELD = {'watchlist-botanical', 'watchlist-jacks-recommendations'}
MONTHS = 'January February March April May June July August September October November December'.split()
clean = lambda t: re.sub(r'\s+', ' ', t.replace('\xa0', ' ')).strip()

def shelf(l):
    """which shelf and group a list belongs on, by its tags"""
    t = set(l.get('tg', []))
    pre = lambda p: any(x == p or x.startswith(p + ':') for x in t)
    if pre('recom') and 'recom:friends' in t: return 'For friends', None
    if pre('watchlist'): return 'Watchlists', None
    if pre('wishlist'): return 'Collection', 'Blu-ray wishlists'
    if 'browse:archetype' in t: return 'Browse', 'Story archetypes'
    if 'browse:seasons' in t: return 'Browse', 'Seasons'
    if 'featured' in t: return 'Browse', 'Featured'
    if 'browse:moods' in t: return 'Browse', 'Moods'
    for k, g in (('director', 'Directors'), ('series', 'Series'), ('label', 'Labels')):
        if 'rank:' + k in t: return 'Rankings', g
    if pre('rank'): return 'Rankings', 'Other rankings'
    if 'picks:genre' in t: return 'Favourites', 'Genre favourites'
    if 'picks:culture' in t: return 'Favourites', 'Nation or culture'
    if 'picks' in t: return 'Favourites', 'Personal picks'
    return 'Other lists', None

def main(src, add=(), dry=False):
    z = zipfile.ZipFile(src)
    read = lambda n: list(csv.reader(io.StringIO(z.read(n).decode('utf-8'), newline='')))
    rows = lambda n: (lambda r: [dict(zip(r[0], x)) for x in r[1:] if x])(read(n))
    A = json.load(open(os.path.join(ROOT, 'atlas.json'), encoding='utf-8')); F = A['F']
    uri = {f['u']: i for i, f in enumerate(F) if f.get('u')}; name = {}
    for i, f in enumerate(F): name.setdefault((clean(f['t']), str(f.get('y') or '')), i)
    def film(t, y, u=None):
        i = uri.get(u) if u else None
        if i is None: i = name.get((clean(t), y))
        if i is None:
            i = len(F); F.append({'t': t, 'y': int(y) if y.isdigit() else y}); name[clean(t), y] = i
        if u:
            F[i].setdefault('u', u); uri[u] = i
        return i
    # films, ratings, likes
    seen = {film(r['Name'], r['Year'], r['Letterboxd URI']) for r in rows('watched.csv')}
    was = {i for i, f in enumerate(F) if f.get('seen')}
    for i in was - seen: del F[i]['seen']
    for i in seen: F[i]['seen'] = 1
    rate = {film(r['Name'], r['Year'], r['Letterboxd URI']): float(r['Rating']) for r in rows('ratings.csv') if r['Rating']}
    for i in seen:
        F[i].pop('r', None)
        if i in rate: F[i]['r'] = int(rate[i]) if rate[i] % 1 == 0 else rate[i]
    likes = {i for r in rows('likes/films.csv') if (i := uri.get(r['Letterboxd URI'], name.get((clean(r['Name']), r['Year'])))) in seen}
    for i in seen:
        F[i].pop('liked', None)
        if i in likes: F[i]['liked'] = 1
    # diary, tags, reviews (the diary's links are to the entry, so films are found by title and year)
    D, R = rows('diary.csv'), rows('reviews.csv')
    tags, revs, ev = {}, {}, {}
    for r in D + R:
        i = film(r['Name'], r['Year'])
        for t in (x.strip() for x in r['Tags'].split(',')):
            if t.split(':')[0] in TAGS: tags.setdefault(i, set()).add(t)
    for r in R:
        if r['Review'].strip(): revs.setdefault(film(r['Name'], r['Year']), []).append({'d': r['Watched Date'] or r['Date'], 'x': r['Review']})
    for i, t in tags.items(): F[i]['tg'] = sorted(t)
    for i, l in revs.items(): F[i]['rv'] = sorted(l, key=lambda x: x['d'], reverse=True)
    order = sorted(enumerate(D), key=lambda x: (x[1]['Watched Date'] or x[1]['Date'], x[0]), reverse=True); A['diary'] = []
    for _, r in order:
        d = {'d': r['Watched Date'] or r['Date'], 'f': film(r['Name'], r['Year'])}
        if r['Rating']: d['r'] = float(r['Rating']) if float(r['Rating']) % 1 else int(float(r['Rating']))
        if r['Rewatch'] == 'Yes': d['re'] = True
        A['diary'].append(d)
    # events: event:YYYY:MM:theme:name in the diary's tags; films in the order the site had them, new ones first
    for _, r in order:
        for t in {x.strip() for x in r['Tags'].split(',')}:
            if t.startswith('event:'): ev.setdefault(t, []).append(film(r['Name'], r['Year']))
    known = {e['tag']: e for e in A['events']}
    for t, l in ev.items():
        l = list(dict.fromkeys(l)); e = known.get(t)
        if e: e['f'] = [i for i in l if i not in e['f']] + e['f']; continue
        m = re.fullmatch(r'event:(\d{4}):(\d\d):theme:(.+)', t)
        if not m: print('event not understood, left out:', t); continue
        A['events'].append({'tag': t, 'n': m[3].replace('-', ' ').capitalize(), 'when': f'{MONTHS[int(m[2]) - 1]} {m[1]}', 'on': f'{m[1]}-{m[2]}', 'kind': 'theme', 'f': l})
    A['events'].sort(key=lambda e: e['on'], reverse=True)
    # lists
    at = {RENAMED.get(l['id'], l['id']): l for l in A['lists']}; new = []; out = []; there = set()
    for n in sorted(z.namelist()):
        m = re.fullmatch(r'lists/([^/]+)\.csv', n)
        if not m: continue
        k, r = m[1], read(n); there.add(k)
        h = dict(zip(r[1], r[2])); body = [dict(zip(r[4], x)) for x in r[5:] if len(x) > 2]
        if k not in at:
            if k in HELD: continue
            if k not in add: new.append((k, h['Name'], len(body))); continue
            at[k] = {'id': k, 'u': h['URL']}; A['lists'].append(at[k])
            s, g = shelf({'tg': [x.strip() for x in h['Tags'].split(',')]}); s = next(x for x in A['shelves'] if x['t'] == s)
            (next(x for x in s['k'] if x['t'] == g) if g else s)['l'].append(len(A['lists']) - 1)
        l = at[k]; f = [film(x['Name'], x['Year'], x['URL']) for x in body]
        if l['id'] != k: l['id'] = k; l['u'] = h['URL']
        if f != l.get('f'): out.append((h['Name'], len(l.get('f', [])), len(f)))
        l.update(n=clean(h['Name']), on=h['Date'], f=f)
        for a, v in (('a', h['Description'].strip()), ('tg', [x.strip() for x in h['Tags'].split(',') if x.strip()])):
            if v: l[a] = v
            else: l.pop(a, None)
    A['built'] = max([d['d'] for d in A['diary']] + [A['built']])
    A['counts'].update(films=len(seen), lists=len(A['lists']), watchlist=len(rows('watchlist.csv')), year=sum(d['d'].startswith(A['built'][:4]) for d in A['diary']))
    print('films seen', len(was), '->', len(seen), '| no longer seen:', [F[i]['t'] for i in was - seen])
    print('newly seen:', '; '.join(F[i]['t'] for i in sorted(seen - was)))
    print('lists changed:', '; '.join(f'{n} {a}->{b}' for n, a, b in out))
    print('on the site but not in the export:', [k for k in at if k not in there])
    print('NEW LISTS, not added (use --add if public):', new)
    if not dry:
        json.dump(A, open(os.path.join(ROOT, 'atlas.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        # posters for films the daily refresh has already met
        P = json.load(open(os.path.join(ROOT, 'posters.json'), encoding='utf-8')); n = 0
        for x in json.load(open(os.path.join(ROOT, 'recent.json'), encoding='utf-8'))['films']:
            m = re.fullmatch(r'https://a\.ltrbxd\.com/resized/(.+)-0-600-0-900-crop\.jpg(.*)', x.get('p') or '')
            if m and x['slug'] not in P: P[x['slug']] = [f"{x['t']}|{x['y']}", f'{m[1]}~{m[2]}']; n += 1
            i = name.get((clean(x['t']), str(x['y'])))
            if i is not None and x['slug'] and not F[i].get('lb'): F[i]['lb'] = x['slug']
        json.dump(A, open(os.path.join(ROOT, 'atlas.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        json.dump(P, open(os.path.join(ROOT, 'posters.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        hub = os.path.join(ROOT, '..', 'index.html'); h = open(hub, encoding='utf-8').read()
        open(hub, 'w', encoding='utf-8').write(re.sub(r'<span class="kick">\d+ films</span>', f'<span class="kick">{len(seen)} films</span>', h))
        print('posters added', n)
        print('next: python3 tools/tmdb_backdrops.py, then films/banners.html to choose banners for the new films')

if __name__ == '__main__':
    a = sys.argv[1:]; add = a[a.index('--add') + 1].split(',') if '--add' in a else []
    main(a[0], add, '--dry' in a)
