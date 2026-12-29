(function () {
  // Four links. Each one lands on its section of the Shop page.
  // "also" lists the older category pages that light up the same link.
  const links = [
    { href: '/shop/', label: 'Shop', also: ['/shop/'] },
    { href: '/shop/#apothecary', label: 'Apothecary', also: ['/routines/', '/wash-house/', '/hair/'] },
    { href: '/shop/#ritual', label: 'Scent + Home', also: ['/ritual/'] },
    { href: '/shop/#dry-goods', label: 'Dry Goods', also: ['/dry-goods/', '/hornworks/'] },
  ];

  const path = window.location.pathname;

  const nav = document.createElement('nav');
  nav.id = 'gtr-shared-nav';
  nav.innerHTML = `
    <a class="nav-logo" href="/" aria-label="Ghost Town Ranch home">
      <img src="/GTRlogo.png" alt="Ghost Town Ranch"
        onerror="this.style.display='none';this.parentNode.innerHTML='<span style=\\'font-family:Georgia,serif;font-size:13px;letter-spacing:0.22em;text-transform:uppercase;color:#F6F6F3;\\'>Ghost Town Ranch</span>'">
    </a>
    <div class="nav-right">
      <ul class="nav-links" id="gtr-nav-links">
        ${links.map(l => `
          <li><a href="${l.href}"${l.also.some(p => path.startsWith(p)) ? ' class="active"' : ''}>${l.label}</a></li>
        `).join('')}
      </ul>
      <button class="nav-hamburger" id="gtr-nav-btn" aria-label="Menu" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </div>
  `;

  document.body.prepend(nav);

  const btn  = document.getElementById('gtr-nav-btn');
  const list = document.getElementById('gtr-nav-links');

  btn.addEventListener('click', function () {
    const open = list.classList.toggle('open');
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });

  list.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      list.classList.remove('open');
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });
})();

/* Grid fit: on tablet and phone, product grids fill every row evenly.
   Tablet uses 3 across when every run of cards divides by 3, otherwise 2.
   A leftover single card on a 2-across row goes full width as a wide card.
   Desktop layout is left as each page sets it. */
(function () {
  var st = document.createElement('style');
  st.textContent = '.pgrid > .pcard.gf-wide{grid-column:1/-1}' +
    '.pgrid > .pcard.gf-wide .pcard-img{aspect-ratio:2/1}' +
    '.pgrid > .pcard.gf-wide .pcard-img img{object-fit:contain;background:#fff}' +
    '.pgrid > .pcard.gf-wide .pcard-img img.alt{display:none}';
  document.head.appendChild(st);

  function visible(el) { return getComputedStyle(el).display !== 'none'; }

  function fitGrid(g) {
    var w = window.innerWidth;
    var kids = [].slice.call(g.children).filter(visible);
    var runs = [], run = [];
    kids.forEach(function (k) {
      if (k.classList.contains('pcard')) run.push(k);
      else { if (run.length) runs.push(run); run = []; }
    });
    if (run.length) runs.push(run);

    var cols = 0;
    if (w <= 640) cols = 2;
    else if (w <= 980) cols = runs.every(function (r) { return r.length % 3 === 0; }) ? 3 : 2;

    var tpl = cols ? 'repeat(' + cols + ',1fr)' : '';
    if (g.style.gridTemplateColumns !== tpl) g.style.gridTemplateColumns = tpl;

    [].slice.call(g.querySelectorAll(':scope > .pcard')).forEach(function (c) {
      var want = false;
      if (cols === 2) runs.forEach(function (r) { if (r.length % 2 === 1 && r[r.length - 1] === c) want = true; });
      if (c.classList.contains('gf-wide') !== want) c.classList.toggle('gf-wide', want);
    });
  }

  function fitAll() { [].slice.call(document.querySelectorAll('.pgrid')).forEach(fitGrid); }

  var t;
  function soon() { clearTimeout(t); t = setTimeout(fitAll, 60); }

  fitAll();
  window.addEventListener('load', fitAll);
  window.addEventListener('resize', soon);
  if (window.MutationObserver) {
    var mo = new MutationObserver(soon);
    [].slice.call(document.querySelectorAll('.pgrid')).forEach(function (g) {
      mo.observe(g, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden'] });
    });
  }
})();
