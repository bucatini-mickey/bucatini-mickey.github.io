/* LetterBlogd, my own copy: the same page opened from the Library (?from=library), with what the Library keeps on this
   device added to it. Nothing private is in this file or anywhere on the site: the lists, tags, watchlist and moods come
   out of the Library's own database in this browser (same address, so this page may read it), and a visitor who adds
   ?from=library has no such database and gets the public page.
   Adds: the lists I keep to myself, every tag, #watchlist, and in Ask the recommender: #ask (my moods), #mood-ID (unseen
   films for one, from the film atlas), #blend (a mood of my own). Blends and what was drawn lately are written back to the
   Library's `reelmine`, marked to be sent, so its next sync carries them to my other devices.
   atlas.js loads this and calls it; x is what it lends (A, esc, row, img, film, fLink, lbUrl, main, route). */
window.FilmMine = (() => {
let x, reel, mine = {}, moods = [], picks = {}, want = new Map(), say = '', drawn = null, drawnFor = '', len = 'any', which = 'all', sort = 'new', find = '', draft = { name: '', mix: new Set() };
const key = (f) => `${f.t}|${f.y ?? ''}`, flat = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// ---------------------------------------------------------------- the Library's database (src/store/device.ts, store.ts)
const open = () => new Promise((ok) => {
	let q; try { q = indexedDB.open('biblioteca'); } catch (e) { return ok(null); }
	q.onupgradeneeded = () => q.transaction.abort(); // no Library here: leave nothing behind
	q.onsuccess = () => ok(q.result.objectStoreNames.contains('kv') ? q.result : (q.result.close(), null));
	q.onerror = (e) => { e.preventDefault(); ok(null); };
});
const live = (c, k) => c[k] && !c[k].gone ? c[k].value : undefined;
const encode = (c) => `{\n${Object.keys(c).sort().map((id) => `${JSON.stringify(id)}:${JSON.stringify(c[id])}`).join(',\n')}\n}\n`;
async function read() {
	const db = await open(); if (!db) return false;
	const get = (k) => new Promise((ok, no) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result ? JSON.parse(r.result) : {}); r.onerror = () => no(r.error); });
	try { reel = await get('col:reel'); mine = await get('col:reelmine'); } finally { db.close(); }
	return !!live(reel, 'films');
}
// one record of reelmine, in one transaction with the list of what is still to be sent; undefined takes it away
async function keep(id, value) {
	const db = await open(); if (!db) return;
	await new Promise((ok, no) => {
		const t = db.transaction('kv', 'readwrite'), s = t.objectStore('kv'), a = s.get('col:reelmine'), b = s.get('dirty');
		b.onsuccess = () => {
			const c = a.result ? JSON.parse(a.result) : {}, d = new Set(b.result ? JSON.parse(b.result) : []), at = Math.max(Date.now(), (c[id]?.at ?? 0) + 1);
			c[id] = value === undefined ? { at, gone: true } : { at, value }; d.add('reelmine');
			s.put(encode(c), 'col:reelmine'); s.put(JSON.stringify([...d]), 'dirty'); mine = c;
		};
		t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error);
	}).finally(() => db.close());
}

