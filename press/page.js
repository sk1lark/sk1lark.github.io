/* page.js: the writing, research, vitae and reading pages. Needs press.js and stage.js. */
'use strict';
(() => {
  const S = Stage;
  if (!S.P) return;
  const { P, $, $$, clamp, lerp, ramp, ease, still, PIECES } = S;
  const TURN = Math.PI * 2,
    NONE = [-1, -1, 0];
  const reader = $('.reader'),
    index = $('.catalog');
  let drawn = -1; /* the flower is drawn once a frame, then printed in every part of the page that shows it */

  /* the room to the right of a column of text: where a flower fits, and how far away it has to be */
  let room = null;
  function beside(column, reach) {
    const right = column.getBoundingClientRect().right,
      space = S.W - right;
    room =
      space < 330
        ? null
        : {
            right,
            sx: ((right + space * 0.54) / S.W) * 2 - 1,
            z: Math.max(4.2, (reach * S.H) / (0.6406 * space * 0.5))
          };
  }
  /* on a cover the flower stands clear of the last letter of the title */
  let clearOf = 0.44;
  S.measured.push(() => {
    const words = document.createRange();
    words.selectNodeContents($('.cover h1'));
    const right = Math.max(...[...words.getClientRects()].map((r) => r.right));
    clearOf = clamp((right / S.W + 0.055) * 2 - 1, 0.42, 0.72);
  });
  const plain = (ground) => {
    P.print({ base: [9, ground, 1, 1], time: S.now });
    return [9, ground];
  };
  /* the part of the page a scene covers may come after the flower was drawn for the whole screen */
  const whole = (s, draw) => {
    if (drawn !== S.tick) {
      drawn = S.tick;
      P.region();
      draw();
    }
    S.region(s);
  };
  const turnTo = (from, to, k) => from + (((((to - from) % TURN) + TURN * 1.5) % TURN) - Math.PI) * k;

  S.draw.plain = (p, e, s) => plain(+s.el.dataset.ground || 0);

  /* the next piece, already growing at the foot of this one */
  S.draw.next = (p, e, s) => {
    const F = PIECES[s.piece],
      v = S.small ? F.tall : F.wide,
      M = F.hang ? M4.rz(F.hang) : S.at(0);
    const cam = S.camera({
      yaw: v.yaw[0] + e * 0.5 + S.mx * 0.25 + (still ? 0 : S.now * 0.05),
      pitch: lerp(v.pitch[0], v.pitch[1], e * 0.5) + S.my * 0.1,
      z: v.z * (S.small ? 1 : Math.max(1, (1.7 * S.H) / S.W) ** 0.7),
      x: 0,
      y: v.y ?? 0.62,
      f: 0.62,
      sx: S.small ? v.sx : 0.44,
      sy: S.small ? 0.12 : 0.04
    });
    S.bloom(s.piece, cam, M, still ? 1 : ease(clamp(e * 0.9)), NONE, F.print[0] === 0 ? 0.7 : 0.5);
    if (F.print[0] > 1) P.develop(F.k);
    P.print({ base: F.print, lens: S.glass(), lensLook: F.print[0] > 1 ? S.XRAY : [2, 2, 1, 1.1], time: S.now });
    return F.print;
  };

  /* ---- a reading page: the flower turns to show the petal of the paragraph you are on ---- */
  if (reader) {
    const slug = reader.dataset.piece,
      F = PIECES[slug],
      prose = $('.reader-prose'),
      parts = S.parts(prose),
      M = F.hang ? M4.rz(F.hang) : S.at(0);
    const line = document.createElement('i'),
      label = document.createElement('span');
    line.className = 'leader beside';
    label.className = 'beside-label';
    for (const x of [line, label]) {
      x.setAttribute('aria-hidden', 'true');
      document.body.append(x);
    }
    let boxes = [],
      now = -1,
      was = -1,
      mix = 1,
      yaw = -0.5,
      born = 0;
    S.measured.push(() => {
      beside(prose, 1.8);
      boxes = parts.items.map(({ el, from }) => {
        const r = el.getBoundingClientRect();
        return { top: r.top + scrollY + (from || 0) * r.height, bottom: r.bottom + scrollY, left: r.left, right: r.right };
      });
    });
    const spin = () => {
      const cover = S.scenes.find((s) => s.kind === 'cover'),
        body = S.scenes.find((s) => s.kind === 'prose'),
        next = S.scenes.find((s) => s.kind === 'next');
      const away = ease(clamp(S.sy / cover.h)),
        eye = S.sy + innerHeight * 0.44,
        through = clamp((eye - body.top) / body.h);
      const v = S.small ? F.tall : { z: 3.5, sx: clearOf, sy: 0.12 };
      let i = -1;
      while (i + 1 < boxes.length && boxes[i + 1].top <= eye) i++;
      if (i !== now) {
        was = now;
        now = i;
        mix = still ? 1 : 0;
        if (i >= 0) label.textContent = `${parts.unit} ${i + 1} of ${parts.items.length}`;
      }
      mix = Math.min(1, mix + S.dt * 4);
      const reading = room && i >= 0;
      if (still) yaw = -0.5;
      else if (reading) {
        /* bring this petal round to the side the text is on */
        const az = P.flowers[slug].rows[i][0];
        yaw = turnTo(yaw, F.hang ? az - 0.5 : Math.PI - 0.5 - az, 1 - Math.exp(-S.dt * 2.6));
      } else yaw += S.dt * 0.07;
      const cam = S.camera({
        yaw: yaw + S.mx * 0.12,
        pitch: (F.hang ? -0.1 : lerp(0.16, 0.5, through)) + S.my * 0.08,
        x: 0,
        y: F.hang ? -0.55 : 0.62,
        f: 0.62,
        z: lerp(v.z, room ? room.z : v.z, away),
        sx: lerp(v.sx, room ? room.sx : v.sx, away),
        sy: lerp(v.sy, F.hang ? 0.3 : 0.02, away) + (F.hang && !S.small ? 0.12 : 0)
      });
      const open = still ? 1 : lerp(0.62 * ease(ramp(S.now - born, 0.1, 1.7)), 1, ease(clamp(away * 0.4 + through * 0.8)));
      S.bloom(slug, cam, M, open, i < 0 ? NONE : [now, was, mix], 0.62);
      if (F.print[0] > 1 || F.paper[0] > 1) P.develop(F.k);
      /* a line from the paragraph to its petal */
      let on = 0;
      if (reading) {
        const b = boxes[i],
          y = clamp(eye, b.top + 14, Math.max(b.top + 14, Math.min(b.bottom, (boxes[i + 1] || b).top || b.bottom) - 12)) - S.sy,
          q = S.spot(slug, cam, M, open, i, 0.74);
        const low = Math.min(y, q[1]),
          high = Math.max(y, q[1]);
        if (low > body.top - S.sy + 4 && high < next.top - S.sy - 4) {
          on = 1;
          S.leader(line, b.right + 16, y, q[0], q[1]);
          label.style.transform = `translate(${b.right + 16}px,${y + (q[1] < y ? 8 : -26)}px)`;
        }
      }
      line.style.opacity = label.style.opacity = on;
    };
    S.before.push(() => {
      if (drawn !== S.tick - 1) line.style.opacity = label.style.opacity = 0;
    });
    S.draw.cover = (p, e, s) => {
      whole(s, spin);
      P.print({ base: F.print, spot: F.spot, lens: S.glass(), lensLook: F.print[0] > 1 ? S.XRAY : [2, 2, 1, 1.1], time: S.now });
      return F.print;
    };
    S.draw.prose = (p, e, s) => {
      whole(s, spin);
      if (!room) return plain(0);
      P.print({ base: F.paper, spot: F.paperSpot, time: S.now });
      return F.paper;
    };
    S.font
      .then(() => {
        const words = parts.items.map((p) => p.text),
          all = words.join('  ');
        S.setText(words, all.repeat(Math.ceil(9000 / all.length)));
        S.grow(slug, parts);
        born = performance.now() / 1000;
        S.start();
      })
      .catch(S.giveUp);
    return;
  }

  /* ---- the writing and research pages: the flower belongs to whichever line you are on ---- */
  if (index) {
    const rows = $$('.archive-row'),
      line = document.createElement('i');
    line.className = 'leader beside';
    line.setAttribute('aria-hidden', 'true');
    document.body.append(line);
    const first = rows.findIndex((r) => r.dataset.piece); /* the one on the cover */
    let boxes = [],
      active = first,
      shown = -1,
      open = 0,
      pointed = -1,
      yaw = -0.5;
    const shots = {};
    rows.forEach((row, i) => {
      row.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') pointed = i;
      });
      row.addEventListener('pointerleave', () => {
        pointed = -1;
      });
      row.addEventListener('focusin', () => {
        pointed = i;
      });
      row.addEventListener('focusout', () => {
        pointed = -1;
      });
    });
    S.measured.push(() => {
      beside(index, 1.9);
      boxes = rows.map((row) => {
        const r = row.getBoundingClientRect(),
          h = $('.row-title', row).getBoundingClientRect();
        return { top: r.top + scrollY, h: r.height, right: r.right, y: h.top + scrollY + Math.min(30, h.height / 2) };
      });
    });
    const shot = (row) => {
      const src = row.dataset.shot;
      if (!src || shots[src]) return src && shots[src].ready;
      const im = new Image();
      shots[src] = im;
      im.onload = () => {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = Math.round((1024 * im.naturalHeight) / im.naturalWidth);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        P.setPhoto(src, c);
        im.ready = c.height / c.width;
      };
      im.src = src;
      return false;
    };
    const spin = () => {
      const eye = S.sy + innerHeight * 0.46;
      const cover = S.scenes.find((s) => s.kind === 'cover'),
        list = S.scenes.find((s) => s.kind === 'list'),
        away = ease(clamp(S.sy / cover.h));
      if (pointed >= 0 && !rows[pointed].hidden) active = pointed;
      else if (S.sy < cover.h * 0.45) active = first;
      else {
        let best = 1e9;
        boxes.forEach((b, i) => {
          const r = Math.abs(b.top + b.h * 0.4 - eye);
          if (b.h && r < best) {
            best = r;
            active = i;
          }
        });
      }
      const row = rows[active],
        slug = row.dataset.piece;
      if (active !== shown) {
        shown = active;
        open = 0;
        rows.forEach((r, i) => r.classList.toggle('on', i === active));
      }
      for (const k of [active, active + 1, active - 1]) if (rows[k]) rows[k].dataset.piece ? S.plant(rows[k].dataset.piece) : shot(rows[k]);
      line.style.opacity = 0;
      if (!slug) return;
      const F = PIECES[slug],
        M = F.hang ? M4.rz(F.hang) : S.at(0);
      if (P.flowers[slug]) open = still ? 1 : Math.min(1, open + S.dt * 0.75);
      if (!still) yaw += S.dt * 0.1;
      const v = S.small ? { z: 5.4, sx: 0.06, sy: 0.12 } : { z: 3.6, sx: clearOf, sy: 0.12 };
      const cam = S.camera({
        yaw: yaw + S.mx * 0.25,
        pitch: (F.hang ? -0.1 : 0.34) + S.my * 0.1,
        x: 0,
        y: F.hang ? -0.5 : 0.62,
        f: 0.62,
        z: lerp(v.z, room ? room.z : v.z, away),
        sx: lerp(v.sx, room ? room.sx : v.sx, away),
        sy: lerp(v.sy, 0.04, away)
      });
      const o = still ? 1 : 0.2 + 0.75 * ease(open);
      S.bloom(slug, cam, M, o, NONE, 0.62);
      P.develop(F.k);
      if (room && P.flowers[slug]) {
        let near = 0,
          far = 1e9;
        for (let k = 0; k < P.flowers[slug].n; k++) {
          const q = S.spot(slug, cam, M, o, k, 0.7);
          if (q[0] < far) {
            far = q[0];
            near = k;
          }
        }
        const b = boxes[active],
          y = b.y - S.sy,
          q = S.spot(slug, cam, M, o, near, 0.74);
        if (Math.min(y, q[1]) > list.top - S.sy + 4 && Math.max(y, q[1]) < list.top + list.h - S.sy - 4) {
          line.style.opacity = 1;
          S.leader(line, b.right + 10, y, q[0], q[1]);
        }
      }
    };
    S.before.push(() => {
      if (drawn !== S.tick - 1) line.style.opacity = 0;
    });
    /* a project with a site of its own shows that site */
    const picture = (row) => {
      const ratio = shot(row);
      if (!ratio || !room) return false;
      const w = (S.W - room.right) * 0.8,
        h = w * ratio;
      P.photo(row.dataset.shot, [(room.right + (S.W - room.right) * 0.1) / S.W, 0.5 - h / 2 / S.H, w / S.W, h / S.H]);
      return true;
    };
    S.draw.cover = (p, e, s) => {
      const look = s.el.dataset.print.split(',').map(Number);
      whole(s, spin);
      if (!rows[active].dataset.piece) return plain(look[1]);
      P.print({ base: look, lens: S.glass(), lensLook: look[0] > 1 ? S.XRAY : [2, 2, 1, 1.1], time: S.now });
      return look;
    };
    S.draw.list = (p, e, s) => {
      whole(s, spin);
      const row = rows[active];
      if (!room) return plain(0);
      if (row.dataset.piece) P.print({ base: PIECES[row.dataset.piece].paper, time: S.now });
      else if (picture(row)) {
        const k = still ? 0 : 1 - ramp((open += S.dt * 1.4), 0, 1);
        P.print({ base: k > 0.02 ? [3, 0, 1, 0.5 + 2.4 * k] : [8, 0, 1, 1], time: S.now });
      } else plain(0);
      return [9, 0];
    };
    S.font
      .then(() => {
        S.setText(['Hayden Park'], 'Hayden Park '.repeat(300));
        S.plant(rows[first].dataset.piece);
        S.start();
      })
      .catch(S.giveUp);
    return;
  }

  /* ---- the vitae page: curriculum, a running ---- */
  let gallop = 0;
  S.draw.cover = (p, e, s) => {
    const look = s.el.dataset.print.split(',').map(Number);
    if (!still) gallop += S.dt * 0.42 * (1 + Math.min(Math.abs(S.vel), 3));
    const cam = S.camera({
      yaw: 0.3 - clamp(S.sy / s.h) * 0.9 + S.mx * 0.15,
      pitch: 0.04 + S.my * 0.08,
      z: S.small ? 3 : 3.1,
      fit: S.small ? 1.9 : 0,
      x: S.small ? 0.1 : 0,
      y: 0.66,
      sx: S.small ? 0 : 0.12,
      sy: S.small ? 0.2 : 0.16
    });
    P.scene({ ...cam, time: S.now, solid: look[0] > 1, horses: [{ M: S.at(0), clip: 'Gallop', t: gallop, speed: 1, bones: 1, flesh: 1 }] });
    P.print({ base: look, lens: S.glass(), lensLook: [4, 0, 1, 1.2], time: S.now });
    return look;
  };
  S.loadHorse().then(S.start).catch(S.giveUp);
})();
