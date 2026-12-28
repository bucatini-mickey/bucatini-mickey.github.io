# Fetch my recent Letterboxd diary from its public RSS feed and write films/recent.json for the Film page.
#
#   python tools/letterboxd.py            (run from the repo root; a GitHub Action also runs it daily)
#
# The feed holds my last 100 activities. Diary entries (films) are kept: title, year, the film's page, my rating,
# like and rewatch, the date I watched it, the poster and any review text. Lists in the feed are skipped.
import html, json, os, re, sys, urllib.request
from xml.etree import ElementTree as ET

USER = 'bucatini_mickey'
NS = {'lb': 'https://letterboxd.com', 'tmdb': 'https://themoviedb.org', 'dc': 'http://purl.org/dc/elements/1.1/'}

def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    req = urllib.request.Request(f'https://letterboxd.com/{USER}/rss/', headers={'User-Agent': 'Mozilla/5.0 (film page for bucatini-mickey.github.io)'})
    xml = urllib.request.urlopen(req, timeout=30).read()
    items = []
    for it in ET.fromstring(xml).iter('item'):
        title = it.findtext('lb:filmTitle', namespaces=NS)
        if not title: continue                                            # a list, not a film
        link = it.findtext('link') or ''
        m = re.search(r'/film/([^/]+)/', link)
        desc = it.findtext('description') or ''
        poster = re.search(r'<img src="([^"]+)"', desc)
        paras = [re.sub(r'<[^>]+>', '', p).strip() for p in re.findall(r'<p>(.*?)</p>', desc, re.S)]
        review = '\n\n'.join(html.unescape(p) for p in paras if p and not p.startswith('Watched on '))
        rating = it.findtext('lb:memberRating', namespaces=NS)
        items.append({
            't': title, 'y': it.findtext('lb:filmYear', namespaces=NS) or '',
            'slug': m.group(1) if m else '', 'link': link,
            'r': float(rating) if rating else None,
            'like': it.findtext('lb:memberLike', namespaces=NS) == 'Yes',
            're': it.findtext('lb:rewatch', namespaces=NS) == 'Yes',
            'w': it.findtext('lb:watchedDate', namespaces=NS) or '',
            'p': poster.group(1) if poster else '',
            'rev': review,
        })
    out = os.path.join(root, 'films', 'recent.json')
    old = open(out, encoding='utf-8').read() if os.path.exists(out) else ''
    items += older(json.loads(old).get('films', []) if old else [], items)
    new = json.dumps({'user': USER, 'films': items}, ensure_ascii=False, separators=(',', ':'))
    if new != old:
        open(out, 'w', encoding='utf-8').write(new)
        print(len(items), 'films written to films/recent.json')
    else:
        print('no change')
    keep_posters(root, items)

def older(before, items):
    # the feed drops films after a while; those from before its oldest entry are kept (the newest 400), so the Film
    # page's counts have no gap between the last full export and today
    if not items: return before
    have, first = {(f['slug'], f['w']) for f in items}, min(f['w'] for f in items)
    return [f for f in before if f['w'] <= first and (f['slug'], f['w']) not in have][:max(0, 400 - len(items))]

def keep_posters(root, items):
    # every film that comes through the feed leaves its poster in films/posters.json (slug: ["Title|Year", path]),
    # so the Film Atlas shows a poster for each film watched from now on; the path's size is left as ~
    path = os.path.join(root, 'films', 'posters.json')
    posters = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
    added = 0
    for f in items:
        m = re.match(r'^https://a\.ltrbxd\.com/resized/(.+?)-0-\d+-0-\d+-crop\.jpg(\?.*)?$', f['p'] or '')
        if not f['slug'] or not m or 'empty-poster' in f['p']: continue
        p = m.group(1) + '~' + (m.group(2) or '')
        if posters.get(f['slug'], [None, None])[1] != p:
            posters[f['slug']] = [f"{f['t']}|{f['y']}", p]
            added += 1
    if added:
        with open(path, 'w', encoding='utf-8') as fh: json.dump(dict(sorted(posters.items())), fh, ensure_ascii=False, separators=(',', ':'))
        print(added, 'posters kept in films/posters.json')

if __name__ == '__main__':
    main()