// ---------------------------------------------------------------- joining the public atlas
async function join(lent) {
	x = lent; const { A } = x;
	if (!await read().catch(() => false)) { say = 'This is the public page: your Library has no films on this device yet. Open the Library, unlock it and let it sync, then come back.'; return false; }
	const slug = new Map(A.F.map((f, i) => [f.lb, i]).filter((e) => e[0]));
	// by Letterboxd name, then its short link (a film Letterboxd has since retitled keeps its link), then title and year
	const link = new Map(A.F.map((f, i) => [f.u, i]).filter((e) => e[0]));
	const put = (f) => { let i = (f.lb ? slug.get(f.lb) : undefined) ?? (f.u ? link.get(f.u) : undefined) ?? A.at.get(key(f)); if (i == null) { i = A.F.push({ t: f.t, y: f.y }) - 1; A.at.set(key(f), i); if (f.lb) slug.set(f.lb, i); if (f.u) link.set(f.u, i); }
		const g = A.F[i]; if (f.u && !g.u) g.u = f.u; if (f.lb && !g.lb) g.lb = f.lb; if (f.rt && !g.rt) g.rt = f.rt; if (f.dir && !g.dir) g.dir = f.dir; if (f.c && !g.c) g.c = f.c; return i; };
	const then = new Set(); // seen when the export was made: on the watchlist too, it is there to see again
	for (const f of live(reel, 'films')) { const i = put(f), g = A.F[i]; then.add(i); if (!g.seen) { g.seen = 1; if (f.r) g.r = f.r; } }
	for (const d of live(reel, 'diary') ?? []) if (d.tg?.length) { const g = A.F[put(d)]; g.tg = [...new Set([...(g.tg ?? []), ...d.tg])].sort(); }
	// the lists the site leaves out, on a shelf of their own at the end (so the other shelves keep their numbers)
	const have = new Set(A.lists.map((l) => l.id)), own = [];
	for (const l of live(reel, 'lists') ?? []) if (!have.has(l.id)) { own.push(A.lists.length); A.lists.push({ id: l.id, n: l.name.trim(), a: l.about, on: l.on, u: l.url, tg: l.tg, f: l.films.map(put) }); }
	if (own.length) A.shelves.push({ t: 'Only mine', l: own });
	for (const f of live(reel, 'watchlist') ?? []) { const i = put(f); if (!A.F[i].seen || then.has(i)) want.set(i, { on: f.on ?? '' }); }
	moods = live(reel, 'moods') ?? [];
	for (const [id, l] of Object.entries(live(reel, 'picks') ?? {})) picks[id] = l.map((f) => { const i = put(f); if (f.hi && want.has(i)) want.get(i).hi = 1; return { i, s: f.s, own: f.own, hi: f.hi }; }).filter((p) => !A.F[p.i].seen);
	for (const l of A.lists) if (l.tg?.includes('watchlist:priority:high')) for (const i of l.f) if (want.has(i)) want.get(i).hi = 1;
	return true;
}

