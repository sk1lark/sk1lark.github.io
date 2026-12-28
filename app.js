'use strict';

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
