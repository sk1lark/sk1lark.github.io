'use strict';
document.documentElement.classList.add('js');
const toggle=document.querySelector('.nav-toggle'), nav=document.querySelector('.nav-main');
if(toggle&&nav){function close(){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false')}toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});window.addEventListener('resize',()=>{if(window.innerWidth>800)close()})}
const reveal=[...document.querySelectorAll('[data-reveal]')];
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const observer=new IntersectionObserver(items=>items.forEach(i=>{if(i.isIntersecting){i.target.classList.add('visible');observer.unobserve(i.target)}}),{threshold:.08,rootMargin:'0px 0px 40px'});reveal.forEach(x=>observer.observe(x))}else reveal.forEach(x=>x.classList.add('visible'));
const search=document.querySelector('#archive-search');
if(search){const groups=[...document.querySelectorAll('.archive-group')],empty=document.querySelector('.empty-state');search.addEventListener('input',()=>{const q=search.value.trim().toLocaleLowerCase();let any=false;groups.forEach(g=>{let n=0;g.querySelectorAll('.archive-row').forEach(row=>{const shown=row.textContent.toLocaleLowerCase().includes(q);row.hidden=!shown;if(shown)n++});g.hidden=n===0;any=any||n>0});empty.hidden=any})}
