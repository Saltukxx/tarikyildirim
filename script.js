/* Tarık Yıldırım — site interactions */
(function () {
    'use strict';

    var doc = document.documentElement;
    doc.classList.add('js');

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var SVG_NS = 'http://www.w3.org/2000/svg';

    /* ------------------------------------------------------------------
       Hero city plan: parcels, lit parcels and contour lines
       ------------------------------------------------------------------ */
    function buildPlan() {
        var outline = document.querySelector('.plan-outline');
        var litG = document.querySelector('.plan-lit');
        var contourG = document.querySelector('.plan-contours');
        var spotG = document.querySelector('.plan-spot-g');
        if (!outline) return;

        // Deterministic pseudo-random so the plan looks the same on every visit
        var seed = 11;
        function rnd() {
            seed = (seed * 9301 + 49297) % 233280;
            return seed / 233280;
        }

        var parcels = [];
        for (var bx = -40; bx < 1480; bx += 150) {
            for (var by = -30; by < 930; by += 118) {
                var w = 126, h = 94, k;
                if (rnd() < 0.5) {
                    k = Math.round(w * (0.35 + rnd() * 0.3));
                    parcels.push([bx, by, k - 5, h], [bx + k, by, w - k, h]);
                } else {
                    k = Math.round(h * (0.38 + rnd() * 0.24));
                    parcels.push([bx, by, w, k - 5], [bx, by + k, w, h - k]);
                }
            }
        }

        function rect(p) {
            var r = document.createElementNS(SVG_NS, 'rect');
            r.setAttribute('x', p[0]);
            r.setAttribute('y', p[1]);
            r.setAttribute('width', p[2]);
            r.setAttribute('height', p[3]);
            return r;
        }

        var fo = document.createDocumentFragment();
        var fs = document.createDocumentFragment();
        var fl = document.createDocumentFragment();
        parcels.forEach(function (p) {
            fo.appendChild(rect(p));
            fs.appendChild(rect(p));
            if (rnd() < 0.22) {
                var r = rect(p);
                r.style.animationDelay = (rnd() * 9).toFixed(2) + 's';
                fl.appendChild(r);
            }
        });
        outline.appendChild(fo);
        spotG.appendChild(fs);
        litG.appendChild(fl);

        var introDelay = doc.classList.contains('no-intro') ? 0.2 : 1.6;
        for (var i = 0; i < 7; i++) {
            var y = 180 + i * 70, a = 40 + i * 6;
            var path = document.createElementNS(SVG_NS, 'path');
            path.setAttribute('d',
                'M-60 ' + (y + a) +
                ' C 200 ' + (y - a) + ' 380 ' + (y + a * 1.6) + ' 620 ' + y +
                ' S 980 ' + (y - a * 1.8) + ' 1180 ' + (y + a * 0.4) +
                ' S 1420 ' + (y + a) + ' 1520 ' + (y - a * 0.5));
            path.setAttribute('pathLength', '1');
            path.style.animationDelay = (introDelay + i * 0.18).toFixed(2) + 's';
            contourG.appendChild(path);
        }
    }

    /* ------------------------------------------------------------------
       Hero spotlight follows the pointer
       ------------------------------------------------------------------ */
    function initSpotlight() {
        var hero = document.querySelector('.hero');
        if (!hero || reduceMotion || !window.matchMedia('(pointer: fine)').matches) return;
        var frame = 0, x = 0, y = 0;
        hero.addEventListener('pointermove', function (e) {
            var r = hero.getBoundingClientRect();
            x = e.clientX - r.left;
            y = e.clientY - r.top;
            if (frame) return;
            frame = requestAnimationFrame(function () {
                hero.style.setProperty('--mx', x + 'px');
                hero.style.setProperty('--my', y + 'px');
                frame = 0;
            });
        });
    }

    /* ------------------------------------------------------------------
       Navigation: mobile menu, hide on scroll down, active section
       ------------------------------------------------------------------ */
    function initNav() {
        var nav = document.getElementById('navbar');
        var btn = document.getElementById('menu-btn');
        var menu = document.getElementById('mobile-menu');

        function setMenu(open) {
            btn.setAttribute('aria-expanded', String(open));
            btn.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
            menu.classList.toggle('is-open', open);
            menu.setAttribute('aria-hidden', String(!open));
            menu.inert = !open;
            doc.classList.toggle('menu-open', open);
            nav.classList.remove('is-hidden');
        }

        // Close the menu if the viewport grows past the mobile breakpoint
        window.matchMedia('(min-width: 961px)').addEventListener('change', function (e) {
            if (e.matches) setMenu(false);
        });

        btn.addEventListener('click', function () {
            setMenu(btn.getAttribute('aria-expanded') !== 'true');
        });
        menu.addEventListener('click', function (e) {
            if (e.target.closest('a')) setMenu(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && menu.classList.contains('is-open')) {
                setMenu(false);
                btn.focus();
            }
        });

        var lastY = window.scrollY;
        window.addEventListener('scroll', function () {
            var y = window.scrollY;
            var hide = y > lastY && y > 400 && !menu.classList.contains('is-open');
            nav.classList.toggle('is-hidden', hide);
            lastY = y;
        }, { passive: true });

        var links = Array.prototype.slice.call(document.querySelectorAll('.nl, .mm-links a'));
        if (!('IntersectionObserver' in window)) return;
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var id = '#' + entry.target.id;
                links.forEach(function (l) {
                    var on = l.getAttribute('href') === id;
                    l.classList.toggle('is-active', on);
                    if (on) l.setAttribute('aria-current', 'true');
                    else l.removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });
    }

    /* ------------------------------------------------------------------
       Scroll reveal + number counters
       ------------------------------------------------------------------ */
    function countUp(el) {
        var to = parseInt(el.style.getPropertyValue('--to'), 10) || parseInt(el.textContent, 10) || 0;
        if (reduceMotion) { el.textContent = to; return; }
        var start = null, dur = 2200;
        function step(t) {
            if (start === null) start = t;
            var p = Math.min((t - start) / dur, 1);
            var eased = 1 - Math.pow(1 - p, 4);
            el.textContent = Math.round(to * eased);
            if (p < 1) requestAnimationFrame(step);
        }
        el.textContent = '0';
        requestAnimationFrame(step);
    }

    function initReveal() {
        var items = document.querySelectorAll('.rv');
        var nums = document.querySelectorAll('.num');

        if (!('IntersectionObserver' in window)) {
            items.forEach(function (el) { el.classList.add('in'); });
            return;
        }

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var el = entry.target;
                // Stagger siblings that enter together
                var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
                el.style.transitionDelay = el.classList.contains('card') || el.classList.contains('value')
                    ? (idx % 3) * 90 + 'ms' : '0ms';
                el.classList.add('in');
                io.unobserve(el);
            });
        }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
        items.forEach(function (el) { io.observe(el); });

        var nio = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                countUp(entry.target);
                nio.unobserve(entry.target);
            });
        }, { threshold: 0.6 });
        nums.forEach(function (el) { nio.observe(el); });
    }

    /* ------------------------------------------------------------------
       Timeline: accordion + progress line fallback
       ------------------------------------------------------------------ */
    function initTimeline() {
        var items = document.querySelectorAll('.tl-item');
        items.forEach(function (item) {
            var head = item.querySelector('.tl-head');
            head.addEventListener('click', function () {
                var open = !item.classList.contains('is-open');
                items.forEach(function (other) {
                    other.classList.remove('is-open');
                    other.querySelector('.tl-head').setAttribute('aria-expanded', 'false');
                });
                if (open) {
                    item.classList.add('is-open');
                    head.setAttribute('aria-expanded', 'true');
                }
            });
        });

        // Browsers without scroll-driven animations: fill the line with JS
        if (window.CSS && CSS.supports && CSS.supports('animation-timeline: view()')) return;
        var tl = document.querySelector('.timeline');
        var fill = document.querySelector('.timeline-fill');
        if (!tl || !fill || reduceMotion) return;
        var ticking = false;
        function update() {
            var r = tl.getBoundingClientRect();
            var vh = window.innerHeight;
            var p = (vh * 0.75 - r.top) / r.height;
            fill.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
            ticking = false;
        }
        window.addEventListener('scroll', function () {
            if (!ticking) { ticking = true; requestAnimationFrame(update); }
        }, { passive: true });
        update();
    }

    /* ------------------------------------------------------------------
       Contact form: opens the visitor's mail app with the message filled in.
       Replace with a real endpoint (e.g. Formspree) when one exists.
       ------------------------------------------------------------------ */
    function initForm() {
        var form = document.getElementById('contact-form');
        var status = document.getElementById('form-status');
        if (!form) return;

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var invalid = null;
            Array.prototype.forEach.call(form.elements, function (f) {
                if (!f.name) return;
                var bad = !f.checkValidity();
                f.classList.toggle('is-invalid', bad);
                f.setAttribute('aria-invalid', String(bad));
                if (bad && !invalid) invalid = f;
            });
            if (invalid) {
                status.textContent = 'Lütfen tüm alanları doğru şekilde doldurun.';
                status.classList.add('is-error');
                invalid.focus();
                return;
            }
            status.classList.remove('is-error');

            var d = form.elements;
            var body = d.message.value + '\n\n— ' + d.name.value + ' <' + d.email.value + '>';
            window.location.href = 'mailto:info@tarikyildirim.org' +
                '?subject=' + encodeURIComponent(d.subject.value) +
                '&body=' + encodeURIComponent(body);
            status.textContent = 'E-posta uygulamanız açılıyor…';
        });

        form.addEventListener('input', function (e) {
            if (e.target.classList.contains('is-invalid') && e.target.checkValidity()) {
                e.target.classList.remove('is-invalid');
                e.target.setAttribute('aria-invalid', 'false');
            }
        });
    }

    /* ------------------------------------------------------------------
       Remove the old cache-first service worker so visitors get fresh files
       ------------------------------------------------------------------ */
    function retireServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        navigator.serviceWorker.getRegistrations().then(function (regs) {
            regs.forEach(function (r) { r.unregister(); });
        }).catch(function () { });
        if (window.caches) {
            caches.keys().then(function (keys) {
                keys.forEach(function (k) { if (k.indexOf('tarik-yildirim') === 0) caches.delete(k); });
            }).catch(function () { });
        }
    }


    /* ------------------------------------------------------------------
       Scroll-linked values: page progress (all sizes) and, on phones,
       the hero's portrait drift / name split (--hp, 0 → 1)
       ------------------------------------------------------------------ */
    function initScrollLinked() {
        var nav = document.getElementById('navbar');
        var hero = document.querySelector('.hero');
        var phone = window.matchMedia('(max-width: 960px)');
        var ticking = false;

        function update() {
            var y = window.scrollY;
            var max = document.documentElement.scrollHeight - window.innerHeight;
            nav.style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
            if (hero) {
                if (phone.matches && !reduceMotion) {
                    var hp = Math.max(0, Math.min(1, y / hero.offsetHeight));
                    hero.style.setProperty('--hp', hp.toFixed(4));
                } else {
                    hero.style.removeProperty('--hp');
                }
            }
            ticking = false;
        }

        window.addEventListener('scroll', function () {
            if (!ticking) { ticking = true; requestAnimationFrame(update); }
        }, { passive: true });
        window.addEventListener('resize', update);
        update();
    }

    /* ------------------------------------------------------------------
       Touch: the hero spotlight follows the finger, then resumes roaming
       ------------------------------------------------------------------ */
    function initTouchSpotlight() {
        var hero = document.querySelector('.hero');
        if (!hero || reduceMotion) return;
        var resume = 0;

        function move(e) {
            var t = e.touches[0];
            if (!t) return;
            var r = hero.getBoundingClientRect();
            hero.classList.add('is-touch');
            hero.style.setProperty('--mx', (t.clientX - r.left) + 'px');
            hero.style.setProperty('--my', (t.clientY - r.top) + 'px');
            clearTimeout(resume);
        }

        function end() {
            clearTimeout(resume);
            resume = setTimeout(function () {
                hero.classList.remove('is-touch');
                hero.style.removeProperty('--mx');
                hero.style.removeProperty('--my');
            }, 1400);
        }

        hero.addEventListener('touchstart', move, { passive: true });
        hero.addEventListener('touchmove', move, { passive: true });
        hero.addEventListener('touchend', end, { passive: true });
        hero.addEventListener('touchcancel', end, { passive: true });
    }

    /* ------------------------------------------------------------------
       Phones: academic cards swipe carousel (current card + meter)
       ------------------------------------------------------------------ */
    function initCarousel() {
        var track = document.querySelector('.cards');
        var meter = document.querySelector('.cards-meter');
        if (!track || !meter) return;
        var cards = Array.prototype.slice.call(track.querySelectorAll('.card'));
        var countEl = meter.querySelector('b');
        var current = -1, ticking = false;

        function update() {
            ticking = false;
            var left = track.getBoundingClientRect().left + parseFloat(getComputedStyle(track).paddingLeft || 0);
            var best = 0, bestD = Infinity;
            cards.forEach(function (c, i) {
                var d = Math.abs(c.getBoundingClientRect().left - left);
                if (d < bestD) { bestD = d; best = i; }
            });
            var maxScroll = track.scrollWidth - track.clientWidth;
            var p = maxScroll > 0 ? track.scrollLeft / maxScroll : 0;
            meter.style.setProperty('--cp', Math.max(1 / cards.length, p).toFixed(3));
            if (track.scrollLeft > 24) meter.classList.add('is-done');
            if (best === current) return;
            current = best;
            cards.forEach(function (c, i) { c.classList.toggle('is-current', i === best); });
            countEl.textContent = ('0' + (best + 1)).slice(-2);
        }

        track.addEventListener('scroll', function () {
            if (!ticking) { ticking = true; requestAnimationFrame(update); }
        }, { passive: true });
        window.addEventListener('resize', update);
        update();
    }

    /* ------------------------------------------------------------------
       Touch devices: whatever sits in the middle of the screen gets the
       hover treatment (value cards fill, timeline entries light up)
       ------------------------------------------------------------------ */
    function initFocusBand() {
        if (!('IntersectionObserver' in window)) return;
        if (!window.matchMedia('(hover: none)').matches) return;
        var band = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                entry.target.classList.toggle('is-lit', entry.isIntersecting);
            });
        }, { rootMargin: '-42% 0px -42% 0px' });
        document.querySelectorAll('.value, .tl-item').forEach(function (el) { band.observe(el); });
    }

    buildPlan();
    initSpotlight();
    initNav();
    initReveal();
    initTimeline();
    initScrollLinked();
    initTouchSpotlight();
    initCarousel();
    initFocusBand();
    initForm();
    retireServiceWorker();
})();
