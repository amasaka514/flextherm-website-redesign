(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('header');
  const update = () => header.classList.toggle('scrolled', scrollY > 80);
  update();
  addEventListener('scroll', update, {passive:true});

  function enter(el, delay, duration) {
    el.style.setProperty('--delay', delay + 'ms');
    el.style.setProperty('--duration', duration + 'ms');
    el.classList.remove('waiting');
    el.classList.add('enter');
    el.addEventListener('animationend', function done(event) {
      if (event.target !== el) return;
      el.classList.remove('enter');
      el.removeEventListener('animationend', done);
    });
  }
  const first = document.querySelector('.showcase,section');
  const copy = first.querySelector('.story.active') || first.querySelector('h1').parentElement;
  if (!location.hash) {
    ['small,h1','p,strong,h3,.specs','.btn'].forEach((selector,i) =>
      copy.querySelectorAll(selector).forEach(el => enter(el,i*100,540)));
    const artwork = first.querySelector('.rail,.detail .g2>div:first-child');
    if (artwork) enter(artwork,300,540);
  }

  function count(el) {
    const final = el.textContent;
    const number = final.match(/[0-9,]+/);
    if (!number || reduced.matches) return;
    const total = Number(number[0].replaceAll(',',''));
    const start = performance.now();
    el.setAttribute('aria-label',final);
    function tick(now) {
      const t = Math.min(1,Math.max(0,(now-start)/720));
      if (reduced.matches || t===1) { el.textContent=final; return; }
      const n = Math.round(total*(1-(1-t)**3));
      el.textContent=final.replace(number[0], n.toLocaleString('en-US'));
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      let row=0, card=0;
      for (const {target:el,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(el);
        const delay = el.matches('.row') ? row++*55 : el.matches('.g4>div') ? card++*80 : 0;
        enter(el,delay,440);
        const value=el.querySelector('.metrics h2');
        if (value) count(value);
      }
    });
    document.querySelectorAll('section :is(small,h2,h3,article,.step,.row,img,.g4>div,.metrics .g>div),footer h2').forEach(el => {
      if (first.contains(el) || el.parentElement.closest('article,.step,.row,.g4>div,.metrics .g>div')) return;
      el.classList.add('waiting');
      observer.observe(el);
    });
  }

  const main = document.querySelector('.detail .g2>div:first-child>img');
  if (!main) return;
  const cover = main.src;
  let request=0;
  document.querySelectorAll('.detail .g5 img').forEach((thumb,i) => {
    thumb.tabIndex=0;
    thumb.setAttribute('role','button');
    thumb.setAttribute('aria-label','Product photo '+(i+1));
    thumb.onkeydown=e=>{
      if (e.key==='Enter'||e.key===' ') { e.preventDefault(); thumb.click(); }
    };
    thumb.onclick=async()=>{
      const ticket=++request;
      const next = new Image();
      next.src=main.src===thumb.src ? cover : thumb.src;
      try { await next.decode(); } catch { return; }
      if (ticket!==request) return;
      const old=main.cloneNode();
      old.className='gallery-old';
      old.setAttribute('aria-hidden','true');
      main.parentElement.querySelector('.gallery-old')?.remove();
      main.after(old);
      main.src=next.src;
      old.onanimationend=()=>old.remove();
    };
  });
})();
