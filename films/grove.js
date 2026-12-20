// The page's depth: a faint grove of bamboo behind everything, in two layers, and the Worm's Head banner. As you scroll,
// the far bamboo drifts slowest, the near bamboo a little faster, the banner sinks at a third of the speed, and the
// page itself moves at full speed. Still for anyone who asks their system for less motion.
// The banner: one of the backdrops I picked (films/banner-picks.json), a different one each visit, or a trial set on
// banners.html (this device only, and only when coming straight from there). The painting of Worm's Head only if they cannot be had.
(() => {
	const img = document.getElementById('banner'), credit = document.getElementById('credit');
	if (!img) return;
	const put = (b) => {
		img.onload = () => img.classList.add('in');
		img.onerror = () => { img.onerror = null; img.src = img.dataset.paint; credit.textContent = "Worm's Head · Rhossili, Gower"; };
		img.src = 'https://image.tmdb.org/t/p/w1280' + b.p;
		credit.textContent = `${b.t}${b.y ? ' · ' + b.y : ''} · backdrop from TMDB`;
	};
	let trial = null; try { const k = localStorage.getItem('bm-film-banner'); if (k?.startsWith('tmdb:') && document.referrer.includes('/films/banners')) trial = JSON.parse(k.slice(5)); } catch (e) {}
	if (trial) return put(trial);
	fetch('banner-picks.json').then((r) => r.json()).then((P) => {
		const all = Object.values(P).flatMap((f) => f.b.map((p) => ({ p, t: f.t, y: f.y })));
		let last = ''; try { last = sessionStorage.getItem('bm-film-last') ?? ''; } catch (e) {}
		const pool = all.length > 1 ? all.filter((b) => b.p !== last) : all, b = pool[Math.floor(Math.random() * pool.length)];
		try { sessionStorage.setItem('bm-film-last', b.p); } catch (e) {}
		put(b);
	}).catch(() => img.onerror?.() ?? (img.src = img.dataset.paint));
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
