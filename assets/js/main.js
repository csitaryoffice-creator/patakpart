(function () {
  const links = [...document.querySelectorAll('[data-gallery]')];
  if (links.length && typeof HTMLDialogElement !== 'undefined') {
    let galleryTrigger = null;
    const dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-label', 'Fotó nagyítása');
    dialog.innerHTML = '<button type="button" autofocus>Bezárás</button><img alt=""><p></p>';
    document.body.append(dialog);
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => galleryTrigger?.focus());
    links.forEach(link => link.addEventListener('click', event => {
      event.preventDefault();
      galleryTrigger = link;
      const img = dialog.querySelector('img');
      img.src = link.href;
      img.alt = link.querySelector('img').alt;
      dialog.querySelector('p').textContent = img.alt;
      dialog.showModal();
    }));
  }
  const header = document.querySelector('.site-header');
  if (header) { const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 10); window.addEventListener('scroll', updateHeader, {passive:true}); updateHeader(); }
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#main-menu');

  if (header && toggle && menu) {
    const close = () => {
      header.dataset.menuOpen = 'false';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Menü megnyitása');
    };
    toggle.addEventListener('click', () => {
      const open = header.dataset.menuOpen !== 'true';
      header.dataset.menuOpen = String(open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menü bezárása' : 'Menü megnyitása');
      if (open) menu.querySelector('a')?.focus();
    });
    document.addEventListener('click', event => { if (!header.contains(event.target) && header.dataset.menuOpen === 'true') close(); });
    window.addEventListener('resize', () => { if (window.innerWidth > 1050 && header.dataset.menuOpen === 'true') close(); });
    menu.addEventListener('click', event => {
      if (event.target.closest('a')) close();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && header.dataset.menuOpen === 'true') {
        close();
        toggle.focus();
      }
    });
  }

  document.querySelectorAll('.google-carousel').forEach(carousel => {
    const track = carousel.querySelector('.review-track');
    const viewport = carousel.querySelector('.review-viewport');
    const slides = [...carousel.querySelectorAll('.google-carousel__slide')];
    const controls = carousel.querySelector('.google-carousel__controls');
    if (!track || !viewport || !slides.length || !controls) return;
    let index = 0, timer, transitionTimer, startX = null, startY = null;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const visible = () => window.innerWidth <= 700 ? 1 : window.innerWidth <= 1050 ? 2 : 3;
    const dots = slides.map((slide, i) => { const dot = document.createElement('button'); dot.type='button'; dot.className='review-dot'; dot.textContent=i+1; dot.setAttribute('aria-label', (i+1)+'. vélemény'); dot.addEventListener('click',()=>{ change(i); restart(); }); controls.append(dot); return dot; });
    const counter=document.createElement('span'); counter.className='review-counter'; controls.append(counter);
    function render() { counter.textContent=(index+1)+' / '+slides.length; const count=visible(); slides.forEach((slide,i)=>{const pos=(i-index+slides.length)%slides.length; slide.style.order=pos; slide.hidden=pos>=count;}); dots.forEach((dot,i)=>dot.setAttribute('aria-current',i===index?'true':'false')); }
    function change(next, direction=1) { clearTimeout(transitionTimer); next=(next+slides.length)%slides.length; if(next===index) return; if(motion.matches){index=next;render();return;} track.classList.remove('review-track--enter','review-track--exit'); track.style.setProperty('--review-direction',direction); void track.offsetWidth; track.classList.add('review-track--exit'); transitionTimer=setTimeout(()=>{index=next;render();track.classList.remove('review-track--exit');void track.offsetWidth;track.classList.add('review-track--enter');},220); }
    function restart(){clearInterval(timer); if(!motion.matches) timer=setInterval(()=>change(index+1),4800);}
    [['prev', 'Előző vélemények', '‹', -1], ['next', 'Következő vélemények', '›', 1]].forEach(([side, label, symbol, direction]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'review-arrow review-arrow--' + side;
      button.setAttribute('aria-label', label); button.textContent = symbol;
      button.addEventListener('click', () => { change(index + direction, direction); restart(); });
      if (direction < 0) viewport.before(button); else viewport.after(button);
    });
    carousel.addEventListener('mouseenter',()=>clearInterval(timer)); carousel.addEventListener('mouseleave',restart);
    carousel.addEventListener('focusin',()=>clearInterval(timer)); carousel.addEventListener('focusout',event=>{if(!carousel.contains(event.relatedTarget)) restart();});
    viewport.addEventListener('pointerdown',event=>{if(event.button!==0)return;startX=event.clientX;startY=event.clientY;viewport.classList.add('is-dragging');clearInterval(timer);});
    window.addEventListener('pointerup',event=>{if(startX===null)return;const dx=event.clientX-startX,dy=event.clientY-startY;startX=null;viewport.classList.remove('is-dragging');if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))change(index+(dx<0?1:-1),dx<0?1:-1);restart();});
    window.addEventListener('pointercancel',()=>{startX=null;viewport.classList.remove('is-dragging');restart();});
    window.addEventListener('resize',render,{passive:true}); render(); restart();
  });

  const bookingMount = document.querySelector('#booking-integrated');
  if (bookingMount) {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/foglalomotor/assets/app-scoped.css?v=20261214-booking3'; document.head.append(css);
    fetch('/foglalomotor/' + window.location.search).then(response => { if (!response.ok) throw new Error('unavailable'); return response.text(); }).then(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const page = doc.querySelector('.booking-page');
      if (!page) throw new Error('missing');
      bookingMount.replaceChildren(...page.childNodes);
      if (page.hasAttribute('data-static-preview')) {
        bookingMount.addEventListener('submit', event => event.preventDefault());
        bookingMount.addEventListener('click', event => { if (event.target.closest('a[href^="/foglalomotor/"]')) event.preventDefault(); });
      } else {
      const script = document.createElement('script'); script.src = '/foglalomotor/assets/app.js'; script.onerror = () => { bookingMount.insertAdjacentText('afterbegin','A foglalási felület nem indítható. '); }; document.body.append(script);
      }
    }).catch(() => { bookingMount.textContent = 'A foglalási felület jelenleg nem érhető el. Kérjük, próbálja újra később.'; });
  }
  const booking = document.querySelector('.page-home .booking-placeholder');
  if (booking) {
    document.documentElement.classList.add('booking-animated');
    const updateBooking = () => booking.classList.toggle('is-visible', window.scrollY > 35);
    window.addEventListener('scroll', updateBooking, { passive: true }); updateBooking();
  }
  const allowedTopics = new Set(['altalanos', 'foglalas', 'ceges-rendezveny', 'ajandekutalvany', 'programok', 'egyeb']);
  const topic = new URLSearchParams(location.search).get('tema');
  const select = document.querySelector('[name="tema"]');
  if (select && allowedTopics.has(topic)) select.value = topic;

  document.querySelectorAll('form[data-integration="pending"]').forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const status = form.querySelector('[role="status"]');
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      if (status) {
        status.textContent = 'Az online beküldés még nincs bekötve. Kérjük, írjon az info.patakpart@gmail.com címre, vagy hívja Juditot a +36 30 939 8565 számon.';
        status.focus();
      }
    });
  });
})();

(() => {
  const form=document.querySelector('.home-date-search');if(!form)return;
  const start=form.elements.checkin_date,end=form.elements.checkout_date;
  const today=new Date(),local=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  start.min=local;end.min=local;
  const validate=()=>{end.min=start.value||local;end.setCustomValidity(start.value&&end.value&&end.value<=start.value?'A távozás napja legyen az érkezés után.':'')};
  start.addEventListener('change',validate);end.addEventListener('change',validate);form.addEventListener('submit',validate);
})();
