/* Valuevade landing page: interactions.
   One scroll loop drives the hero (the product rises into view as the stones part), the module cylinder, the manifesto,
   the circular reveal of the AI section and a few parallax touches. Everything snaps to its end state with reduced motion. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduced = doc.classList.contains('rm');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function pageTop(el) { return el.getBoundingClientRect().top + window.scrollY; }
  var vw = window.innerWidth, vh = window.innerHeight;
  var inr = new Intl.NumberFormat('en-IN');

  /* ---------------------------------------------------------------- split words */
  function split(el) {
    var nodes = Array.prototype.slice.call(el.childNodes), wi = 0;
    el.textContent = '';
    nodes.forEach(function (n) {
      if (n.nodeType !== 3) { el.appendChild(n); return; }
      n.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'); w.className = 'w';
        var i = document.createElement('span'); i.className = 'w__i'; i.textContent = part;
        i.style.setProperty('--wi', wi++);
        w.appendChild(i); el.appendChild(w);
      });
    });
  }
  $$('[data-split]').forEach(split);

  /* ---------------------------------------------------------------- reveal on view */
  // Stagger siblings that reveal together.
  $$('[data-reveal]').forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.hasAttribute('data-reveal'); });
    var k = sibs.indexOf(el);
    if (k > 0) el.style.setProperty('--rd', Math.min(k, 6) * 80 + 'ms');
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
  // Chrome's IntersectionObserver ignores elements fully hidden by their own clip-path,
  // so clip reveals are checked from the scroll loop instead.
  var pendingClip = [];
  $$('[data-reveal], [data-split], [data-rule], [data-wordmark]').forEach(function (el) {
    if (el.closest('.hero__title')) return;
    if (reduced) { el.classList.add('is-in'); return; }
    if (el.getAttribute('data-reveal') === 'clip' || el.hasAttribute('data-wordmark')) pendingClip.push(el);
    else io.observe(el);
  });
  document.addEventListener('transitionend', function (e) {
    var t = e.target;
    if (e.propertyName === 'clip-path' && t.classList && t.classList.contains('is-in') && t.getAttribute('data-reveal') === 'clip') t.classList.add('is-done');
  });
  function checkClips() {
    for (var i = pendingClip.length - 1; i >= 0; i--) {
      var r = pendingClip[i].getBoundingClientRect();
      if (r.top < vh * 0.9 && r.bottom > 0) { pendingClip[i].classList.add('is-in'); pendingClip.splice(i, 1); }
    }
  }

  /* ---------------------------------------------------------------- intro */
  var started = false;
  function start() {
    if (started) return; started = true;
    doc.classList.add('is-loaded');
    $$('.hero__title [data-split]').forEach(function (t) { t.classList.add('is-in'); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(start); });
  setTimeout(start, 1200);

  /* ---------------------------------------------------------------- hero */
  var hero = $('[data-hero]'), heroSticky = hero ? $('.hero__sticky', hero) : null, heroText = $('[data-hero-content]');
  var shot = $('[data-shot]'), shotView = $('[data-shot-view]'), heroMore = $('.hero__more');
  var sceneBack = $('[data-scene-back]'), sceneFront = $('[data-scene-front]');
  var par = { x: 0, y: 0, tx: 0, ty: 0 }, heroP = 0, heroDirty = true;

  // Position of el inside root from layout offsets, which the scroll transforms do not touch.
  function offsetIn(el, root) {
    var x = 0, y = 0;
    while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  }

  // The app inside the screenshot is laid out at a fixed width (1200px, or 964px without the sidebar on phones)
  // and scaled to the frame. How far the screenshot rises: until it sits in the middle of the space under the nav.
  function heroMeasure() {
    if (shotView) {
      var aw = parseFloat(getComputedStyle(shotView).getPropertyValue('--dash-w')) || 1200;
      shotView.style.setProperty('--s', (shotView.clientWidth / aw).toFixed(4));
    }
    if (shot && heroSticky) {
      var navH = vw <= 900 ? 64 : 72, top = offsetIn(shot, heroSticky).y;
      M.shot = { top: top, rise: Math.max(0, top - navH - Math.max(16, (vh - navH - shot.offsetHeight) / 2)) };
    }
    heroDirty = true;
  }

  // One frame of the hero: the text leaves upwards, the product rises and grows a little, the stones drift apart and
  // the background slowly closes in. The pointer adds a small parallax between the layers.
  function heroFrame(hp) {
    var k = smooth(0, 1, hp), rise = M.shot ? M.shot.rise : 0;
    if (heroText) {
      heroText.style.transform = 'translate3d(0,' + (-hp * 90).toFixed(1) + 'px,0)';
      heroText.style.opacity = hp > 0.001 ? (1 - smooth(0.04, 0.5, hp)).toFixed(3) : '';
    }
    if (shot) shot.style.transform = 'translate3d(0,' + (-rise * k).toFixed(1) + 'px,0) scale(' + (1 + 0.025 * k).toFixed(4) + ')';
    if (sceneBack) sceneBack.style.transform = 'translate3d(' + (par.x * -10).toFixed(1) + 'px,' + (par.y * -6 - k * 40).toFixed(1) + 'px,0) scale(' + (1.03 + 0.07 * k).toFixed(4) + ')';
    if (sceneFront) sceneFront.style.transform = 'translate3d(' + (par.x * -24 + k * 160).toFixed(1) + 'px,' + (par.y * -12 + k * 170).toFixed(1) + 'px,0) scale(' + (1.03 + 0.05 * k).toFixed(4) + ')';
    if (heroMore) {
      // Once scrolling takes over, drop the intro's delayed transition so the pill leaves straight away.
      if (hp > 0.001) heroMore.style.transition = 'opacity 160ms linear, background-color 120ms';
      heroMore.style.opacity = hp > 0.001 ? (1 - smooth(0, 0.1, hp)).toFixed(3) : '';
    }
  }

  if (hero && !reduced) {
    hero.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; par.tx = e.clientX / vw * 2 - 1; par.ty = e.clientY / vh * 2 - 1; });
    hero.addEventListener('pointerleave', function () { par.tx = 0; par.ty = 0; });
  }

  /* ---------------------------------------------------------------- 01 the problem: nine tools become one */
  // Each tool starts somewhere in a loose cloud (x and y as a share of the free room, z in px, then its tilt in degrees)
  // and flies into one neat deck in the middle; the deck then gives way to the one platform. The counter follows.
  var merge = $('[data-merge]'), mergeStage = $('[data-merge-stage]'), mergeWorld = $('[data-merge-world]');
  var tools = merge ? $$('.tool', merge) : [], mergeOne = merge ? $('.merge__one', merge) : null;
  var mergeN = $('[data-merge-n]'), mergeUnit = $('[data-merge-unit]');
  var mergeA = $('[data-merge-state="a"]'), mergeB = $('[data-merge-state="b"]');
  var CLOUD = [
    [-0.8, -0.64, 40, 8, 20, -3], [0.04, -0.9, -170, 10, -6, 2], [0.82, -0.54, -50, 6, -24, 4],
    [-0.98, 0.04, -230, -4, 28, 2], [-0.06, -0.02, 110, 4, 8, -2], [0.96, 0.1, -190, -6, -26, -3],
    [-0.68, 0.72, -70, -10, 18, 3], [0.1, 0.92, -210, -12, -4, -2], [0.74, 0.68, 70, -8, -20, 4]
  ];
  var mergeP = -1, mergeShown = -1;
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mergeFrame(p) {
    var W = mergeStage.clientWidth, H = mergeStage.clientHeight, tw = tools[0].offsetWidth, th = tools[0].offsetHeight;
    var fx = Math.max(0, W / 2 - tw / 2), fy = Math.max(0, H / 2 - th / 2);
    var fade = smooth(0.6, 0.68, p), landed = 0;
    tools.forEach(function (t, i) {
      var c = CLOUD[i], k = easeInOut(clamp((p - 0.06 - i * 0.028) / 0.3, 0, 1)), r = 1 - k;
      if (k > 0.97) landed++;
      t.style.transform = 'translate3d(' + lerp(c[0] * fx, 0, k).toFixed(1) + 'px,' + lerp(c[1] * fy, (4 - i) * 4, k).toFixed(1) + 'px,' + lerp(c[2], -i * 7, k).toFixed(1) + 'px)' +
        ' rotateX(' + (c[3] * r).toFixed(2) + 'deg) rotateY(' + (c[4] * r).toFixed(2) + 'deg) rotateZ(' + (c[5] * r).toFixed(2) + 'deg) scale(' + (1 - fade * 0.1).toFixed(3) + ')';
      t.style.opacity = (1 - fade).toFixed(3);
    });
    // The whole cloud turns slightly towards the viewer as it gathers.
    var g = 1 - smooth(0.04, 0.6, p);
    mergeWorld.style.transform = 'rotateX(' + (7 * g).toFixed(2) + 'deg) rotateY(' + (-10 * g).toFixed(2) + 'deg)';
    var o = smooth(0.66, 0.82, p), ro = 1 - o;
    mergeOne.style.opacity = o.toFixed(3);
    mergeOne.style.transform = 'translate3d(0,0,' + (ro * -180).toFixed(1) + 'px) rotateX(' + (ro * 12).toFixed(2) + 'deg) rotateY(' + (ro * -24).toFixed(2) + 'deg)';
    var a = 1 - smooth(0.58, 0.66, p), b = smooth(0.66, 0.76, p);
    mergeA.style.opacity = a.toFixed(3); mergeA.style.transform = 'translateY(' + (-(1 - a) * 14).toFixed(1) + 'px)';
    mergeB.style.opacity = b.toFixed(3); mergeB.style.transform = 'translateY(' + ((1 - b) * 14).toFixed(1) + 'px)';
    mergeA.setAttribute('aria-hidden', a < 0.5 ? 'true' : 'false'); mergeB.setAttribute('aria-hidden', b < 0.5 ? 'true' : 'false');
    var n = tools.length - Math.max(0, landed - 1);
    if (n !== mergeShown) { mergeShown = n; mergeN.textContent = n; mergeUnit.textContent = n > 1 ? 'separate tools' : 'platform'; }
  }
  if (merge && reduced) { mergeN.textContent = '1'; mergeUnit.textContent = 'platform'; }

  /* ---------------------------------------------------------------- 02 the product: five parts, one platform */
  // The slabs spread apart as the section comes in; on wide screens the part being read lifts out of the stack.
  var plat = $('[data-platform]'), stackEl = $('[data-stack]');
  var layers = plat ? $$('.layer[data-layer]', plat) : [], parts = plat ? $$('.part', plat) : [];
  var stackNow = $('[data-stack-now]'), stackName = $('[data-stack-name]');
  var partNames = parts.map(function (p) { return p.querySelector('.part__title').textContent; });
  var plOn = -2, gap = { v: reduced ? 40 : 12, t: reduced ? 40 : 12 };
  function platMeasure() {
    if (!stackEl) return;
    var w = stackEl.clientWidth, h = stackEl.clientHeight || 480;
    stackEl.style.setProperty('--k', Math.min(1.12, w / 450, h / 470).toFixed(3));
    stackEl.style.setProperty('--gap', gap.v.toFixed(2) + 'px');
  }
  function platSet(i) {
    if (i === plOn) return;
    plOn = i;
    stackEl.classList.toggle('has-on', i >= 0);
    layers.forEach(function (l) { l.classList.toggle('is-on', +l.getAttribute('data-layer') === i + 1); });
    parts.forEach(function (p, j) { p.classList.toggle('is-on', j === i); });
    stackNow.textContent = i >= 0 ? 'Part ' + (i + 1) + ' of 5' : 'One platform';
    stackName.textContent = i >= 0 ? partNames[i] : 'Five parts on one set of data';
  }
  if (plat) platSet(-1);
  function platScroll() {
    var pr = plat.getBoundingClientRect();
    gap.t = reduced ? 40 : 12 + 30 * smooth(vh * 0.95, vh * 0.25, pr.top);
    if (reduced || vw <= 1080 || pr.top > vh * 0.5) { platSet(-1); return; }
    var best = -1, bestD = Infinity;
    parts.forEach(function (p, j) { var r = p.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh * 0.5); if (d < bestD) { bestD = d; best = j; } });
    platSet(best);
  }

  /* ---------------------------------------------------------------- nav + menu */
  var nav = $('[data-nav]'), bar = $('[data-progress]');
  var navLinks = $$('.nav__links a');
  var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); });
  var menu = $('[data-menu]'), menuBtn = $('[data-menu-toggle]');
  function setMenu(open) {
    if (!menu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { menu.hidden = false; requestAnimationFrame(function () { menu.classList.add('is-open'); }); document.body.style.overflow = 'hidden'; }
    else { menu.classList.remove('is-open'); document.body.style.overflow = ''; setTimeout(function () { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 520); }
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuBtn && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });

  /* ---------------------------------------------------------------- in-page links glide */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip') || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    var top = id === '#top' ? 0 : pageTop(target);
    window.scrollTo({ top: Math.max(0, Math.round(top)), behavior: reduced ? 'auto' : 'smooth' });
    if (history.replaceState) history.replaceState(null, '', id);
  });

  /* ---------------------------------------------------------------- manifesto */
  var man = $('[data-manifesto]'), manWords = [];
  if (man) {
    var words = man.textContent.trim().split(/\s+/);
    man.textContent = '';
    words.forEach(function (w, i) {
      var s = document.createElement('span'); s.className = 'mw'; s.textContent = w;
      man.appendChild(s); if (i < words.length - 1) man.appendChild(document.createTextNode(' '));
      manWords.push(s);
    });
    if (reduced) manWords.forEach(function (s) { s.classList.add('on'); });
  }
  var manLit = -1;

  /* ---------------------------------------------------------------- steps */
  var steps = $('[data-steps]'), stepEls = $$('.step', steps || document);

  /* ---------------------------------------------------------------- cylinder */
  var drumSec = $('[data-drum-section]'), stage = $('[data-drum-stage]'), ring = $('[data-drum-ring]');
  var drumEl = $('[data-drum]');
  var cards = ring ? $$('.mod', ring) : [];
  var N = cards.length, STEP = 360 / (N || 1);
  var drum = { rot: 0, target: 0, x: 0, r: 600, tilt: -5, cardW: 300, idx: -1, dragging: false, active: !reduced && N > 0 };
  var nowEl = $('[data-drum-now]'), nameEl = $('[data-drum-name]'), drumBar = $('[data-drum-bar]');
  var names = cards.map(function (c) { return c.querySelector('.mod__title').textContent; });
  cards.forEach(function (c, i) { c.style.setProperty('--i', i); });

  function drumGeom() {
    if (!drum.active) return;
    // Cards keep their design size; the whole stage scales to fit short or narrow screens.
    var avail = stage.parentNode.clientHeight || vh * 0.5;
    var w = vw < 640 ? 252 : 300;
    var h = vw < 640 ? 344 : 396;
    var k = Math.min(1, (avail * 0.88) / h, vw < 640 ? (vw * 0.7) / w : 1);
    var gap = vw < 640 ? 14 : 24;
    drum.cardW = w * k;
    drum.r = Math.round((w / 2 + gap / 2) / Math.tan(Math.PI / N));
    stage.style.setProperty('--drum-scale', k.toFixed(4));
    drum.tilt = vw < 640 ? -3 : -5;
    ring.style.setProperty('--card-w', w + 'px');
    ring.style.setProperty('--card-h', h + 'px');
    ring.style.setProperty('--r', drum.r + 'px');
    stage.style.setProperty('--persp', (vw < 640 ? 1400 : 2400) + 'px');
  }
  function drumScrollable() { return drumSec.offsetHeight - vh; }
  function drumIndexTop(i) { return M.drum.top + (i / (N - 1)) * drumScrollable(); }
  function drumGo(i) {
    i = clamp(i, 0, N - 1);
    window.scrollTo({ top: Math.round(drumIndexTop(i)) + 1, behavior: 'smooth' });
  }
  if (drum.active) {
    var dragState = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragState = { x: e.clientX, y: e.clientY, sy: window.scrollY, moved: false, id: e.pointerId };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragState || e.pointerId !== dragState.id) return;
      var dx = e.clientX - dragState.x;
      if (!dragState.moved) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(e.clientY - dragState.y) > Math.abs(dx)) { dragState = null; return; }
        dragState.moved = true; drum.dragging = true;
        stage.classList.add('is-drag');
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      var perCard = drum.cardW * 0.95;
      var scrollPerCard = drumScrollable() / (N - 1);
      window.scrollTo(0, dragState.sy - (dx / perCard) * scrollPerCard);
    });
    function endDrag(e) {
      if (!dragState) return;
      var wasDrag = dragState.moved;
      dragState = null; drum.dragging = false; stage.classList.remove('is-drag');
      if (wasDrag) { drumGo(Math.round(drum.x)); }
      else if (e && e.type === 'pointerup') {
        var card = e.target.closest && e.target.closest('.mod');
        if (card) { var i = cards.indexOf(card); if (i !== drum.idx) drumGo(i); }
      }
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
    $('[data-drum-prev]').addEventListener('click', function () { drumGo(drum.idx - 1); });
    $('[data-drum-next]').addEventListener('click', function () { drumGo(drum.idx + 1); });
    drumEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); drumGo(drum.idx + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); drumGo(drum.idx - 1); }
      if (e.key === 'Home') { e.preventDefault(); drumGo(0); }
      if (e.key === 'End') { e.preventDefault(); drumGo(N - 1); }
    });
  }
  function drumRender() {
    ring.style.transform = 'translateZ(' + (-drum.r) + 'px) rotateX(' + drum.tilt + 'deg) rotateY(' + drum.rot.toFixed(3) + 'deg)';
    var best = 0, bestC = -2;
    for (var i = 0; i < N; i++) {
      var a = ((i * STEP + drum.rot) % 360 + 540) % 360 - 180;
      var c = Math.cos(a * Math.PI / 180);
      var front = c > 0;
      var shade = front ? 1 - c : 1 - Math.abs(c) * 0.6;
      var op = front ? 0.55 + 0.45 * Math.pow(c, 0.6) : 0.5 + 0.2 * Math.abs(c);
      cards[i].style.setProperty('--shade', shade.toFixed(3));
      cards[i].style.setProperty('--op', op.toFixed(3));
      if (c > bestC) { bestC = c; best = i; }
    }
    if (best !== drum.idx) {
      if (drum.idx >= 0) { cards[drum.idx].classList.remove('is-front'); cards[drum.idx].setAttribute('aria-hidden', 'true'); }
      drum.idx = best;
      cards[best].classList.add('is-front'); cards[best].removeAttribute('aria-hidden');
      if (nowEl) nowEl.textContent = String(best + 1).padStart(2, '0');
      if (nameEl) nameEl.textContent = names[best];
    }
  }
  if (drum.active) cards.forEach(function (c) { c.setAttribute('aria-hidden', 'true'); });

  /* ---------------------------------------------------------------- proof: click path reveal */
  var proof = $('[data-proof]');
  var figs = proof ? $$('[data-fig]', proof) : [], srcs = proof ? $$('[data-src]', proof) : [];
  var pPath = $('[data-proof-path]'), pBg = $('[data-proof-bg]'), dotA = $('[data-proof-a]'), dotB = $('[data-proof-b]');
  var proofKey = 'value', proofShown = false;
  srcs.forEach(function (s) { $$('tbody tr', s).forEach(function (tr, i) { tr.style.setProperty('--ri', i); }); });

  function roundedPath(pts, r) {
    var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (var i = 1; i < pts.length - 1; i++) {
      var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      var d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      if (d1 < 0.5 || d2 < 0.5) continue;
      var rr = Math.min(r, d1 / 2, d2 / 2);
      var ax = p1[0] - (p1[0] - p0[0]) / d1 * rr, ay = p1[1] - (p1[1] - p0[1]) / d1 * rr;
      var bx = p1[0] + (p2[0] - p1[0]) / d2 * rr, by = p1[1] + (p2[1] - p1[1]) / d2 * rr;
      d += ' L' + ax.toFixed(1) + ',' + ay.toFixed(1) + ' Q' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' ' + bx.toFixed(1) + ',' + by.toFixed(1);
    }
    var last = pts[pts.length - 1];
    return d + ' L' + last[0].toFixed(1) + ',' + last[1].toFixed(1);
  }
  function proofRoute(key) {
    var fig = figs.filter(function (f) { return f.dataset.fig === key; })[0];
    var src = srcs.filter(function (s) { return s.dataset.src === key; })[0];
    var pr = proof.getBoundingClientRect(), fr = fig.getBoundingClientRect(), sr = src.getBoundingClientRect();
    var sx = fr.right - pr.left, sy = fr.top + fr.height / 2 - pr.top;
    var title = src.querySelector('.src__title').getBoundingClientRect();
    if (sr.left >= fr.right - 2) {
      var ex = sr.left - pr.left, ey = title.top + title.height / 2 - pr.top;
      var mx = sx + (ex - sx) * 0.42;
      return [[sx, sy], [mx, sy], [mx, ey], [ex, ey]];
    }
    // Stacked (narrow screens): run down the right gutter and enter the source from its right edge.
    var gx = Math.min(pr.width + 12, sx + 12);
    var ey2 = title.top + title.height / 2 - pr.top;
    var ex2 = sr.right - pr.left;
    return [[sx, sy], [gx, sy], [gx, ey2], [ex2, ey2]];
  }
  function proofDraw(key, animate) {
    var pts = proofRoute(key);
    var d = roundedPath(pts, 16);
    pBg.setAttribute('d', d); pPath.setAttribute('d', d);
    var L = pPath.getTotalLength();
    var a = pts[0], b = pts[pts.length - 1];
    dotA.setAttribute('cx', a[0]); dotA.setAttribute('cy', a[1]);
    dotB.setAttribute('cx', b[0]); dotB.setAttribute('cy', b[1]);
    pPath.style.transition = 'none';
    pPath.style.strokeDasharray = L + ' ' + L;
    if (!animate || reduced) { pPath.style.strokeDashoffset = '0'; dotB.style.opacity = '1'; dotA.style.opacity = '1'; return; }
    pPath.style.strokeDashoffset = String(L);
    dotB.style.transition = 'none'; dotB.style.opacity = '0';
    pPath.getBoundingClientRect();
    pPath.style.transition = 'stroke-dashoffset 620ms cubic-bezier(0.2, 0, 0, 1)';
    pPath.style.strokeDashoffset = '0';
    setTimeout(function () { dotB.style.transition = 'opacity 160ms'; dotB.style.opacity = '1'; }, 560);
  }
  function proofSelect(key, animate) {
    proofKey = key;
    figs.forEach(function (f) { var on = f.dataset.fig === key; f.classList.toggle('is-active', on); f.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    srcs.forEach(function (s) { s.classList.toggle('is-active', s.dataset.src === key); });
    proofDraw(key, animate);
  }
  figs.forEach(function (f) {
    f.addEventListener('click', function () { if (f.dataset.fig !== proofKey || !proofShown) { proofShown = true; proofSelect(f.dataset.fig, true); } });
  });
  if (proof) {
    // Hide the first source until the section is seen, then draw its path.
    srcs.forEach(function (s) { s.classList.remove('is-active'); });
    pPath.style.strokeDashoffset = '9999'; pPath.style.strokeDasharray = '9999 9999';
    dotB.style.opacity = '0';
    var pio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting || proofShown) return;
        proofShown = true; pio.disconnect();
        setTimeout(function () { proofSelect(proofKey, true); }, reduced ? 0 : 650);
      });
    }, { threshold: 0.35 });
    pio.observe(proof);
  }

  /* ---------------------------------------------------------------- chat typing */
  var chat = $('[data-chat]');
  if (chat) {
    var chatText = $('[data-chat-text]', chat), full = chatText.textContent;
    if (reduced) chat.classList.add('is-typed');
    else {
      chatText.textContent = '';
      var caret = document.createElement('span'); caret.className = 'caret'; chatText.appendChild(caret);
      var cio = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (!e.isIntersecting) return;
          cio.disconnect();
          var i = 0, node = document.createTextNode('');
          chatText.insertBefore(node, caret);
          setTimeout(function tick() {
            i += 2;
            node.textContent = full.slice(0, i);
            if (i < full.length) setTimeout(tick, 16);
            else { caret.remove(); chat.classList.add('is-typed'); }
          }, 700);
        });
      }, { threshold: 0.5 });
      cio.observe(chat);
    }
  }

  /* ---------------------------------------------------------------- phone swatches */
  var phone = $('[data-phone]');
  $$('[data-swatch]').forEach(function (b, i, all) {
    b.addEventListener('click', function () {
      all.forEach(function (o) { o.classList.toggle('is-on', o === b); o.setAttribute('aria-checked', o === b ? 'true' : 'false'); });
      phone.style.setProperty('--brand', b.dataset.swatch);
    });
    b.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      var n = all[(i + k + all.length) % all.length]; n.focus(); n.click();
    });
  });

  /* ---------------------------------------------------------------- count-ups */
  function fmt(v, kind) {
    if (kind === 'pct') { var r = Math.round(v); return r === 0 ? '0%' : (r < 0 ? '−' : '+') + Math.abs(r) + '%'; }
    if (kind === 'lakh') return '₹' + v.toFixed(1) + ' lakh';
    return String(v);
  }
  var countIO = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      var el = e.target, to = parseFloat(el.dataset.count), kind = el.dataset.format, t0 = performance.now();
      if (reduced) return;
      (function step(now) {
        var k = clamp((now - t0) / 900, 0, 1), v = to * (1 - Math.pow(1 - k, 3));
        el.textContent = fmt(v, kind);
        if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(to, kind);
      })(t0);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(function (el) { countIO.observe(el); });

  /* ---------------------------------------------------------------- before / after (clip-path) */
  var TASKS = [
    ['Collecting and chasing statements', 120, 10], ['Retyping data', 240, 15], ['Checks and reconciliation', 180, 30],
    ['AIF notices', 60, 10], ['Rebalancing reviews', 100, 20], ['Orders and confirmations', 60, 12],
    ['Quarterly reports and decks', 300, 60], ['Meeting prep and notes', 200, 40], ['Compliance, SEBI and tax', 120, 25]
  ];
  var MAXW = 84; // % of the track for 300 h
  var cmp = $('[data-compare]');
  if (cmp) {
    var lb = $('[data-layer-before]', cmp), la = $('[data-layer-after]', cmp), track = $('[data-compare-track]', cmp);
    var range = $('[data-compare-range]', cmp), totalEl = $('[data-compare-total]', cmp), stateEl = $('[data-compare-state]', cmp);
    var tbody = $('[data-compare-table]', cmp);
    TASKS.forEach(function (t) {
      var bw = t[1] / 300 * MAXW, aw = t[2] / 300 * MAXW;
      lb.insertAdjacentHTML('beforeend', '<div class="crow" data-label="' + t[0] + '"><span class="crow__bar" style="width:' + bw + '%"></span><span class="crow__v">' + t[1] + ' h</span></div>');
      la.insertAdjacentHTML('beforeend', '<div class="crow" data-label="' + t[0] + '"><span class="crow__ghost" style="width:' + bw + '%"></span><span class="crow__bar" style="width:' + aw + '%"></span><span class="crow__v">' + t[2] + ' h</span></div>');
      tbody.insertAdjacentHTML('beforeend', '<tr><th scope="row">' + t[0] + '</th><td>' + t[1] + ' h</td><td>' + t[2] + ' h</td></tr>');
    });
    var setX = function (x) {
      track.style.setProperty('--x', x + '%');
      var total = 0;
      TASKS.forEach(function (t) {
        var bw = t[1] / 300 * MAXW, aw = t[2] / 300 * MAXW;
        var f = clamp((x - aw) / (bw - aw), 0, 1);
        total += t[1] - (t[1] - t[2]) * f;
      });
      total = Math.round(total);
      totalEl.textContent = inr.format(total);
      stateEl.textContent = total >= 1380 ? 'before' : total <= 222 ? 'with Finance AI OS' : '';
      range.setAttribute('aria-valuetext', inr.format(total) + ' hours a quarter');
      cmp.classList.toggle('at-start', x < 8); cmp.classList.toggle('at-end', x > 92);
    };
    range.addEventListener('input', function () { swept = true; setX(parseFloat(range.value)); });
    var swept = false;
    setX(reduced ? 100 : 0); range.value = reduced ? 100 : 0;
    var sio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting || swept || reduced) return;
        sio.disconnect();
        var t0 = performance.now();
        (function sweep(now) {
          if (swept) return;
          var k = clamp((now - t0) / 1800, 0, 1), x = easeInOut(k) * 100;
          setX(x); range.value = x;
          if (k < 1) requestAnimationFrame(sweep); else swept = true;
        })(t0);
      });
    }, { threshold: 0.55 });
    sio.observe(track);
  }

  /* ---------------------------------------------------------------- measurements */
  var M = {};
  var ai = $('[data-ai]'), aiInner = $('[data-ai-inner]');
  var phoneWrap = $('[data-phone-wrap]'), mark = $('[data-mark]');
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    if (hero) M.hero = { top: pageTop(hero), h: hero.offsetHeight };
    if (merge) M.merge = { top: pageTop(merge), h: merge.offsetHeight };
    if (plat) M.plat = true;
    if (man) M.man = { top: pageTop(man), h: man.offsetHeight };
    if (steps) M.steps = { top: pageTop(steps), h: steps.offsetHeight };
    if (drumSec) M.drum = { top: pageTop(drumSec), h: drumSec.offsetHeight };
    if (ai) M.ai = { top: pageTop(ai), h: ai.offsetHeight };
    if (phoneWrap) M.phone = { top: pageTop(phoneWrap), h: phoneWrap.offsetHeight };
    if (mark) M.mark = { top: pageTop(mark), h: mark.offsetHeight || 400 };
    M.doc = document.documentElement.scrollHeight;
    M.sections = sections.map(function (s) { return s ? pageTop(s) : 0; });
    drumGeom();
    heroMeasure();
    platMeasure();
    if (proofShown) proofDraw(proofKey, false);
    if (pendingClip.length) checkClips();
  }

  /* ---------------------------------------------------------------- the loop */
  var lastY = -1, lastNavY = window.scrollY, lastT = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    var y = window.scrollY, moved = y !== lastY;

    if (moved) {
      if (pendingClip.length) checkClips();
      // nav
      nav.classList.toggle('is-solid', y > 8);
      var dy = y - lastNavY;
      if (Math.abs(dy) > 6) {
        if (dy > 0 && y > vh * 1.1 && !(menuBtn && menuBtn.getAttribute('aria-expanded') === 'true')) nav.classList.add('is-hidden');
        else if (dy < 0) nav.classList.remove('is-hidden');
        lastNavY = y;
      }
      if (y < vh * 0.5) nav.classList.remove('is-hidden');
      bar.style.transform = 'scaleX(' + clamp(y / Math.max(1, M.doc - vh), 0, 1).toFixed(4) + ')';
      var cur = -1;
      M.sections.forEach(function (t, i) { if (y + vh * 0.4 >= t) cur = i; });
      navLinks.forEach(function (a, i) { a.classList.toggle('is-current', i === cur); });

      // hero
      if (M.hero) {
        heroP = clamp(y / Math.max(1, M.hero.h - vh), 0, 1);
        hero.style.setProperty('--hero-p', heroP.toFixed(3));
        heroDirty = true;
      }

      // the problem: tools gather into one (only while the scene is near, plus once more to settle at either end)
      if (M.merge && !reduced) {
        var mp0 = clamp((y - M.merge.top) / Math.max(1, M.merge.h - vh), 0, 1);
        if (mp0 !== mergeP) { mergeP = mp0; mergeFrame(mp0); }
      }
      // the product: which part is being read
      if (M.plat) platScroll();

      // manifesto
      if (M.man && manWords.length && !reduced) {
        var start = vh * 0.84, end = vh * 0.42;
        var mp = clamp((y + start - M.man.top) / (M.man.h + start - end), 0, 1);
        var lit = Math.round(mp * manWords.length);
        if (lit !== manLit) { manWords.forEach(function (w, i) { w.classList.toggle('on', i < lit); }); manLit = lit; }
      }

      // steps line
      if (M.steps) {
        var sp = reduced ? 1 : clamp((y + vh * 0.85 - M.steps.top) / (vh * 0.45), 0, 1);
        steps.style.setProperty('--steps-p', sp.toFixed(3));
        stepEls.forEach(function (s, i) { s.classList.toggle('is-lit', sp >= i / 3 - 0.001); });
      }

      // AI circle reveal: a circle grows from the band's top edge until it covers everything in view.
      if (M.ai && !reduced) {
        var aTop = M.ai.top - y;
        var depth = clamp(vh - aTop, 0, M.ai.h);
        var ap = clamp((vh - aTop) / (vh * 0.92), 0, 1);
        if (ap >= 1) aiInner.style.clipPath = 'none';
        else {
          var full = Math.sqrt(vw * vw / 4 + depth * depth) + 80;
          var R = full * (1 - Math.pow(1 - ap, 2.4));
          aiInner.style.clipPath = 'circle(' + R.toFixed(1) + 'px at 50% 0px)';
        }
      }

      // phone tilt
      if (M.phone && phone && !reduced) {
        var pp = clamp((y + vh - M.phone.top) / (vh + M.phone.h), 0, 1);
        var k = vw < 900 ? 0.5 : 1;
        phone.style.setProperty('--ry', ((-18 + pp * 24) * k).toFixed(2) + 'deg');
        phone.style.setProperty('--rx', ((7 - pp * 8) * k).toFixed(2) + 'deg');
      }

      // 3D mark drift
      if (M.mark && mark && !reduced) {
        var mp2 = clamp((y + vh - M.mark.top) / (vh + M.mark.h), 0, 1);
        mark.style.setProperty('--mark-y', ((0.5 - mp2) * 50).toFixed(1) + 'px');
      }
      lastY = y;
    }

    // hero: the pointer parallax eases every frame; the scroll part is applied with it
    if (M.hero && !reduced && y < M.hero.top + M.hero.h) {
      var pe = 1 - Math.pow(1 - 0.07, dt * 60);
      var nx = par.x + (par.tx - par.x) * pe, ny = par.y + (par.ty - par.y) * pe;
      if (Math.abs(nx - par.x) > 0.0004 || Math.abs(ny - par.y) > 0.0004) { par.x = nx; par.y = ny; heroDirty = true; }
      if (heroDirty) { heroFrame(heroP); heroDirty = false; }
    }

    // the product: the slabs ease apart
    if (M.plat && Math.abs(gap.t - gap.v) > 0.05) {
      gap.v += (gap.t - gap.v) * (1 - Math.pow(1 - 0.1, dt * 60));
      stackEl.style.setProperty('--gap', gap.v.toFixed(2) + 'px');
    }

    // cylinder (eases even when scroll is still)
    if (drum.active && M.drum) {
      var p = clamp((y - M.drum.top) / Math.max(1, M.drum.h - vh), 0, 1);
      var raw = p * (N - 1);
      var i0 = Math.floor(raw), f = raw - i0;
      drum.x = drum.dragging ? raw : i0 + smooth(0.18, 0.82, f);
      drum.target = -drum.x * STEP;
      var kf = 1 - Math.pow(1 - 0.16, dt * 60);
      var next = drum.rot + (drum.target - drum.rot) * kf;
      if (Math.abs(next - drum.rot) > 0.001 || moved) { drum.rot = next; drumRender(); }
      if (drumBar && moved) drumBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
  }

  measure();
  if (drum.active) drumRender();
  requestAnimationFrame(loop);

  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); lastY = -1; }, 120); });
  window.addEventListener('load', function () { measure(); lastY = -1; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); lastY = -1; });
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(function () { measure(); lastY = -1; }, 120); });
    ro.observe(document.body);
  }
})();
