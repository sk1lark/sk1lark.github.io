'use strict';

// Discourage copying published content while leaving the visitor's search text editable.
function protectPage(event) {
  if (event.target !== document.getElementById('archive-search')) event.preventDefault();
}
for (const type of ['copy', 'cut', 'selectstart', 'dragstart', 'contextmenu']) {
  document.addEventListener(type, protectPage);
}
document.addEventListener('keydown', (event) => {
  if (event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey)) return;
  if (['a', 'c', 'x', 'insert'].includes(event.key.toLowerCase())) protectPage(event);
});

// Menu on small screens
const siteHeader = document.querySelector('.site-header');
const menuButton = document.querySelector('.nav-toggle');
const navigation = document.querySelector('.nav-main');
if (menuButton && navigation) {
  const setOpen = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.textContent = open ? 'Close' : 'Menu';
    navigation.classList.toggle('open', open);
    siteHeader.classList.toggle('open', open);
  };
  menuButton.addEventListener('click', () => {
    const opening = !navigation.classList.contains('open');
    setOpen(opening);
    if (opening) navigation.querySelector('a').focus();
  });
  navigation.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
      setOpen(false);
      menuButton.focus();
    }
  });
  for (const event of ['click', 'focusin']) {
    document.addEventListener(event, (e) => {
      if (navigation.classList.contains('open') && !navigation.contains(e.target) && !menuButton.contains(e.target)) setOpen(false);
    });
  }
  matchMedia('(max-width:820px),(max-width:1180px) and (max-aspect-ratio:1/1)').addEventListener('change', () => setOpen(false));
}

// The header leaves while you read down and comes back when you scroll up. The CV label never leaves.
if (siteHeader) {
  let last = scrollY,
    turn = scrollY;
  const place = () => {
    const y = Math.max(0, scrollY),
      down = y > last;
    if (down !== last > turn) turn = last;
    if (y < 90) siteHeader.classList.remove('away', 'solid');
    else if (y - turn > 30) siteHeader.classList.add('away');
    else if (turn - y > 30) {
      siteHeader.classList.remove('away');
      siteHeader.classList.add('solid');
    }
    siteHeader.classList.toggle('named', y > innerHeight * 0.4);
    last = y;
  };
  addEventListener('scroll', place, { passive: true });
  place();
}

// Baltimore time
const clock = document.querySelector('[data-clock]');
if (clock) {
  const baltimore = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit'
  });
  const tick = () => {
    clock.textContent = baltimore.format(new Date());
  };
  tick();
  setInterval(tick, 1000);
}

// Search and filters on the writing page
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
        row.hidden = !(genre + ' ' + row.textContent).toLowerCase().includes(query);
        if (!row.hidden) matches++;
      }
      group.hidden = !matches;
      total += matches;
    }
    empty.hidden = total !== 0;
  };
  search.addEventListener('input', filter);
  addEventListener('pageshow', filter);
  document.querySelectorAll('.filter-links a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      search.value = '';
      filter();
    });
  });
}

// Photographs show their color on hover, tap or Enter.
for (const photo of document.querySelectorAll('.photo')) {
  photo.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') photo.classList.add('hovered');
  });
  photo.addEventListener('pointerleave', (event) => {
    photo.classList.remove('hovered');
    if (event.pointerType === 'mouse') photo.setAttribute('aria-pressed', 'false');
  });
  photo.addEventListener('click', () => {
    photo.setAttribute('aria-pressed', String(photo.getAttribute('aria-pressed') !== 'true'));
  });
  photo.addEventListener('blur', () => photo.setAttribute('aria-pressed', 'false'));
}

// The link to the image credits opens them.
const openCredits = () => {
  const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (target && target.tagName === 'DETAILS') target.open = true;
};
addEventListener('hashchange', openCredits);
openCredits();
