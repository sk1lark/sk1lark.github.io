'use strict';

// The original heading supplies the words, typeface and layout. Paint only
// a small grid of pixels over it, and leave the text selectable beneath.
(() => {
  const title = document.getElementById('name');
  const hero = title.closest('.plate');
  const replay = hero.querySelector('.replay');
  const specimen = hero.querySelector('.specimen');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const lines = Array.from(title.childNodes).filter(node => node.nodeType === Node.TEXT_NODE);
  const bayer = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
  const clamp = n => Math.max(0, Math.min(1, n));
  let pixels = [], image, start = -Infinity, animation, ripple, endTimer;

  // Rasterize once per layout, never on each frame. Use a fixed threshold
  // matrix so a resting word doesn't shimmer or continually consume CPU.
  function compose() {
    const box = title.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const style = getComputedStyle(title);
    const width = canvas.width = Math.min(286, Math.round(box.width / 1.34));
    const height = canvas.height = Math.round(width * box.height / box.width);
    const row = height / lines.length;
    const size = parseFloat(style.fontSize) * width / box.width;
    const tracking = -.03 * size;
    ctx.font = '550 ' + size + 'px ' + style.fontFamily;
    const ascent = ctx.measureText('H').actualBoundingBoxAscent;
    const range = document.createRange();
    lines.forEach((node, i) => {
      range.selectNodeContents(node);
      const target = range.getBoundingClientRect().width * width / box.width;
      const chars = Array.from(node.textContent.toUpperCase());
      const advances = chars.map(c => ctx.measureText(c).width + tracking);
      ctx.save();
      ctx.scale(target / advances.reduce((a,b) => a+b, 0), 1);
      let x = 0;
      chars.forEach((c,j) => {
        ctx.fillText(c, x, Math.round(i * row + (row + ascent) / 2));
        x += advances[j];
      });
      ctx.restore();
    });

    const mask = ctx.getImageData(0, 0, width, height).data;
    image = ctx.createImageData(width, height);
    pixels = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const threshold = (bayer[(y % 4) * 4 + x % 4] + .5) / 16;
        if (mask[(y * width + x) * 4 + 3] < threshold * 255) continue;
        const u = x / width;
        const v = y / height;
        const band = (y % row) / row - .57 + .145 * Math.sin(5.8 * u + 1.9 * v);
        const gloss = Math.exp(-band * band * 27);
        const noise = Math.sin(x * 73.9 + y * 81.3) * 1842.3;
        const seed = noise - Math.floor(noise);
        pixels.push({
          x, y, u, v, threshold, gloss,
          delay: .36 * u + .19 * v + seed * .26,
          drift: (seed - .5) * row * .84,
          lift: row * (.08 + .36 * threshold)
        });
      }
    }
    if (pixels.length) {
      paint(performance.now());
      title.classList.add('pixel-type');
    } else title.classList.remove('pixel-type');
  }

  function paint(now) {
    if (!image) return;
    const t = (now - start) / 1000;
    const age = ripple ? (now - ripple.time) / 1000 : 2;
    const {width, height, data} = image;
    data.fill(0);
    for (const p of pixels) {
      let x = p.x, y = p.y, wave = 0;
      if (t < 1.7) {
        const arrival = clamp((t + .09 - p.delay) / .6);
        if (!arrival) continue;
        const loose = (1 - arrival) ** 3;
        x += Math.round(p.drift * loose);
        y += Math.round(p.lift * loose);
        if (x < 0 || x >= width || y >= height) continue;
        wave = clamp(1 - Math.abs(t - .47 - .74 * p.u - .28 * p.v) * 3.1);
        wave = Math.max(wave, 1 - arrival);
      }
      if (age < 1.12) {
        const dx = p.u - ripple.x, dy = (p.v - ripple.y) * height / width;
        const edge = Math.sqrt(dx * dx + dy * dy) - age * 1.26;
        wave = Math.max(wave, clamp(1 - Math.abs(edge) * 6.5) * (1 - age * .64));
      }
      const shine = clamp(p.gloss * .82 + wave);
      if (p.threshold > 1 - .48 * shine) continue;
      const i = (y * width + x) * 4;
      const blue = clamp(shine * 1.3 - .33 + wave * .48);
      data[i] = 7 + 10 * blue + 35 * wave;
      data[i+1] = 12 + 41 * blue + 76 * wave;
      data[i+2] = 21 + 167 * blue + 63 * wave;
      data[i+3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }

  function frame(now) {
    animation = null;
    paint(now);
    if (now - start < 1700 || (ripple && now - ripple.time < 1120)) requestFrame();
  }
  function requestFrame() {
    if (!animation) animation = requestAnimationFrame(frame);
  }
  function unfold() {
    if (reduce.matches) return;
    start = performance.now();
    ripple = null;
    requestFrame();
    hero.classList.remove('opening','flutter');
    void hero.offsetWidth;
    hero.classList.add('opening');
    clearTimeout(endTimer);
    endTimer = setTimeout(() => hero.classList.remove('opening'), 2350);
  }
  function preference() {
    replay.hidden = reduce.matches;
    if (reduce.matches) {
      start = -Infinity;
      ripple = null;
      hero.classList.remove('opening','flutter');
      clearTimeout(endTimer);
      cancelAnimationFrame(animation);
      animation = null;
      paint(performance.now());
    }
  }

  if (ctx && 'actualBoundingBoxAscent' in ctx.measureText('H')) {
    title.append(canvas);
    document.fonts.ready.then(() => {
      compose();
      if ('ResizeObserver' in window) new ResizeObserver(compose).observe(title);
      else window.addEventListener('resize', compose);
    });
    function refract(event) {
      if (reduce.matches) return;
      const box = title.getBoundingClientRect();
      ripple = {
        x: (event.clientX - box.left) / box.width,
        y: (event.clientY - box.top) / box.height,
        time: performance.now()
      };
      requestFrame();
    }
    title.addEventListener('pointerenter', refract);
    title.addEventListener('pointerdown', refract);
  }
  specimen.addEventListener('pointerenter', () => {
    if (!reduce.matches && !hero.classList.contains('opening')) hero.classList.add('flutter');
  });
  specimen.addEventListener('animationend', event => {
    if (event.animationName === 'flutter') hero.classList.remove('flutter');
  });
  hero.classList.add('prepared');
  replay.addEventListener('click', unfold);
  reduce.addEventListener('change', preference);
  preference();
  if (!location.hash && scrollY < 10) unfold();
})();
