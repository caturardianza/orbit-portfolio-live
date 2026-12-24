(() => {
  'use strict';
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const menu=$('#site-menu'),toggle=$('#menu-toggle'), skillList=$('.skill-marquees'),pause=$('#skills-pause'),all=$('#skills-all');
  let language='id';
  try { const saved=localStorage.getItem('ardianz-language'); if(saved==='en'||saved==='id')language=saved; } catch {}
  const strings={id:{open:'Buka menu',close:'Tutup menu',pause:'Jeda',play:'Putar',all:'Tampilkan semua',less:'Kembali ke animasi'},en:{open:'Open menu',close:'Close menu',pause:'Pause',play:'Play',all:'Show all',less:'Back to marquee'}};
  function refreshControls(){
    const t=strings[language];
    toggle.setAttribute('aria-label',menu.hidden?t.open:t.close);
    pause.textContent=skillList.classList.contains('is-paused')?t.play:t.pause;
    all.textContent=skillList.classList.contains('is-all')?t.less:t.all;
  }
  function setLanguage(next){
    language=next==='en'?'en':'id';document.documentElement.lang=language;
    for(const el of $$('[data-id][data-en]'))el.textContent=el.dataset[language];
    for(const el of $$('[data-aria-id][data-aria-en]'))el.setAttribute('aria-label',el.dataset[language==='en'?'ariaEn':'ariaId']);
    for(const el of $$('[data-alt-id][data-alt-en]'))el.setAttribute('alt',el.dataset[language==='en'?'altEn':'altId']);
    for(const b of $$('[data-language]'))b.setAttribute('aria-pressed',String(b.dataset.language===language));
    refreshControls();
    try{localStorage.setItem('ardianz-language',language)}catch{}
  }
  for(const b of $$('[data-language]'))b.addEventListener('click',()=>setLanguage(b.dataset.language));
  const setMenu=open=>{menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));refreshControls();if(open)$('#menu-links a').focus()};
  toggle.addEventListener('click',()=>setMenu(menu.hidden));
  $('#menu-links').addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setMenu(false);toggle.focus()}});
  const nav=$$('.navlinks a');
  function highlight(){const y=window.scrollY+Math.min(240,innerHeight*.3);let active=nav[0];for(const a of nav){const s=document.getElementById(a.hash.slice(1));if(s&&s.offsetTop<=y)active=a}for(const a of nav){if(a===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
  window.addEventListener('scroll',highlight,{passive:true});window.addEventListener('resize',highlight);highlight();
  pause.addEventListener('click',()=>{const paused=skillList.classList.toggle('is-paused');pause.setAttribute('aria-pressed',String(paused));refreshControls()});
  all.addEventListener('click',()=>{const shown=skillList.classList.toggle('is-all');all.setAttribute('aria-pressed',String(shown));pause.disabled=shown;refreshControls()});
  $('#year').textContent=new Date().getFullYear();setLanguage(language);
})();
