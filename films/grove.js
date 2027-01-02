// The page's depth: a faint grove of bamboo behind everything, in two layers, and the Worm's Head banner. As you scroll,
// the far bamboo drifts slowest, the near bamboo a little faster, the banner sinks at a third of the speed, and the
// page itself moves at full speed. Still for anyone who asks their system for less motion.
// The banner: a slow slide show of the backdrops I picked (films/banner-picks.json), starting somewhere new each visit.
// Each picture drifts a little while it holds; the next comes in by a gate slip, as if the projector skipped a frame.
// Beside the picture, a small i says what it is, and ‹ and › move back and on (back, the frame slips down instead of up). A trial set on banners.html shows alone when coming
// straight from there.
// Opened from the Library, every fourth picture is one of my own drawings (films/banners/mine/, made from the Library's
// film book by its tools/make-scenes.mjs), one of them first.
// Still pictures, plain fades and no turning for anyone who asks for less motion; the painting only if nothing loads.
(() => {
	const stage = document.getElementById('banner'), credit = document.getElementById('credit'), info = document.getElementById('b-info'), skip = document.getElementById('b-next'), prev = document.getElementById('b-prev');
	if (!stage) return;
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, HOLD = 11000;
	// phones get the 780-wide picture, which comes in a third of the time; wide screens the 1280
	const SIZE = innerWidth * Math.min(devicePixelRatio || 1, 2) <= 1000 ? 'w780' : 'w1280';
	const url = (b) => b.src ?? 'https://image.tmdb.org/t/p/' + SIZE + b.p;
	let list = [], at = 0, timer = 0, busy = false;
	const say = (b) => {
		credit.innerHTML = b.mine ? `<b>${b.t}</b><br><small>My own drawing, after ${b.by}</small>` : b.paint ? "Worm's Head · Rhossili, Gower" : `<b>${b.t}</b>${b.y ? ' · ' + b.y : ''}${b.k ? ` · <a href="https://letterboxd.com/${b.id ? "tmdb/" + b.id : "film/" + b.k}/" rel="noopener">Letterboxd ↗</a>` : ''}<br><small>Backdrop from TMDB</small>`;
	};
	// each picture comes in by a gate slip: the frame slides up as if the projector skipped, settles, and shivers once
	const slide = (b, kind, dir) => {
		const el = document.createElement('div'), pic = document.createElement('div');
		el.className = 'slide' + (kind ? ' k-' + kind : '');
		if (kind) el.style.transform = `translateY(${104 * dir}%)`;
		pic.className = 'pic' + (calm ? '' : ' drift');
		pic.style.setProperty('--dx', (Math.random() < .5 ? -1 : 1) * (1 + Math.random() * 1.5) + '%');
		pic.innerHTML = `<i${b.mine ? ' class="drew"' : ''} style="background-image:url('${url(b)}')"></i>`;
		el.append(pic);
		return el;
	};
	// the gate slip, a little different each time: how fast the frame runs, how far it overshoots, how many times it
	// shivers before it locks, a sideways weave as it settles; now and then a hard snap, now and then a lazy roll. The old
	// frame is pushed up and out in lock step, a dark frame line between them; the light flickers and blurs while the
	// film moves, and a burst of grain goes over it.
	const R = (a, b) => a + Math.random() * (b - a), sign = () => (Math.random() < .5 ? -1 : 1);
	const slip = (el, old, dir) => {
		const mood = Math.random(), dur = mood < .2 ? R(520, 700) : mood > .85 ? R(1500, 1900) : R(850, 1250);
		const over = mood < .2 ? R(.3, .9) : R(.8, 2.8), shivers = 1 + Math.floor(Math.random() * 3), sway = R(.08, .3) * sign();
		const run = mood > .85 ? .55 : R(.42, .6); // the share of the time the frame spends running before it locks
		const ys = [[0, 104 * dir, 0], [run, -over * dir, 0]];
		for (let i = 1; i <= shivers; i++) ys.push([run + (1 - run) * i / (shivers + 1), (i % 2 ? dir : -dir) * over * Math.pow(.42, i), sway * (i % 2 ? 1 : -1) / i]);
		ys.push([1, 0, 0]);
		const flick = (t) => t < run ? `brightness(${R(1.03, 1.15).toFixed(2)}) blur(${t < run * .8 ? R(.5, 1.2).toFixed(1) : .2}px)` : t < run + .12 ? `brightness(${R(.95, 1.05).toFixed(2)}) blur(0px)` : 'brightness(1) blur(0px)';
		const frames = (dy) => ys.map(([t, y, x]) => ({ offset: t, transform: `translate(${x.toFixed(2)}%,${(y + dy).toFixed(2)}%)`, filter: flick(t), easing: t === 0 ? 'cubic-bezier(.62,0,.3,1)' : 'ease-in-out' }));
		el.animate(frames(0), { duration: dur, fill: 'both' });
		old.forEach((o) => o.animate(frames(-104 * dir).slice(0, 2).concat({ offset: 1, transform: `translate(0,${-104 * dir}%)`, filter: 'none' }), { duration: dur, fill: 'both' }));
		stage.classList.remove('cut'); void stage.offsetWidth; stage.classList.add('cut'); setTimeout(() => stage.classList.remove('cut'), 1400);
		return dur + 120;
	};
	const load = (b) => new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = url(b); setTimeout(ok, 6000); });
	const ahead = (b) => { if (b && !b.src) new Image().src = url(b); };
	const show = async (b, first, dir = 1) => {
		if (busy) return; busy = true;
		try { await load(b); } catch (e) { busy = false; if (first) return show({ src: stage.dataset.paint, paint: 1 }, true); list.splice(list.indexOf(b), 1); if (dir > 0) at--; return step(dir); }
		const old = [...stage.querySelectorAll('.slide')], kind = first || calm ? '' : 'slip', el = slide(b, kind, dir);
		stage.append(el); say(b);
		let took = 1500;
		if (!kind) { el.classList.add('fade'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open'))); }
		else took = slip(el, old, dir);
		setTimeout(() => { old.forEach((o) => o.remove()); busy = false; }, took);
		clearTimeout(timer); if (list.length > 1) { timer = setTimeout(next, HOLD); ahead(list[(at + 1) % list.length]); }
	};
	const step = (dir) => { if (!list.length) return; at = (at + dir + list.length) % list.length; show(list[at], false, dir); }, next = () => step(1);
	// a tap while a frame is still moving is let go, so the show never loses its place or its timer
	for (const [b, dir] of [[skip, 1], [prev, -1]]) b?.addEventListener('click', () => { if (busy) return; clearTimeout(timer); step(dir); });
	info?.addEventListener('click', () => { const open = credit.hidden; credit.hidden = !open; info.setAttribute('aria-expanded', open); });
	document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden && list.length > 1) timer = setTimeout(next, HOLD); });
	let trial = null; try { const k = localStorage.getItem('bm-film-banner'); if (k?.startsWith('tmdb:') && document.referrer.includes('/films/banners')) trial = JSON.parse(k.slice(5)); } catch (e) {}
	if (trial) { list = [trial]; for (const b of [skip, prev]) if (b) b.hidden = true; return show(trial, true); }
	fetch('banner-picks.json').then((r) => r.json()).then((P) => {
		list = Object.entries(P).flatMap(([k, f]) => f.b.map((p) => ({ k, p, t: f.t, y: f.y, id: f.id })));
		for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
		// no film twice in a row, where it can be helped
		for (let i = 1; i < list.length; i++) if (list[i].k === list[i - 1].k) { const j = list.findIndex((x, n) => n > i && x.k !== list[i - 1].k); if (j > 0) [list[i], list[j]] = [list[j], list[i]]; }
		if (document.documentElement.dataset.own !== undefined) {
			const own = [['kuroneko', 'Kuroneko', 'Kaneto Shindō, 1968'], ['faust', 'Faust', 'Jan Švankmajer, 1994']].map(([f, t, by]) => ({ mine: 1, k: 'mine-' + f, src: `banners/mine/${f}.webp`, t, by }));
			const from = Math.floor(Math.random() * own.length), n = Math.ceil(list.length / 3);
			for (let i = 0; i < n; i++) list.splice(i * 4, 0, own[(from + i) % own.length]);
		}
		show(list[0], true);
	}).catch(() => show({ src: stage.dataset.paint, paint: 1 }, true));
})();
(() => {
	const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
	const TILE = 1200;
	// one tall tile of 2 or 3 stalks with their nodes, a few sprays of leaves; it repeats down the page
	const tile = (w, stalks, color, thin) => {
		let p = '';
		for (let k = 0; k < stalks; k++) {
			const x = 14 + k * (w - 28) / Math.max(1, stalks - 1) + (rnd() - .5) * 18, sw = thin + rnd() * thin * .7;
			for (let y = -20 + rnd() * 60; y < TILE; ) {
				const h = 90 + rnd() * 70;
				p += `<rect x="${(x - sw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${sw.toFixed(1)}" height="${(h - 4).toFixed(1)}" rx="${(sw / 2.4).toFixed(1)}"/>`;
				p += `<rect x="${(x - sw / 2 - 1.5).toFixed(1)}" y="${(y + h - 5).toFixed(1)}" width="${(sw + 3).toFixed(1)}" height="2.4" rx="1.2"/>`;
				if (rnd() < .45) {
					const side = rnd() < .5 ? -1 : 1, n = 2 + Math.floor(rnd() * 3);
					for (let j = 0; j < n; j++) {
						const L = (30 + rnd() * 30) * thin / 6, W = (2.5 + rnd() * 2) * thin / 6, a = side * (18 + j * 22 + rnd() * 14) + (side < 0 ? 180 : 0);
						p += `<path transform="translate(${x.toFixed(1)} ${(y + h - 4).toFixed(1)}) rotate(${a.toFixed(0)})" d="M0 0Q${(L * .4).toFixed(1)} ${-W} ${L.toFixed(1)} 0Q${(L * .4).toFixed(1)} ${W} 0 0Z"/>`;
					}
				}
				y += h;
			}
		}
		return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${TILE}" fill="${color}">${p}</svg>`)}")`;
	};
	const grove = document.createElement('div');
	grove.className = 'grove'; grove.setAttribute('aria-hidden', 'true');
	grove.innerHTML = ['far', 'mid', 'near'].map((k) => `<i class="${k} l"></i><i class="${k} r"></i>`).join('');
	document.body.prepend(grove);
	const layers = [...grove.children];
	const paint = () => {
		const c = getComputedStyle(document.documentElement).getPropertyValue('--bamboo').trim() || '#6f8a6a';
		const kind = { far: [190, 6, 3.5], mid: [170, 4, 5], near: [190, 3, 7] };
		layers.forEach((el) => { const [w, n, t] = kind[el.classList[0]]; el.style.backgroundImage = tile(w, n, c, t); });
	};
	paint();
	new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

	const banner = document.getElementById('banner');
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	let queued = false;
	const move = () => {
		queued = false;
		const y = still.matches ? 0 : scrollY;
		layers.forEach((el) => { el.style.backgroundPositionY = `${(-y * ({ far: .1, mid: .2, near: .34 })[el.classList[0]]).toFixed(1)}px`; });
		if (banner) banner.style.transform = y < innerHeight ? `translate3d(0,${(y * .34).toFixed(1)}px,0)` : '';
	};
	addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
	move();
})();
