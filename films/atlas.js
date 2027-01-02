/* Film Atlas: the public edition of the Library's film book. Data from atlas.json (made on Rosemary by the Library's
   tools/make-site-atlas.mjs), picks-by-mood.json (my 3.5★+ films and their feel, from the film atlas) and recent.json
   (the latest diary, refreshed daily by tools/letterboxd.py). Routes are the hash: #home #lists #shelf-N(-K) #list-ID
   #tag-TAG #event-N #ask #diary(-YYYY-MM) #year-YYYY
   #directors #director-NAME #series-NAME #rated-N #decade-N #country-NAME #film-N #map(-…), the last drawn by map.js.
   Opened from the Library (?from=library) it is my own copy: mine.js adds what the Library keeps on this device. */
{
const $ = (s) => document.querySelector(s);
const main = $('#main');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stars = (r) => r ? '★'.repeat(Math.floor(r)) + (r % 1 ? '½' : '') : '';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (d) => { const [y, m, dd] = (d || '').split('-').map(Number); return y ? `${dd} ${MONTHS[m - 1].slice(0, 3)}` : ''; };
let A, ASK, POSTERS = {}, CHOSEN = {};
const OWN = document.documentElement.dataset.own !== undefined; // opened from the Library
let MINE = null; // mine.js, once it has found the Library's films on this device

// ---------------------------------------------------------------- theme switch in the site bar
const mode = $('#mode');
const setMode = (m) => { document.documentElement.dataset.theme = m; if (mode) mode.textContent = m === 'dark' ? 'Light' : 'Dark'; };
if (mode) { setMode(document.documentElement.dataset.theme || 'dark'); mode.addEventListener('click', () => { const m = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('bm-theme-film', m); } catch (e) {} setMode(m); }); }

// ---------------------------------------------------------------- small pieces
const film = (i) => A.F[i];
const fLink = (i) => `#film-${i}`;
// a film with no Letterboxd page name but a TMDB id (films/tmdb-extra.json) links through letterboxd.com/tmdb/ID/,
// which Letterboxd forwards to the film; a film's full address is used over its boxd.it link, which can open an error
// page in the Letterboxd app
let EXTRA = {};
const lbUrl = (f) => f.lb ? `https://letterboxd.com/film/${f.lb}/` : EXTRA[`${f.t}|${f.y ?? ''}`]?.id ? `https://letterboxd.com/tmdb/${EXTRA[`${f.t}|${f.y ?? ''}`].id}/` : f.u || `https://letterboxd.com/search/${encodeURIComponent(f.t)}/`;
// posters: Letterboxd's own, from films/posters.json (slug: ["Title|Year", path with ~ for the size]), found by the
// film's slug or else its title and year; a film without one keeps its cloth card
const SIZES = { s: '-0-70-0-105-crop.jpg', m: '-0-230-0-345-crop.jpg', l: '-0-500-0-750-crop.jpg' };
let BYNAME;
// the four favourites can show a poster I chose from TMDB's (films/poster-picks.json, or one just tapped on banners.html)
const TMDB_SIZES = { s: 'w92', m: 'w342', l: 'w500' };
const posterOf = (f, size = 'm') => {
	if (!f) return '';
	const own = CHOSEN[f.lb] ?? CHOSEN[`${f.t}|${f.y ?? ''}`];
	if (own) return 'https://image.tmdb.org/t/p/' + TMDB_SIZES[size] + own;
	if (!BYNAME) { BYNAME = new Map(); for (const [slug, [k, p]] of Object.entries(POSTERS)) BYNAME.set(k, slug); }
	const e = POSTERS[f.lb] ?? POSTERS[f.slug] ?? POSTERS[BYNAME.get(`${f.t}|${f.y ?? ''}`)];
	return e ? 'https://a.ltrbxd.com/resized/' + e[1].replace('~', SIZES[size]) : '';
};
// stills: the wide still (Letterboxd's default backdrop) of each list's first film, from films/stills.json, the same shape
const STILL_SIZES = { m: '-960-960-540-540-crop', l: '-1200-1200-675-675-crop' };
let STILLS = {}, STILLNAME;
const stillOf = (f, size = 'm') => {
	if (!f) return '';
	if (!STILLNAME) { STILLNAME = new Map(); for (const [slug, [k]] of Object.entries(STILLS)) STILLNAME.set(k, slug); }
	const e = STILLS[f.lb] ?? STILLS[f.slug] ?? STILLS[STILLNAME.get(`${f.t}|${f.y ?? ''}`)];
	if (e) return 'https://a.ltrbxd.com/resized/' + e[1].replace('~', STILL_SIZES[size]);
	const x = EXTRA[`${f.t}|${f.y ?? ''}`]; // else a TMDB backdrop, where one was found
	return x?.b ? 'https://image.tmdb.org/t/p/' + (size === 'l' ? 'w1280' : 'w780') + x.b : '';
};
// a small poster, with the next size up for sharp screens
const img = (f, size = 'm', cls = '') => { const u = posterOf(f, size); return u ? `<img${cls && ` class="${cls}"`} src="${esc(u)}" srcset="${esc(u)} 1x, ${esc(posterOf(f, size === 's' ? 'm' : 'l'))} 2x" alt="" loading="lazy" decoding="async">` : ''; };
const card = (i, big) => { const f = film(i), p = img(f, big ? 'l' : 'm');
	return p ? `<a class="poster${big ? ' big' : ''}" href="${fLink(i)}" title="${esc(f.t)} (${esc(f.y ?? '')})">${p}<span class="cap"><b>${esc(f.t)}</b>${f.r ? `<span class="st">${stars(f.r)}</span>` : ''}</span></a>`
		: `<a class="card${big ? ' big' : ''}" href="${fLink(i)}"><b>${esc(f.t)}</b><small>${esc(f.y ?? '')}${f.r ? ` <span class="st">${stars(f.r)}</span>` : ''}</small></a>`; };
