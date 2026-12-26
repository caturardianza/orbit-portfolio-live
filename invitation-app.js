(() => {
  'use strict';
  const c = window.WEDDING, $ = s => document.querySelector(s);
  const set = (s, value) => document.querySelectorAll(s).forEach(e => e.textContent = value);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guest = new URLSearchParams(location.search).get('to');
  if (guest) { $('#guest').textContent = guest.slice(0, 100); $('#name').value = guest.slice(0, 100); }
  set('[data-groom]', c.groom); set('[data-bride]', c.bride);
  set('[data-groom-parents]', c.groomParents); set('[data-bride-parents]', c.brideParents);
  set('[data-date]', c.dateLabel); set('[data-venue]', c.venue); set('[data-address]', c.address);
  $('#akad-time').textContent = c.akadTime; $('#reception-time').textContent = c.receptionTime;
  const date = c.date ? new Date(c.date) : null, validDate = date && !Number.isNaN(date.getTime());
  function countdown() {
    if (!validDate) { $('#countdown').innerHTML = '<p>Menanti hari penuh bahagia</p>'; return; }
    const diff = date - Date.now();
    if (diff <= 0) { $('#countdown').innerHTML = '<p>Hari bahagia telah tiba ♡</p>'; return; }
    const seconds = Math.floor(diff / 1000);
    $('#countdown').innerHTML = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60].map((v, i) => `<div><strong>${String(v).padStart(2, '0')}</strong><small>${['HARI','JAM','MENIT','DETIK'][i]}</small></div>`).join('');
  }
  countdown(); if (validDate) setInterval(countdown, 1000);
  function safeUrl(value) { try { const u = new URL(value, location.href); return ['http:', 'https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } }
  const maps = c.mapsUrl && safeUrl(c.mapsUrl);
  if (maps && !c.sample) { $('#maps').href = maps; $('#maps').hidden = false; $('#venue-detail').hidden = true; }
  else { $('#maps').hidden = true; $('#venue-detail').hidden = false; }
  $('#venue-detail').onclick = () => $('#venue-dialog').showModal(); document.querySelectorAll('.event-location').forEach(b=>b.onclick=()=>$('#venue-dialog').showModal());
  $('#close-venue').onclick = () => $('#venue-dialog').close();
  $('#venue-dialog').addEventListener('click',e => {if(e.target === $('#venue-dialog')) $('#venue-dialog').close()});
  $('#copy-address').onclick = async () => {try {await navigator.clipboard.writeText(c.venue+', '+c.address);toast('Alamat ilustrasi disalin.')}catch{toast('Salin alamat secara manual.')}};
  if (c.sample) $('#schedule-note').textContent = 'Jadwal dan lokasi ilustrasi untuk portofolio.';
  $('#calendar').disabled = !validDate;
  if (!validDate) $('#schedule-note').textContent = 'Tanggal dan detail acara akan diperbarui oleh kedua mempelai.';
  $('#calendar').addEventListener('click', () => {
    if (!validDate) return;
    const stamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const escape = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, '\\$&');
    const content = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ardianz Project Wedding Invitation//ID','BEGIN:VEVENT',`UID:neo-ney-${date.getTime()}@wedding.local`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(date)}`,`DTEND:${stamp(new Date(+date + 5*3600000))}`,`SUMMARY:${escape((c.sample ? '[ILUSTRASI] ' : '') + 'Pernikahan ' + c.groom + ' & ' + c.bride)}`,`LOCATION:${escape(c.venue + ', ' + c.address)}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'neo-ney-undangan-ilustrasi.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const gallery = $('#gallery-grid');
  if (c.photos.length) {
    $('#gallery-note').hidden = !c.sample;
    c.photos.forEach((src, i) => {
      if (!safeUrl(src) && location.protocol !== 'file:') return;
      const button = document.createElement('button'); button.className = 'gallery-photo reveal'; button.setAttribute('aria-label', 'Perbesar foto ' + (i + 1));
      const img = document.createElement('img'); img.src = src; img.alt = `${c.sample ? 'Potret ilustratif' : 'Kenangan'} ${c.groom} & ${c.bride} ${i + 1}`; img.loading = 'lazy'; button.append(img);
      button.onclick = () => { $('#lightbox img').src = src; $('#lightbox').showModal(); }; gallery.append(button);
    });
  } else {
    gallery.innerHTML = ['gunungan','palace','gunungan'].map((id,i) => `<div class="gallery-art reveal"><svg aria-hidden="true"><use href="#${id}"/></svg><small>${['ROOTED IN TRADITION','BOUND BY LOVE','TOGETHER, ALWAYS'][i]}</small></div>`).join('');
  }
  $('#close-lightbox').onclick = () => $('#lightbox').close();
  $('#lightbox').addEventListener('click', e => { if (e.target === $('#lightbox')) $('#lightbox').close(); });
  const whatsapp = !c.sample && /^\d{8,15}$/.test(c.whatsapp);
  $('#rsvp-note').textContent = c.sample ? 'Simulasi RSVP: konfirmasi tidak dikirim dan tidak disimpan. Jangan isi data sensitif.' : whatsapp ? 'Konfirmasi akan diteruskan ke WhatsApp. Tekan kirim di WhatsApp untuk menyelesaikan.' : 'Konfirmasi belum dibuka. Kontak WhatsApp kedua mempelai akan segera tersedia.';
  $('#rsvp-form button').disabled = !whatsapp && !c.sample;
  $('#attendance').onchange = () => { $('#guests').disabled = $('#attendance').value === 'Maaf, belum bisa hadir'; };
  $('#rsvp-form').onsubmit = e => {
    e.preventDefault(); if (!whatsapp && !c.sample) return;
    const name = $('#name').value.trim(); if (!name) { $('#name').setCustomValidity('Mohon isi nama Anda.'); $('#name').reportValidity(); return; }
    const text = `Assalamu'alaikum, konfirmasi undangan ${c.groom} & ${c.bride}.\n\nNama: ${name}\nKehadiran: ${$('#attendance').value}\nJumlah tamu: ${$('#guests').disabled ? '0' : $('#guests').value}\nUcapan: ${$('#message').value.trim()}`;
    if (c.sample) { $('#form-status').textContent = 'Konfirmasi berhasil ditinjau. Tidak ada pesan yang dikirim dan data tidak disimpan.'; $('#form-status').classList.add('confirmed'); toast('RSVP ilustrasi berhasil.'); return; }
    window.open('https://wa.me/' + c.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
    $('#form-status').textContent = 'Lanjutkan dan tekan kirim di WhatsApp. Konfirmasi tidak disimpan di website ini.';
  };
  $('#name').oninput = () => $('#name').setCustomValidity('');
  function toast(message) { $('#toast').textContent = message; $('#toast').classList.add('show'); setTimeout(() => $('#toast').classList.remove('show'), 3500); }
  if (!c.sample && c.gift.account && c.gift.bank) {
    $('#gift').hidden = false; $('#bank').textContent = c.gift.bank; $('#account').textContent = c.gift.account; $('#account-name').textContent = c.gift.name;
    $('#copy-account').onclick = async () => { try { await navigator.clipboard.writeText(c.gift.account); toast('Nomor rekening berhasil disalin'); } catch { toast('Silakan salin nomor rekening secara manual.'); } };
  }
  if (!reduced && 'IntersectionObserver' in window) {
    document.body.classList.add('js-motion');
    const reveal = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); reveal.unobserve(e.target); } }), { threshold: .12 });
    document.querySelectorAll('.reveal').forEach(e => reveal.observe(e));
  }
  if ('IntersectionObserver' in window) {
    const nav = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { document.querySelectorAll('.bottom-nav a').forEach(a => a.classList.toggle('active', a.hash === '#' + e.target.id)); } }), { rootMargin: '-20% 0px -45% 0px' });
    document.querySelectorAll('#home,#couple,#events,#gallery,#rsvp').forEach(s => nav.observe(s));
  }
  document.querySelectorAll('.tilt').forEach(card => {
    card.addEventListener('pointermove', e => { if (reduced || e.pointerType !== 'mouse') return; const r = card.getBoundingClientRect(); card.style.transform = `perspective(1000px) rotateX(${-(e.clientY-r.top-r.height/2)/45}deg) rotateY(${(e.clientX-r.left-r.width/2)/35}deg)`; });
    card.addEventListener('pointerleave', () => card.style.transform = '');
  });
  const audio = $('#gamelan');
  let playing = false;
  audio.volume = .52;
  function updateMusic(){
    playing=!audio.paused;
    $('#music').setAttribute('aria-pressed',String(playing));
    $('#music').setAttribute('aria-label',playing?'Jeda musik':'Putar musik');
    $('#music').textContent=playing?'':'♫';
  }
  audio.addEventListener('play',updateMusic);audio.addEventListener('pause',updateMusic);
  async function toggleMusic(){
    try{ if(!audio.paused)audio.pause();else await audio.play();updateMusic(); }
    catch {updateMusic();toast('Musik belum dapat diputar. Coba tombol musik.');}
  }
  $('#music').onclick=toggleMusic;
  $('#scroll-top').onclick=()=>window.scrollTo({top:0,behavior:reduced?'instant':'smooth'});
  // Fictional wishes rendered in this page's memory; nothing sent or persisted.
  let totalWishes=0;
  $('#wish-form').onsubmit=e=>{
    e.preventDefault();
    const n=$('#wish-name').value.trim(),msg=$('#wish-text').value.trim();
    if(!n||!msg)return;
    const item=document.createElement('article');item.className='wish-entry';
    const name=document.createElement('strong');name.textContent=n;
    const text=document.createElement('p');text.textContent=msg;
    item.append(name,text);$('#wish-list').prepend(item);$('#wish-count').textContent=(++totalWishes)+' ucapan';
    e.target.reset();toast('Ucapan ditampilkan sementara.');
  };
  $('#open').onclick = () => {
    $('#cover').classList.add('opening-out'); $('#open').disabled = true; if(audio.paused)audio.play().then(updateMusic).catch(updateMusic);
    setTimeout(() => { $('#cover').hidden = true; $('#main').inert = false; document.body.classList.remove('locked'); $('.monogram').focus({preventScroll:true}); }, reduced ? 0 : 1600);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && !audio.paused) audio.pause(); });
  if (!reduced) {
    const canvas = $('#particles'), ctx = canvas.getContext('2d'); let w, h, frame = 0;
    const dots = Array.from({length:32}, () => ({x:Math.random(),y:Math.random(),r:Math.random()*1.5+.4,s:Math.random()*.0002+.00008}));
    function resize() { w=canvas.clientWidth; h=canvas.clientHeight; const dpr=Math.min(devicePixelRatio || 1,2); canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0); }
    function draw() { ctx.clearRect(0,0,w,h); for (const p of dots) { p.y-=p.s; if(p.y<0)p.y=1; ctx.beginPath();ctx.arc(p.x*w,p.y*h,p.r,0,Math.PI*2);ctx.fillStyle='rgba(172,137,81,.45)';ctx.fill(); } frame=requestAnimationFrame(draw); }
    if (ctx) { resize(); new ResizeObserver(resize).observe(canvas); const obs=new IntersectionObserver(entries=>{ if(entries[0].isIntersecting&&!frame)draw();else if(!entries[0].isIntersecting){cancelAnimationFrame(frame);frame=0;} });obs.observe(canvas); }
  }
})();