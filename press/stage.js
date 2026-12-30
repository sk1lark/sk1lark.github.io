/* stage.js: what every page shares. One canvas behind the page, the scroll, the pointer,
   and the flowers that grow from the writing. Needs press.js. */
'use strict';
const Stage = (() => {
  const root = document.documentElement;
  const $ = (s, e = document) => e.querySelector(s);
  const $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ramp = (x, a, b) => clamp((x - a) / (b - a));
  const ease = (t) => t * t * (3 - 2 * t);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FONT = '"Special Gothic"';

  /* A print is [style, ground, ink, scale].
     styles: 0 radiograph on paper, 1 radiograph, 2 halftone, 3 pixels, 4 words, 5 lines, 6 two-tone, 7 photocopy, 8 photograph, 9 nothing
     inks:   0 paper, 1 black, 2 red, 3 lilac, 4 white, 5 pink, 6 ghost */
  const XRAY = [1, 1, 1, 1];
  const INKS = ['#dcdad6', '#080808', '#ed2412', '#c2c9fb', '#fbfaf6'];

  /* ---- one flower for each piece ----
     print: how its poster is printed. paper: how it is printed beside the text. k: how dark.
     c: colors, from the throat of the flower to its tips, for the radiographs. hang: upside down.
     wide and tall: distance, place on the screen, how far it turns and tips while you scroll. */
  const PLAIN = [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1]
  ];
  const COOL = [
    [0.9, 0.95, 1],
    [0.6, 0.75, 1],
    [0.7, 0.8, 1]
  ];
  const PIECES = {
    'malahat-physics': {
      print: XRAY,
      c: [
        [1, 0.35, 0.55],
        [0.5, 0.38, 1],
        [0.42, 0.6, 1]
      ],
      wide: { z: 3.7, sx: 0.36, sy: 0.12, yaw: [-0.5, 0.55], pitch: [0.08, 0.5] },
      tall: { z: 5.7, sx: 0.04, sy: 0.04, yaw: [-0.5, 0.55], pitch: [0.1, 0.5] }
    },
    'terrain-poems': {
      print: [2, 2, 1, 1.45],
      paper: [2, 0, 2, 1.1],
      k: 1.5,
      wide: { z: 3.9, sx: 0.5, sy: -0.26, yaw: [0.4, -0.6], pitch: [0.5, 1.2] },
      tall: { z: 6.3, sx: 0.18, sy: -0.44, yaw: [0.4, -0.6], pitch: [0.3, 0.75] }
    },
    'before-the-water-gets-warm': {
      print: [0, 0, 1, 1],
      c: [
        [1, 1, 1],
        [1, 1, 1],
        [0.95, 0.97, 1]
      ],
      hang: Math.PI - 0.42,
      wide: { z: 4.3, sx: 0.1, sy: 0.2, y: -0.55, yaw: [-0.4, 0.5], pitch: [-0.05, -0.3] },
      tall: { z: 5.2, sx: -0.1, sy: 0.4, y: -0.55, yaw: [-0.4, 0.5], pitch: [-0.05, -0.3] }
    },
    'let-off': {
      print: XRAY,
      c: [
        [1, 0.62, 0.22],
        [1, 0.5, 0.55],
        [0.86, 0.92, 1]
      ],
      wide: { z: 4.0, sx: 0.1, sy: 0.3, yaw: [-0.6, 0.6], pitch: [0.12, 0.8] },
      tall: { z: 5.8, sx: 0, sy: 0.06, yaw: [-0.6, 0.6], pitch: [0.12, 0.8] }
    },
    'youngarts-reading': {
      print: [3, 3, 1, 1.05],
      paper: [3, 0, 1, 0.8],
      k: 1.9,
      wide: { z: 3.5, sx: 0.44, sy: -0.34, yaw: [0.7, -0.5], pitch: [0.1, 0.45] },
      tall: { z: 4.9, sx: 0.1, sy: -0.36, yaw: [0.7, -0.5], pitch: [0.1, 0.45] }
    },
    'furrow-and-reed': {
      print: [4, 0, 1, 1.3],
      k: 2.6,
      wide: { z: 3.3, sx: -0.42, sy: 0.02, yaw: [-0.8, 0.4], pitch: [0.25, 0.85] },
      tall: { z: 5.0, sx: 0, sy: 0.02, yaw: [-0.8, 0.4], pitch: [0.25, 0.85] }
    },
    'who-gets-to-explain-the-silence': {
      print: [5, 2, 4, 1.15],
      k: 1.7,
      wide: { z: 3.5, sx: 0.46, sy: 0.1, yaw: [0.5, -0.5], pitch: [0.2, 0.9] },
      tall: { z: 5.2, sx: 0.4, sy: 0.04, yaw: [0.5, -0.5], pitch: [0.2, 0.9] }
    },
    'essay-application': { print: [2, 3, 1, 1.5], paper: [2, 0, 1, 1.05] },
    'essay-cozy': { print: [3, 2, 4, 1.15], paper: [3, 0, 2, 0.8], k: 1.9 },
    'essay-lore-friendship': { print: [4, 1, 4, 1.5], paper: [2, 0, 1, 1.05], k: 2.6 },
    'saw-whet': { print: [0, 4, 1, 1] },
    'last-photograph-of-god': { print: [2, 1, 3, 1.05], paper: [2, 0, 1, 0.9] },
    'sky-a-body-back': { print: [2, 3, 2, 1.45], paper: [2, 0, 2, 1.05] },
    ephemeris: {
      print: XRAY,
      c: [
        [1, 0.78, 0.4],
        [0.62, 0.74, 1],
        [0.45, 0.62, 1]
      ]
    },
    consideration: { print: [2, 1, 2, 1.45], paper: [2, 0, 1, 1.05] },
    'ophelia-play': { print: [5, 3, 1, 1.1], k: 1.7 },
    'last-bus-telegraph': { print: [5, 1, 4, 1.15], k: 1.7 },
    'falling-stars-of-steel': { print: [3, 1, 2, 1.1], paper: [3, 0, 2, 0.8], k: 1.9 },
    'symphony-of-everything': { print: [7, 2, 1, 1], paper: [7, 0, 1, 1], k: 1.1 },
    'novella-gabe': { print: [6, 3, 2, 1], paper: [2, 0, 2, 1.05] },
    'relative-light-units': {
      print: XRAY,
      c: [
        [0.75, 1, 0.8],
        [0.45, 0.95, 0.9],
        [0.5, 0.75, 1]
      ]
    },
    slavyanka: { print: [7, 0, 1, 1], paper: [7, 0, 1, 1], k: 1.1 },
    ame: { print: [4, 2, 1, 1.5], k: 2.6 },
    'about-interview': { print: [2, 0, 2, 1.5], paper: [2, 0, 2, 1.05] },
    'vitae-honors': {
      print: XRAY,
      c: [
        [1, 0.6, 0.2],
        [1, 0.8, 0.5],
        [0.9, 0.94, 1]
      ]
    },
    'vitae-publications': { print: [2, 2, 4, 1.45], paper: [2, 0, 1, 1.05] },
    'vitae-education-music': { print: [5, 1, 4, 1.1], k: 1.7 }
  };
  for (const F of Object.values(PIECES)) {
    F.c = F.c || (F.print[0] < 2 ? COOL : PLAIN);
    F.k = F.k || 1.5;
    F.paper = F.paper || [0, 0, 1, 1];
    /* the petal being read is printed in a second ink */
    F.spot = F.print[1] === 2 ? (F.print[2] === 1 ? 4 : 1) : F.print[2] === 2 ? 1 : 2;
    F.paperSpot = F.paper[2] === 2 ? 1 : 2;
    F.wide = F.wide || { z: 3.6, sx: 0.42, sy: 0.06, yaw: [-0.5, 0.55], pitch: [0.12, 0.6] };
    F.tall = F.tall || { z: 5.6, sx: 0.06, sy: 0.04, yaw: [-0.5, 0.55], pitch: [0.12, 0.6] };
  }

  const S = {
    root,
    $,
    $$,
    clamp,
    lerp,
    ramp,
    ease,
    still,
    XRAY,
    INKS,
    PIECES,
    W: 0,
    H: 0,
    stageH: 0,
    d: 1,
    small: false,
    tick: 0,
    now: 0,
    dt: 0.016,
    sy: scrollY,
    vel: 0,
    mx: 0,
    my: 0,
    lens: 0,
    lensX: 0,
    lensY: 0,
    stale: true,
    scenes: [],
    draw: {},
    measured: [],
    before: [],
    planted: {}
  };
  const canvas = $('#press');
  const P = (S.P = canvas ? Press(canvas) : null);
  S.giveUp = () => {
    root.classList.remove('wait', 'pressed');
    root.classList.add('no-press');
    dead = true;
  };
  let dead = false;
  if (!P) {
    S.giveUp();
    return S;
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    S.giveUp();
  });

  /* ---- the size of things ---- */
  const stacked = matchMedia('(max-width:820px),(max-width:1180px) and (max-aspect-ratio:1/1)'); /* the same as in styles.css */
  let cap = 2;
  /* the tallest the window gets, so that phones do not resize the picture when their toolbars slide away */
  const probe = document.createElement('i'),
    probeSmall = document.createElement('i');
  const hidden = 'position:absolute;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:100vh;height:';
  probe.style.cssText = hidden + '100lvh';
  probeSmall.style.cssText = hidden + '100svh';
  document.body.append(probe, probeSmall);
  function measure() {
    S.stale = false;
    S.W = root.clientWidth;
    S.H = Math.round(probe.getBoundingClientRect().height) || innerHeight;
    S.stageH = Math.round(probeSmall.getBoundingClientRect().height) || innerHeight;
    S.small = stacked.matches;
    S.d = Math.min(devicePixelRatio || 1, cap, Math.sqrt(6.5e6 / (S.W * S.H))); /* very large screens do not need every pixel */
    canvas.style.width = S.W + 'px';
    canvas.style.height = S.H + 'px';
    P.size(Math.round(S.W * S.d), Math.round(S.H * S.d), S.d);
    S.scenes = $$('[data-scene]').map((el) => {
      const r = el.getBoundingClientRect();
      return { el, kind: el.dataset.scene, top: r.top + scrollY, h: r.height, piece: el.dataset.piece };
    });
    S.measured.forEach((f) => f());
  }

  /* yaw, pitch, distance z, the point looked at (x, y, tz), field of view f, and where on the screen that point lands (sx, sy) */
  S.camera = (o) => {
    const f = o.f || 0.5,
      aspect = P.W / P.H,
      tz = o.tz || 0;
    const z = o.fit ? Math.max(o.z, o.fit / (2 * Math.tan(f / 2) * aspect)) : o.z;
    const eye = [o.x + Math.sin(o.yaw) * Math.cos(o.pitch) * z, o.y + Math.sin(o.pitch) * z, tz + Math.cos(o.yaw) * Math.cos(o.pitch) * z];
    const proj = M4.persp(f, aspect, o.near || 0.05, o.near ? o.near * 4 : 60);
    proj[8] = -(o.sx || 0);
    proj[9] = -(o.sy || 0);
    return { eye, VP: M4.mul(proj, M4.look(eye, [o.x, o.y, tz], [0, 1, 0])) };
  };
  S.at = (x, z = 0, ry = 0, y = 0) => M4.trs([x, y, z], ry, 1);
  S.region = (s) => {
    const y0 = s.top - S.sy;
    P.region(Math.max(0, y0) * S.d, Math.min(S.H, y0 + s.h) * S.d);
  };

  /* a round reading lens that follows the mouse and shows another print */
  let overText = true,
    tmx = 0,
    tmy = 0;
  S.glass = (r = S.small ? 70 : 118) => (S.lens > 0.01 ? [S.lensX * S.d, S.lensY * S.d, S.lens * r * S.d] : [0, 0, 0]);
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      tmx = (e.clientX / innerWidth) * 2 - 1;
      tmy = (e.clientY / innerHeight) * 2 - 1;
      S.lensX = e.clientX;
      S.lensY = e.clientY;
      const poster = e.target.closest('.poster a,.next-piece');
      overText = !!e.target.closest(
        poster ? 'h2,h3,p' : 'a,button,summary,input,.bio,.project-text,.cv-text,.footer-grid,.credits,.reader-prose,.archive-list,.vitae-content'
      );
    },
    { passive: true }
  );
  document.addEventListener('mouseleave', () => {
    overText = true;
    tmx = tmy = 0;
  });

  /* ---- petals: one for each paragraph, stanza, line or sentence, whichever the piece is made of ---- */
  const textOf = (n) =>
    n.nodeType === 3
      ? n.data
      : n.tagName === 'BR'
        ? ' '
        : [...n.childNodes].map(textOf).join('') + (n.classList?.contains('speaker-cue') ? ': ' : '');
  const clean = (n) => textOf(n).replace(/\s+/g, ' ').trim();
  S.parts = (prose) => {
    const each = (list) => list.map((el) => ({ el, text: clean(el) })).filter((p) => p.text.length > 24);
    const stanzas = each($$('.verse-stanza', prose)),
      lines = $$('.verse-line', prose)
        .map((el) => ({ el, text: clean(el) }))
        .filter((p) => p.text);
    const paragraphs = each($$('p', prose));
    if (stanzas.length > 2) return { unit: 'Stanza', items: stanzas };
    if (lines.length > 2) return { unit: 'Line', items: lines };
    if (paragraphs.length > 2) return { unit: 'Paragraph', items: paragraphs };
    return {
      unit: 'Sentence',
      items: paragraphs.flatMap((p) =>
        (p.text.match(/[^.!?]+[.!?]+[”"’)]*\s*|[^.!?]+$/g) || [p.text]).map((s, i, all) => ({ el: p.el, text: s.trim(), from: i / all.length }))
      )
    };
  };
  const opening = (t) => (t.length < 170 ? t : t.slice(0, t.lastIndexOf(' ', 160)).replace(/[\s,;:.—-]+$/, '') + '…');
  S.grow = (slug, parts) => {
    if (!parts.items.length) return;
    P.grow(
      slug,
      parts.items.map((p) => p.text),
      FONT
    );
    S.planted[slug] = { unit: parts.unit, text: parts.items.map((p) => opening(p.text)) };
  };
  const asked = {},
    here = location.pathname.includes('/reading/') ? '' : 'reading/';
  S.plant = (slug) => {
    if (asked[slug] || S.planted[slug]) return;
    asked[slug] = true;
    fetch(`${here}${slug}.html`)
      .then((r) => r.text())
      .then((html) => {
        S.grow(slug, S.parts($('.reader-prose', new DOMParser().parseFromString(html, 'text/html'))));
      })
      .catch(() => {
        asked[slug] = false;
      });
  };
  /* where petal i is on the screen, u of the way along it */
  S.spot = (slug, cam, M, open, i, u) => {
    const v = M4.to(cam.VP, M4.to(M, P.tip(slug, i, open, S.still ? 0 : S.now, u)).slice(0, 3));
    return [((v[0] / v[3] + 1) / 2) * S.W, ((1 - v[1] / v[3]) / 2) * S.H];
  };
  /* a line from one place on the screen to another, drawn inside an element whose corner is at [ox, oy] */
  S.leader = (line, x0, y0, x1, y1, ox = 0, oy = 0) => {
    line.style.transform = `translate(${x0 - ox}px,${y0 - oy}px) rotate(${Math.atan2(y1 - y0, x1 - x0)}rad)`;
    line.style.width = Math.hypot(x1 - x0, y1 - y0) + 'px';
  };
  S.bloom = (slug, cam, M, open, hot, write) => {
    const F = PIECES[slug];
    P.flower({ ...cam, name: slug, M, open, time: still ? 0 : S.now, c: F.c, hot, write });
  };

  /* ---- every frame ---- */
  let slow = 0,
    count = 0;
  function frame(ms) {
    if (dead) return;
    requestAnimationFrame(frame);
    if (document.hidden) return;
    if (S.stale) measure();
    const dt = (S.dt = clamp(ms / 1000 - S.now, 0.001, 0.05)),
      before = S.sy;
    S.now = ms / 1000;
    S.tick++;
    S.sy = scrollY;
    S.vel += ((S.sy - before) / dt / S.H - S.vel) * (1 - Math.exp(-dt * 7));
    S.mx += (tmx - S.mx) * (1 - Math.exp(-dt * 4));
    S.my += (tmy - S.my) * (1 - Math.exp(-dt * 4));
    S.lens += ((overText ? 0 : 1) - S.lens) * (1 - Math.exp(-dt * 10));
    S.before.forEach((f) => f());
    let top = null;
    for (const s of S.scenes) {
      const y0 = s.top - S.sy,
        y1 = y0 + s.h;
      if (s.piece && y0 < S.H * 2.2 && y1 > -S.H) S.plant(s.piece);
      if (y1 < 1 || y0 > S.H - 1) continue;
      S.region(s);
      const p = s.h > S.H + 2 ? clamp(-y0 / (s.h - S.H)) : 0,
        e = clamp(1 - y0 / S.H);
      const look = S.draw[s.kind](p, e, s); /* returns the print it used */
      if (y0 < 34 && y1 > 34) top = look;
    }
    P.region();
    /* the header takes its colors from the poster under it */
    if (top && String(top) !== S.top) {
      S.top = String(top);
      root.classList.toggle('on-dark', top[1] === 1);
      root.classList.toggle('on-red', top[1] === 2);
      root.classList.toggle('on-busy', top[0] === 4 || top[0] === 5);
      root.style.setProperty('--ground', INKS[top[1]]);
    }
    /* slower machines get a slightly softer picture, never a slower one */
    count++;
    slow = slow * 0.95 + dt * 0.05;
    if (count > 90 && slow > 0.028 && cap > 0.8) {
      cap = Math.max(0.8, S.d * 0.78);
      count = 0;
      slow = 0.016;
      S.stale = true;
    }
  }
  S.start = () => {
    S.now = performance.now() / 1000;
    root.classList.remove('wait');
    root.classList.add('pressed');
    requestAnimationFrame(frame);
  };

  /* ---- things to fetch ---- */
  const base = new URL('.', document.currentScript.src).href;
  S.file = (name, as) =>
    fetch(base + name).then((r) => {
      if (!r.ok) throw new Error(name);
      return r[as]();
    });
  S.font = document.fonts ? document.fonts.load(`600 30px ${FONT}`).catch(() => {}) : Promise.resolve();
  S.setText = (lines, stream) => P.setText(lines, stream, FONT);
  S.loadTigress = () =>
    Promise.all([
      S.file('tigress.json?v=2', 'json'),
      S.file('tigress.bin?v=2', 'arrayBuffer'),
      S.file('bones.json?v=2', 'json'),
      S.file('bones.bin?v=2', 'arrayBuffer'),
      S.file('stripes.json?v=2', 'json'),
      S.file('stripes.bin?v=2', 'arrayBuffer'),
      S.file('lines.json', 'json'),
      S.font
    ]).then(([body, mesh, bones, strips, stripes, bands, writing]) => {
      P.loadTigress(body, mesh, bones, strips, stripes, bands);
      S.setText(writing.lines, writing.stream);
    });

  let timer = 0;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      S.stale = true;
    }, 140);
  };
  addEventListener('resize', later);
  addEventListener('load', later);
  if ('ResizeObserver' in window) new ResizeObserver(later).observe($('#main'));
  return S;
})();
