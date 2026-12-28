/* Film Atlas, the map: 29,000 films laid out so that like sits by like, mine the red of the sun. Loaded by atlas.js
   the first time #map is opened. Data in films/map/: films.json rows are [title, year, x, y, region, minutes, TMDB id],
   most voted first; near.json the 12 closest to each; styles.json up to five styles each, two letters a style (which,
   how strongly); d/N.json, for film i with i % 60 = N, [directors, what it shares with each of the 12].
   What I have seen and my stars come from atlas.js, so the map holds nothing personal of its own.
   Routes: #map, #map-ID a film, #map-ID-ID the films between two, #map-film-N by its atlas number, #map-region-N,
   #map-style-N. */
window.FilmMap = (() => {
const T = 0, Y = 1, PX = 2, PY = 3, R = 4, RT = 5, ID = 6;
const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
let x, esc, films, M, near, styles, land, at = [], byId, seen = [], order; // x: what atlas.js lends (atlas, esc, stars, fLink, lbUrl)
let el, cv, g, W = 0, H = 0, view = { x: 0, y: 0, k: 0 }, sel = -1, route = null, style = -1, fit = null, from = -1, arg = '', raf = 0, col = {}, loading;
const $ = (s) => el.querySelector(s);
const norm = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const get = (u) => fetch('map/' + u).then((r) => { if (!r.ok) throw Error(u); return r.json(); });
const load = () => loading ??= Promise.all(['films', 'map', 'near', 'styles'].map((f) => get(f + '.json'))).then(([f, m, n, s]) => {
	films = f; M = m; near = n; styles = s; land = m.land.map((p) => new Path2D(p)); byId = new Map(f.map((r, i) => [r[ID], i]));
	at = f.map((r) => x.A.at.get(`${r[T]}|${r[Y]}`) ?? -1);
	seen = f.map((r, i) => at[i] >= 0 && x.A.F[at[i]].seen ? x.A.F[at[i]].r || .1 : 0); // my stars; .1 is seen but not rated
	const c = m.regions.map(() => 0); f.forEach((r, i) => { if (seen[i]) c[r[R]]++; }); order = m.regions.map((_, i) => i).sort((a, b) => c[b] - c[a]);
}).catch((e) => { loading = null; throw e; });

// ---------------------------------------------------------------- drawing: washes of dusk light for the land, specks for films
const sx = (v) => (v - view.x) * view.k + W / 2, sy = (v) => (view.y - v) * view.k + H / 2, base = () => Math.min(W, H) / 2050;
const colours = () => { const s = getComputedStyle(document.documentElement), v = (n) => s.getPropertyValue(n).trim(), dark = document.documentElement.dataset.theme === 'dark';
	// a chart by night (or by day): the five kinds of film each have a hue, on the specks and in the land under them; what
	// I have seen shines white, or is inked dark by day; a lit style is gold on a greyed map
	col = dark ? { sea: '#0f1c2b', deep: '#0b1622', shelf: 'rgba(110,165,200,.075)', grid: 'rgba(150,190,215,.07)', land: '#1a2632', tint: .27, shore: 'rgba(190,215,230,.5)', ink: '#f3f1ea', soft: '#c3ccd2', halo: '#101b28', mine: '#fff6dc', lit: '#ffd257', grey: '#8d9aa5', fam: ['#8f70f0', '#1fae8f', '#d9a02a', '#e48ab8', '#5aa9ea'] }
		: { sea: '#8fb1c1', deep: '#7fa4b6', shelf: 'rgba(255,255,255,.2)', grid: 'rgba(40,80,105,.09)', land: '#f6efe0', tint: .26, shore: 'rgba(40,65,85,.6)', ink: '#17222c', soft: '#37444f', halo: '#fbf6ea', mine: '#17222c', lit: '#a14b00', grey: '#8d959b', fam: ['#5b36b8', '#0a8a78', '#a87400', '#c24f8c', '#2f7fd0'] };
	if (films) dye(); };
// the land's colour: every film lays a soft drop of its kind's hue, once, on a small canvas that is then stretched
let tint;
function dye() {
	const n = 560, R0 = 1130, c = tint ??= Object.assign(document.createElement('canvas'), { width: n, height: n }), t = c.getContext('2d'), r = 20;
	const drop = col.fam.map((h) => { const d = Object.assign(document.createElement('canvas'), { width: r * 2, height: r * 2 }), q = d.getContext('2d'), a = q.createRadialGradient(r, r, 0, r, r, r); a.addColorStop(0, h + '30'); a.addColorStop(1, h + '00'); q.fillStyle = a; q.fillRect(0, 0, r * 2, r * 2); return d; });
	t.clearRect(0, 0, n, n); for (let k = 0; k < films.length; k++) { const f = films[k * 7919 % films.length]; t.drawImage(drop[M.family[f[R]]], (f[PX] + R0) / (2 * R0) * n - r, (R0 - f[PY]) / (2 * R0) * n - r); }
}
const draw = () => { raf ||= requestAnimationFrame(paint); };
function resize() {
	if (!cv?.isConnected) return;
	const b = cv.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!b.width) return;
	W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; if (!view.k) view.k = base(); draw();
}
function paint() {
	raf = 0; if (!films || !W || !cv.isConnected) return;
	const d = cv.width / W, z = view.k / base(); g.setTransform(d, 0, 0, d, 0, 0);
	const sea = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .7); sea.addColorStop(0, col.sea); sea.addColorStop(1, col.deep); g.fillStyle = sea; g.fillRect(0, 0, W, H);
	g.strokeStyle = col.grid; g.lineWidth = 1; g.beginPath(); for (let v = -2000; v <= 2000; v += z < 4 ? 250 : 125) { g.moveTo(sx(v), 0); g.lineTo(sx(v), H); g.moveTo(0, sy(v)); g.lineTo(W, sy(v)); } g.stroke();
	g.save(); g.transform(view.k, 0, 0, -view.k, W / 2 - view.x * view.k, H / 2 + view.y * view.k); g.lineJoin = 'round'; g.strokeStyle = col.shelf;
	for (const w of [44, 28, 13]) { g.lineWidth = w / view.k * Math.min(1.6, Math.sqrt(z)); g.stroke(land[0]); }
	g.fillStyle = col.land; g.fill(land[0], 'evenodd'); g.save(); g.clip(land[0], 'evenodd'); g.scale(1, -1); g.globalAlpha = fit ? col.tint * .25 : col.tint; g.imageSmoothingQuality = 'high'; g.drawImage(tint, -1130, -1130, 2260, 2260); g.restore();
	g.strokeStyle = col.grid; g.lineWidth = 1 / view.k; for (const p of land.slice(1)) g.stroke(p);
	g.strokeStyle = col.shore; g.lineWidth = 1.2 / view.k; g.stroke(land[0]); g.restore();
	const r0 = Math.min(3.8, .55 + .4 * Math.sqrt(z)), hot = [], mine = [], specks = col.fam.map(() => []), inV = (i) => { const a = sx(films[i][PX]), b = sy(films[i][PY]); return a > -9 && b > -9 && a < W + 9 && b < H + 9; };
	const dot = (i, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(sx(films[i][PX]), sy(films[i][PY]), r, 0, 7); g.fill(); };
	for (let i = 0; i < films.length; i++) { if (!inV(i)) continue; if (fit?.[i] > .3) hot.push(i); else if (seen[i]) mine.push(i); else specks[M.family[films[i][R]]].push(i); }
	g.globalAlpha = fit ? .28 : .72;
	specks.forEach((l, k) => { g.fillStyle = fit ? col.grey : col.fam[k]; for (const i of l) g.fillRect(sx(films[i][PX]) - r0, sy(films[i][PY]) - r0, r0 * 2, r0 * 2); });
	for (const i of mine) { const r = r0 + .2 + seen[i] * .36; g.globalAlpha = fit ? .3 : .55; dot(i, r + 1.1, col.halo); g.globalAlpha = fit ? .45 : 1; dot(i, r, col.mine); }
	for (const i of hot) { const r = r0 + .8 + fit[i] * 2; g.globalAlpha = .5; dot(i, r + 1.2, col.halo); g.globalAlpha = .5 + .5 * fit[i]; dot(i, r, col.lit); if (seen[i]) { g.globalAlpha = 1; dot(i, r * .45, col.halo); } }
	g.globalAlpha = 1; g.strokeStyle = g.fillStyle = col.ink;
	if (route) { const way = () => { g.beginPath(); route.forEach((i, j) => g[j ? 'lineTo' : 'moveTo'](sx(films[i][PX]), sy(films[i][PY]))); g.stroke(); }; g.lineJoin = 'round'; g.strokeStyle = col.halo; g.lineWidth = 6; way(); g.strokeStyle = col.ink; g.lineWidth = 2.2; way(); route.forEach((i) => { dot(i, 6.5, col.halo); dot(i, 4.5, col.ink); }); }
	const boxes = [], put = (t, a, b, font, size, c, must) => { g.font = font; const w = g.measureText(t).width / 2 + 3; if (must) a = Math.max(w + 4, Math.min(W - w - 4, a)); const q = [a - w, b - size * .8, a + w, b + size * .35];
		if (q[0] < 0 || q[2] > W || q[1] < 0 || q[3] > H || !must && boxes.some((o) => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1])) return 0;
		boxes.push(q); g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = col.halo; g.strokeText(t, a, b); g.fillStyle = c; g.fillText(t, a, b); return 1; };
	const F = 'Alegreya, Georgia, serif';
	if (sel >= 0) { const f = films[sel]; g.lineWidth = 2; g.strokeStyle = col.ink; g.beginPath(); g.arc(sx(f[PX]), sy(f[PY]), r0 + 7, 0, 7); g.stroke(); put(f[T], sx(f[PX]), sy(f[PY]) - r0 - 12, `600 19px ${F}`, 19, col.ink, 1); }
	if (route) route.forEach((i) => put(films[i][T], sx(films[i][PX]), sy(films[i][PY]) - 9, `600 15px ${F}`, 15, col.ink));
	if (z < 7) { let left = Math.max(9, W / 34 * z * z); for (const r of order) { if (left <= 0) break; const a = M.regions[r], s = z < 1.6 ? 17 : 21; left -= put(a[0], sx(a[1]), sy(a[2]), `italic 600 ${s}px ${F}`, s, col.ink); } }
	if (z > 2.6) { const max = z < 5 ? 14 : z < 12 ? 26 : 44; let n = 0;
		const lab = (l) => { for (const i of l) { if (n >= max) return; n += put(films[i][T], sx(films[i][PX]), sy(films[i][PY]) - r0 - 6, `${seen[i] ? 600 : 400} 14px ${F}`, 14, seen[i] ? col.ink : col.soft); } };
		lab(fit ? hot.sort((a, b) => fit[b] - fit[a]).slice(0, 150) : mine.slice(0, 40));
		if (n < max) { const v = []; for (let i = 0; i < films.length && v.length < 220; i++) if (inV(i)) v.push(i); lab(v); } }
}

