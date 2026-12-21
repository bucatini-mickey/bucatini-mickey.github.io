// The page's depth: a faint grove of bamboo behind everything, in two layers, and the Worm's Head banner. As you scroll,
// the far bamboo drifts slowest, the near bamboo a little faster, the banner sinks at a third of the speed, and the
// page itself moves at full speed. Still for anyone who asks their system for less motion.
// The banner: a slow slide show of the backdrops I picked (films/banner-picks.json), starting somewhere new each visit.
// Each picture drifts a little while it holds; the next comes in through a dozen thin vertical shutters that open one
// after another, with a breath of film grain: a cut from an old projector rather than an effect. Beside the picture,
// a small i says what it is and a › moves on. Each change comes one of five ways (see KINDS). A trial set on banners.html shows alone when coming straight from there.
// Still pictures, plain fades and no turning for anyone who asks for less motion; the painting only if nothing loads.
(() => {
	const stage = document.getElementById('banner'), credit = document.getElementById('credit'), info = document.getElementById('b-info'), skip = document.getElementById('b-next');
	if (!stage) return;
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, N = 12, HOLD = 11000;
	// phones get the 780-wide picture, which comes in a third of the time; wide screens the 1280
	const SIZE = innerWidth * Math.min(devicePixelRatio || 1, 2) <= 1000 ? 'w780' : 'w1280';
	const url = (b) => b.src ?? 'https://image.tmdb.org/t/p/' + SIZE + b.p;
	let list = [], at = 0, timer = 0, busy = false;
	const say = (b) => {
		credit.innerHTML = b.paint ? "Worm's Head · Rhossili, Gower" : `<b>${b.t}</b>${b.y ? ' · ' + b.y : ''}${b.k ? ` · <a href="https://letterboxd.com/film/${b.k}/" rel="noopener">Letterboxd ↗</a>` : ''}<br><small>Backdrop from TMDB</small>`;
	};
	// how the next picture comes in, never the same way twice running: shutters; a light leak (a warm wash of light
	// crosses as the picture fades up under it); ink bleed (it spreads in from one side with a ragged soft edge); a double
	// exposure (both pictures held on top of each other, out of register, until the new one settles); a gate slip (the
	// frame slides up as if the projector skipped, settles, and shivers once)
	const KINDS = ['shutter', 'leak', 'ink', 'expo', 'slip'];
	let lastKind = '';
	const pick = () => { const k = KINDS.filter((x) => x !== lastKind); return (lastKind = k[Math.floor(Math.random() * k.length)]); };
	const slide = (b, kind) => {
		const el = document.createElement('div'), pic = document.createElement('div');
		el.className = 'slide' + (kind ? ' k-' + kind : '');
		pic.className = 'pic' + (calm ? '' : ' drift');
		pic.style.setProperty('--dx', (Math.random() < .5 ? -1 : 1) * (1 + Math.random() * 1.5) + '%');
		if (kind !== 'shutter') pic.innerHTML = `<i style="background-image:url('${url(b)}')"></i>`;
		else for (let i = 0; i < N; i++) pic.insertAdjacentHTML('beforeend', `<span style="left:${(i * 100 / N).toFixed(3)}%;width:${(100 / N + .05).toFixed(3)}%;--d:${Math.round(Math.random() * 650)}ms"><i style="left:${-i * 100}%;width:${N * 100}%;background-image:url('${url(b)}')"></i></span>`);
		if (kind === 'ink') { el.style.setProperty('--ox', Math.random() < .5 ? '0%' : '100%'); el.style.setProperty('--oy', Math.round(20 + Math.random() * 60) + '%'); }
		el.append(pic);
		return el;
	};
	const load = (b) => new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = url(b); setTimeout(ok, 6000); });
	const ahead = (b) => { if (b && !b.src) new Image().src = url(b); };
	const show = async (b, first) => {
		if (busy) return; busy = true;
		try { await load(b); } catch (e) { busy = false; if (first) return show({ src: stage.dataset.paint, paint: 1 }, true); list.splice(list.indexOf(b), 1); return next(); }
		const old = [...stage.querySelectorAll('.slide')], kind = first || calm ? '' : pick(), el = slide(b, kind);
		stage.append(el); say(b);
		if (!kind) el.classList.add('fade');
		else {
			old.forEach((o) => { o.classList.remove('leaving'); void o.offsetWidth; o.classList.add('leaving', 'by-' + kind); });
			if (kind === 'shutter') { stage.classList.add('cut'); setTimeout(() => stage.classList.remove('cut'), 1600); }
			if (kind === 'leak') { const l = document.createElement('b'); l.className = 'leak'; l.style.setProperty('--ly', Math.round(20 + Math.random() * 60) + '%'); stage.append(l); setTimeout(() => l.remove(), 2600); }
		}
		requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
		setTimeout(() => { old.forEach((o) => o.remove()); busy = false; }, kind === 'expo' ? 3000 : 2300);
		clearTimeout(timer); if (list.length > 1) { timer = setTimeout(next, HOLD); ahead(list[(at + 1) % list.length]); }
	};
	const next = () => { if (!list.length) return; at = (at + 1) % list.length; show(list[at]); };
	skip?.addEventListener('click', () => { clearTimeout(timer); next(); });
	info?.addEventListener('click', () => { const open = credit.hidden; credit.hidden = !open; info.setAttribute('aria-expanded', open); });
	document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden && list.length > 1) timer = setTimeout(next, HOLD); });
	let trial = null; try { const k = localStorage.getItem('bm-film-banner'); if (k?.startsWith('tmdb:') && document.referrer.includes('/films/banners')) trial = JSON.parse(k.slice(5)); } catch (e) {}
	if (trial) { list = [trial]; skip && (skip.hidden = true); return show(trial, true); }
	fetch('banner-picks.json').then((r) => r.json()).then((P) => {
		list = Object.entries(P).flatMap(([k, f]) => f.b.map((p) => ({ k, p, t: f.t, y: f.y })));
		for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
		// no film twice in a row, where it can be helped
		for (let i = 1; i < list.length; i++) if (list[i].k === list[i - 1].k) { const j = list.findIndex((x, n) => n > i && x.k !== list[i - 1].k); if (j > 0) [list[i], list[j]] = [list[j], list[i]]; }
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