const thumb = (f) => `<span class="th">${img(f, 's')}</span>`;
const row = (i, n, extra = '') => { const f = film(i); return `<li><a href="${fLink(i)}">${n != null ? `<span class="n">${n}</span>` : ''}${thumb(f)}<span class="t">${esc(f.t)}<i>${esc(f.y ?? '')}</i></span>${extra}<span class="r">${stars(f.r)}</span></a></li>`; };
const TAGNAMES = { genre: 'Genre', culture: 'Culture', tone: 'Tone', feat: 'Features', style: 'Style', label: 'Label', format: 'Format', story: 'Story', opinion: 'Opinion', event: 'Events', challenge: 'Challenges', ...(OWN && { with: 'Watched with', state: 'State', venue: 'Venue', platform: 'Platform', screen: 'Screen', recom: 'Recommendations', proj: 'Projects', tv: 'Television' }) };
const tagLabel = (t) => { const p = t.split(':'); if (p[0] === 'with' && p[1]) return 'with ' + p.slice(1).join(' ').replace(/-/g, ' '); return (p.length > 1 ? p.slice(1).join(' › ') : t).replace(/-/g, ' '); };
// a challenge or event tag links to its page, under its own name (Discember, not 2026 › 12 › theme › discember)
const tagChip = (t) => { const n = A.events.findIndex((e) => e.tag === t || e.also === t); return n >= 0 ? `<a href="#event-${n}">${esc(A.events[n].n)}</a>` : /^(event|challenge):/.test(t) ? '' : `<a href="#tag-${encodeURIComponent(t)}">${esc(tagLabel(t))}</a>`; };
function sanitize(html) {
	const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html'), out = [];
	const walk = (n) => {
		for (const c of n.childNodes) {
			if (c.nodeType === 3) out.push(esc(c.textContent).replace(/\r?\n/g, '<br>'));
			else if (c.nodeType === 1) {
				const tag = c.tagName.toLowerCase(), ok = ['i', 'em', 'b', 'strong', 'blockquote', 'br', 'p'].includes(tag);
				if (tag === 'a' && /^https:\/\/(boxd\.it|letterboxd\.com)\//.test(c.getAttribute('href') || '')) { out.push(`<a href="${esc(c.getAttribute('href'))}" rel="noopener">`); walk(c); out.push('</a>'); }
				else if (ok) { out.push(`<${tag}>`); if (tag !== 'br') { walk(c); out.push(`</${tag}>`); } }
				else walk(c);
			}
		}
	};
	walk(doc.body.firstChild);
	return out.join('');
}
const listsOf = (() => { let m; return (i) => { if (!m) { m = new Map(); A.lists.forEach((l, li) => l.f.forEach((fi) => { if (!m.has(fi)) m.set(fi, []); m.get(fi).push(li); })); } return m.get(i) ?? []; }; })();
const shelfOf = (li) => { for (const [si, s] of A.shelves.entries()) { const gs = groupsOf(s); for (const [gi, g] of gs.entries()) if (g.l.includes(li)) return [si, s, gs.length > 1 ? gi : -1, g]; } return [-1, null, -1, null]; };

// ---------------------------------------------------------------- pages
// Home, top to bottom: the four favourites, the year in numbers, every rating I have given, the latest watches,
// and one I love to watch next. When and where the films come from is in the year's review. Every bar opens the films it counts.
const seenAll = () => A.F.map((f, i) => i).filter((i) => A.F[i].seen);
const rt = (f) => f.fx?.[0] || f.rt || 0, dirOf = (f) => f.dir || f.fx?.[1] || '', from = (f) => f.fx?.[2] || f.c?.split(' / ')[0] || '';
const tally = (l, k) => { const m = new Map(); for (const i of l) { const v = k(A.F[i]); if (v) m.set(v, (m.get(v) ?? 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
const films = (n) => `${n} film${n === 1 ? '' : 's'}`;
// upright bars: [label under it, count, link, spoken name]; the tallest wears its number, the rest show theirs when pointed at
const bars = (l) => { const top = Math.max(1, ...l.map((x) => x[1])), at = l.findIndex((x) => x[1] === top);
	return `<div class="cols">${l.map(([k, n, h, say], i) => `<a href="${h}" aria-label="${esc(say)}: ${films(n)}"${i === at ? ' class="top"' : ''}><span class="col"><b>${n}</b><i${n ? '' : ' class="none"'} style="--n:${n / top}"></i></span><small>${k || '&nbsp;'}</small></a>`).join('')}</div>`; };
const lines = (l) => `<div class="lines">${l.map(([k, n, h]) => `<a href="${h}"><span>${esc(k)}</span><i><u style="width:${n / l[0][1] * 100}%"></u></i><b>${n}</b></a>`).join('')}</div>`;
const stat = (n, t) => `<div><dd>${n}</dd><dt>${t}</dt></div>`;
const lastDay = () => A.diary.reduce((a, d) => d.d > a ? d.d : a, '');
function year(yr) {
	const Y = A.diary.filter((d) => d.d.startsWith(yr)), ids = Y.map((d) => d.f), r = Y.filter((d) => d.r).map((d) => d.r);
	const hours = Math.floor(ids.reduce((a, i) => a + rt(film(i)), 0) / 60), part = ids.some((i) => !rt(film(i)));
	const months = MONTHS.map((m, k) => { const q = `${yr}-${String(k + 1).padStart(2, '0')}`; return [m[0], Y.filter((d) => d.d.startsWith(q)).length, `#diary-${q}`, m]; });
	return { Y, ids, months, stats: stat(Y.length, 'watched') + stat(`${hours}${part ? '+' : ''}`, 'hours') + stat(r.length ? (r.reduce((a, b) => a + b, 0) / r.length).toFixed(1) : '–', 'average rating') + stat(Y.filter((d) => d.re).length, 'rewatches') };
}
// the best of a run of diary entries: by my stars as they stand, then a like, then the earlier watch; each film once
const best = (l) => { const got = new Set(); const now = (d) => film(d.f).r ?? d.r ?? 0; return l.filter(now).sort((a, b) => now(b) - now(a) || (film(b.f).liked ? 1 : 0) - (film(a.f).liked ? 1 : 0) || a.d.localeCompare(b.d)).filter((d) => !got.has(d.f) && got.add(d.f)); };
const fan = (l) => `<span class="fan">${l.map((i) => img(film(i))).filter(Boolean).slice(0, 5).join('')}</span>`;
const over = (yr) => new Date().getFullYear() > Number(yr) || new Date() >= new Date(Number(yr), 11, 31);
const reviewCard = (yr) => `<a class="feat" href="#year-${yr}">${fan(best(year(yr).Y).map((d) => d.f))}<b>${yr} in review</b><small>${over(yr) ? 'My year in films' : 'The year so far'}: the best, the longest, when and where ›</small></a>`;
// a challenge counts only the films I tagged for it. The tags come with each full export, not the daily refresh, so the
// card says how far they run while the month is still going
function challenge() {
	const e = A.events[0], was = A.events[1]; if (!e) return '';
	const now = lastDay().startsWith(e.on), n = e.f.length;
	return `<a class="feat" href="#event-0">${fan([...e.f].reverse())}<b>${esc(e.n)}</b><small>${now ? `This month’s challenge: ${films(n)} by ${day(A.built)}` : `Latest challenge, ${esc(e.when)}: ${films(n)}`}${now && was ? `. ${esc(was.n)} reached ${was.f.length}` : ''} ›</small></a>`;
}
// when films were made and where, for one year's watching or for everything (yr '')
const inYear = (yr) => yr ? [...new Set(A.diary.filter((d) => d.d.startsWith(yr)).map((d) => d.f))] : seenAll();
const decade = (f) => f.y && Math.floor(f.y / 10) * 10;
function origins(yr) {
	const l = inYear(yr), q = yr ? yr + '-' : '', dec = tally(l, decade), first = Math.min(...dec.map((d) => d[0])), last = Math.max(...dec.map((d) => d[0])), decs = [];
	for (let d = first; d <= last; d += 10) decs.push([(d - first) % 20 ? '' : d, dec.find((x) => x[0] === d)?.[1] ?? 0, `#decade-${q}${d}`, `${d}s`]);
	return `<div class="dash"><section><h2>When they were made</h2>${bars(decs)}</section><section><h2>Where they’re from</h2>${lines(tally(l, from).slice(0, 7).map(([c, n]) => [c, n, `#country-${q}${encodeURIComponent(c)}`]))}</section></div>`;
}
const span = (yr, on) => `<div class="seg" role="group" aria-label="Which films to count">${[[yr, yr], ['', 'All films']].map(([v, t]) => `<button type="button" data-span="${v}" data-yr="${yr}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
main.addEventListener('click', (e) => { const b = e.target.closest('[data-span]'); if (!b) return; const v = b.dataset.span; $('#origins').innerHTML = span(b.dataset.yr, v) + origins(v); $('#origins [aria-pressed=true]').focus({ preventScroll: true }); });
// ---------------------------------------------------------------- a year in review: #year-2026
function review(yr) {
	const { Y, ids, stats, months } = year(yr); if (!Y.length) return '<p>No films in the diary for that year.</p>';
	const fresh = Y.filter((d) => !d.re), all = best(Y), five = all.filter((d) => film(d.f).r === 5), top = five.length >= 5 ? five : all.slice(0, 10), uniq = [...new Set(ids)], timed = uniq.filter((i) => rt(film(i))), aged = uniq.filter((i) => film(i).y);
	const end = (l, k) => l.reduce((a, b) => k(film(b)) > k(film(a)) ? b : a, l[0]), time = (m) => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
	const days = new Map(); for (const d of Y) days.set(d.d, (days.get(d.d) ?? 0) + 1); const [bd, bn] = [...days].sort((a, b) => b[1] - a[1])[0];
	const fact = (t, i, v) => i == null ? '' : `<a href="${fLink(i)}">${img(film(i), 's', 'pp')}<span><small>${t}</small><b>${esc(film(i).t)}</b><small>${v}</small></span></a>`;
	const dirs = tally(ids, dirOf).slice(0, 7), years = [...new Set(A.diary.map((d) => d.d.slice(0, 4)))].sort().reverse(), mon = months.map((m, k) => [m[3], best(fresh.filter((d) => Number(d.d.slice(5, 7)) === k + 1))[0]]).filter((x) => x[1]);
	const line = [...Y].map((d, k) => [d, k]).sort((a, b) => a[0].d.localeCompare(b[0].d) || b[1] - a[1]).map((x) => x[0]);
	return `<p class="crumbs"><a href="#home">Home</a><span>›</span></p><h2>${yr} in review</h2>${over(yr) ? '' : '<p class="sub">So far. It fills in until the year ends.</p>'}<dl class="stats wide">${stats}</dl>${bars(months)}
	<h2>${five.length >= 5 ? 'Basically perfect' : 'The best of the year'}</h2>${five.length >= 5 ? `<p class="sub">The ${films(five.length)} I watched in ${yr} that I’d give all five stars, old favourites included.</p>` : ''}<div class="grid ten">${top.map((d) => card(d.f)).join('')}</div>
	<h2>A film for each month</h2><div class="grid ten">${mon.map(([m, d]) => `<div class="mon"><small>${m}</small>${card(d.f)}</div>`).join('')}</div>
	<h2>Ends of the scale</h2><div class="facts">${fact('Longest', timed.length ? end(timed, rt) : null, timed.length ? time(rt(film(end(timed, rt)))) : '')}${fact('Shortest', timed.length ? end(timed, (f) => -rt(f)) : null, timed.length ? time(rt(film(end(timed, (f) => -rt(f))))) : '')}${fact('Oldest', end(aged, (f) => -f.y), film(end(aged, (f) => -f.y)).y)}${fact('First of the year', line[0].f, day(line[0].d))}${fact(over(yr) ? 'Last of the year' : 'Latest', line[line.length - 1].f, day(line[line.length - 1].d))}<a href="#diary-${bd.slice(0, 7)}"><span><small>Busiest day</small><b>${day(bd)}</b><small>${films(bn)}</small></span></a></div>
	<h2>Most watched directors</h2>${lines(dirs.map(([d, n]) => [d, n, dLink(d)]))}
	<div id="origins">${span(yr, yr)}${origins(yr)}</div>
	<p class="step">${years.map((y) => y === yr ? `<b>${y}</b>` : `<a href="#year-${y}">${y}</a>`).join('')}</p>`;
}
// ---------------------------------------------------------------- directors, and what I have written about them or a series
// films/notes.txt holds the writing: "== Name", then text; a series also says which films ("Films: A; B" or "List: its-id").
// A name with no text under it is not shown.
let NOTES = [];
const plain = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); // for matching names however they are typed
const dLink = (n) => `#director-${encodeURIComponent(n)}`;
const namesOf = (f) => dirOf(f).split(/, | \/ | & /).filter(Boolean);
const byDirector = (n) => seenAll().filter((i) => namesOf(film(i)).some((x) => plain(x) === plain(n)));
function readNotes(t) {
	return t.replace(/\r/g, '').split(/^== */m).slice(1).map((b) => { const [n, ...rest] = b.split('\n'); let fs = null;
		const body = rest.filter((l) => { const m = /^(films|list): *(.+)$/i.exec(l); if (!m) return true;
			if (m[1].toLowerCase() === 'list') fs = A.lists.find((l) => l.id === m[2].trim() || plain(l.n) === plain(m[2]))?.f ?? [];
			else fs = m[2].split(';').map((t) => A.F.findIndex((f) => plain(f.t) === plain(t))).filter((i) => i >= 0); return false; }).join('\n').trim();
		return { n: n.trim(), body, fs }; }).filter((x) => x.n && x.body);
}
const noteHtml = (t) => esc(t).replace(/\[\[(.+?)\]\]/g, (_, n) => { const i = A.F.findIndex((f) => plain(esc(f.t)) === plain(n)); return i < 0 ? n : `<a href="${fLink(i)}">${n}</a>`; }).replace(/\*([^*\n]+)\*/g, '<i>$1</i>').split(/\n\s*\n/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
const noteFilms = (x) => x.fs ?? byDirector(x.n), noteLink = (x) => x.fs ? `#series-${encodeURIComponent(x.n)}` : dLink(x.n);
const noteCards = (n) => NOTES.length ? `<h2>In my words</h2><div class="dash cards">${NOTES.slice(0, n).map((x) => { const p = x.body.replace(/\[\[|\]\]|\*/g, ''); return `<a class="feat" href="${noteLink(x)}">${fan(noteFilms(x))}<b>${esc(x.n)}</b><small class="say">${esc(p.length > 190 ? p.slice(0, 190).replace(/\s+\S*$/, '') + '…' : p)}</small></a>`; }).join('')}</div>` : '';
function person(n, series) {
	const x = NOTES.find((x) => plain(x.n) === plain(n) && !!x.fs === series), l = series ? x?.fs ?? [] : byDirector(n), name = x?.n ?? l.flatMap((i) => namesOf(film(i))).find((d) => plain(d) === plain(n)) ?? n;
	const r = l.map((i) => film(i).r).filter(Boolean), s = l.filter((i) => film(i).seen).length;
	return `<p class="crumbs"><a href="#directors">Directors</a><span>›</span></p><h2>${esc(name)}</h2><p class="sub">${films(s)} seen${r.length ? `, ${(r.reduce((a, b) => a + b, 0) / r.length).toFixed(1)} average` : ''}</p>${x ? `<div class="note">${noteHtml(x.body)}</div>` : ''}
	<div class="grid ten">${(series ? l : l.sort((a, b) => (film(b).r ?? 0) - (film(a).r ?? 0) || film(a).y - film(b).y)).map((i) => card(i)).join('')}</div>`;
}
function directors() {
	const m = new Map(); for (const i of seenAll()) for (const d of namesOf(film(i))) { if (!m.has(d)) m.set(d, []); m.get(d).push(i); }
	const avg = (l) => { const r = l.map((i) => film(i).r).filter(Boolean); return r.length ? (r.reduce((a, b) => a + b, 0) / r.length).toFixed(1) : ''; };
	return `${noteCards(99)}<h2>Directors</h2><p class="sub">Everyone I’ve seen three or more films by, with my average.</p><ul class="rows">${[...m].filter((x) => x[1].length > 2).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([d, l]) => `<li><a href="${dLink(d)}"><span class="t">${esc(d)}<i>${films(l.length)}</i></span><span class="gold">${avg(l) && avg(l) + '★'}</span></a></li>`).join('')}</ul>`;
}
// what to know before watching: how long, what it is, the mood, and things to bear in mind, from films/watch.txt; a film
// without a line there falls back on its length and my own tags
let WATCH = new Map();
const readWatch = (t) => new Map(t.replace(/\r/g, '').split('\n').map((l) => /^([^#].*\|\d{4}): *([^;]+?) *; *([^;]+?) *(?:; *(.+?) *)?$/.exec(l)).filter(Boolean).map((m) => [m[1], m.slice(2)]));
const TELLS = /^(tone:(surreal|dark|light|easy|dreamy|artsy|cheesy)|feat:(erotic|silent|animation|puppets)|genre:(horror|comedy|romance))$/;
function watch(f) {
	const w = WATCH.get(`${f.t}|${f.y ?? ''}`), n = rt(f), long = !n ? '' : `${n < 60 ? 'Very short' : n < 95 ? 'Short' : n <= 130 ? 'Medium length' : n < 165 ? 'Long' : 'Very long'}, ${n >= 60 ? `${Math.floor(n / 60)} h ${n % 60 ? n % 60 + ' min' : ''}`.trim() : `${n} min`}`;
	const mind = (w?.[2] ?? '').split(/, */).filter(Boolean), ok = mind.some((x) => /^family friendly$/i.test(x)), rest = mind.filter((x) => !/^family friendly$/i.test(x)).join(', ');
	const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '', cap = (t) => t && t[0].toUpperCase() + t.slice(1);
	const mine = w ? '' : cap((f.tg ?? []).filter((t) => TELLS.test(t)).map((t) => t.split(':')[1]).join(', '));
	return !w && !(n && f.r >= 4.5) ? '' : `<dl class="watch">${row('Length', long)}${w ? row('What it is', w[0]) + row('Mood', w[1]) : row('My tags', mine)}${ok ? row('Family', 'Family friendly') : ''}${row('Bear in mind', cap(rest))}</dl>`;
}
let loved = -1;
function one() {
	const l = seenAll().filter((i) => A.F[i].r >= 4.5 && i !== loved); if (!l.length) return '';
	loved = l[Math.floor(Math.random() * l.length)]; const f = film(loved);
	return `<a class="onep" href="${fLink(loved)}">${img(f, 'm', 'pp')}<span><b>${esc(f.t)}</b><small>${esc([f.y, dirOf(f)].filter(Boolean).join(' · '))}</small><span class="gold">${stars(f.r)}</span></span></a>${watch(f)}`;
}
function home() {
	const all = seenAll(), rated = all.filter((i) => A.F[i].r), mean = (l) => (l.reduce((a, b) => a + b, 0) / (l.length || 1)).toFixed(1);
	const yr = lastDay().slice(0, 4), { Y, ids, stats, months } = year(yr);
	const rate = Array.from({ length: 10 }, (_, k) => (k + 1) / 2).map((v) => [v % 1 ? '' : v, rated.filter((i) => A.F[i].r === v).length, `#rated-${v}`, v === .5 ? 'Half a star' : `${v} star${v === 1 ? '' : 's'}`]);
	const dirs = tally(ids, dirOf).slice(0, 3);
	const latest = [...A.diary].map((d, k) => [d, k]).sort((a, b) => b[0].d.localeCompare(a[0].d) || a[1] - b[1]).slice(0, 8).map((x) => x[0]);
	return `<h2 class="first">Four favourites</h2><div class="grid favs">${A.fav.map((i) => card(i, true)).join('')}</div>
	<div class="dash"><section><h2>${yr} in film</h2><dl class="stats">${stats}</dl>
	${bars(months)}${dirs.length ? `<p class="cap2">Most watched: ${dirs.map(([d, n]) => `<a href="${dLink(d)}">${esc(d)}</a> (${n})`).join(', ')}. <a href="#directors">All directors ›</a></p>` : ''}</section>
	<section><h2>Every rating</h2><dl class="stats">${stat(rated.length, 'rated')}${stat(mean(rated.map((i) => A.F[i].r)), 'average')}${stat(rate[9][1], 'with five stars')}</dl>${bars(rate)}<p class="cap2">Half a star to five. Tap a bar for its films.</p></section></div>
	<div class="dash cards">${reviewCard(yr)}${challenge()}</div>
	<h2>Recently</h2><div class="reel">${latest.map((d) => { const f = film(d.f), p = img(f, 'm'); return `<a href="${fLink(d.f)}">${p ? `<span class="poster">${p}</span>` : `<span class="card"><b>${esc(f.t)}</b></span>`}<b>${esc(f.t)}</b><small>${day(d.d)} <span class="gold">${stars(d.r)}</span></small></a>`; }).join('')}</div>
	<p class="seeall"><a href="#diary">The whole diary ›</a></p>
	${noteCards(3)}<h2>One I love</h2><div class="one"><div id="one">${one()}</div><p><button class="btn small" id="again" type="button">Another</button> <a class="btn small" href="#ask">Ask me for a film</a></p></div>`;
}
main.addEventListener('click', (e) => { if (e.target.closest('#again')) $('#one').innerHTML = one(); });
// the films behind one bar
function group(t, l, sub = '', yr) { return `<p class="crumbs">${yr ? `<a href="#year-${yr}">${yr} in review</a>` : '<a href="#home">Home</a>'}<span>›</span></p><h2>${esc(t)}</h2><p class="sub">${films(l.length)}${sub}</p><ul class="rows">${l.sort((a, b) => (A.F[b].r ?? 0) - (A.F[a].r ?? 0) || A.F[a].t.localeCompare(A.F[b].t)).map((i) => row(i)).join('')}</ul>`; }

// ---------------------------------------------------------------- the lists
// On a laptop: a fold-out tree of the shelves and their groups beside the open group's lists. On a phone: one page of
// folding sections, a shelf opening to its groups and a group to its lists. #lists opens where you last were, #shelf-N a
// shelf, #shelf-N-K one group; folds you open or close by hand stay that way, and coming back lands on the list you left.
const groupsOf = (s) => [...(s.k ?? []), ...(s.l?.length ? [{ t: s.k?.length ? 'Other' : s.t, l: s.l }] : [])];
const shelfCount = (s) => groupsOf(s).reduce((a, g) => a + g.l.length, 0);
const MEM = (() => { try { return JSON.parse(localStorage.getItem('bm-film-lists')) ?? {}; } catch (e) { return {}; } })();
const save = () => { try { localStorage.setItem('bm-film-lists', JSON.stringify(MEM)); } catch (e) {} };
const remember = (s, k) => { MEM.s = s; (MEM.k ??= {})[s] = k; save(); };
// which folds are open lasts only this visit (back from a list finds them as left); a new visit starts with all closed
const OPEN = (() => { try { return new Set(JSON.parse(sessionStorage.getItem('bm-film-open')) ?? []); } catch (e) { return new Set(); } })();
const isOpen = (k) => OPEN.has(k);
const setOpen = (k, on) => { if (on) OPEN.add(k); else OPEN.delete(k); try { sessionStorage.setItem('bm-film-open', JSON.stringify([...OPEN])); } catch (e) {} };
const PHONE = matchMedia('(max-width:700px)');
let land = null; // what to bring into view once a page is drawn (a selector, then the element)
function tree(cur, sub) {
	const cnt = (n) => n !== '' ? `<i>${n}</i>` : '';
	const leaf = (h, t, n, on) => `<a href="${h}"${on ? ' aria-current="page"' : ''}>${esc(t)}${cnt(n)}</a>`;
	return `<nav class="ltree" aria-label="Shelves"><ul>${A.shelves.map((s, n) => {
		const gs = groupsOf(s);
		if (gs.length < 2) return `<li class="leaf">${leaf(`#shelf-${n}`, s.t, shelfCount(s), cur === n)}</li>`;
		return `<li><details data-k="s${n}"${cur === n || isOpen('s' + n) ? ' open' : ''}><summary>${esc(s.t)}${cnt(shelfCount(s))}</summary><ul>${gs.map((g, k) => `<li>${leaf(`#shelf-${n}-${k}`, g.t, g.l.length, cur === n && sub === k)}</li>`).join('')}</ul></details></li>`;
	}).join('')}<li class="leaf">${leaf('#events', 'Challenges', A.events.length, cur === 'events')}</li>${MINE ? `<li class="leaf">${leaf('#watchlist', 'Watchlist', MINE.count(), false)}</li>` : ''}<li class="leaf">${leaf('#directors', 'Directors', '', false)}</li><li class="leaf">${leaf('#tags', 'Tags', '', cur === 'tags')}</li></ul></nav>`;
}
const beside = (cur, sub, head, body) => `${searchBox}<div class="lwrap">${tree(cur, sub)}<div id="res">${head}${body}</div></div>`;
const ltitle = (over, t, n) => `<p class="ltitle">${over ? `<span>${esc(over)}</span>` : ''}<b>${esc(t)}</b>${n !== '' ? `<i>${n}</i>` : ''}</p>`;
function folds() {
	const sec = (k, t, n, inner) => `<details class="fold" data-k="${k}"${isOpen(k) ? ' open' : ''}><summary><b>${esc(t)}</b><i>${n}</i></summary><div class="fin">${inner}</div></details>`;
	const cards = (l) => `<div class="lists">${l.map(listCard).join('')}</div>`;
	return `${searchBox}<div id="res" class="folds">${A.shelves.map((s, n) => {
		const gs = groupsOf(s);
		return sec(`s${n}`, s.t, shelfCount(s), gs.length > 1 ? gs.map((g, k) => sec(`s${n}g${k}`, g.t, g.l.length, cards(g.l))).join('') : cards(gs[0].l));
	}).join('')}${sec('ev', 'Challenges', A.events.length, `<div class="lists">${eventCards()}</div>`)}${MINE ? `<a class="flink" href="#watchlist"><b>Watchlist</b><i>›</i></a>` : ''}<a class="flink" href="#directors"><b>Directors</b><i>›</i></a><a class="flink" href="#tags"><b>Tags</b><i>›</i></a></div>`;
}
const strip = (fs) => { const ps = fs.map((i) => img(film(i), 's')).filter(Boolean).slice(0, 5); return ps.length ? `<span class="strip">${ps.join('')}</span>` : ''; };
// director rankings: the director's photo from Wikipedia in place of the first film's still. The director is the one
// most of the list's films share (so a misspelt list name still finds them). Asked of Wikipedia by the browser, once,
// and kept in localStorage; a name it has no photo for keeps the still.
const FACES = (() => { try { return JSON.parse(localStorage.getItem('bm-film-faces2')) ?? {}; } catch (e) { return {}; } })();
const asked = new Set();
const directorOf = (l) => {
	if (!(l.tg ?? []).includes('rank:director') && !/^ranking:/i.test(l.n)) return '';
	const n = new Map(); l.f.forEach((i) => { const d = film(i)?.dir; if (d) d.split(/,\s*/).forEach((x) => n.set(x, (n.get(x) ?? 0) + 1)); });
	const [d, c] = [...n].sort((a, b) => b[1] - a[1])[0] ?? [];
	return d && c >= Math.max(2, l.f.length / 2) ? d : '';
};
const faceOf = (d) => {
	let k = FACES[d];
	if (k && typeof k === 'object' && k.no && Date.now() - k.no > 7 * 864e5) { k = undefined; }
	if (k?.no) k = 0;
	if (k === undefined && !asked.has(d)) {
		asked.add(d);
		const tries = [d, d + ' (director)', d + ' (filmmaker)'];
		(async () => {
			for (const t of tries) {
				const r = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(t.replace(/ /g, '_')) + '?redirect=true').catch(() => null);
				if (!r?.ok) continue;
				const j = await r.json().catch(() => null);
				if (!j || j.type === 'disambiguation' || !j.thumbnail?.source) continue;
				return { src: j.thumbnail.source, page: j.content_urls?.desktop?.page ?? '' };
			}
			return 0;
		})().then((v) => {
			FACES[d] = v || { no: Date.now() }; try { localStorage.setItem('bm-film-faces2', JSON.stringify(FACES)); } catch (e) {}
			if (!v) document.querySelectorAll('img[data-dir]').forEach((img) => { if (img.dataset.dir === d && img.src.startsWith('data:')) { img.parentElement.classList.remove('has'); img.remove(); } });
			if (v) document.querySelectorAll('img[data-dir]').forEach((img) => { if (img.dataset.dir === d) { img.src = v.src; img.classList.add('face'); } });
			if (v) document.querySelectorAll('[data-cred]').forEach((el) => { if (el.dataset.cred === d) { el.innerHTML = `Photo of ${esc(d)}: <a href="${esc(v.page)}" rel="noopener">Wikipedia ↗</a>`; el.hidden = false; } });
		});
	}
	return k || null;
};
// the picture of a list: the director's face where there is one, else the first film's still
const picOf = (l, size) => { const d = directorOf(l), fc = d ? faceOf(d) : null, st = l.f.length ? stillOf(film(l.f[0]), size) : ''; return { d, src: fc ? fc.src : st, face: !!fc, page: fc?.page, still: st }; };
// a photo that will not load gives way to the film still
addEventListener('error', (e) => { const img = e.target; if (img.tagName === 'IMG' && img.classList.contains('face')) { img.classList.remove('face'); if (img.dataset.still) img.src = img.dataset.still; else { img.parentElement?.classList.remove('has'); img.remove(); } } }, true);
const listCard = (li) => { const l = A.lists[li], p = picOf(l, 'm'), st = p.src || (p.d ? 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' : ''); return `<a class="list${st ? ' has' : ''}" href="#list-${encodeURIComponent(l.id)}">${st ? `<img class="still${p.face ? ' face' : ''}" src="${esc(st)}"${p.d ? ` data-dir="${esc(p.d)}" data-still="${esc(p.still)}"` : ''} alt="" loading="lazy" decoding="async">` : strip(l.f)}<b>${esc(l.n)}</b><span>${l.f.length} films · ${esc(l.f.slice(0, 3).map((i) => film(i).t).join(', '))}</span></a>`; };
const searchBox = `<input class="search" id="q" type="search" placeholder="Search lists, films and tags" title="Press / to search" autocomplete="off">`;
function lists(cur, sub) {
	if (!A.shelves[cur]) cur = 0;
	const gs = groupsOf(A.shelves[cur]);
	const given = sub >= 0 && sub < gs.length;
	if (!given) sub = Math.min(MEM.k?.[cur] ?? 0, gs.length - 1);
	remember(cur, sub);
	if (PHONE.matches) {
		setOpen(`s${cur}`, true);
		if (given && gs.length > 1) { setOpen(`s${cur}g${sub}`, true); land = `[data-k="s${cur}g${sub}"]`; } else land = `[data-k="s${cur}"]`;
		return folds();
	}
	const g = gs[sub];
	land = '#res';
	return beside(cur, sub, ltitle(gs.length > 1 ? A.shelves[cur].t : '', g.t, `${g.l.length} lists`), `<div class="lists">${g.l.map(listCard).join('')}</div>`);
}
// #lists: on a phone the folds as you left them, at the list you last opened; on a laptop the group you last had open
const listsHome = () => { if (!PHONE.matches) return lists(MEM.s ?? 0); land = '#res'; return folds(); };
function search(q) {
	const k = q.toLowerCase().trim();
	if (!k) return '';
	const ls = A.lists.map((l, i) => i).filter((i) => A.lists[i].n.toLowerCase().includes(k)).slice(0, 30);
	const fs = A.F.map((f, i) => i).filter((i) => (A.F[i].seen || MINE) && A.F[i].t.toLowerCase().includes(k)).slice(0, 30);
	const tags = [...new Set(A.F.flatMap((f) => f.tg ?? []))].filter((t) => tagLabel(t).toLowerCase().includes(k)).slice(0, 30);
	if (!ls.length && !fs.length && !tags.length) return `<p class="sub">Nothing called “${esc(q)}”.</p>`;
	return `${ls.length ? `<h3>Lists</h3><div class="lists">${ls.map(listCard).join('')}</div>` : ''}${fs.length ? `<h3>Films</h3><ul class="rows">${fs.map((i) => row(i)).join('')}</ul>` : ''}${tags.length ? `<h3>Tags</h3><div class="tags">${tags.map(tagChip).join('')}</div>` : ''}`;
}
let order = 'list';
function list(id) {
	const li = A.lists.findIndex((l) => l.id === id), l = A.lists[li];
	if (!l) return `<p class="sub">No such list.</p>`;
	MEM.last = id; save();
	const [si, s, gi, g] = shelfOf(li);
	const at = g ? g.l.indexOf(li) : -1, prev = g?.l[at - 1], next = g?.l[at + 1];
	const step = (x, t) => x != null ? `<a href="#list-${encodeURIComponent(A.lists[x].id)}" title="${esc(A.lists[x].n)}">${t}</a>` : `<span>${t}</span>`;
	const ranked = (l.tg ?? []).some((t) => t.startsWith('rank')) || /^ranking/i.test(l.n);
	let f = l.f.map((i, n) => [i, n + 1]);
	if (order === 'rating') f = [...f].sort((a, b) => (film(b[0]).r ?? 0) - (film(a[0]).r ?? 0));
	if (order === 'year') f = [...f].sort((a, b) => (film(a[0]).y ?? 0) - (film(b[0]).y ?? 0));
	const p = picOf(l, 'l'), st = p.src;
	return `<div class="lnav"><p class="crumbs"><a href="#shelf-${si}">${esc(s?.t ?? 'Lists')}</a>${gi >= 0 ? ` › <a href="#shelf-${si}-${gi}">${esc(g.t)}</a>` : ''}</p>${g && g.l.length > 1 ? `<p class="step">${step(prev, '‹ Previous')}<b>${at + 1} of ${g.l.length}</b>${step(next, 'Next ›')}</p>` : ''}</div>
	${st || p.d ? `<img class="lstill${p.face ? ' face' : ''}" src="${esc(st || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=')}"${p.d ? ` data-dir="${esc(p.d)}" data-still="${esc(p.still)}"` : ''} alt="">` : ''}${p.d ? `<p class="pcred" data-cred="${esc(p.d)}"${p.face ? '' : ' hidden'}>${p.face ? `Photo of ${esc(p.d)}: <a href="${esc(p.page)}" rel="noopener">Wikipedia ↗</a>` : ''}</p>` : ''}<h2 style="margin-top:8px">${esc(l.n)}</h2><p class="sub">${l.f.length ? `${l.f.length} films · ` : ''}<a href="${esc(l.u)}" rel="noopener">on Letterboxd ↗</a></p>
	${l.a ? `<p class="about">${esc(l.a)}</p>` : ''}
	${f.length ? '' : '<!--'}<div class="seg" role="group" aria-label="Order">${[['list', ranked ? 'Ranked' : 'List order'], ['rating', 'My rating'], ['year', 'Year']].map(([k2, t]) => `<button data-order="${k2}" aria-pressed="${order === k2}">${t}</button>`).join('')}</div>${f.length ? '' : '-->'}
	${f.length ? `<ul class="rows">${f.map(([i, n]) => row(i, ranked && order === 'list' ? n : null)).join('')}</ul>` : `<p class="sub">This list's films aren't on this page yet: they're on Letterboxd, at the link above.</p>`}`;
}
function tags() {
	const count = new Map();
	for (const f of A.F) for (const t of f.tg ?? []) if (!/^(event|challenge):/.test(t)) count.set(t, (count.get(t) ?? 0) + 1);
	const groups = new Map();
	for (const [t, n] of count) { const g = t.includes(':') ? t.split(':')[0] : 'other'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push([t, n]); }
	const at = (g) => { const n = orderG.indexOf(g); return n < 0 ? 99 : n; }, orderG = ['genre', 'tone', 'culture', 'feat', 'style', 'story', 'label', 'format', 'opinion', 'with', 'state', 'venue', 'platform', 'screen', 'recom', 'proj', 'tv', 'other'];
	const html = `<div class="tree">${[...groups].sort((a, b) => at(a[0]) - at(b[0])).map(([g, ts]) => `<details><summary>${esc(TAGNAMES[g] ?? 'Other')} <span class="sub">${ts.length}</span></summary><div class="tags">${ts.sort((a, b) => b[1] - a[1]).map(([t, n]) => `<a href="#tag-${encodeURIComponent(t)}">${esc(tagLabel(t))} <i style="font-style:normal">${n}</i></a>`).join('')}</div></details>`).join('')}</div>`;
	return PHONE.matches ? `<p class="crumbs"><a href="#lists">Lists</a></p><h2 style="margin-top:8px">Tags</h2>${html}` : beside('tags', -1, ltitle('', 'Tags', ''), html);
}
function tag(t) {
	const fs = A.F.map((f, i) => i).filter((i) => A.F[i].tg?.includes(t)).sort((a, b) => (film(b).r ?? 0) - (film(a).r ?? 0));
	const g = t.split(':')[0];
	return `<p class="crumbs"><a href="#tags">Tags</a> › ${esc(TAGNAMES[g] ?? 'Other')}</p><h2 style="margin-top:8px">${esc(tagLabel(t))}</h2><p class="sub">${fs.length} films</p><ul class="rows">${fs.map((i) => row(i)).join('')}</ul>`;
}
const eventCards = () => A.events.map((e, n) => `<a class="list" href="#event-${n}"><b>${esc(e.n)}</b><span>${esc(e.when ? e.when + ' · ' : '')}${e.f.length} films</span></a>`).join('');
function events() {
	if (PHONE.matches) { setOpen('ev', true); land = '[data-k="ev"]'; return folds(); }
	land = '#res';
	return beside('events', -1, ltitle('', 'Challenges and events', ''), `<div class="lists">${eventCards()}</div>`);
}
function event(n) {
	const e = A.events[n];
	if (!e) return '';
	const watched = A.diary.filter((d) => e.f.includes(d.f) && (!e.on || d.d.startsWith(e.on))).sort((a, b) => a.d.localeCompare(b.d));
	const seen = new Set();
	return `<p class="crumbs"><a href="#events">Challenges and events</a></p><h2 style="margin-top:8px">${esc(e.n)}</h2><p class="sub">${esc(e.when ? e.when + ' · ' : '')}${e.f.length} films</p>
	<ul class="rows">${watched.filter((d) => !seen.has(d.f) && seen.add(d.f)).map((d) => row(d.f, null, `<span class="d">${day(d.d)}</span>`)).join('')}</ul>`;
}
// a month of posters laid out as a calendar, or the whole diary as a list; the choice is remembered. A day opens to its films.
let look = 'calendar'; try { look = localStorage.getItem('bm-film-diary') || look; } catch (e) {}
function diary(q) {
	const by = new Map();
	for (const d of A.diary) { const k = d.d.slice(0, 7); if (!by.has(k)) by.set(k, []); by.get(k).push(d); }
	const keys = [...by.keys()].sort(), name = (k) => `${MONTHS[Number(k.slice(5)) - 1]} ${k.slice(0, 4)}`;
	const seg = `<div class="seg" role="group" aria-label="How to show the diary">${['calendar', 'list'].map((v) => `<button type="button" data-look="${v}" aria-pressed="${look === v}">${v === 'list' ? 'List' : 'Calendar'}</button>`).join('')}</div>`;
	if (look === 'list') { if (q) land = `#m-${q}`; return `<div class="dhead">${seg}</div>` + keys.reverse().map((k) => `<div class="month" id="m-${k}">${name(k)}</div><ul class="rows">${by.get(k).sort((a, b) => b.d.localeCompare(a.d)).map((d) => row(d.f, null, `<span class="d">${day(d.d)}</span>`)).join('')}</ul>`).join(''); }
	const k = /^\d{4}-(0[1-9]|1[0-2])$/.test(q) ? q : keys[keys.length - 1], [y, m] = k.split('-').map(Number), n = new Date(y, m, 0).getDate(), pad = (new Date(y, m - 1, 1).getDay() + 6) % 7, mine = by.get(k) ?? [];
	const prev = keys.filter((x) => x < k).pop(), next = keys.find((x) => x > k), go = (x, t, l) => x ? `<a href="#diary-${x}" aria-label="${l}, ${name(x)}">${t}</a>` : `<span aria-hidden="true">${t}</span>`;
	const cell = (d) => { const l = mine.filter((e) => Number(e.d.slice(8)) === d).sort((a, b) => (b.r ?? 0) - (a.r ?? 0)), wd = `style="grid-column:${(pad + d - 1) % 7 + 1}"`; if (!l.length) return `<div class="day" ${wd}><small>${d}</small></div>`;
		const f = film(l[0].f), p = img(f, 'm'); return `<button type="button" class="day on" ${wd} data-day="${d}" aria-expanded="false" aria-label="${d} ${MONTHS[m - 1]}: ${esc(l.map((e) => film(e.f).t).join(', '))}">${p || `<span class="noposter">${esc(f.t)}</span>`}<small>${d}</small>${l.length > 1 ? `<em>${l.length}</em>` : ''}<b><span>${esc(f.t)}</span></b></button>`; };
	return `<div class="dhead"><p class="mnav">${go(prev, '‹', 'Earlier')}<b>${name(k)}</b>${go(next, '›', 'Later')}</p><p class="sub">${films(mine.length)}</p>${seg}</div>
	<div class="cal" data-month="${k}">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span class="wd">${d}</span>`).join('')}${Array.from({ length: n }, (_, i) => cell(i + 1)).join('')}</div>`;
}
main.addEventListener('click', (e) => {
	const v = e.target.closest('[data-look]'), b = e.target.closest('[data-day]');
	if (v) { look = v.dataset.look; try { localStorage.setItem('bm-film-diary', look); } catch (e) {} route(); if (look === 'list') settle(); return; }
	if (!b) return;
	const cal = b.parentElement, was = b.getAttribute('aria-expanded') === 'true';
	cal.querySelector('.open')?.remove(); cal.querySelectorAll('[aria-expanded=true]').forEach((x) => x.setAttribute('aria-expanded', 'false')); if (was) return;
	const d = Number(b.dataset.day), col = parseInt(b.style.gridColumn), days = [...cal.querySelectorAll('.day')], last = days[Math.min(days.length, d + 7 - col) - 1];
	b.setAttribute('aria-expanded', 'true');
	last.insertAdjacentHTML('afterend', `<ul class="rows open">${A.diary.filter((x) => x.d === `${cal.dataset.month}-${String(d).padStart(2, '0')}`).map((x) => `<li><a href="${fLink(x.f)}">${thumb(film(x.f))}<span class="t">${esc(film(x.f).t)}<i>${esc(film(x.f).y ?? '')}${x.re ? ', rewatch' : ''}</i></span><span class="gold">${stars(x.r)}</span></a></li>`).join('')}</ul>`);
});
// a film's tags: what it is like first, six of them; the rest, and the shelf-keeping (owned, format, label), behind a fold
const chips = (f) => { const keep = (t) => /^(culture|genre|tone|style|story|feat|event|challenge):/.test(t) ? 0 : 1, l = [...(f.tg ?? [])].sort((a, b) => keep(a) - keep(b)).map((t) => [keep(t), tagChip(t)]).filter((x) => x[1]);
	const top = l.filter((x) => !x[0]).slice(0, 6), rest = l.filter((x) => !top.includes(x)), html = (l) => l.map((x) => x[1]).join('');
	return !l.length ? '' : `<div class="tags">${html(top)}${rest.length ? `<details class="more"><summary>${top.length ? `${rest.length} more` : 'Tags'}</summary><div class="tags">${html(rest)}</div></details>` : ''}</div>`; };
function filmPage(i) {
	const f = film(i);
	if (!f) return '';
	const ls = listsOf(i), m = [f.y, namesOf(f).map((d) => `<a href="${dLink(d)}">${esc(d)}</a>`).join(', '), rt(f) && `${rt(f)} min`, esc(f.c || from(f))].filter(Boolean);
	const big = posterOf(f, 'l');
	return `<div class="film${big ? ' has' : ''}"${big ? ` style="--bd:url('${esc(big)}')"` : ''}>${big ? `<img class="fp" src="${esc(big)}" alt="${esc(f.t)} poster">` : ''}<div class="fi"><h1>${esc(f.t)}</h1><p class="m">${m.join(' · ')}</p>${f.r ? `<div class="st">${stars(f.r)}${f.liked ? ' <span style="color:#d0503f">♥</span>' : ''}</div>` : f.seen ? '' : '<p class="m">Not seen yet</p>'}
	${watch(f)}${chips(f)}${MINE ? MINE.onFilm(i) : ''}<p><a class="lb" href="${esc(lbUrl(f))}" rel="noopener">On Letterboxd ↗</a>${f.seen ? ` · <a class="lb" href="#map-film-${i}">On the map</a>` : ''}</p></div></div>
	${(f.rv ?? []).map((r) => `<div class="review">${sanitize(r.x)}<br><small>${esc(day(r.d))} ${esc(r.d?.slice(0, 4) ?? '')}</small></div>`).join('')}
	${ls.length ? `<h3>In ${ls.length} list${ls.length > 1 ? 's' : ''}</h3><div class="lists">${ls.map(listCard).join('')}</div>` : ''}`;
}

// ---------------------------------------------------------------- Ask: a few questions, then films I love
// Every question splits the films still in the running; the one that splits them most evenly comes next. An answer
// never throws a film out, it only weighs it down, so a slip can be outweighed. "Don't mind" skips the question.
const EAST = ['Czechoslovakia', 'Czechia', 'Slovakia', 'Poland', 'Hungary', 'Soviet Union', 'Russia', 'Estonia', 'Ukraine', 'Yugoslavia', 'Serbia', 'Georgia', 'Romania', 'Bulgaria'];
const EUROPE = [...EAST, 'France', 'Germany', 'West Germany', 'Italy', 'Spain', 'Sweden', 'Denmark', 'Norway', 'Finland', 'Belgium', 'Netherlands', 'Ireland', 'Austria', 'Switzerland', 'Greece', 'Portugal'];
const has = (f, ...ts) => ts.some((t) => f.tg?.includes(t));
// a film's countries are one culture ('Japan') or several it shares ('Australia / United Kingdom', for Brazil): a culture
// question is yes only when every one of them says yes, no when none does, and unanswered (no weight) when they differ.
// My own culture tags come first.
const every = (f, ok) => { const cs = f.c ? f.c.split(' / ') : []; if (!cs.length) return undefined; const n = cs.filter(ok).length; return n === cs.length ? true : n === 0 ? false : undefined; };
const CULT = { Japan: ['culture:japanese', 'culture:japan'], East: ['culture:czech', 'culture:polish', 'culture:hungarian', 'culture:russian', 'culture:slovak', 'culture:estonian', 'culture:ukrainian', 'culture:armenian'] };
CULT.Europe = [...CULT.East, 'culture:german', 'culture:french', 'culture:swedish', 'culture:greek', 'culture:cymraeg', 'culture:portuguese', 'culture:spanish', 'culture:italian', 'culture: finnish'];
const scale = (v, hi, lo) => v == null ? undefined : v >= hi ? true : v <= lo ? false : undefined;
const QUESTIONS = [
	{ q: 'Strange and dreamlike, or down to earth?', a: ['Strange and dreamlike', 'Down to earth'], why: 'strange', not: 'grounded', t: (f) => scale(f.surreal, 0.62, 0.45) },
	{ q: 'Dark subject matter, or something lighter?', a: ['Dark', 'Lighter'], why: 'dark', not: 'light', t: (f) => scale(f.dark, 0.66, 0.45) },
	{ q: 'Slow and demanding, or easy going?', a: ['Slow and demanding', 'Easy going'], why: 'demanding', not: 'easy going', t: (f) => scale(f.hard, 0.62, 0.4) },
	{ q: 'Do you want to laugh?', a: ['Make me laugh', 'Not a comedy'], why: 'funny', t: (f) => f.g.includes('Comedy') || f.g.includes('Dark comedy') || has(f, 'genre:comedy') },
	{ q: 'Short, under 100 minutes, or longer?', a: ['Under 100 minutes', 'Longer is fine'], why: 'short', not: 'longer', t: (f) => f.rt ? f.rt < 100 : undefined },
	{ q: 'Up for a long one, over two hours?', a: ['Over two hours', 'Under two hours'], why: 'long', not: 'under two hours', t: (f) => f.rt ? f.rt >= 120 : undefined },
	{ q: 'Older, before 1970, or newer?', a: ['Before 1970', '1970 or later'], why: 'older', not: 'newer', t: (f) => f.y < 1970 },
	{ q: 'From the silent and early sound days, before 1940?', a: ['Silent and early sound', 'After 1940'], why: 'early', not: 'after 1940', t: (f) => f.y < 1940 },
	{ q: 'From this century, or before?', a: ['This century', 'Before 2000'], why: 'recent', not: 'before 2000', t: (f) => f.y >= 2000 },
	{ q: 'From Japan?', a: ['Japanese', 'Not Japanese'], why: 'Japanese', t: (f) => has(f, ...CULT.Japan) || every(f, (c) => c === 'Japan') },
	{ q: 'From Central or Eastern Europe?', a: ['Central or Eastern European', 'From elsewhere'], why: 'Eastern European', t: (f) => has(f, ...CULT.East) || every(f, (c) => EAST.includes(c)) },
	{ q: 'European?', a: ['European', 'From elsewhere'], why: 'European', t: (f) => has(f, ...CULT.Europe) || every(f, (c) => EUROPE.includes(c) || c === 'United Kingdom') },
	{ q: 'American?', a: ['American', 'Not American'], why: 'American', t: (f) => every(f, (c) => c === 'United States') },
	{ q: 'Horror?', a: ['Scare me', 'No horror'], why: 'horror', t: (f) => f.g.includes('Horror') || has(f, 'genre:horror') },
	{ q: 'Science fiction?', a: ['Science fiction', 'No sci-fi'], why: 'sci-fi', t: (f) => f.g.includes('Sci-Fi') || has(f, 'genre:sci-fi') },
	{ q: 'Animated?', a: ['Animated', 'Live action'], why: 'animated', not: 'live action', t: (f) => f.g.includes('Animation') || has(f, 'feat:animation') },
	{ q: 'Any puppets or stop motion?', a: ['Puppets and stop motion', 'None of that'], why: 'stop motion', t: (f) => f.mv.includes('Puppets & stop-motion') || has(f, 'feat:stop-motion', 'feat:puppets') },
	{ q: 'Action?', a: ['Action', 'No action'], why: 'action', t: (f) => f.g.includes('Action') },
	{ q: 'Crime?', a: ['Crime', 'No crime'], why: 'crime', t: (f) => f.g.includes('Crime') || f.mv.includes('Neo-noir') || f.mv.includes('Film noir') },
	{ q: 'Fantasy, maybe a fairy tale?', a: ['Fantasy', 'Nothing fantastical'], why: 'fantasy', t: (f) => f.g.includes('Fantasy') || f.g.includes('Fairy tale') || has(f, 'genre:fairy-tale') },
	{ q: 'A drama?', a: ['Drama', 'No drama'], why: 'drama', t: (f) => f.g.includes('Drama') },
	{ q: 'A love story?', a: ['A love story', 'No romance'], why: 'romance', t: (f) => f.g.includes('Romance') || has(f, 'genre:romance') },
	{ q: 'Something set in war or history?', a: ['War and history', 'Not historical'], why: 'history', t: (f) => f.g.includes('War') || f.g.includes('History') || has(f, 'genre:war') },
	{ q: 'Arthouse?', a: ['Arthouse', 'Not arthouse'], why: 'arthouse', t: (f) => has(f, 'style:arthouse', 'tone:artsy') || f.mv.includes('Experimental') },
	{ q: 'A spectacle, something to look at?', a: ['A spectacle', 'Not a spectacle'], why: 'a spectacle', t: (f) => has(f, 'feat:spectacle') },
	{ q: 'Dreamy?', a: ['Dreamy', 'Not dreamy'], why: 'dreamy', t: (f) => has(f, 'tone:dreamy') },
	{ q: 'Poetic?', a: ['Poetic', 'Not poetic'], why: 'poetic', t: (f) => has(f, 'tone:poetic') },
	{ q: 'Cheesy fun?', a: ['Cheesy fun', 'Not cheesy'], why: 'cheesy', t: (f) => has(f, 'tone:cheesy') },
	{ q: 'A short film?', a: ['A short', 'A feature'], why: 'a short', not: 'a feature', t: (f) => f.rt ? f.rt < 45 : has(f, 'shortfilm') },
	...['Samurai', 'Kaidan (Japanese ghost tales)', 'Japanese New Wave', 'Czechoslovak New Wave', 'Soviet', 'Eastern Bloc fairy tales', 'Body horror', 'Cyberpunk', 'Neo-noir', 'Kaiju & tokusatsu', 'Folk horror & folklore', 'Hong Kong action', 'Wuxia', 'German Expressionism', 'Experimental'].map((m) => { const n = m.replace(/ \(.*\)/, ''); return { q: `${n}?`, a: [n, `No ${n.replace(/^(.)/, (c) => c.toLowerCase())}`], why: n.toLowerCase(), t: (f) => f.mv.includes(m), narrow: true }; })
];
let S;
function askReset() {
	S = { pool: ASK.map((f) => ({ f, w: 0.4 + (f.r - 3) ** 1.6 + (f.liked ? 0.35 : 0) })), asked: [], path: [], log: [], done: false, more: 0 };
}
const total = () => S.pool.reduce((a, p) => a + p.w, 0);
function nextQuestion() {
	const T = total();
	let best = null, score = 0;
	QUESTIONS.forEach((q, qi) => {
		if (S.asked.includes(qi)) return;
		let yes = 0, no = 0;
		for (const p of S.pool) { const v = q.t(p.f); if (v === true) yes += p.w; else if (v === false) no += p.w; }
		const known = yes + no;
		if (yes < T * 0.04 || no < T * 0.04) return;
		// even splits first; narrow questions (a movement) only once the field is small enough for them to matter
		const s = (Math.min(yes, no) / known) * (known / T) * (q.narrow ? 0.7 : 1);
		if (s > score) { score = s; best = qi; }
	});
	return best;
}
function answer(qi, a) {
	const q = QUESTIONS[qi];
	S.asked.push(qi);
	S.log.push([qi, a]);
	if (a !== 'skip') {
		for (const p of S.pool) { const v = q.t(p.f); p.w *= v === undefined ? 0.5 : v === (a === 'yes') ? 1 : 0.1; }
		S.path.push(a === 'yes' ? q.why : q.not ?? 'not ' + q.why);
	}
}
const live = () => { const m = Math.max(...S.pool.map((p) => p.w)); return S.pool.filter((p) => p.w > m * 0.25).length; };
function ask() {
	if (!ASK?.length) return `<p class="sub">The picker's films are missing.</p>`;
	if (!S) askReset();
	const qi = S.done ? null : nextQuestion();
	if (S.done || qi === null || live() <= 3) return results();
	const n = live(), q = QUESTIONS[qi];
	return `<div class="ask"><p class="k">Question ${S.asked.length + 1} · ${n} of my films still fit</p><div class="meter"><i style="width:${Math.max(4, 100 - (n / ASK.length) * 100)}%"></i></div>
	<h2>${esc(q.q)}</h2><div class="answers"><button data-a="yes" data-q="${qi}">${esc(q.a[0])}</button><button data-a="no" data-q="${qi}">${esc(q.a[1])}</button><button data-a="skip" data-q="${qi}">Don't mind</button></div>
	<div class="bar2"><button class="btn pri small" data-a="show">Show me the films</button>${S.asked.length ? '<button class="btn small" data-a="back">Back a question</button><button class="btn small" data-a="again">Start again</button>' : ''}</div>
	${S.path.length ? `<p class="left">So far: ${esc(S.path.join(' · '))}</p>` : ''}</div>`;
}
const askPage = () => (MINE ? MINE.switcher('ask-loved') : '') + ask();
function results() {
	S.done = true;
	const ranked = [...S.pool].sort((a, b) => b.w - a.w), page = ranked.slice(S.more * 5, S.more * 5 + 5);
	return `<div class="ask"><p class="k">${esc(S.path.join(' · ') || 'Anything')}</p><h2>Films for you</h2>
	<div class="picks">${page.map(({ f }) => { const i = A.at.get(`${f.t}|${f.y}`); const fit = S.asked.map((qi) => QUESTIONS[qi]).filter((q) => q.t(f) === true && S.path.includes(q.why)).map((q) => q.why);
		return `<a class="pick" href="${i != null ? fLink(i) : '#ask'}">${(() => { const u = posterOf(i != null ? film(i) : f); return u ? `<img class="pp" src="${esc(u)}" alt="" loading="lazy">` : `<span class="card"><b style="font-size:18px">${esc(f.t)}</b><small class="st">${stars(f.r)}</small></span>`; })()}<span><b>${esc(f.t)}</b><p>${esc([f.y, f.dir, f.rt && f.rt + ' min', f.c].filter(Boolean).join(' · '))}</p><p class="why">${esc(fit.join(' · '))}</p></span></a>`; }).join('')}</div>
	<div class="bar2">${ranked.length > (S.more + 1) * 5 ? '<button class="btn pri small" data-a="more">Five more</button>' : ''}<button class="btn small" data-a="unshow">Keep answering</button><button class="btn small" data-a="again">Start again</button></div></div>`;
}
main.addEventListener('click', (e) => {
	const b = e.target.closest('button');
	if (!b) return;
	if (b.dataset.order) { order = b.dataset.order; route(); return; }
	const a = b.dataset.a;
	if (!a) return;
	if (a === 'yes' || a === 'no' || a === 'skip') answer(Number(b.dataset.q), a);
	else if (a === 'show') S.done = true;
	else if (a === 'more') S.more++;
	else if (a === 'unshow') { S.done = false; S.more = 0; }
	else if (a === 'again') askReset();
	else if (a === 'back') { const log = S.log.slice(0, -1); askReset(); log.forEach(([q, x]) => answer(q, x)); }
	main.innerHTML = askPage();
});
main.addEventListener('input', (e) => {
	if (e.target.id !== 'q') return;
	const q = e.target.value;
	if (q.trim()) $('#res').innerHTML = search(q);
	else { route(); $('#q')?.focus(); }
});

// ---------------------------------------------------------------- routing
// the map's script and data are fetched only when the map is first opened
let mapScript;
function openMap(arg) {
	mapScript ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'map.js?v=20261228a'; s.onload = ok; s.onerror = () => { mapScript = null; no(); }; document.head.append(s); });
	if (!window.FilmMap) main.innerHTML = '<p class="sub">Opening the map…</p>';
	mapScript.then(() => { if (/^#map(-|$)/.test(location.hash) && decodeURIComponent(location.hash.slice(5)) === arg) window.FilmMap.open(main, arg, { A, esc, stars, fLink, lbUrl }); }, () => { main.innerHTML = '<p>The map could not be loaded. Reload the page to try again.</p>'; });
}
function route() {
	const h = decodeURIComponent(location.hash.slice(1)) || 'home';
	const tab = /^(lists|shelf|list|tag|tags|event|events|director|series|watchlist)/.test(h) ? 'lists' : /^(ask|mood-|blend)/.test(h) ? 'ask' : /^diary/.test(h) ? 'diary' : /^map(-|$)/.test(h) ? 'map' : h.startsWith('film') ? '' : 'home';
	document.querySelectorAll('nav.tabs a').forEach((a) => { if (a.getAttribute('href') === '#' + tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
	let html; land = null;
	document.body.classList.toggle('mapping', tab === 'map');
	document.body.classList.toggle('inner', h !== 'home' && tab !== 'map'); // a slimmer banner away from Home
	if (tab === 'map') { openMap(h.slice(4)); return; }
	const own = MINE?.page(h);
	if (own) html = own;
	else if (h === 'home') html = home();
	else if (h === 'lists') html = listsHome();
	else if (h.startsWith('shelf-')) { const [n, k] = h.slice(6).split('-').map(Number); html = lists(n || 0, k); }
	else if (h.startsWith('list-')) html = list(h.slice(5));
	else if (h === 'tags') html = tags();
	else if (h.startsWith('tag-')) html = tag(h.slice(4));
	else if (h === 'events') html = events();
	else if (h.startsWith('event-')) html = event(Number(h.slice(6)));
	else if (h === 'ask' || h === 'ask-loved') html = askPage();
	else if (/^diary(-|$)/.test(h)) html = diary(h.slice(6));
	else if (h.startsWith('year-')) html = review(h.slice(5));
	else if (h === 'directors') html = directors();
	else if (h.startsWith('director-')) html = person(h.slice(9), false);
	else if (h.startsWith('series-')) html = person(h.slice(7), true);
	else if (h.startsWith('rated-')) { const v = Number(h.slice(6)); html = group(v === .5 ? 'Half a star' : `${v} star${v === 1 ? '' : 's'}`, seenAll().filter((i) => A.F[i].r === v)); }
	else if (/^(decade|country)-/.test(h)) { // of one year's watching (#decade-2026-1960, #country-2026-Japan) or of everything
		const [, kind, yr, v] = /^(decade|country)-(?:(\d{4})-)?(.+)$/.exec(h), dec = kind === 'decade';
		html = group((dec ? `${v}s` : v) + (yr ? `, watched in ${yr}` : ''), inYear(yr ?? '').filter((i) => dec ? decade(film(i)) === Number(v) : from(film(i)) === v), '', yr);
	}
	else if (h.startsWith('film-')) html = filmPage(Number(h.slice(5)));
	else html = home();
	main.innerHTML = html;
	if (!h.startsWith('list-')) order = 'list';
	// the place asked for, or better the list last opened inside it (settle() scrolls to it)
	if (land) { const t = main.querySelector(land), c = MEM.last ? main.querySelector(`a.list[href="#list-${encodeURIComponent(MEM.last)}"]`) : null; land = c?.offsetParent && (!t || t.contains(c)) ? c : t; }
}
// a fold opened or closed by hand stays that way next time
// (closing a long fold from its stuck heading puts that heading back in view, rather than leaving you further down the page)
main.addEventListener('click', (e) => {
	const sm = e.target.closest('details[data-k] > summary');
	if (!sm) return;
	const d = sm.parentElement, closing = d.open;
	setOpen(d.dataset.k, !closing);
	if (closing && d.classList.contains('fold')) requestAnimationFrame(() => { const top = d.getBoundingClientRect().top, off = d.parentElement.closest('.fold') ? 56 : 0; if (top < off) scrollBy(0, top - off); });
});
PHONE.addEventListener('change', () => { if (/^#(lists|shelf-|events$|tags$)/.test(location.hash)) route(); });
// the tree of shelves sticks just under the site's own tabs
const navh = () => document.documentElement.style.setProperty('--navh', ($('nav.tabs')?.offsetHeight ?? 49) + 'px');
navh(); addEventListener('resize', navh);
// "/" jumps to the search on the lists pages
addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '') && $('#q')) { e.preventDefault(); $('#q').focus(); } });
// bring what route() chose into view: a list you are coming back to, mid-screen if it is off it; a fold, at the top; the
// lists beside the tree, only if they are out of sight
function settle() {
	const el = land instanceof Element ? land : null; land = null;
	if (!el) return false;
	const y = el.getBoundingClientRect().top, off = PHONE.matches ? 8 : ($('nav.tabs')?.offsetHeight ?? 49) + 12;
	if (el.matches('a.list')) { if (y < off || y > innerHeight - 160) scrollBy(0, y - innerHeight / 3); }
	else if (el.matches('.fold,.month') || y < off || y > innerHeight * 0.6) scrollBy(0, y - off);
	return true;
}
// a new page starts at its top (under the title), wherever the last one was scrolled to
addEventListener('hashchange', () => {
	route();
	if (document.body.classList.contains('mapping')) return;
	if (settle()) return;
	const top = main.getBoundingClientRect().top; if (top < 0 || top > innerHeight * 0.6) scrollTo(0, scrollY + top - 64);
});

// the diary since the last full export (recent.json) joins the atlas: new films, new ratings, new diary entries
function latest(l) {
	const slug = new Map(A.F.map((f, i) => [f.lb, i])), have = new Set(A.diary.map((d) => `${d.d}|${d.f}`)), add = [];
	for (const x of [...l].reverse()) {
		const y = Number(x.y) || x.y; let i = slug.get(x.slug) ?? A.at.get(`${x.t}|${y}`);
		if (i == null) { i = A.F.push({ t: x.t, y, u: x.link, lb: x.slug }) - 1; slug.set(x.slug, i); A.at.set(`${x.t}|${y}`, i); }
		const f = A.F[i], news = !have.has(`${x.w}|${i}`); f.seen = 1; if (!news) continue;
		if (x.r) f.r = x.r; if (x.like) f.liked = true;
		if (x.rev) f.rv = [{ d: x.w, x: esc(x.rev) }, ...(f.rv ?? [])];
		have.add(`${x.w}|${i}`); add.unshift({ d: x.w, f: i, r: x.r ?? undefined, re: x.re || undefined });
	}
	A.diary = [...add, ...A.diary];
}
Promise.all([
	fetch('atlas.json').then((r) => r.json()),
	fetch('picks-by-mood.json').then((r) => r.json()).catch(() => null),
	fetch('recent.json').then((r) => r.json()).catch(() => null),
	fetch('posters.json').then((r) => r.json()).catch(() => ({})),
	fetch('stills.json').then((r) => r.json()).catch(() => ({})),
	fetch('poster-picks.json').then((r) => r.json()).catch(() => ({})),
	fetch('tmdb-extra.json').then((r) => r.json()).catch(() => ({})),
	fetch('facts.json').then((r) => r.json()).catch(() => ({})),
	fetch('notes.txt').then((r) => r.ok ? r.text() : '').catch(() => ''),
	fetch('watch.txt').then((r) => r.ok ? r.text() : '').catch(() => '')
]).then(([a, p, rec, ps, sts, chosen, extra, facts, notes, heads]) => {
	EXTRA = extra ?? {};
	A = a;
	let mine = {}; try { mine = JSON.parse(localStorage.getItem('bm-film-posters')) ?? {}; } catch (e) {}
	CHOSEN = { ...chosen, ...mine };
	POSTERS = ps ?? {};
	STILLS = sts ?? {};
	A.at = new Map(A.F.map((f, i) => [`${f.t}|${f.y ?? ''}`, i]));
	latest(rec?.films ?? []);
	for (const f of A.F) f.fx = facts?.[`${f.t}|${f.y ?? ''}`]; // [minutes, director, country], for the films the export has no details of
	NOTES = readNotes(notes); WATCH = readWatch(heads);
	if (p) { const c = Object.fromEntries(p.cols.map((k, i) => [k, i])); ASK = p.F.map((x) => { const i = A.at.get(`${x[c.t]}|${x[c.y]}`); return { t: x[c.t], y: x[c.y], rt: x[c.rt], r: x[c.r], liked: x[c.liked], dir: x[c.dir], c: x[c.c], g: x[c.g] ?? [], mv: x[c.mv] ?? [], surreal: x[c.surreal], dark: x[c.dark], hard: x[c.hard], tg: i != null ? A.F[i].tg : undefined }; }); }
	$('#meta').innerHTML = `<span>${seenAll().length} films</span><span class="wide">${A.counts.lists} lists</span>`;
	if (!OWN) { route(); settle(); return; }
	return new Promise((ok) => { const s = document.createElement('script'); s.src = 'mine.js?v=20270102a'; s.onload = s.onerror = ok; document.head.append(s); })
		.then(() => window.FilmMine?.join({ A, esc, row, img, film, fLink, lbUrl, route })).then((ok) => {
			if (ok) { MINE = window.FilmMine; $('#meta').innerHTML = `<span>${seenAll().length} films</span><span class="wide">${A.lists.length} lists</span><a class="wide" href="#watchlist">${MINE.count()} to watch</a>`; }
			route(); settle();
			if (!ok) main.insertAdjacentHTML('beforebegin', `<p class="ownsay">${esc(window.FilmMine?.said() || 'Your own films could not be loaded, so this is the public page. Reload to try again.')}</p>`);
		});
}).catch(() => { $('#meta').textContent = 'The films could not be loaded.'; });
}