// ---------------------------------------------------------------- the recommender
const blends = () => Object.keys(mine).map((k) => live(mine, k)).filter((m) => m?.mix).map((m) => ({ ...m, group: 'My own', blurb: `A blend of ${m.mix.map((q) => moods.find((y) => y.id === q)?.name ?? q).join(', ')}.` }));
const moodOf = (id) => [...blends(), ...moods].find((m) => m.id === id);
// a mood's films, best fit first: the atlas's own, or for a blend its moods' films together, those in several first
function fits(id) {
	const m = blends().find((b) => b.id === id); if (!m) return picks[id] ?? [];
	const by = new Map();
	for (const one of m.mix) for (const p of picks[one] ?? []) { const e = by.get(p.i) ?? { ...p, sum: 0, n: 0 }; e.sum += p.s; e.n++; by.set(p.i, e); }
	return [...by.values()].map((e) => ({ ...e, s: e.sum / e.n * (1 + .3 * (e.n - 1)) })).sort((a, b) => b.s - a.s);
}
const wanted = (l) => l.filter((p) => { const n = x.film(p.i).rt, w = want.has(p.i) || p.own; return (len === 'any' || n && (len === 'short' ? n < 100 : n >= 140)) && (which === 'all' || (which === 'want') === !!w); });
// one from the whole list, better fits likelier, and none of those drawn lately for this mood
function draw(id) {
	const l = wanted(fits(id)); if (!l.length) return null;
	const k = (p) => key(x.film(p.i)), late = live(mine, `drawn:${id}`)?.keys ?? [], n = Math.min(late.length, Math.floor(l.length * .7)), avoid = new Set(n ? late.slice(-n) : []);
	let pool = l.filter((p) => !avoid.has(k(p)) && p.i !== drawn?.i); if (!pool.length) pool = l;
	const w = pool.map((p) => .2 + (p.s / 100) ** 2); let t = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
	while (i < pool.length - 1 && (t -= w[i]) > 0) i++;
	keep(`drawn:${id}`, { keys: [...late, k(pool[i])].slice(-60) }).catch(() => {});
	return pool[i];
}
const standing = (p) => p.own ? 'on the shelf' : want.get(p.i)?.hi ? 'high on the watchlist' : want.has(p.i) ? 'on the watchlist' : '';
const mark = (p) => { const s = standing(p); return s ? `<span class="stand${/high|shelf/.test(s) ? ' hi' : ''}">${s}</span>` : ''; };
const about = (f) => [f.y, f.rt && `${f.rt} min`, f.dir, f.c].filter(Boolean).map(x_).join(' · ');
function x_(t) { return x.esc(t); }
const seg = (k, on, l, say) => `<div class="seg" role="group" aria-label="${say}">${l.map(([v, t]) => `<button type="button" data-mine="${k}" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
const switcher = (on) => `<div class="askhead">${[['ask', 'New to me'], ['ask-loved', 'Films I love']].map(([h, t]) => `<a href="#${h}"${h === on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;
function moodList() {
	const all = [...blends(), ...moods], groups = [...new Set(all.map((m) => m.group))];
	return `${switcher('ask')}<h2>What are you in the mood for?</h2><p class="sub">Films you haven’t seen, chosen by your own ratings, lists and tags.</p>
	<div class="bar2"><a class="btn small" href="#blend">Blend a mood</a><a class="btn small" href="#watchlist">The watchlist</a></div>
	${groups.map((g) => `<h3>${x_(g)}</h3><div class="lists moods">${all.filter((m) => m.group === g).map((m) => `<a class="list" href="#mood-${encodeURIComponent(m.id)}"><b>${x_(m.name)}</b><span>${x_(m.blurb ?? '')}</span></a>`).join('')}</div>`).join('')}`;
}
function moodPage(id) {
	const m = moodOf(id); if (!m) return `${switcher('ask')}<p class="sub">No such mood.</p>`;
	if (drawnFor !== id) { drawn = null; drawnFor = id; }
	const all = fits(id), l = wanted(all);
	const one = drawn && (() => { const f = x.film(drawn.i), p = x.img(f, 'm', 'pp'); return `<div class="drawn"><a class="pick" href="${x.fLink(drawn.i)}">${p || `<span class="card"><b>${x_(f.t)}</b><small>${x_(f.y ?? '')}</small></span>`}<span><b>${x_(f.t)}</b><p>${about(f)}</p>${mark(drawn)}</span></a><p><a class="lb" href="${x_(x.lbUrl(f))}" rel="noopener">On Letterboxd ↗</a></p></div>`; })();
	return `<p class="crumbs"><a href="#ask">Moods</a><span>›</span> ${x_(m.group)}</p><h2 style="margin-top:8px">${x_(m.name)}</h2><p class="sub">${x_(m.blurb ?? '')}</p>
	<div class="bar2"><button class="btn pri small" type="button" data-mine="draw" data-v="${x_(id)}"${l.length ? '' : ' disabled'}>${drawn ? 'Another' : 'Pick one for me'}</button>${m.mix ? `<button class="btn small" type="button" data-mine="forget" data-v="${x_(id)}">Forget this blend</button>` : ''}</div>
	${one || ''}
	<div class="sieve">${seg('len', len, [['any', 'Any length'], ['short', 'Under 1 h 40'], ['long', 'Over 2 h 20']], 'How long')}${seg('which', which, [['all', 'All'], ['want', 'To watch'], ['new', 'New finds']], 'Which films')}</div>
	<p class="sub">${l.length} of ${all.length} films, the best fit first</p>
	<ul class="rows">${l.map((p) => x.row(p.i, null, mark(p))).join('')}</ul>`;
}
function blendPage() {
	const groups = [...new Set(moods.map((m) => m.group))];
	return `<p class="crumbs"><a href="#ask">Moods</a><span>›</span></p><h2 style="margin-top:8px">Blend a mood</h2><p class="sub">Tick two or more. Films that fit several of them come first.</p>
	<input class="search" id="bname" type="text" maxlength="40" placeholder="Name it" aria-label="Name the blend" autocomplete="off" value="${x_(draft.name)}">
	${groups.map((g) => `<h3>${x_(g)}</h3><div class="ticks">${moods.filter((m) => m.group === g).map((m) => `<label><input type="checkbox" value="${x_(m.id)}"${draft.mix.has(m.id) ? ' checked' : ''}><span>${x_(m.name)}</span></label>`).join('')}</div>`).join('')}
	<div class="bar2"><button class="btn pri small" type="button" data-mine="keep"${ready() ? '' : ' disabled'}>Keep it</button></div>`;
}
const ready = () => draft.name.trim() && draft.mix.size > 1;

// ---------------------------------------------------------------- the watchlist
function wrows() {
	const k = flat(find.trim()), f = x.film, l = [...want.keys()].filter((i) => !k || flat(`${f(i).t} ${f(i).dir ?? ''} ${f(i).y ?? ''}`).includes(k));
	l.sort(sort === 'title' ? (a, b) => f(a).t.localeCompare(f(b).t) : sort === 'year' ? (a, b) => (f(a).y ?? 9999) - (f(b).y ?? 9999) : sort === 'high' ? (a, b) => (want.get(b).hi ?? 0) - (want.get(a).hi ?? 0) || want.get(b).on.localeCompare(want.get(a).on) : (a, b) => want.get(b).on.localeCompare(want.get(a).on));
	return l.length ? `<p class="sub">${l.length} film${l.length === 1 ? '' : 's'}</p><ul class="rows">${l.map((i) => x.row(i, null, want.get(i).hi ? '<span class="stand hi">high</span>' : '')).join('')}</ul>` : '<p class="sub">Nothing on it by that name.</p>';
}
const watchlist = () => `<p class="crumbs"><a href="#lists">Lists</a><span>›</span></p><h2 style="margin-top:8px">Watchlist</h2><input class="search" id="wq" type="search" placeholder="Search by film, director or year" aria-label="Search the watchlist" autocomplete="off" value="${x_(find)}">
	${seg('sort', sort, [['new', 'Newest'], ['high', 'Priority'], ['title', 'Title'], ['year', 'Year']], 'Order')}<div id="wres">${wrows()}</div>`;

// what a film page adds: where it stands, and the moods it fits
function onFilm(i) {
	const w = want.get(i), own = Object.values(picks).some((l) => l.some((p) => p.i === i && p.own)), s = standing({ i, own }), ms = moods.filter((m) => picks[m.id]?.some((p) => p.i === i));
	return `${s ? `<p>${mark({ i, own })}${w?.on ? ` <span class="sub">added ${x_(w.on)}</span>` : ''}</p>` : ''}${ms.length ? `<p class="sub">Fits</p><div class="tags">${ms.map((m) => `<a href="#mood-${encodeURIComponent(m.id)}">${x_(m.name)}</a>`).join('')}</div>` : ''}`;
}
function page(h) {
	if (h === 'ask') return moodList();
	if (h === 'blend') return blendPage();
	if (h === 'watchlist') return watchlist();
	if (h.startsWith('mood-')) return moodPage(h.slice(5));
	return null;
}
document.addEventListener('click', async (e) => {
	const b = e.target.closest('[data-mine]'); if (!b) return;
	const k = b.dataset.mine, v = b.dataset.v;
	if (k === 'draw') drawn = draw(v);
	else if (k === 'len') { len = v; drawn = null; }
	else if (k === 'which') { which = v; drawn = null; }
	else if (k === 'sort') sort = v;
	else if (k === 'forget') { if (!confirm('Forget this blend?')) return; await keep(v, undefined); await keep(`drawn:${v}`, undefined); location.hash = '#ask'; return; }
	else if (k === 'keep') { if (!ready()) return; const id = `mine-${Date.now().toString(36)}`; await keep(id, { id, name: draft.name.trim(), mix: [...draft.mix] }); draft = { name: '', mix: new Set() }; location.hash = `#mood-${id}`; return; }
	x.route();
	document.querySelector(`[data-mine="${k}"][data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
});
document.addEventListener('input', (e) => {
	const t = e.target;
	if (t.id === 'wq') { find = t.value; document.getElementById('wres').innerHTML = wrows(); }
	else if (t.id === 'bname') draft.name = t.value;
	else if (t.closest?.('.ticks')) { if (t.checked) draft.mix.add(t.value); else draft.mix.delete(t.value); }
	else return;
	const b = document.querySelector('[data-mine=keep]'); if (b) b.disabled = !ready();
});
return { join, page, onFilm, switcher, count: () => want.size, said: () => say };
})();