// ---------------------------------------------------------------- moving about
let later; const moved = () => { draw(); clearTimeout(later); later = setTimeout(() => { if (cv.isConnected && sel < 0 && !route && !/^(region|film)/.test(arg)) overview(); }, 220); };
const clamp = () => { view.k = Math.max(base() * .85, Math.min(base() * 70, view.k)); for (const a of ['x', 'y']) view[a] = Math.max(-1000, Math.min(1000, view[a])); };
function zoomAt(a, b, q) { const u = (a - W / 2) / view.k + view.x, v = view.y - (b - H / 2) / view.k; view.k *= q; clamp(); view.x = u - (a - W / 2) / view.k; view.y = v + (b - H / 2) / view.k; moved(); }
let flight = 0;
function fly(a, b, k) { const v = { ...view }, t0 = performance.now(), D = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 450, me = ++flight;
	const s = (t) => { if (me !== flight) return; const u = Math.min(1, Math.max(0, (t - t0) / D)), e = 1 - (1 - u) ** 3; view = { k: v.k * (k / v.k) ** e, x: v.x + (a - v.x) * e, y: v.y + (b - v.y) * e }; moved(); if (u < 1) requestAnimationFrame(s); }; s(t0); }
function hands() {
	const P = new Map(); let drag = 0;
	cv.onpointerdown = (e) => { flight++; try { cv.setPointerCapture(e.pointerId); } catch (_) {} P.set(e.pointerId, [e.offsetX, e.offsetY]); drag = P.size > 1 ? 99 : 0; $('#mhits').hidden = true; };
	cv.onpointermove = (e) => { const p = P.get(e.pointerId); if (!p) return; const n = [e.offsetX, e.offsetY];
		if (P.size === 1) { view.x -= (n[0] - p[0]) / view.k; view.y += (n[1] - p[1]) / view.k; drag += Math.hypot(n[0] - p[0], n[1] - p[1]); clamp(); P.set(e.pointerId, n); if (drag > 5) moved(); }
		else if (P.size === 2) { const m = () => { const [a, b] = [...P.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; }, a = m(); P.set(e.pointerId, n); const b = m(); view.x -= (b[0] - a[0]) / view.k; view.y += (b[1] - a[1]) / view.k; zoomAt(b[0], b[1], b[2] / Math.max(a[2], 1)); } };
	const up = (e) => { const had = P.delete(e.pointerId); if (had && e.type === 'pointerup' && !P.size && drag <= 8) tap(e.offsetX, e.offsetY); };
	cv.onpointerup = cv.onpointercancel = up;
	cv.addEventListener('wheel', (e) => { e.preventDefault(); flight++; zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * .0016)); }, { passive: false });
}
function tap(a, b) {
	const z = view.k / base();
	if (z < 7) { let r = -1, best = z < 2.6 ? 3600 : 1; M.regions.forEach((m, i) => { const u = Math.abs(sx(m[1]) - a), v = Math.abs(sy(m[2]) - 6 - b), q = u < m[0].length * 4 && v < 13 ? 0 : u * u + v * v; if (q < best) { best = q; r = i; } }); if (r >= 0) { go('region-' + r); return; } }
	let i = -1, bd = 676; films.forEach((f, j) => { const q = ((sx(f[PX]) - a) ** 2 + (sy(f[PY]) - b) ** 2) * (seen[j] || fit?.[j] > .3 ? .6 : 1); if (q < bd) { bd = q; i = j; } });
	if (i >= 0) go(films[i][ID]);
}
const go = (a) => { location.hash = a === '' ? 'map' : 'map-' + a; };

