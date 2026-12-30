# Put the picks sent from films/banners.html into films/banner-picks.json and films/poster-picks.json.
#   PICKS="<text>" python3 tools/apply_picks.py      (a GitHub Action runs it on an issue titled "Banner picks")
# The text has one change a line:   + /path.jpg   adds a banner,   - /path.jpg   takes one off,   * /path.jpg   sets a
# favourite's poster. Whatever follows the path is a name for people to read. Only pictures listed in films/backdrops.json
# (or already picked) count; every other line is ignored, so nothing else can get into the site this way.
import json, os, re
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'films')
load = lambda n: json.load(open(os.path.join(root, n), encoding='utf-8'))
save = lambda n, d: open(os.path.join(root, n), 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
B, P, Q = load('backdrops.json'), load('banner-picks.json'), load('poster-picks.json'); B.pop('_', None)
film = {p: k for k, f in B.items() for p in f['b']}; poster = {p: k for k, f in B.items() for p in f.get('po', [])}
added = dropped = posters = 0
for sign, p in re.findall(r'^\s*([+*-]) (/\w+\.(?:jpg|png))\b', os.environ.get('PICKS', ''), re.M):
    if sign == '+' and p in film:
        k = film[p]; f = P.setdefault(k, {'t': B[k]['t'], 'y': B[k]['y'], 'b': []})
        if '|' in k: f['id'] = B[k]['id']  # no Letterboxd page name yet: the banner links by TMDB's number
        if p not in f['b']: f['b'].append(p); added += 1
    elif sign == '-':
        for k in [k for k, f in P.items() if p in f['b']]:
            P[k]['b'].remove(p); dropped += 1
            if not P[k]['b']: del P[k]
    elif sign == '*' and p in poster and Q.get(poster[p]) != p: Q[poster[p]] = p; posters += 1
if not P: raise SystemExit('That would leave no banners at all, so nothing was changed.')
save('banner-picks.json', P); save('poster-picks.json', Q)
print(f"{added} banners added, {dropped} taken off, {posters} posters changed. {sum(len(f['b']) for f in P.values())} banners from {len(P)} films.")
