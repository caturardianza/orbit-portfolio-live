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
    for(const el of $$('[data-placeholder-id][data-placeholder-en]'))el.placeholder=el.dataset[language==='en'?'placeholderEn':'placeholderId'];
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
  all.addEventListener('click',()=>{const shown=skillList.classList.toggle('is-all');all.setAttribute('aria-pressed',String(shown));pause.disabled=shown;refreshControls();if(!shown)requestAnimationFrame(fillMarquees)});
  function fillMarquees(){
    if(skillList.classList.contains('is-all')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    $$('.skill-marquee').forEach(rail=>{
      const track=$('.skill-track',rail),original=$('ul:not(.skill-duplicate)',track);
      if(!track||!original)return;
      const gap=parseFloat(getComputedStyle(track).columnGap)||0, width=original.getBoundingClientRect().width+gap;
      if(width<=0)return;
      const viewport=Math.min(rail.clientWidth,window.innerWidth);
      const copies=Math.max(1,Math.ceil(viewport/width)+1);
      const duplicates=$$('.skill-duplicate',track);
      if(duplicates.length!==copies){
        duplicates.forEach(n=>n.remove());
        for(let i=0;i<copies;i++){const dupe=original.cloneNode(true);dupe.classList.add('skill-duplicate');dupe.setAttribute('aria-hidden','true');track.append(dupe)}
      }
      track.style.setProperty('--cycle',width+'px');
    });
  }
  requestAnimationFrame(fillMarquees);
  window.addEventListener('resize',fillMarquees,{passive:true});
  if(document.fonts?.ready)document.fonts.ready.then(fillMarquees);
  const contactForm=$('#wa-contact');
  if(contactForm)contactForm.addEventListener('submit',e=>{
    e.preventDefault();
    if(!contactForm.reportValidity())return;
    const number=contactForm.dataset.number;
    if(!/^62[0-9]{8,14}$/.test(number))return;
    const name=$('#wa-name').value.trim(),message=$('#wa-message').value.trim(),topic=$('#wa-topic').selectedOptions[0].textContent.trim(),file=$('#wa-file').files[0];
    if(!name||!message)return;
    const content=language==='en'
      ? 'Hi Catur, my name is '+name+'.\n\nCollaboration: '+topic+'\n\n'+message+(file?'\n\nAttachment: '+file.name+' (I will attach it manually in WhatsApp).':'')
      : 'Halo Catur, nama saya '+name+'.\n\nJenis kolaborasi: '+topic+'\n\n'+message+(file?'\n\nLampiran: '+file.name+' (akan saya lampirkan secara manual di WhatsApp).':'');
    const url='https://wa.me/'+number+'?text='+encodeURIComponent(content);
    const fallback=$('.wa-fallback');fallback.href=url;fallback.hidden=false;
    $('.wa-status').textContent=language==='en'?'Your message is ready. Review it in WhatsApp and send it yourself.':'Pesan siap. Tinjau di WhatsApp dan kirim sendiri jika sudah sesuai.';
    window.open(url,'_blank','noopener,noreferrer');
  });
  $('#year').textContent=new Date().getFullYear();setLanguage(language);
})();