// ---------------------------------------------------------------- the panel beside (on a phone, below) the map
const li = (i, why = '') => `<li><a href="#map-${films[i][ID]}"><span class="t">${esc(films[i][T])}<i>${films[i][Y] || ''}</i>${why === null ? '' : `<small${typeof why === 'number' ? ` data-w="${why}"` : ''}>${typeof why === 'number' ? '' : esc(why)}</small>`}</span><span class="r">${seen[i] >= .5 ? x.stars(seen[i]) : seen[i] ? 'seen' : ''}</span></a></li>`;
const rows = (l) => `<ul class="rows">${l.join('')}</ul>`;
const say = (t, sub, html) => { $('#mpanel').innerHTML = `<div class="mhead"><h2>${esc(t)}</h2>${arg ? '<a href="#map">Whole map</a>' : ''}</div>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}${html}`; };
const reg = (i) => M.regions[films[i][R]][0];
const pick = (ok, n) => { const l = []; films.forEach((_, i) => { if (ok(i)) l.push(i); }); return l.sort((a, b) => fit ? fit[b] - fit[a] : seen[b] - seen[a] || a - b).slice(0, n); };
function overview() {
	const inV = (i) => { const a = sx(films[i][PX]), b = sy(films[i][PY]); return a > 0 && b > 0 && a < W && b < H; };
	if (fit) { const l = pick((i) => fit[i] > .3 && inV(i), 30); return say(M.styles[style], 'The strongest examples in view, gold on the map.', l.length ? rows(l.map((i) => li(i, reg(i)))) : '<p>None in this part of the map. Zoom out to find some.</p>'); }
	const a = pick((i) => seen[i] >= .5 && inV(i), 8), b = []; for (let i = 0; i < films.length && b.length < 12; i++) if (!seen[i] && inV(i)) b.push(i);
	say('In view', 'Move the map and these follow.', (a.length ? `<h3>My favourites here</h3>${rows(a.map((i) => li(i, reg(i))))}` : '') + (b.length ? `<h3>Well known, and I haven’t seen</h3>${rows(b.map((i) => li(i, reg(i))))}` : ''));
}
function region(r) {
	const all = films.map((_, i) => i).filter((i) => films[i][R] === r), m = all.filter((i) => seen[i]), b = all.filter((i) => !seen[i]).slice(0, 12);
	say(M.regions[r][0], `${all.length} films, ${m.length} of them seen by me.`, (m.length ? `<h3>My favourites here</h3>${rows(m.sort((p, q) => seen[q] - seen[p]).slice(0, 12).map((i) => li(i, null)))}` : '') + `<h3>Well known, and I haven’t seen</h3>${rows(b.map((i) => li(i, null)))}`);
}
const chunk = {}, detail = (i) => (chunk[i % 60] ??= get(`d/${i % 60}.json`).catch(() => { delete chunk[i % 60]; return null; })).then((c) => c?.[(i - i % 60) / 60]);
function film(i) {
	const f = films[i], a = at[i], st = (styles[i].match(/../g) ?? []).filter((s) => B.indexOf(s[1]) > 25).slice(0, 3).map((s) => B.indexOf(s[0])), nn = near[i];
	const lb = a >= 0 ? x.lbUrl(x.A.F[a]) : `https://letterboxd.com/tmdb/${f[ID]}/`;
	const mine = nn.filter((j) => seen[j]).slice(0, 4), rest = nn.filter((j) => !seen[j]).slice(0, 8), row = (j) => li(j, nn.indexOf(j));
	say(f[T], [f[Y], f[RT] && f[RT] + ' min', reg(i)].filter(Boolean).join(' · '), `<p id="mdir" class="sub"></p>${seen[i] ? `<p class="mst">${seen[i] >= .5 ? x.stars(seen[i]) : 'Seen'}</p>` : ''}
	<div class="bar2">${a >= 0 ? `<a class="btn small" href="${x.fLink(a)}">Its atlas page</a>` : ''}<a class="btn small" href="${esc(lb)}" rel="noopener">On Letterboxd ↗</a>${from < 0 || from === i ? `<button class="btn small" data-from="${from === i ? -1 : i}">${from === i ? 'Cancel the route' : 'Start a route'}</button>` : `<a class="btn small pri" href="#map-${films[from][ID]}-${f[ID]}">Route from ${esc(films[from][T])}</a>`}</div>
	${from === i ? '<p class="sub">Now open any other film to see what lies between the two.</p>' : ''}
	${st.length ? `<div class="tags">${st.map((s) => `<a href="#map-style-${s}">${esc(M.styles[s])}</a>`).join('')}</div>` : ''}
	${mine.length ? `<h3>Closest that I’ve seen</h3>${rows(mine.map(row))}` : ''}${rest.length ? `<h3>Close by</h3>${rows(rest.map(row))}` : ''}`);
	detail(i).then((d) => { if (sel !== i || !d || !cv.isConnected) return; if (d[0]) $('#mdir').textContent = 'Directed by ' + d[0]; el.querySelectorAll('[data-w]').forEach((s) => { const w = d[1][+s.dataset.w]; s.textContent = w ? 'Both: ' + w : ''; }); });
}
// the cheapest chain of near neighbours from one film to another
let adj;
function between(a, b) {
	if (!adj) { adj = near.map(() => new Map()); near.forEach((l, i) => l.forEach((j, n) => { const c = 20 + n * 2; adj[i].set(j, Math.min(c, adj[i].get(j) ?? 99)); adj[j].set(i, Math.min(c, adj[j].get(i) ?? 99)); })); }
	const D = new Map([[a, 0]]), prev = new Map(), q = [[a]];
	for (let d = 0; d < q.length; d++) for (const i of q[d] ?? []) { if (D.get(i) !== d) continue; if (i === b) { const r = [b]; while (r[0] !== a) r.unshift(prev.get(r[0])); return r; }
		for (const [j, c] of adj[i]) { const n = d + c + (j > 15000 ? 6 : 0); if (n < (D.get(j) ?? 1e9)) { D.set(j, n); prev.set(j, i); (q[n] ??= []).push(j); } } }
	return null;
}
show.key = () => $('#mkey')?.querySelectorAll('i').forEach((e, k) => { if (k && !fit) e.style.background = col.fam[k - 1]; });
function show(a) {
	arg = a; sel = -1; route = null; let m;
	const s = (m = /^style-(\d+)$/.exec(a)) && M.styles[m[1]] ? +m[1] : a === '' ? -1 : style;
	if (s !== style || m) { style = s; fit = s < 0 ? null : Float32Array.from(styles, (t) => { for (let i = 0; i < t.length; i += 2) if (B.indexOf(t[i]) === s) return B.indexOf(t[i + 1]) / 63; return 0; }); }
	$('#mstyle').value = style < 0 ? '' : style;
	$('#mkey').innerHTML = '<span><i style="background:var(--mine);box-shadow:0 0 0 1px var(--dim)"></i>Seen by me, larger the more I liked it</span>' + (fit ? '<span><i style="background:var(--lit)"></i>This style</span>' : M.families.map((f, k) => `<span><i style="background:${col.fam[k]}"></i>${esc(f)}</span>`).join(''));
	if ((m = /^region-(\d+)$/.exec(a)) && M.regions[m[1]]) { const r = M.regions[m[1]]; region(+m[1]); fly(r[1], r[2], base() * 4.5); }
	else if ((m = /^film-(\d+)$/.exec(a)) && at.includes(+m[1])) { sel = at.indexOf(+m[1]); }
	else if ((m = /^(\d+)-(\d+)$/.exec(a)) && byId.has(+m[1]) && byId.has(+m[2])) {
		from = -1; route = between(byId.get(+m[1]), byId.get(+m[2]));
		if (route) { const f = (i) => films[i][T], X = route.map((i) => films[i][PX]), Z = route.map((i) => films[i][PY]), hi = Math.max, lo = Math.min, n = route.length - 2;
			say(`${f(route[0])} to ${f(route[route.length - 1])}`, `${n} film${n === 1 ? '' : 's'} between them, each close to the one before.`, rows(route.map((i) => li(i, reg(i)))));
			fly((hi(...X) + lo(...X)) / 2, (hi(...Z) + lo(...Z)) / 2, lo(W / (hi(...X) - lo(...X) + 60), H / (hi(...Z) - lo(...Z) + 60), base() * 20) * .82); }
		else say('No route', '', '<p>These two sit on separate islands.</p>');
	}
	else if (/^\d+$/.test(a) && byId.has(+a)) sel = byId.get(+a);
	else if (/^film-\d+$/.test(a) && x.A.F[a.slice(5)]) { fly(0, 0, base()); say(x.A.F[a.slice(5)].t, '', '<p>This one is not on the map. Series, and a few shorts and rarities, are missing from it.</p>'); }
	else { if (a === '' || m || fit) fly(0, 0, base()); overview(); }
	if (sel >= 0) { film(sel); fly(films[sel][PX], films[sel][PY], Math.max(view.k, base() * 9)); }
	const p = $('#mpanel'); if (getComputedStyle(p).overflowY === 'auto') p.scrollTop = 0; else if (el.getBoundingClientRect().top < -40) el.scrollIntoView();
	draw();
}
function search() {
	const v = norm($('#mq').value.trim()), u = $('#mhits'); if (v.length < 2) { u.hidden = true; return; }
	films.names ??= films.map((f) => norm(f[T])); const a = [], b = [];
	for (let i = 0; i < films.length && a.length < 8; i++) { const p = films.names[i].indexOf(v); if (p === 0) a.push(i); else if (p > 0 && b.length < 8) b.push(i); }
	const rs = M.regions.map((_, i) => i).filter((i) => norm(M.regions[i][0]).includes(v)).slice(0, 3);
	u.innerHTML = rs.map((r) => `<li><a href="#map-region-${r}"><span class="t">${esc(M.regions[r][0])}<i>region</i></span></a></li>`).join('') + [...a, ...b].slice(0, 8).map((i) => li(i, null)).join('') || '<li><span class="row">Nothing by that name on the map</span></li>'; u.hidden = false;
}
async function open(main, a, lent) {
	x = lent; esc = x.esc;
	if (el?.isConnected) { if (films) show(a); else arg = a; return; }
	main.innerHTML = `<section class="fmap" aria-label="Map of films"><div class="mbar"><div class="mfind"><input id="mq" class="search" type="search" placeholder="Find a film" autocomplete="off" aria-label="Find a film or region"><ul id="mhits" class="rows" hidden></ul></div><select id="mstyle" class="search" aria-label="Light up a style"><option value="">Light up a style</option></select></div>
	<div class="msea"><canvas role="img" aria-label="Map of films. The search above and the list after it work without the map."></canvas><p id="mload">Drawing the map…</p><div class="mzoom"><button type="button" data-z="1.8" aria-label="Zoom in">+</button><button type="button" data-z=".5556" aria-label="Zoom out">−</button></div></div><p id="mkey"></p>
	<div id="mpanel"></div><p class="mnote">Films sit together when they share subject, style, makers and admirers. The map is flat and films are not, so trust the lists of close films over the distances. Made with Claude.</p></section>`;
	el = main.firstElementChild; cv = $('canvas'); g = cv.getContext('2d'); view.k = 0; W = 0; sel = -1; arg = a;
	try { await load(); } catch (e) { if (el.isConnected) $('#mload').textContent = 'The map could not be loaded. Reload the page to try again.'; return; }
	if (!el.isConnected || cv !== $('canvas')) return;
	$('#mload').remove(); $('#mstyle').insertAdjacentHTML('beforeend', M.styles.map((s, i) => [s, i]).sort((p, q) => p[0].localeCompare(q[0])).map(([s, i]) => `<option value="${i}">${esc(s)}</option>`).join(''));
	colours(); resize(); hands(); new ResizeObserver(resize).observe(cv.parentElement);
	$('#mstyle').onchange = (e) => go(e.target.value === '' ? '' : 'style-' + e.target.value);
	$('#mq').oninput = search; $('#mq').onkeydown = (e) => { if (e.key === 'Enter') $('#mhits a')?.click(); else if (e.key === 'Escape') $('#mhits').hidden = true; };
	$('#mhits').onclick = () => { $('#mhits').hidden = true; $('#mq').value = ''; };
	el.addEventListener('click', (e) => { const z = e.target.closest('[data-z]'), f = e.target.closest('[data-from]'); if (z) zoomAt(W / 2, H / 2, +z.dataset.z); else if (f) { from = +f.dataset.from; film(sel); } });
	show(arg);
	for (const f of ['500 16px', 'italic 500 16px']) document.fonts?.load(`${f} Alegreya`).then(draw, () => {});
}
new MutationObserver(() => { if (cv?.isConnected) { colours(); if (films && M) show.key?.(); draw(); } }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
return { open };
})();
