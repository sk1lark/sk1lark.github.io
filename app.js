'use strict';

// Discourage copying published content while leaving the visitor's search text editable.
function protectPage(event) {
  if (event.target !== document.getElementById('archive-search')) event.preventDefault();
}
for (const type of ['copy', 'cut', 'selectstart', 'dragstart', 'contextmenu']) {
  document.addEventListener(type, protectPage);
}
document.addEventListener('keydown', event => {
  if (event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey)) return;
  if (['a', 'c', 'x', 'insert'].includes(event.key.toLowerCase())) protectPage(event);
});

const menuButton = document.querySelector('.nav-toggle');
const navigation = document.querySelector('.nav-main');

if (menuButton && navigation) {
  const setOpen = open => {
    menuButton.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('open', open);
  };

  menuButton.addEventListener('click', () => {
    const opening = !navigation.classList.contains('open');
    setOpen(opening);
    if (opening) navigation.querySelector('a').focus();
  });
  navigation.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
      setOpen(false);
      menuButton.focus();
    }
  });
  for (const event of ['click', 'focusin']) {
    document.addEventListener(event, e => {
      if (!navigation.contains(e.target) && !menuButton.contains(e.target)) setOpen(false);
    });
  }
  matchMedia('(max-width: 760px)').addEventListener('change', () => setOpen(false));
  document.documentElement.classList.add('js');
}

const clock = document.querySelector('[data-clock]');
if (clock) {
  const baltimore = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const tick = () => { clock.textContent = baltimore.format(new Date()); };
  tick();
  setInterval(tick, 1000);
}

const search = document.getElementById('archive-search');
if (search) {
  const groups = document.querySelectorAll('.archive-group');
  const empty = document.querySelector('.empty-state');
  empty.setAttribute('role', 'status');
  const filter = () => {
    const query = search.value.trim().toLowerCase();
    let total = 0;
    for (const group of groups) {
      const genre = group.querySelector('h2').textContent;
      let matches = 0;
      for (const row of group.querySelectorAll('.archive-row')) {
        row.hidden = !(genre + " " + row.textContent).toLowerCase().includes(query);
        if (!row.hidden) matches++;
      }
      group.hidden = !matches;
      total += matches;
    }
    empty.hidden = total !== 0;
  };
  search.addEventListener('input', filter);
  window.addEventListener('pageshow', filter);
  document.querySelectorAll('.filter-links a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      search.value = '';
      filter();
    });
  });
}

// Leave a short pixel trail while the mouse crosses the specimen.
const plate = document.querySelector('.plate');
if (plate && Element.prototype.animate) {
  const trailEnabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let lastX = 0, lastY = 0, lastTime = 0;
  plate.addEventListener('pointermove', event => {
    if (!trailEnabled.matches || event.pointerType !== 'mouse' ||
        !event.target.matches('.specimen')) return;
    const { clientX, clientY, timeStamp } = event;
    if (timeStamp - lastTime < 36 || Math.hypot(clientX - lastX, clientY - lastY) < 21) return;
    lastX = clientX;
    lastY = clientY;
    lastTime = timeStamp;
    const echo = document.createElement('span');
    const bounds = plate.getBoundingClientRect();
    echo.className = 'cursor-echo';
    echo.setAttribute('aria-hidden', 'true');
    echo.style.transform = `translate(${clientX - bounds.left}px, ${clientY - bounds.top}px)`;
    plate.append(echo);
    const fade = echo.animate([{ opacity: .9 }, { opacity: 0 }], 165);
    fade.onfinish = fade.oncancel = () => echo.remove();
  });
}

// Blend a 4×4 Bayer dither with the original grayscale detail, one sample per CSS pixel.
function addDither(photo) {
  const image = photo.querySelector('img');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const bayer = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];

  function draw() {
    if (!image.naturalWidth || !image.clientWidth || !image.clientHeight) return;
    if (canvas.isConnected && canvas.width === image.clientWidth && canvas.height === image.clientHeight) return;
    const width = canvas.width = image.clientWidth;
    const height = canvas.height = image.clientHeight;
    ctx.drawImage(image, 0, 0, width, height);
    let frame;
    try {
      frame = ctx.getImageData(0, 0, width, height);
    } catch {
      // Local file previews may block pixel reads. Keep the grayscale photo.
      canvas.remove();
      return;
    }
    const pixels = frame.data;
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i += 4) {
        const luminance = .2126 * pixels[i] + .7152 * pixels[i+1] + .0722 * pixels[i+2];
        const threshold = (bayer[(y % 4) * 4 + x % 4] + .5) / 16;
        const value = Math.floor(luminance / 51 + threshold) * 51;
        pixels[i] = pixels[i+1] = pixels[i+2] = value;
      }
    }
    ctx.putImageData(frame, 0, 0);
    if (!canvas.isConnected) photo.append(canvas);
  }
  if (image.complete) draw();
  else image.addEventListener('load', draw, {once:true});
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(image);
}

for (const photo of document.querySelectorAll('.portrait .photo')) {
  // Ignore emulated hover on touchscreens. Tap or press Enter to toggle color.
  photo.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') photo.classList.add('hovered');
  });
  photo.addEventListener('pointerleave', event => {
    photo.classList.remove('hovered');
    if (event.pointerType === 'mouse') photo.setAttribute('aria-pressed', 'false');
  });
  photo.addEventListener('click', () => {
    photo.setAttribute('aria-pressed', String(photo.getAttribute('aria-pressed') !== 'true'));
  });
  photo.addEventListener('blur', () => photo.setAttribute('aria-pressed', 'false'));
  addDither(photo);
}

// Content stays visible without JS, during search and with reduced motion.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const entrances = new IntersectionObserver(entries => {
    let stagger = 0;
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      entrances.unobserve(target);
      if (search?.value || target.matches(':focus-within')) continue;
      target.style.setProperty('--wait', Math.min(stagger++ * 65, 260) + 'ms');
      target.classList.add('enter');
    }
  });
  document.querySelectorAll([
    '.portrait', '.bio-copy blockquote', '.bio-details', '.bio-links', '.chapter:not(.project *, .essay *)',
    '.projects h2', '.selections h2', '.project', '.essay', '.archive-row', '.group-title',
    '.section-heading', '.reader-title', '.research-card', '.vitae-content section', '.cv-block',
    '.footer-grid > div'
  ].join(',')).forEach(element => entrances.observe(element));
}
