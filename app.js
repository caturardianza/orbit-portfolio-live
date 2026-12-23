(() => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q);
  const main = $('#content'), dialog = $('#detail-dialog'), dialogBody = $('#dialog-body');
  const sections = [
    {id:'about',title:'Tentang',label:'Profil & pendekatan',icon:'◈',desc:'Kenali siapa saya, apa yang saya eksplorasi, dan cara saya membangun pengalaman digital.',color:'#7be8bf'},
    {id:'featured',title:'Sorotan',label:'Pilihan karya',icon:'✧',desc:'Temukan proyek yang dipilih untuk menggambarkan eksplorasi desain dan teknologi.',color:'#f7b86e'},
    {id:'projects',title:'Proyek',label:'Galeri karya',icon:'▣',desc:'Jelajahi katalog proyek, filter berdasarkan kategori, dan buka detail setiap karya.',color:'#a6baff'},
    {id:'journey',title:'Perjalanan',label:'Jejak pembelajaran',icon:'⌁',desc:'Rangkaian pembelajaran, pengembangan, dan eksplorasi teknologi.',color:'#f2a59a'},
    {id:'stack',title:'Teknologi',label:'Tools & stack',icon:'⌘',desc:'Teknologi dan perangkat yang menjadi bagian dari ruang eksplorasi ini.',color:'#89d9e6'},
    {id:'certs',title:'Sertifikasi',label:'Pendidikan & kredensial',icon:'◇',desc:'Ruang untuk menampilkan pendidikan, pelatihan, dan kredensial yang terverifikasi.',color:'#e4c68c'},
    {id:'services',title:'Layanan',label:'Kolaborasi',icon:'✳',desc:'Jelajahi contoh bidang pengembangan dan kemungkinan kolaborasi.',color:'#b4a5f4'},
    {id:'contact',title:'Kontak',label:'Mulai percakapan',icon:'◎',desc:'Informasi kontak akan ditambahkan setelah dikonfirmasi.',color:'#8bcf9f'}
  ];
  let data, route = 'intro', index = 0, category = 'Semua', query = '', roleTimer, toastTimer, lastFocus, dragging = false;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const safeUrl = url => { try { const u = new URL(url); return ['https:','http:'].includes(u.protocol) ? esc(u.href) : ''; } catch { return ''; } };
  const tags = items => '<div class="tags">'+(items||[]).map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div>';
  const btn = (label, href, cls='secondary') => '<a class="btn '+cls+'" href="'+href+'">'+label+'</a>';
  function navTo(id){ if(location.hash === '#'+id){ render(); } else { location.hash = id; } }
  function setAccent(hex){ document.documentElement.style.setProperty('--accent',hex); const rgb = hex.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16)).join(','); document.documentElement.style.setProperty('--a-rgb',rgb); }
  function currentSection(){ return sections.find(s=>s.id===route); }
  function showToast(message){ const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3300); }
  function setMenu(open){ $('#site-menu').hidden=!open;$('#menu-toggle').setAttribute('aria-expanded',String(open));$('#menu-toggle').setAttribute('aria-label',open?'Tutup menu':'Buka menu');if(open) $('#menu-links a')?.focus(); }
  function showDialog(html){ lastFocus=document.activeElement;dialogBody.innerHTML=html;dialog.showModal(); }
  function closeDialog(){ if(dialog.open)dialog.close(); }
  dialog.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus();});
  dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog();});
  function hero(){
    const p=data.profile;
    return '<section class="hero"><div class="hero-content"><p class="eyebrow">Personal portfolio / Indonesia</p><h1>'+esc(p.firstName)+'<span>'+esc(p.lastName)+'</span></h1><p class="headline">'+esc(p.headline)+'</p><p class="summary">'+esc(p.intro)+'</p><p class="status"><i></i>'+esc(p.availability)+'</p><div class="hero-actions">'+btn('Jelajahi portofolio <span aria-hidden="true">↗</span>','#world','primary')+'<button type="button" class="btn secondary" data-cv>Lihat profil <span aria-hidden="true">↓</span></button></div><p class="role-line" id="role-line">'+esc(p.roles[0]||'Web development')+'</p></div><div class="hero-bottom"><p>PROFIL · PROYEK · KONTAK</p><a href="#world">Mulai eksplorasi <span aria-hidden="true">↓</span></a></div><p class="caption-art">ILUSTRASI KONSEP<br>BUKAN FOTO PRIBADI</p></section>';
  }
  const wrap = (title,description,inner) => {
    const s=currentSection(); return '<section class="page"><div class="page-shell"><a href="#world" class="back">← Kembali ke Orbit <kbd>Esc</kbd></a><header class="page-head"><div><p class="eyebrow">'+esc(s.label)+'</p><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p></div><span class="page-symbol" aria-hidden="true">'+s.icon+'</span></header>'+inner+'</div></section>';
  };
  function world(){
    const s=sections[index];
    const card = (n,active) => '<button class="world-card'+(active?' active':'')+'" type="button" data-world-index="'+n+'" aria-label="'+(active?'Buka ':'Pilih ')+esc(sections[n].title)+'"><span class="world-icon" aria-hidden="true">'+sections[n].icon+'</span><small>'+esc(sections[n].label)+'</small><strong>'+esc(sections[n].title)+'</strong></button>';
    return '<section class="world"><a class="back world-back" href="#intro">← Beranda</a><div class="world-head"><p class="eyebrow">Pilih tujuan</p><h1>Jelajahi Orbit.</h1><p>Delapan bagian, satu ruang eksplorasi.</p></div><div class="world-stage" id="world-stage">'+card((index+7)%8,false)+card(index,true)+card((index+1)%8,false)+'</div><p class="index">'+String(index+1).padStart(2,'0')+' / 08 · '+esc(s.label.toUpperCase())+'</p><p class="world-desc">'+esc(s.desc)+'</p>'+btn('Buka '+esc(s.title)+' ↗','#'+s.id,'primary')+'<div class="world-controls"><button class="icon-btn" type="button" data-step="-1" aria-label="Bagian sebelumnya">←</button><div class="dots">'+sections.map((item,n)=>'<button class="dot'+(n===index?' active':'')+'" type="button" data-dot="'+n+'" aria-label="'+esc(item.title)+'" aria-pressed="'+(n===index)+'"></button>').join('')+'</div><button class="icon-btn" type="button" data-step="1" aria-label="Bagian berikutnya">→</button></div><p class="hint">Geser, gunakan tombol panah, atau pilih titik navigasi.</p></section>';
  }
  function preview(p){
    const v=p.visual;
    if(v==='dashboard')return '<div class="project-preview"><div class="mock-window" aria-hidden="true"><div class="mock-side"><span></span><span></span><span></span><span></span><span></span></div><div class="mock-pane"><strong>WORKSPACE / OVERVIEW</strong><div class="mock-bars">'+[45,68,50,85,68,98].map(x=>'<i style="height:'+x+'%"></i>').join('')+'</div></div></div></div>';
    if(v==='orbit')return '<div class="project-preview orbit" aria-hidden="true"><strong>Explore<br>Orbit.</strong></div>';
    if(v==='terminal')return '<div class="project-preview terminal"><div class="terminal-code" aria-hidden="true"><em>$ cargo run</em><br>→ server listening<br>GET /api/portfolio <em>200 OK</em><br>{ "status": "online" }</div></div>';
    return '<div class="project-preview design"><div class="design-preview" aria-hidden="true"><span></span><span></span><span></span></div></div>';
  }
  function projectCard(p,featured=false){
    return '<article class="card project-card'+(featured?' featured':'')+'">'+preview(p)+'<div class="project-body"><div class="project-topline"><span>'+esc(p.category)+'</span><span>'+esc(p.status)+'</span></div><h3>'+esc(p.title)+'</h3><p>'+esc(p.description)+'</p>'+tags(p.tags)+'<div class="project-end"><button class="btn secondary" type="button" data-project="'+esc(p.id)+'">Lihat detail ↗</button>'+(safeUrl(p.link)?'<a class="hint" target="_blank" rel="noopener noreferrer" href="'+safeUrl(p.link)+'">Tautan ↗</a>':'')+'</div></div></article>';
  }
  function projectList(){
    const list=data.projects.filter(p=>(category==='Semua'||p.category===category)&&[p.title,p.description,p.category,...p.tags].join(' ').toLowerCase().includes(query.toLowerCase()));
    return list.length?list.map(p=>projectCard(p)).join(''):'<p class="empty">Tidak ada proyek yang cocok.</p>';
  }
  function projects(){
    const cats=['Semua',...new Set(data.projects.map(p=>p.category))];
    return wrap('Semua proyek','Kumpulan prototipe, ide, dan eksperimen yang dapat dikembangkan.', '<div class="project-tools"><div class="filters" aria-label="Filter proyek">'+cats.map(c=>'<button type="button" class="filter" data-filter="'+esc(c)+'" aria-pressed="'+(c===category)+'">'+esc(c)+'</button>').join('')+'</div><input class="search" id="project-search" type="search" value="'+esc(query)+'" placeholder="Cari proyek..." aria-label="Cari proyek"></div><div class="grid grid-2" id="project-list">'+projectList()+'</div>');
  }
  function renderContent(){
    const d=data,p=d.profile;
    switch(route){
      case 'intro':return hero();
      case 'world':return world();
      case 'about':return wrap('Tentang saya','Jembatan antara ide, desain, dan kode.', '<p class="large-copy">'+esc(p.about)+'</p><h2 class="section-title">Bidang eksplorasi</h2><div class="grid grid-3">'+d.capabilities.map(c=>'<article class="card"><div class="card-icon" aria-hidden="true">'+esc(c.icon)+'</div><h3>'+esc(c.title)+'</h3><p>'+esc(c.description)+'</p></article>').join('')+'</div><p class="note">'+esc(p.note)+'</p><div class="button-row" style="margin-top:24px">'+btn('Lihat proyek ↗','#projects','primary')+btn('Teknologi','#stack')+'</div>');
      case 'featured':return wrap('Karya pilihan','Pilihan proyek dengan fokus pada proses, pengalaman, dan teknologi.', '<div class="feature-list">'+d.projects.filter(p=>p.featured).map(p=>projectCard(p,true)).join('')+'</div>');
      case 'projects':return projects();
      case 'journey':return wrap('Perjalanan','Ruang dokumentasi pembelajaran dan pengalaman pengembangan.', '<div class="timeline">'+d.journey.map(j=>'<article class="card"><p class="period">'+esc(j.period)+(j.example?' · CONTOH':'')+'</p><h3>'+esc(j.title)+'</h3><p>'+esc(j.description)+'</p>'+tags(j.tags)+'</article>').join('')+'</div><p class="note">Dokumentasi pengembangan proyek, bukan daftar pengalaman kerja.</p>');
      case 'stack':return wrap('Tech stack','Teknologi dan perangkat yang dieksplorasi dalam proyek.', '<div class="skills">'+d.skills.map(s=>'<section class="card skill-group"><h2>'+esc(s.group)+'</h2><div class="skill-grid">'+s.items.map(i=>'<div class="skill">'+esc(i)+'</div>').join('')+'</div></section>').join('')+'</div><p class="note">Daftar teknologi yang dieksplorasi dalam proyek, bukan klaim tingkat keahlian.</p>');
      case 'certs':return wrap('Sertifikasi','Pendidikan dan kredensial belum dipublikasikan.', '<div class="cert-controls"><button class="icon-btn" data-cert-step="-1" aria-label="Sertifikasi sebelumnya" type="button">←</button><button class="icon-btn" data-cert-step="1" aria-label="Sertifikasi berikutnya" type="button">→</button></div><div class="certificate-rail" id="cert-rail">'+d.certifications.map(c=>'<article class="card certificate"><div class="cert-icon" aria-hidden="true">◇</div><p class="period">'+esc(c.issuer)+(c.year?' · '+esc(c.year):'')+'</p><h3>'+esc(c.title)+'</h3><p>'+esc(c.description)+'</p>'+(safeUrl(c.url)?'<a class="btn secondary" style="margin-top:18px" href="'+safeUrl(c.url)+'" target="_blank" rel="noopener noreferrer">Verifikasi ↗</a>':'')+'</article>').join('')+'</div>');
      case 'services':return wrap('Berkolaborasi','Area eksplorasi desain dan pengembangan, bukan penawaran jasa resmi.', '<div class="grid grid-3">'+d.services.map((s,i)=>'<article class="card"><div class="card-icon" aria-hidden="true">'+['◈','▣','⌘'][i%3]+'</div><h3>'+esc(s.title)+'</h3><p>'+esc(s.description)+'</p><ul class="service-list">'+s.items.map(it=>'<li>'+esc(it)+'</li>').join('')+'</ul>'+btn('Diskusikan ide ↗','#contact')+'</article>').join('')+'</div>');
      case 'contact':return wrap('Mari terhubung.','Informasi kontak akan ditambahkan setelah dikonfirmasi.', '<section class="card"><h2>'+esc(p.name)+'</h2><p>Portofolio ini masih dalam tahap peluncuran. Formulir pesan belum diaktifkan; situs ini tidak meminta nama, email, atau pesan pengunjung.</p><div class="button-row" style="margin-top:24px">'+btn('Jelajahi proyek ↗','#projects','primary')+'</div></section>');
      default:return hero();
    }
  }
  function bindPage(){
    const stage=$('#world-stage');
    if(stage){
      let startX=0,startY=0;
      stage.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;dragging=false;});
      stage.addEventListener('pointerup',e=>{const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){dragging=true;step(dx<0?1:-1);setTimeout(()=>dragging=false,200);}});
    }
    $('#project-search')?.addEventListener('input',e=>{query=e.target.value;$('#project-list').innerHTML=projectList();});
    if(route==='intro' && data.profile.roles.length>1 && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      let n=0;roleTimer=setInterval(()=>{const line=$('#role-line');if(line){n=(n+1)%data.profile.roles.length;line.textContent=data.profile.roles[n];}},2800);
    }
  }
  function render({scroll=true,focus=false}={}){
    if(!data)return;clearInterval(roleTimer);setMenu(false);
    const requested=location.hash.slice(1)||'intro';
    route=['intro','world',...sections.map(s=>s.id)].includes(requested)?requested:'intro';
    const s=currentSection(); if(s){index=sections.indexOf(s);setAccent(s.color);}else if(route==='world')setAccent(sections[index].color);else setAccent('#7be8bf');
    document.title=(route==='intro'?data.profile.name:route==='world'?'Eksplorasi':s.title)+' — Orbit';
    main.innerHTML=renderContent();
    document.querySelectorAll('.navlinks a').forEach(a=>{if(a.hash==='#'+route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    bindPage();if(scroll)window.scrollTo({top:0,behavior:'instant'});if(focus)main.focus({preventScroll:true});
  }
  function step(n){index=(index+n+8)%8;render({scroll:false});$('[data-step="'+n+'"]')?.focus({preventScroll:true});}
  function showProject(id){
    const p=data.projects.find(p=>p.id===id);if(!p)return;
    showDialog('<p class="eyebrow">'+esc(p.category)+' / '+esc(p.status)+'</p><h2 id="dialog-title">'+esc(p.title)+'</h2>'+preview(p)+'<p>'+esc(p.details||p.description)+'</p>'+tags(p.tags)+(safeUrl(p.link)?'<a class="btn primary" target="_blank" rel="noopener noreferrer" href="'+safeUrl(p.link)+'">Buka proyek ↗</a>':'<button class="btn secondary" type="button" data-close>Tutup detail</button>'));
  }
  function showCV(){
    const p=data.profile;
    showDialog('<div class="cv"><p class="eyebrow">Ringkasan portofolio</p><h2 id="dialog-title">'+esc(p.name)+'</h2><p>'+esc(p.location)+(p.email?' · '+esc(p.email):'')+'</p><p>'+esc(p.about)+'</p><section class="cv-section"><h3>Proyek</h3>'+data.projects.filter(p=>p.featured).map(p=>'<p><strong>'+esc(p.title)+'</strong> — '+esc(p.status)+'</p>').join('')+'</section><section class="cv-section"><h3>Teknologi yang dieksplorasi</h3>'+data.skills.map(s=>'<p><strong>'+esc(s.group)+'</strong>: '+esc(s.items.join(', '))+'</p>').join('')+'</section><section class="cv-section"><h3>Riwayat & pendidikan</h3><p>Riwayat profesional dan kredensial belum dipublikasikan.</p></section><button class="btn primary" type="button" data-print>Cetak ringkasan / PDF ↓</button></div>');
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='menu-toggle'){setMenu($('#site-menu').hidden);return;}
    if(b.hasAttribute('data-close'))closeDialog();
    if(b.hasAttribute('data-cv'))showCV();
    if(b.hasAttribute('data-print'))window.print();
    if(b.dataset.project)showProject(b.dataset.project);
    if(b.dataset.step)step(Number(b.dataset.step));
    if(b.dataset.dot!==undefined){index=Number(b.dataset.dot);render({scroll:false});}
    if(b.dataset.worldIndex!==undefined&&!dragging){const i=Number(b.dataset.worldIndex);if(i===index)navTo(sections[i].id);else{index=i;render({scroll:false});}}
    if(b.dataset.filter){category=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.filter===category)));$('#project-list').innerHTML=projectList();}
    if(b.dataset.certStep)$('#cert-rail')?.scrollBy({left:Number(b.dataset.certStep)*350,behavior:'smooth'});
  });
  $('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();});
  $('#menu-links').addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false);});
  document.addEventListener('keydown',e=>{
    if(dialog.open)return;
    if(e.key==='Escape'){if(!$('#site-menu').hidden){setMenu(false);$('#menu-toggle').focus();}else if(sections.some(s=>s.id===route))navTo('world');else if(route==='world')navTo('intro');}
    if(route==='world'&&$('#site-menu').hidden&&!['INPUT','TEXTAREA'].includes(e.target.tagName)){if(e.key==='ArrowLeft'){e.preventDefault();step(-1);}else if(e.key==='ArrowRight'){e.preventDefault();step(1);}}
  });
  window.addEventListener('hashchange',()=>{closeDialog();render({focus:true});});
  $('#year').textContent=new Date().getFullYear();
  $('#menu-links').innerHTML=[{id:'intro',title:'Beranda'},{id:'world',title:'Eksplorasi'},...sections].map(s=>'<a href="#'+s.id+'">'+esc(s.title)+' <small>↗</small></a>').join('');
  data = {"profile":{"name":"Catur Ardianza","firstName":"Catur","lastName":"Ardianza","headline":"Digital experiences, built with curiosity.","intro":"Ruang untuk menjelajahi ide, membangun aplikasi web, dan mendokumentasikan eksperimen teknologi.","location":"Indonesia","email":"","github":"","linkedin":"","roles":["Web development","Rust & PHP exploration","Creative interfaces"],"about":"Hai, saya Catur. Ini adalah ruang portofolio saya untuk menampilkan proyek, mempelajari teknologi, dan mengubah gagasan menjadi pengalaman digital.","availability":"Portofolio / versi awal","note":"Portofolio ini berisi demo dan eksplorasi pengembangan web. Riwayat profesional dan kredensial akan ditambahkan setelah diverifikasi."},"capabilities":[{"title":"Web interface","description":"Tampilan responsif yang mengutamakan kenyamanan pengguna, navigasi intuitif, dan animasi yang terukur.","icon":"◈"},{"title":"Backend development","description":"Eksplorasi layanan web, validasi data, dan pengembangan antarmuka yang terhubung dengan API.","icon":"⌘"},{"title":"Digital systems","description":"Menyusun alur kerja dan dashboard dengan struktur informasi yang mudah dipelihara.","icon":"◎"}],"projects":[{"id":"orbit","title":"ORBIT Portfolio","category":"Creative","status":"Versi web publik","description":"Portofolio interaktif dengan navigasi sinematik, galeri karya, dan filter proyek. Tersedia dua implementasi pengembangan: PHP dan Rust.","tags":["HTML","CSS","JavaScript","PHP","Rust"],"visual":"orbit","featured":true,"details":"Tampilan yang sedang Anda buka adalah versi web statis dari ORBIT. Implementasi PHP dan Rust dikemas terpisah sebagai proyek pengembangan; backend belum diaktifkan di situs publik.","link":""},{"id":"lintas","title":"Lintas Timeline","category":"Web App","status":"Demo publik","description":"Eksplorasi kalender, tugas, dan timeline proyek dalam dashboard interaktif.","tags":["PHP","JavaScript","Timeline"],"visual":"dashboard","featured":true,"details":"Demo dengan data contoh. Perubahan jadwal disimpan di browser, bukan database bersama.","link":"https://lintas-railway-demo-production.up.railway.app/"},{"id":"rust-api","title":"ORBIT Rust API","category":"Backend","status":"Starter pengembangan","description":"Implementasi Rust sebagai alternatif backend ORBIT.","tags":["Rust","Axum","JSON"],"visual":"terminal","featured":false,"details":"Kode versi Rust tersedia dalam paket pengembangan terpisah. Endpoint ini tidak dijalankan di portofolio statis.","link":""}],"journey":[{"period":"Desember 2026","title":"Rancangan ORBIT","description":"Dua versi pengembangan portofolio: PHP dan Rust, dengan frontend bersama.","tags":["PHP","Rust"],"example":false},{"period":"Desember 2026","title":"Lintas Timeline","description":"Demo interaktif dashboard, kalender, tugas, dan timeline.","tags":["Web UI","JavaScript"],"example":false}],"skills":[{"group":"Frontend","items":["HTML","CSS","JavaScript","Responsive design"]},{"group":"Eksplorasi backend","items":["PHP","Rust","Axum","JSON"]},{"group":"Deployment","items":["GitHub","Railway","Cloud hosting"]}],"certifications":[{"title":"Belum dipublikasikan","issuer":"Kredensial","year":"","description":"Informasi sertifikasi dan pendidikan akan ditambahkan setelah ditinjau.","url":"","placeholder":true}],"services":[{"title":"Website & Portfolio","description":"Konsep situs personal dan halaman bisnis dengan pengalaman navigasi yang menarik.","items":["Responsive layout","Personal branding","Interaksi halaman"]},{"title":"Dashboard & Web App","description":"Konsep aplikasi untuk mengelola data dan alur kerja dalam satu tempat.","items":["Dashboard","Tampilan tugas & kalender","Integrasi API"]},{"title":"Eksplorasi backend","description":"Konsep layanan web untuk kebutuhan data, formulir, dan integrasi frontend.","items":["REST API","Validasi data","Konfigurasi deployment"]}]};
  $("#footer-name").textContent=data.profile.name;
  $("#runtime-label").textContent="ORBIT / WEB • STATIC";
  render();
})();
