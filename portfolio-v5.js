(() => {
  'use strict';
  const $ = (s,r=document)=>r.querySelector(s), menu=$('#site-menu'),toggle=$('#menu-toggle');
  const setMenu=open=>{menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Tutup menu':'Buka menu');if(open)$('#menu-links a').focus()};
  toggle.addEventListener('click',()=>setMenu(menu.hidden));
  $('#menu-links').addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setMenu(false);toggle.focus()}});
  const nav=[...document.querySelectorAll('.navlinks a')];
  function highlight(){const y=window.scrollY+Math.min(240,innerHeight*.3);let active=nav[0];for(const a of nav){const s=document.getElementById(a.hash.slice(1));if(s&&s.offsetTop<=y)active=a}for(const a of nav){if(a===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
  window.addEventListener('scroll',highlight,{passive:true});highlight();
  const skillList=$('.skill-marquees'),pause=$('#skills-pause'),all=$('#skills-all');
  pause.addEventListener('click',()=>{const paused=skillList.classList.toggle('is-paused');pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'Play':'Pause'});
  all.addEventListener('click',()=>{const shown=skillList.classList.toggle('is-all');all.setAttribute('aria-pressed',String(shown));all.textContent=shown?'Kembali ke marquee':'Tampilkan semua';pause.disabled=shown});
  $('#year').textContent=new Date().getFullYear();
})();
