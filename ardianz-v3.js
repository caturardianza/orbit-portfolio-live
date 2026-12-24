(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const menu = $('#site-menu'), toggle = $('#menu-toggle');
  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    if (open) $('#menu-links a').focus();
  }
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  $('#menu-links').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });
  const nav = [...document.querySelectorAll('.navlinks a')];
  function highlight() {
    const y = window.scrollY + Math.min(240, innerHeight * .35);
    let active = nav[0];
    for (const a of nav) {
      const s = document.getElementById(a.hash.slice(1));
      if (s && s.offsetTop <= y) active = a;
    }
    nav.forEach(a => { if (a === active) a.setAttribute('aria-current','page');else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('scroll',highlight,{passive:true});highlight();
  document.querySelectorAll('.media img,.brand-tile img,.portrait').forEach(img => {
    const state = () => { if (img.naturalWidth > 0) img.classList.add('loaded'); };
    img.addEventListener('load',state);
    img.addEventListener('error',() => img.classList.remove('loaded'));
    if (img.complete) state();
  });
  const filters = [...document.querySelectorAll('[data-filter]')], gallery = [...document.querySelectorAll('.gallery-card')];
  filters.forEach(b => b.addEventListener('click', () => {
    const v=b.dataset.filter;filters.forEach(o => o.setAttribute('aria-pressed',String(o === b)));gallery.forEach(c => c.hidden = v !== 'All' && c.dataset.category !== v);
  }));
  $('#year').textContent = new Date().getFullYear();
  const form = $('#discussion'), prepared = $('#prepared-message'), open = $('#open-wa'), status = $('#contact-status');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#full-name').value.trim(), req = $('#requirements').value.trim();
    const file = $('#local-file').files[0];
    const text = 'Hi Catur, saya '+name+'.\n\n'+req+(file?'\n\nLampiran: '+file.name+' (akan saya lampirkan manual di WhatsApp).':'');
    prepared.value = text;prepared.hidden=false;open.href=$('#channel').value;open.hidden=false;
    try{await navigator.clipboard.writeText(text);status.textContent='Pesan disalin. Klik Open WhatsApp, lalu tempel pesan. Tidak ada pesan yang dikirim otomatis.'}
    catch{ status.textContent='Pesan siap. Salin teks di bawah, buka WhatsApp dan tempel pesan.';prepared.focus();prepared.select(); }
  });
})();
