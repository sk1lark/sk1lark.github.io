/* home.js: the home page. Which poster is on screen, and what the scroll does to it. Needs press.js and stage.js. */
'use strict';
(() => {
  const S = Stage;
  if (!S.P) return;
  const { P, $, $$, clamp, lerp, ramp, ease, still, XRAY, PIECES } = S;
  const RED = 2,
    OVER_RED = [1, RED, 1, 1];
  const PHOTO = [6, 1, 1, 2];
  const PRINTS = [
    [2, 2, 1, 1.35],
    XRAY,
    [3, 3, 1, 1.2],
    [4, 1, 4, 1.5],
    [5, 2, 4, 1.25],
    [6, 3, 2, 1],
    [2, 1, 4, 1.35],
    [3, 1, 2, 1.2],
    [4, 2, 1, 1.5],
    [0, 4, 1, 1]
  ];
  const notes = new Map();
  let letters = [],
    twelve = [],
    run = 0,
    rest = 0,
    started = 0;

  /* ---- masks that depend on the size of the window ---- */
  S.measured.push(() => {
    const { small, d, stageH } = S,
      W = P.W;
    /* the name */
    const c = document.createElement('canvas');
    c.width = W;
    c.height = P.H;
    const side = (small ? 14 : 20) * d,
      top = (small ? 88 : 66) * d,
      foot = $('.hero-foot').offsetHeight * d + side + (small ? 6 : 12) * d;
    letters = blockType(
      c,
      S.W < 620 ? ['HAY', 'DEN', 'PARK'] : ['HAYDEN', 'PARK'],
      { x: side, y: top, w: W - 2 * side, h: stageH * d - top - foot },
      (small ? 5 : 7) * d
    );
    letters.mid = (top + (stageH * d - foot)) / 2 / P.H;
    P.setType(c);
    /* twelve frames */
    const cols = small ? 3 : 4,
      rows = 12 / cols,
      gap = (small ? 4 : 7) * d;
    const w = (W - gap * (cols + 1)) / cols,
      h = (stageH * d - gap * (rows + 1)) / rows;
    twelve = Array.from({ length: 12 }, (_, i) => [gap + (i % cols) * (w + gap), gap + Math.floor(i / cols) * (h + gap), w, h]);
    notes.forEach((n) => {
      n.size = null;
    });
  });

  /* ---- the petal being read, and the line drawn to it ---- */
  function note(s) {
    let n = notes.get(s.piece);
    if (n) return n;
    const box = document.createElement('p'),
      line = document.createElement('i'),
      a = $('a', s.el);
    box.className = 'petal-note';
    line.className = 'leader';
    box.innerHTML = '<b></b><span></span>';
    box.setAttribute('aria-hidden', 'true');
    line.setAttribute('aria-hidden', 'true');
    a.append(box, line);
    n = { a, box, line, label: $('b', box), text: $('span', box), i: -1, was: -1, t: 1 };
    notes.set(s.piece, n);
    return n;
  }
  function read(s, cam, M, open, p) {
    const F = P.flowers[s.piece],
      words = S.planted[s.piece];
    if (!F || !words) return [-1, -1, 0];
    const n = note(s),
      steps = Math.min(F.n, 5),
      step = Math.min(steps - 1, Math.floor(p * steps));
    let i = steps > 1 ? Math.round((step * (F.n - 1)) / (steps - 1)) : 0;
    if (S.lens > 0.5) {
      /* a pointer picks the nearest petal instead */
      let best = 130;
      for (let k = 0; k < F.n; k++)
        for (const u of [0.45, 0.75]) {
          const q = S.spot(s.piece, cam, M, open, k, u),
            r = Math.hypot(q[0] - S.lensX, q[1] - S.lensY);
          if (r < best) {
            best = r;
            i = k;
          }
        }
    }
    if (i !== n.i) {
      n.was = n.i;
      n.i = i;
      n.t = still || n.was < 0 ? 1 : 0;
      n.label.textContent = `${words.unit} ${i + 1} of ${F.n}`;
      n.text.textContent = words.text[i];
      n.size = null;
    }
    n.t = Math.min(1, n.t + S.dt * 4);
    n.size = n.size || [n.box.offsetLeft, n.box.offsetTop, n.box.offsetWidth, n.label.offsetHeight];
    const [x, y, w, h] = n.size,
      r = n.a.getBoundingClientRect(),
      q = S.spot(s.piece, cam, M, open, i, 0.72);
    S.leader(n.line, r.left + (q[0] - r.left < x + w / 2 ? x : x + w), r.top + y + h - 1.5, q[0], q[1], r.left, r.top);
    return [n.i, n.was, n.t];
  }

  Object.assign(S.draw, {
    /* the name: ten windows on one tigress */
    hero(p) {
      const { now, small, d } = S,
        intro = still ? 1 : ease(ramp(now - started, 0.1, 1.5)),
        q = still ? Math.min(p, 0.5) : p;
      const cam = S.camera({
        yaw: 0.16 * (1 - ramp(q, 0, 0.6)) + S.mx * 0.16 + (1 - intro) * -0.9,
        pitch: 0.03 + S.my * 0.08,
        z: lerp(3, 3.3, intro),
        fit: small ? 1.7 : 2.9,
        x: small ? 0.22 : -0.16,
        y: 0.64,
        sy: (0.5 - letters.mid) * 2
      });
      P.scene({ ...cam, cats: [{ M: S.at(0), clip: 'Run', t: run }] });
      const order = [4, 0, 7, 2, 9, 5, 1, 8, 3, 6];
      const look = letters.map((_, i) => {
        const start = 0.1 + order[i % 10] * 0.042;
        return q < start ? OVER_RED : PRINTS[(i * 3 + 2 + Math.floor((q - start) / 0.11) * 7) % PRINTS.length];
      });
      if (q > 0.52) look[1] = XRAY;
      const A = letters[1],
        t = ramp(q, 0.66, 0.98); /* in through the counter of the first A */
      P.print({
        win: letters,
        look,
        base: XRAY,
        base2: [2, 0, 6, 1.4],
        wipe: ease(ramp(q, 0.14, 0.34)) * (P.H + 8 * d),
        zoom: [(A[0] + A[2] * 0.5) / P.W, (A[1] + A[3] * 0.725) / P.H, Math.exp(Math.log(70) * ease(t))],
        lens: q < 0.6 ? S.glass() : null,
        lensLook: q < 0.1 ? [4, 0, 1, 1.35] : XRAY,
        time: now
      });
      S.root.style.setProperty('--hero-ink', q < 0.3 ? '#fff' : '#080808');
      $('.hero-foot').style.opacity = 1 - ramp(p, 0.62, 0.7);
      return q < 0.16 || q > 0.8 ? XRAY : [2, 0];
    },

    /* close reading: along the stripes, past the shoulder, round to the face */
    close(p) {
      const { now, small, d } = S,
        q = still ? (p < 0.55 ? 0.2 : 1) : p;
      const keys = small
        ? [
            [0, 0, 0.03, 3.3, -0.16, 0.64, 0.5, 0, 0.12],
            [0.2, 0.24, -0.06, 1.15, -0.12, 0.74, 0.62, 0, 0.12],
            [0.4, 0.1, 0, 0.9, 0.42, 0.84, 0.62, 0, 0.12],
            [0.6, 0.82, 0.02, 1.3, 0.9, 0.96, 0.56, 0, 0.16],
            [0.8, 1.02, 0.03, 2.5, 0.72, 0.86, 0.5, 0, 0.34],
            [1, 1.16, 0.02, 2.3, 0.74, 0.88, 0.5, 0, 0.34]
          ]
        : [
            [0, 0, 0.03, 3.3, -0.16, 0.64, 0.5, 0, 0],
            [0.2, 0.24, -0.06, 0.98, -0.12, 0.74, 0.62, 0, 0],
            [0.4, 0.1, 0, 0.76, 0.42, 0.84, 0.62, 0, 0],
            [0.6, 0.82, 0.02, 1.15, 0.9, 0.96, 0.56, -0.1, 0],
            [0.8, 1.02, 0.03, 1.95, 0.72, 0.84, 0.5, -0.5, 0.04],
            [1, 1.16, 0.02, 1.78, 0.76, 0.86, 0.5, -0.52, 0.04]
          ];
      let i = 0;
      while (i < keys.length - 2 && q > keys[i + 1][0]) i++;
      const t = ease(ramp(q, keys[i][0], keys[i + 1][0])),
        k = keys[i].map((v, j) => lerp(v, keys[i + 1][j], t));
      const cam = S.camera({
        yaw: k[1] + S.mx * 0.1,
        pitch: k[2] + S.my * 0.06,
        z: k[3],
        x: k[4],
        y: k[5],
        f: k[6],
        sx: k[7],
        sy: k[8],
        fit: small ? (q < 0.1 ? 1.7 : 0) : 1.68 * ramp(q, 0.6, 0.8) /* narrow windows: step back, so that she leaves room for the quote */
      });
      const seen = ease(ramp(q, 0.52, 0.74)); /* the radiograph becomes a photograph */
      P.scene({ ...cam, solid: seen > 0, xray: seen < 1, cats: [{ M: S.at(0), clip: 'Run', t: run }] });
      P.print({ base: XRAY, base2: PHOTO, wipe: seen > 0 ? seen * (P.H + 8 * d) : -1, time: now });
      $('.stripes-note').style.opacity = ramp(p, 0.14, 0.2) * (1 - ramp(p, 0.4, 0.46));
      $('.quote').style.opacity = ramp(p, 0.68, 0.78);
      return XRAY;
    },

    /* one portrait, several readings */
    portrait(p, e) {
      const { now, small } = S,
        h = small ? Math.min(0.6, P.W / P.H) : Math.min(1, (0.62 * P.W) / P.H),
        w = (h * 0.8 * P.H) / P.W,
        x = (small ? 0.5 : 0.265) - w / 2,
        y = small ? 0.1 : 1.02 - h;
      P.photo('hayden', [x, y, w, h]);
      const box = (a, b, bw, bh) => [(x + a * w) * P.W, (y + b * h) * P.H, bw * w * P.W, bh * h * P.H];
      const u = p * 2 + e,
        sway = still ? 0 : Math.sin(now * 0.5);
      P.print({
        win: [
          box(0.02 + 0.1 * u, 0.06, 0.34, 0.17),
          box(0.6, 0.5 + 0.05 * u, 0.42, 0.2),
          box(-0.06, 0.6 - 0.06 * u, 0.3, 0.26),
          box(0.3, 0.8, 0.26 + 0.1 * u, 0.11),
          box(0.16 + 0.04 * sway, 0.345, 0.7, 0.092)
        ],
        look: [
          [4, 0, 1, 1.2],
          [5, 3, 1, 1.15],
          [3, 1, 4, 1],
          [4, 1, 4, 1.3],
          [6, 0, 1, 2]
        ],
        base: [2, RED, 1, small ? 0.95 : 1.15],
        solidType: true,
        lens: S.glass(),
        lensLook: [8, 4, 1, 1],
        time: now
      });
      return [2, RED];
    },

    /* she crosses behind the projects */
    run(p, e, s) {
      const q = clamp((S.sy + S.H - s.top) / (s.h + S.H)),
        cam = S.camera({ yaw: 0, pitch: 0.02, z: 5, x: 0, y: 0.72 });
      P.scene({ ...cam, xray: false, cats: [{ M: S.at(lerp(-5.2, 5.2, (q * 2.2) % 1)), clip: 'Run', t: run }] });
      P.print({ base: [3, 0, RED, S.small ? 0.8 : 1.1], time: S.now });
      return [3, 0];
    },

    /* the tigress again, in nothing but words */
    words(p) {
      const { small } = S;
      const cam = S.camera({
        yaw: lerp(-0.5, 0.35, p) + S.mx * 0.15,
        pitch: 0.04,
        z: 2.75,
        fit: small ? 1.9 : 0,
        x: small ? 0.2 : 0,
        y: 0.66,
        sy: small ? -0.1 : -0.22
      });
      P.scene({ ...cam, xray: false, cats: [{ M: S.at(0), clip: 'Run', t: run }] });
      P.print({ base: [4, 0, 1, small ? 1.05 : 1.25], lens: S.glass(), lensLook: [2, RED, 1, 1.1], time: S.now });
      return [4, 0];
    },

    flower(p, e, s) {
      const F = PIECES[s.piece],
        v = S.small ? F.tall : F.wide,
        inked = F.print[0] > 1,
        turn = still ? 0 : S.now * 0.03;
      const open = still ? 1 : ease(clamp(e * 0.5 + p * 0.9)),
        M = F.hang ? M4.rz(F.hang) : S.at(0);
      const cam = S.camera({
        yaw: lerp(v.yaw[0], v.yaw[1], p) + S.mx * 0.25 + turn,
        pitch: lerp(v.pitch[0], v.pitch[1], ease(clamp(e * 0.3 + p * 0.8))) + S.my * 0.1,
        z: v.z * (S.small ? 1 : Math.max(1, (1.7 * S.H) / S.W) ** 0.7),
        x: 0,
        y: v.y ?? 0.62,
        f: 0.62,
        sx: v.sx,
        sy: v.sy
      });
      S.bloom(s.piece, cam, M, open, read(s, cam, M, open, p), F.print[0] === 0 ? 0.7 : 0.5);
      if (inked) P.develop(F.k);
      P.print({ base: F.print, spot: F.spot, lens: S.glass(), lensLook: inked ? XRAY : [2, RED, 1, 1.1], time: S.now });
      return F.print;
    },

    /* the tigress in motion, twelve frames. One is reversed: it moves along as you scroll and leaves the others printed */
    frames(p) {
      const { small, d, lens, lensX, lensY } = S,
        f = 0.16,
        span = P.data.tigress.clips.Run.d,
        on = Math.floor(p * 15) - 1;
      const unit = Math.max((small ? 2.75 : 3.05) / twelve[0][2], 1.75 / twelve[0][3]),
        z = (P.H * unit) / 2 / Math.tan(f / 2);
      P.scene({
        ...S.camera({ yaw: 0, pitch: 0, z, near: z * 0.6, x: 0, y: 0, f }),
        cats: twelve.map(([x, y, w, h], i) => ({
          M: M4.trs([(x + w / 2 - P.W / 2) * unit + 0.16, (P.H / 2 - y - h / 2) * unit - 0.66, 0], (i / 11 - 0.5) * 0.9 + (p - 0.5) * 0.9, 1),
          clip: 'Run',
          t: run + (i / 12) * span,
          stripes: 0.7,
          flesh: 0.8,
          far: true
        }))
      });
      const under = lens > 0.5 ? twelve.findIndex(([x, y, w, h]) => lensX * d > x && lensX * d < x + w && lensY * d > y && lensY * d < y + h) : -1;
      const look = twelve.map((_, i) => {
        if (i === under) return XRAY;
        if (i === on) return [7, 1, 0, 1];
        if (i > on) return [7, 0, 1, 1];
        const k = PRINTS[(i * 7 + 3) % PRINTS.length];
        return [k[0], k[1], k[2], k[3] * (small ? 0.42 : 0.56)];
      });
      P.print({ win: twelve, look, solidType: true, base: [9, 1, 1, 1], time: S.now });
      return [9, look[small ? 2 : 3][1]]; /* the frame under the CV label */
    },

    /* curriculum: a running, a course */
    course(p, e) {
      const { small } = S;
      const cam = S.camera({
        yaw: lerp(0.8, 0.1, clamp(e * 0.5 + p * 0.5)) + S.mx * 0.1,
        pitch: 0.05,
        z: small ? 5.4 : 4.2,
        x: 0,
        y: 0.62,
        sx: small ? 0 : 0.42,
        sy: small ? 0.42 : 0.12
      });
      P.scene({ ...cam, solid: false, cats: [{ M: S.at(0), clip: 'Run', t: run, flesh: 0.8 }] });
      P.print({ base: [0, 0, 1, 1], time: S.now });
      return [0, 0];
    },

    /* at the end of the page she lies down */
    resting() {
      const { small } = S;
      const cam = S.camera({ yaw: (small ? 0.92 : 0.55) + S.mx * 0.14, pitch: 0.07 + S.my * 0.04, z: small ? 4.6 : 3.9, fit: small ? 0 : 3.6, x: small ? 0.42 : 0.1, y: 0.36, sx: small ? 0.1 : 0.34, sy: small ? 0.5 : 0.3 });
      P.scene({ ...cam, solid: false, cats: [{ M: S.at(0), clip: 'Rest', t: rest }] });
      P.print({ base: XRAY, time: S.now });
      return XRAY;
    }
  });

  /* she slows while you read her stripes, and speeds up when you scroll */
  S.before.push(() => {
    if (still) return;
    const c = S.scenes.find((s) => s.kind === 'close'),
      p = clamp((S.sy - c.top) / (c.h - S.H));
    const reading = ramp(p, 0.06, 0.18) * (1 - 0.6 * ramp(p, 0.6, 0.8)) * (S.sy < c.top + c.h ? 1 : 0);
    run += S.dt * lerp(0.38, 0.045, reading) * (1 + Math.min(Math.abs(S.vel), 3) * lerp(0.9, 0.3, reading));
    rest += S.dt;
  });

  /* projects come into focus from large pixels */
  if (!still)
    $$('.resolve').forEach((figure) => {
      const img = $('img', figure),
        c = document.createElement('canvas'),
        x = c.getContext('2d');
      let last = -1;
      c.setAttribute('aria-hidden', 'true');
      figure.append(c);
      const go = () => {
        const r = figure.getBoundingClientRect(),
          t = ramp(r.top, innerHeight * 0.28, innerHeight * 0.92),
          n = Math.round(Math.pow(t, 1.1) * 7);
        if (n === last || !img.naturalWidth) return;
        last = n;
        c.style.opacity = n ? 1 : 0;
        if (!n) return;
        const px = [0, 6, 12, 20, 32, 48, 70, 104][n] * (innerWidth < 760 ? 0.5 : 1);
        c.width = Math.max(4, Math.round(r.width / px));
        c.height = Math.max(3, Math.round(r.height / px));
        x.drawImage(img, 0, 0, c.width, c.height);
      };
      const again = () => {
        last = -1;
        go();
      };
      addEventListener('scroll', go, { passive: true });
      addEventListener('resize', again);
      img.addEventListener('load', again);
      img.loading = 'eager';
      go();
    });

  S.loadTigress()
    .then(() => {
      started = performance.now() / 1000;
      S.start();
      if (!still) $('.replay').hidden = false;
      const face = new Image();
      face.onload = () => P.setPhoto('hayden', face);
      face.src = $('.portrait-space img').src;
    })
    .catch(S.giveUp);

  $('.replay').addEventListener('click', () => {
    scrollTo({ top: 0, behavior: 'auto' });
    started = performance.now() / 1000;
  });
})();
