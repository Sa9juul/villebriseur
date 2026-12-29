// Menu (åbnes fra header-knappen) og billedtæller til galleriet på mobil.
(function () {
  const menu = document.getElementById('site-menu');
  const openers = document.querySelectorAll('[data-menu-open]');
  if (menu && typeof menu.showModal === 'function') {
    const setExpanded = (v) => openers.forEach((b) => b.setAttribute('aria-expanded', String(v)));
    openers.forEach((btn) => btn.addEventListener('click', () => { menu.showModal(); setExpanded(true); }));
    menu.querySelectorAll('[data-menu-close]').forEach((b) => b.addEventListener('click', () => menu.close()));
    // Klik på den mørke baggrund lukker menuen
    menu.addEventListener('click', (e) => { if (e.target === menu) menu.close(); });
    menu.addEventListener('close', () => setExpanded(false));
  }

  // Galleri: vis "2 / 4" når man swiper på mobil
  const gallery = document.querySelector('.gallery');
  const counter = document.querySelector('[data-gallery-index]');
  if (gallery && counter) {
    let ticking = false;
    gallery.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const i = Math.round(gallery.scrollLeft / Math.max(1, gallery.clientWidth));
        counter.textContent = String(i + 1);
        ticking = false;
      });
    }, { passive: true });
  }

// Farvefilter på produktoversigten
const filter = document.querySelector('.filter');
if (filter) {
  const cards = document.querySelectorAll('.shop-card');
  const count = document.querySelector('.shop-count');
  filter.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    const want = btn.dataset.filter;
    filter.querySelectorAll('.filter-btn').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    let n = 0;
    cards.forEach((card) => {
      const show = !want || card.dataset.colors.split('|').includes(want);
      card.hidden = !show;
      if (show) n++;
      // Kort med billeder pr. farve: vis den valgte farves billeder og link til den
      if (card.dataset.variants) {
        const imgs = card.querySelectorAll('.shop-card-track img');
        if (!card.dataset.base) {
          card.dataset.base = JSON.stringify([...imgs].map((img) => img.getAttribute('src')));
          card.dataset.href = card.getAttribute('href');
        }
        const own = want && JSON.parse(card.dataset.variants)[want];
        const srcs = own || JSON.parse(card.dataset.base);
        // Har farven kun ét billede, skjules hover-billedet
        imgs.forEach((img, i) => { img.hidden = !srcs[i]; if (srcs[i]) img.src = srcs[i]; });
        card.href = own ? `${card.dataset.href}?color=${encodeURIComponent(want)}` : card.dataset.href;
      }
    });
    if (count) count.textContent = `${n} style${n === 1 ? '' : 's'}`;
    const current = filter.querySelector('.filter-current');
    if (current) current.textContent = want ? `: ${want}` : '';
    filter.open = false;
  });
  // Klik uden for listen lukker den
  document.addEventListener('click', (e) => { if (!filter.contains(e.target)) filter.open = false; });
}
})();
