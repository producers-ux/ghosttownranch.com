// Klaviyo onsite script: loads the Ranch Hand chat (Klaviyo Customer Agent) and
// Klaviyo tracking on every page that has the cart. Public company ID, safe in the browser.
(function() {
  if (window.__gtrKlaviyo) return;
  window.__gtrKlaviyo = true;
  var k = document.createElement('script');
  k.async = true;
  k.src = 'https://static.klaviyo.com/onsite/js/UTbZ3B/klaviyo.js?company_id=UTbZ3B';
  document.head.appendChild(k);
})();

// Ranch Hand product cards: Klaviyo's chat cards show $0.00 on this headless site.
// Fill each card's price from Shopify (same Storefront API as the cart), hide it if the
// product isn't for sale, and point card links straight at ghosttownranch.com
// (products with no page on this site, like retired items, go to /shop/), and route
// the card's Add to cart into the GTR cart.
(function() {
  var SHOP = 'muq7w3-im.myshopify.com', TOKEN = 'c6efa00d9c5d9849c6c13d59cca6ab82';
  var cache = {};
  function handleFrom(href) {
    var m = /\/products\/([^/?#]+)/.exec(href || '');
    return m ? m[1] : null;
  }
  function price(handle) {
    if (!cache[handle]) {
      var page = fetch('/products/' + handle + '/', { method: 'HEAD' })
        .then(function(r) { return r.ok; }).catch(function() { return true; });
      var shop = fetch('https://' + SHOP + '/api/2025-01/graphql.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN },
        body: JSON.stringify({ query: 'query($h:String!){product(handle:$h){availableForSale priceRange{minVariantPrice{amount}} variants(first:2){nodes{id availableForSale}}}}', variables: { h: handle } })
      }).then(function(r) { return r.json(); }).then(function(j) {
        var p = j && j.data && j.data.product;
        return p && p.availableForSale ? p : null;
      }).catch(function() { return null; });
      cache[handle] = Promise.all([page, shop]).then(function(x) {
        var p = x[1];
        return {
          listed: x[0],
          amount: p ? Number(p.priceRange.minVariantPrice.amount) : null,
          variants: p ? p.variants.nodes : []
        };
      });
    }
    return cache[handle];
  }
  function fixLinks(root) {
    [].forEach.call(root.querySelectorAll('a[href*="/products/"]'), function(a) {
      var href = a.getAttribute('href');
      if (!/myshopify\.com|shop\.ghosttownranch\.com/.test(href)) return;
      var h = handleFrom(href);
      if (!h) return;
      a.setAttribute('href', 'https://ghosttownranch.com/products/' + h + '/');
      price(h).then(function(r) {
        if (!r.listed) a.setAttribute('href', 'https://ghosttownranch.com/shop/');
      });
    });
  }
  function fix() {
    [].forEach.call(document.querySelectorAll('.kl-hub-price[data-testid="price"]'), function(el) {
      if (el.getAttribute('data-gtr-price')) return;
      if (!/^\$?0(\.00)?$/.test(el.textContent.trim())) return;
      var card = el, href = null;
      for (var i = 0; i < 8 && card && !href; i++) {
        var a = card.querySelector && card.querySelector('a[href*="/products/"]');
        if (a) href = a.getAttribute('href'); else card = card.parentElement;
      }
      var h = handleFrom(href);
      if (!h) { el.style.display = 'none'; return; }
      el.setAttribute('data-gtr-price', 'pending');
      el.style.visibility = 'hidden';
      price(h).then(function(r) {
        el.setAttribute('data-gtr-price', 'done');
        if (!r.listed || r.amount == null) { el.style.display = 'none'; return; }
        el.textContent = '$' + r.amount.toFixed(2);
        el.style.visibility = '';
      });
    });
    fixLinks(document);
  }
  // The card's Add to cart posts to Shopify's theme cart (/cart/add.js), which doesn't
  // exist here. Send it to the GTR cart instead: one-option products go straight in,
  // products with options (scents, sizes) open their page so the shopper can pick.
  document.addEventListener('click', function(ev) {
    var btn = ev.target.closest && ev.target.closest('[data-testid="add-to-cart-button"]');
    if (!btn) return;
    var card = btn.closest('[data-testid="product-info-card"]');
    var a = card && card.querySelector('a[href*="/products/"], a[href$="/shop/"]');
    if (!a) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    var h = handleFrom(a.getAttribute('href'));
    if (!h) { location.href = '/shop/'; return; }
    var page = '/products/' + h + '/';
    price(h).then(function(r) {
      if (!r.listed) { location.href = '/shop/'; return; }
      var v = r.variants;
      if (v.length === 1 && v[0].availableForSale && window.GTRCart) {
        GTRCart.addVariant(v[0].id, 1).then(function(ok) { if (!ok) location.href = page; });
      } else {
        location.href = page;
      }
    });
  }, true);

  var queued = false;
  new MutationObserver(function() {
    if (queued) return;
    queued = true;
    setTimeout(function() { queued = false; fix(); }, 150);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();

// Ranch Hand button. Klaviyo's own launcher stays on the page but unseen; ours sits in the
// corner and taps it: the Bull in a chat bubble. On tap it turns into the desk bell, rings,
// and the chat opens. It only shows once Klaviyo's chat is ready, and hides while chat is open.
(function() {
  var KL = 'button[aria-label="Open chat"]', el = null, ringing = false;
  var st = document.createElement('style');
  st.textContent = KL + '{opacity:0!important;pointer-events:none!important}' +
    '[data-gtr-quiet],[data-gtr-quiet] *{pointer-events:none!important}' +
    '.gtr-desk{position:fixed;right:12px;bottom:12px;z-index:90;width:62px;height:62px;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.gtr-desk[hidden]{display:none}' +
    '.gtr-desk:focus-visible{outline:2px solid #5D643A;outline-offset:3px;border-radius:14px}' +
    '.gtr-desk-bub{position:absolute;inset:0;transition:opacity .18s,transform .25s cubic-bezier(.3,1.4,.6,1);transform-origin:80% 85%}' +
    '.gtr-desk-bub svg{width:62px;height:62px;display:block;filter:drop-shadow(0 4px 10px rgba(0,0,0,.28))}' +
    '.gtr-desk-bub img{position:absolute;left:50%;top:45%;width:34px;height:34px;transform:translate(-50%,-50%)}' +
    '.gtr-desk-pill{position:absolute;right:0;bottom:6px;display:flex;align-items:center;gap:10px;height:50px;padding:0 18px 0 13px;border-radius:25px;border:1px solid rgba(255,252,243,.35);background:#0A0A0A;color:#FFFCF3;' +
      "font:400 12px/1 'JetBrains Mono',Menlo,Consolas,monospace;letter-spacing:.09em;text-transform:uppercase;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.28);" +
      'opacity:0;transform:scale(.6);transform-origin:calc(100% - 30px) 60%;pointer-events:none;transition:opacity .18s,transform .22s}' +
    '.gtr-desk.say .gtr-desk-pill{opacity:1;transform:none;pointer-events:auto}' +
    '.gtr-desk.say .gtr-desk-bub{opacity:0;transform:scale(.6)}' +
    '.gtr-desk.say .gtr-desk-pill svg{animation:gtr-ring .32s ease .15s 3;transform-origin:50% 85%}' +
    '@keyframes gtr-ring{0%,100%{transform:none}25%{transform:rotate(-9deg)}75%{transform:rotate(9deg)}}' +
    '@media (min-width:901px){.gtr-desk{right:24px;bottom:24px}}' +
    '@media (prefers-reduced-motion:reduce){.gtr-desk *{transition:none!important;animation:none!important}}';
  document.head.appendChild(st);

  function build() {
    el = document.createElement('button');
    el.type = 'button';
    el.className = 'gtr-desk';
    el.hidden = true;
    el.setAttribute('aria-label', 'Ring the bell. Chat with the Ranch Hand');
    el.innerHTML = '<span class="gtr-desk-bub" aria-hidden="true"><svg viewBox="0 0 60 60"><path d="M30 3C14.500 3 3 13.500 3 27s11.500 24 27 24c2.600 0 5.100-.3 7.500-.9L51 57l-3.200-12.600C53.500 40 57 34 57 27 57 13.500 45.500 3 30 3z" fill="#0A0A0A" stroke="#FFFCF3" stroke-opacity=".35"/></svg>' +
      '<img src="/ghost_town_ranch_bull_icon_filled_in_white.png" alt=""></span>' +
      '<span class="gtr-desk-pill" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="#FFFCF3" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22a11 11 0 0 1 22 0z"/><path d="M3.500 26h25"/><path d="M16 11V8.200M13.600 7.600h4.800"/><path d="M4.500 11.500 2.600 9.800M8.500 7 7.400 4.700M27.500 11.500l1.900-1.700M23.500 7l1.100-2.300" stroke="#C9CF8E"/></svg>Ring the bell</span>';
    el.addEventListener('click', function() {
      if (ringing) return;
      ringing = true;
      ding();
      el.classList.add('say');
      var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(function() {
        var k = document.querySelector(KL);
        quiet(null);
        if (k) k.click();
        setTimeout(function() { ringing = false; el.classList.remove('say'); sync(); }, 250);
      }, still ? 0 : 1150);
    });
    document.body.appendChild(el);
  }
  // Soft desk-bell ding, made in the browser (no sound file). Plays only on a tap.
  function ding() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var c = new AC(), t = c.currentTime + .15, out = c.createGain();
      out.gain.value = .09;
      out.connect(c.destination);
      [[2093, 1, 1.3], [4186, .35, .7], [5650, .18, .4]].forEach(function(p) {
        var o = c.createOscillator(), g = c.createGain();
        o.frequency.value = p[0];
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(p[1], t + .006);
        g.gain.exponentialRampToValueAtTime(.0001, t + p[2]);
        o.connect(g); g.connect(out);
        o.start(t); o.stop(t + p[2] + .05);
      });
      setTimeout(function() { c.close(); }, 1800);
    } catch (e) {}
  }
  function chatOpen() {
    return [].some.call(document.querySelectorAll('[role="dialog"][aria-label="Chat"]'), function(d) {
      var r = d.getBoundingClientRect(), c = getComputedStyle(d);
      return r.width > 40 && r.height > 40 && r.top < innerHeight && r.left < innerWidth && c.visibility !== 'hidden' && c.opacity !== '0';
    });
  }
  // Klaviyo's launcher sits in a wrapper that would catch taps meant for our button.
  // Let taps fall through that wrapper, but only while the chat is closed.
  function quiet(k) {
    var top = k;
    while (top && top.parentElement && top.parentElement !== document.body) top = top.parentElement;
    [].forEach.call(document.querySelectorAll('[data-gtr-quiet]'), function(n) { if (n !== top) n.removeAttribute('data-gtr-quiet'); });
    if (top && !top.hasAttribute('data-gtr-quiet')) top.setAttribute('data-gtr-quiet', '');
  }
  function sync() {
    if (ringing) return;
    var k = document.querySelector(KL);
    if (!k && !el) return;
    if (!el) build();
    if (k && k.tabIndex !== -1) { k.tabIndex = -1; k.setAttribute('aria-hidden', 'true'); }
    var show = !!k && !chatOpen();
    quiet(show ? k : null);
    if (el.hidden === show) el.hidden = !show;
  }
  setInterval(sync, 400);
})();

// Territories print names for the cart (loaded once, on pages that don't already have them).
(function() {
  if (window.GTR_TERRITORIES || document.querySelector('script[src="/territories.js"]')) return;
  var t = document.createElement('script');
  t.src = '/territories.js';
  t.onload = function() { if (window.GTRCart && window.GTRCart.rerender) window.GTRCart.rerender(); };
  document.head.appendChild(t);
})();

// GTR Cart — one Shopify cart shared by every page.
// Uses the Storefront Cart API and the same localStorage key (gtr_cart_id) as the
// product pages and Ritual, so whatever a shopper adds anywhere lands in one cart
// and one checkout.
(function() {
  var DOMAIN      = 'muq7w3-im.myshopify.com';   // permanent Shopify address; unaffected by custom domain changes
  var TOKEN       = 'c6efa00d9c5d9849c6c13d59cca6ab82';
  var API_VERSION = '2025-01';
  var CART_KEY    = 'gtr_cart_id';
  var MIRROR_KEY  = 'gtr_cart_v2';   // read by gtr-controls.js for the nav badge

  // ── PAIRINGS ───────────────────────────────────────────────────────────────
  // One suggestion shown under the cart. Key = product in cart, value = what goes with it.
  // Edit freely. The first cart item that has an available, not-yet-added partner wins;
  // otherwise FALLBACK is tried in order.
  var PAIRS = {
    'ranch-water-body-room-fragrance':        'the-still-amber-glass-reed-diffuser',
    'the-still-amber-glass-reed-diffuser':    'ranch-water-body-room-fragrance',
    'the-monument-candle':                    'ranch-water-body-room-fragrance',
    'trail-light-travel-soy-candle':          'ranch-water-body-room-fragrance',
    'the-wash': 'hand-cream-citrus-pink-pepper',
    'hand-body-wash-grapefruit':              'hand-cream-citrus-pink-pepper',
    'hand-body-wash-grapefruit-1':            'hand-cream-citrus-pink-pepper',
    'hand-body-wash-patchouli-amber-vanilla': 'hand-cream-citrus-pink-pepper',
    'hand-cream-citrus-pink-pepper': 'the-wash',
    'drawn-line-matte-lip-color':             'long-shot-peptide-mascara',
    'long-shot-peptide-mascara':              'drawn-line-matte-lip-color',
    'rose-cut-daily-facial-wash':             'the-grade-peptide-anti-aging-serum',
    'the-grade-peptide-anti-aging-serum':               'the-hold-anti-age-day-cream',
    'the-hold-anti-age-day-cream':            'the-grade-peptide-anti-aging-serum',
    'moisturising-day-cream':                 'the-grade-peptide-anti-aging-serum',
    'dusk-till-dawn-hydration-gel':            'gold-rush-hydrogel-eye-mask',
    'the-shakedown-makeup-remover':'rose-cut-daily-facial-wash',
    'rosemary-mint-revive-hair-scalp-oil':  'trails-end-leave-in-hair-conditioner',
    'outlaws-reserve-2-in-1-hair-skin-rinse': 'rosemary-mint-revive-hair-scalp-oil',
    'dry-creek-quick-refresh-hair-mist':      'trails-end-leave-in-hair-conditioner',
    'last-call-plant-protein-styling-gel': 'outlaws-reserve-2-in-1-hair-skin-rinse',
    'day-ride-bag':                           'drawn-line-matte-lip-color'
  };
  var FALLBACK = ['ranch-water-body-room-fragrance', 'day-ride-bag'];
  // Short line under the suggestion, shown only when it is true: the product in `with` is already
  // in the cart, and there is no Day Ride (its free-bag discount does not combine with this one).
  var PAIR_NOTES = {
    'drawn-line-matte-lip-color': { with: 'long-shot-peptide-mascara',  text: 'Buy both, save $17 at checkout.' },
    'long-shot-peptide-mascara':  { with: 'drawn-line-matte-lip-color', text: 'Buy both, save $17 at checkout.' }
  };

  // ── STATE ──────────────────────────────────────────────────────────────────
  var cart = { id: null, checkoutUrl: '', lines: [] };
  var busy = false;
  var queue = [];
  var pairCache = {};       // handle -> product data, or false if unavailable

  var LINE_FIELDS = 'id quantity cost { totalAmount { amount } } sellingPlanAllocation { sellingPlan { name } } merchandise { ... on ProductVariant { id title price { amount } image { url altText } product { title handle } } }';
  var CART_FIELDS = 'id checkoutUrl lines(first: 50) { edges { node { ' + LINE_FIELDS + ' } } }';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return '$' + Number(n).toFixed(2).replace(/\.00$/, ''); }
  function gid(id) {
    id = String(id);
    return id.indexOf('gid://') === 0 ? id : 'gid://shopify/ProductVariant/' + id;
  }
  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  function api(query, variables) {
    return fetch('https://' + DOMAIN + '/api/' + API_VERSION + '/graphql.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN },
      body: JSON.stringify({ query: query, variables: variables || {} })
    }).then(function(r) { return r.json(); });
  }

  function applyCart(c) {
    if (!c) return;
    cart.id = c.id;
    cart.checkoutUrl = c.checkoutUrl;
    cart.lines = c.lines.edges.map(function(e) { return e.node; });
    store(CART_KEY, c.id);
    // Mirror the count for the nav badge (gtr-controls.js reads items[].qty).
    store(MIRROR_KEY, JSON.stringify({ items: cart.lines.map(function(l) { return { qty: l.quantity }; }) }));
  }

  // ── CART API ───────────────────────────────────────────────────────────────
  function fetchCart(id) {
    return api('query($id: ID!) { cart(id: $id) { ' + CART_FIELDS + ' } }', { id: id })
      .then(function(r) { return r && r.data && r.data.cart; });
  }
  function createCart(lines) {
    return api('mutation($lines: [CartLineInput!]) { cartCreate(input: { lines: $lines }) { cart { ' + CART_FIELDS + ' } } }',
      { lines: lines || [] })
      .then(function(r) { return r && r.data && r.data.cartCreate && r.data.cartCreate.cart; });
  }
  function mutate(name, args, vars) {
    return api('mutation(' + args + ') { ' + name + ' { cart { ' + CART_FIELDS + ' } userErrors { message } } }', vars)
      .then(function(r) {
        var key = name.split('(')[0];
        var out = r && r.data && r.data[key];
        if (!out || (out.userErrors && out.userErrors.length)) throw new Error('cart');
        return out.cart;
      });
  }

  // Serialize writes so quick taps don't race each other.
  function run(task) {
    return new Promise(function(resolve) {
      queue.push(function() {
        return task().then(resolve, function() { resolve(null); });
      });
      pump();
    });
  }
  function pump() {
    if (busy || !queue.length) return;
    busy = true;
    var job = queue.shift();
    job().then(function() { busy = false; pump(); });
  }

  function ensureCart() {
    if (cart.id) return Promise.resolve(cart.id);
    return createCart([]).then(function(c) { applyCart(c); return cart.id; });
  }

  // Carry over anything left in the old local-only cart (pre-unification visitors).
  function legacyLines() {
    try {
      var old = JSON.parse(read(MIRROR_KEY) || '{}');
      if (!('checkoutId' in old) || !Array.isArray(old.items)) return [];
      return old.items.filter(function(i) { return i.id && i.qty > 0; })
        .map(function(i) { return { merchandiseId: gid(i.id), quantity: i.qty }; });
    } catch (e) { return []; }
  }

  function boot() {
    var legacy = legacyLines();
    var id = read(CART_KEY);
    return run(function() {
      var p = id ? fetchCart(id) : Promise.resolve(null);
      return p.then(function(c) {
        if (c) {
          applyCart(c);
          if (!legacy.length) return;
          return mutate('cartLinesAdd(cartId: $id, lines: $lines)', '$id: ID!, $lines: [CartLineInput!]!',
            { id: cart.id, lines: legacy }).then(applyCart);
        }
        return createCart(legacy).then(applyCart);
      });
    }).then(render);
  }

  // ── STYLES ─────────────────────────────────────────────────────────────────
  var style = document.createElement('style');
  style.textContent = `
    .gtr-cart-overlay{display:none;position:fixed;inset:0;background:rgba(20,20,20,0.4);z-index:2147483647;backdrop-filter:blur(2px);}
    .gtr-cart-overlay.open{display:block;}
    .gtr-cart-drawer{position:fixed;top:0;right:-560px;width:480px;max-width:100vw;height:100vh;height:100dvh;background:#FBFBF9;z-index:2147483647;display:flex;flex-direction:column;transition:right 0.35s cubic-bezier(0.4,0,0.2,1);box-shadow:-8px 0 40px rgba(0,0,0,0.12);}
    .gtr-cart-drawer.open{right:0;}
    .gtr-cart-header{display:flex;justify-content:space-between;align-items:center;padding:28px 32px;border-bottom:1px solid #E2E4E0;}
    .gtr-cart-title{font-family:'Barlow Condensed',sans-serif;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#141414;font-weight:500;}
    .gtr-cart-count{font-family:'Cormorant Garamond',serif;font-size:13px;color:#6E716C;}
    .gtr-cart-close{background:none;border:none;cursor:pointer;color:#6E716C;font-size:24px;line-height:1;padding:0;transition:color 0.2s;}
    .gtr-cart-close:hover{color:#141414;}
    /* Items, bag note and pairing scroll as one, so a swipe anywhere above the footer moves the list */
    .gtr-cart-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;}
    .gtr-cart-header,.gtr-cart-footer,.gtr-ride,.gtr-pair{flex:none;}
    .gtr-cart-items{flex:1 0 auto;padding:24px 32px;display:flex;flex-direction:column;gap:24px;}
    .gtr-cart-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;gap:16px;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:20px;color:#6E716C;text-align:center;}
    .gtr-cart-item{display:grid;grid-template-columns:72px 1fr auto;gap:16px;align-items:start;padding-bottom:24px;border-bottom:1px solid #E2E4E0;}
    .gtr-cart-item:last-child{border-bottom:none;padding-bottom:0;}
    .gtr-item-img{width:72px;height:96px;object-fit:cover;background:#E2E4E0;}
    .gtr-item-info{display:flex;flex-direction:column;gap:6px;}
    .gtr-item-name{font-family:'Barlow Condensed',sans-serif;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#141414;font-weight:500;}
    .gtr-item-variant{font-family:'Barlow',sans-serif;font-size:12px;color:#6E716C;}
    .gtr-item-qty{display:flex;align-items:center;gap:10px;margin-top:8px;}
    .gtr-qty-btn{background:none;border:1px solid #E2E4E0;width:28px;height:28px;cursor:pointer;font-size:16px;color:#141414;transition:all 0.2s;display:flex;align-items:center;justify-content:center;}
    .gtr-qty-btn:hover{border-color:#B5B99A;}
    .gtr-qty-num{font-family:'Barlow Condensed',sans-serif;font-size:14px;color:#141414;min-width:20px;text-align:center;}
    .gtr-item-price{font-family:'Cormorant Garamond',serif;font-size:20px;color:#141414;white-space:nowrap;}
    .gtr-item-remove{display:block;margin-top:8px;background:none;border:none;font-family:'Barlow Condensed',sans-serif;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#6E716C;cursor:pointer;padding:0;transition:color 0.2s;}
    .gtr-item-remove:hover{color:#141414;}
    .gtr-ride{display:none;margin:0 32px;padding:16px 0;border-bottom:1px solid #E2E4E0;}
    .gtr-ride.show{display:block;}
    .gtr-ride-row{display:flex;align-items:center;gap:14px;}
    .gtr-ride-dots{display:flex;gap:4px;flex:none;}
    .gtr-ride-dots i{width:10px;height:10px;border:1px solid #141414;display:block;}
    .gtr-ride-dots i.on{background:#141414;}
    .gtr-ride-text{font-family:'Barlow',sans-serif;font-size:13px;line-height:1.45;color:#141414;}
    .gtr-ride-text a{color:#141414;font-family:'Barlow Condensed',sans-serif;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;text-decoration:none;border-bottom:1px solid currentColor;white-space:nowrap;}
    .gtr-pair{display:none;margin:0 32px 0;padding:20px 0;border-top:1px solid #E2E4E0;}
    .gtr-pair.show{display:block;}
    .gtr-pair-label{font-family:'Barlow Condensed',sans-serif;font-size:10px;letter-spacing:0.25em;text-transform:uppercase;color:#6E716C;margin-bottom:12px;}
    .gtr-pair-row{display:grid;grid-template-columns:56px 1fr auto;gap:14px;align-items:center;}
    .gtr-pair-img{width:56px;height:72px;object-fit:cover;background:#E2E4E0;display:block;}
    .gtr-pair-name{font-family:'Barlow Condensed',sans-serif;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#141414;font-weight:500;text-decoration:none;}
    .gtr-pair-price{font-family:'Cormorant Garamond',serif;font-size:17px;color:#141414;margin-top:2px;}
    .gtr-pair-note{font-family:'Barlow',sans-serif;font-size:12px;color:#6E716C;margin-top:4px;}
    .gtr-pair-add{background:none;border:1px solid #141414;color:#141414;cursor:pointer;padding:10px 14px;font-family:'Barlow Condensed',sans-serif;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;transition:all 0.2s;white-space:nowrap;}
    .gtr-pair-add:hover{background:#141414;color:#FBFBF9;}
    .gtr-pair-add:disabled{opacity:0.5;cursor:default;}
    .gtr-cart-footer{padding:24px 32px;border-top:1px solid #E2E4E0;display:flex;flex-direction:column;gap:16px;}
    .gtr-cart-subtotal{display:flex;justify-content:space-between;align-items:baseline;}
    .gtr-subtotal-label{font-family:'Barlow Condensed',sans-serif;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#6E716C;}
    .gtr-subtotal-amount{font-family:'Cormorant Garamond',serif;font-size:28px;color:#141414;}
    .gtr-cart-note{font-family:'Barlow',sans-serif;font-size:12px;color:#6E716C;text-align:center;}
    .gtr-checkout-btn{display:block;width:100%;padding:18px;background:#141414;color:#FBFBF9;border:none;cursor:pointer;font-family:'Barlow Condensed',sans-serif;font-size:12px;letter-spacing:0.2em;text-transform:uppercase;text-decoration:none;text-align:center;transition:background 0.2s;}
    .gtr-checkout-btn:hover{background:#262725;}
    .gtr-checkout-btn.wait{opacity:0.5;pointer-events:none;}
    .gtr-continue-btn{display:block;text-align:center;font-family:'Barlow Condensed',sans-serif;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#6E716C;cursor:pointer;background:none;border:none;border-bottom:1px solid #E2E4E0;padding-bottom:2px;transition:color 0.2s;}
    .gtr-continue-btn:hover{color:#141414;}
    @media(max-width:600px){.gtr-cart-drawer{width:100vw;right:-115vw;}.gtr-cart-header,.gtr-cart-items,.gtr-cart-footer{padding-left:20px;padding-right:20px;}.gtr-pair,.gtr-ride{margin:0 20px;}.gtr-cart-header{padding-top:16px;padding-bottom:16px;}.gtr-cart-close{width:44px;height:44px;margin-right:-12px;}.gtr-cart-footer{padding-top:14px;padding-bottom:14px;gap:10px;}}
  `;
  document.head.appendChild(style);

  // ── MARKUP ─────────────────────────────────────────────────────────────────
  function mount() {
    if (document.getElementById('gtr-drawer')) return;
    var div = document.createElement('div');
    div.innerHTML = `
      <div class="gtr-cart-overlay" id="gtr-overlay" onclick="GTRCart.close()"></div>
      <div class="gtr-cart-drawer" id="gtr-drawer" role="dialog" aria-label="Cart">
        <div class="gtr-cart-header">
          <div>
            <div class="gtr-cart-title">Your Cart</div>
            <div class="gtr-cart-count" id="gtr-item-count"></div>
          </div>
          <button class="gtr-cart-close" onclick="GTRCart.close()" aria-label="Close cart">×</button>
        </div>
        <div class="gtr-cart-body" tabindex="-1">
          <div class="gtr-ride" id="gtr-ride"></div>
          <div class="gtr-ride" id="gtr-comb"></div>
          <div class="gtr-cart-items" id="gtr-items"></div>
          <div class="gtr-pair" id="gtr-pair"></div>
        </div>
        <div class="gtr-cart-footer" id="gtr-footer" style="display:none">
          <div class="gtr-cart-subtotal">
            <span class="gtr-subtotal-label">Subtotal</span>
            <span class="gtr-subtotal-amount" id="gtr-subtotal">$0</span>
          </div>
          <p class="gtr-cart-note">Taxes and shipping calculated at checkout</p>
          <a href="#" class="gtr-checkout-btn" id="gtr-checkout-btn">Checkout →</a>
          <button class="gtr-continue-btn" onclick="GTRCart.close()">Continue Shopping</button>
        </div>
      </div>
    `;
    document.body.appendChild(div);
    document.getElementById('gtr-checkout-btn').addEventListener('click', function(e) {
      e.preventDefault();
      // Wait for any pending cart writes so checkout always has every item.
      var btn = this;
      btn.classList.add('wait');
      run(function() { return Promise.resolve(); }).then(function() {
        if (cart.checkoutUrl) window.location.href = cart.checkoutUrl;
        else btn.classList.remove('wait');
      });
    });
  }

  // ── RENDER ─────────────────────────────────────────────────────────────────
  function render() {
    var itemsEl = document.getElementById('gtr-items');
    if (!itemsEl) return;
    var footerEl  = document.getElementById('gtr-footer');
    var countEl   = document.getElementById('gtr-item-count');

    var total = 0, count = 0;
    cart.lines.forEach(function(l) {
      total += l.cost ? parseFloat(l.cost.totalAmount.amount) : parseFloat(l.merchandise.price.amount) * l.quantity;
      count += l.quantity;
    });

    countEl.textContent = count + ' item' + (count !== 1 ? 's' : '');
    document.getElementById('gtr-subtotal').textContent = money(total);

    if (!cart.lines.length) {
      itemsEl.innerHTML = '<div class="gtr-cart-empty"><p>Your cart is empty.</p><p style="font-size:14px;font-style:normal;font-family:\'Barlow Condensed\',sans-serif;letter-spacing:0.1em;text-transform:uppercase;margin-top:8px;">Something belongs here.</p></div>';
      footerEl.style.display = 'none';
    } else {
      footerEl.style.display = 'flex';
      itemsEl.innerHTML = cart.lines.map(function(l) {
        var v = l.merchandise;
        // Territories prints show as The Bull, with city and colorway underneath.
        var terr = window.GTR_TERRITORIES && v.product && window.GTR_TERRITORIES.byHandle[v.product.handle];
        if (terr) v = Object.assign({}, v, { title: terr.city + ' · ' + terr.color + ' · ' + (/″/.test(v.title || '') ? v.title : terr.size), product: Object.assign({}, v.product, { title: window.GTR_TERRITORIES.title + ', Territories' }) });
        // Shopify calls the Day Ride colors Charcoal and Cloud White; the site says Black and White.
        if (v.product.handle === 'day-ride-bag') v = Object.assign({}, v, { title: { 'Charcoal': 'Black', 'Cloud White': 'White' }[v.title] || v.title });
        var showVariant = v.title && v.title !== 'Default Title' && v.title !== 'Default';
        return '<div class="gtr-cart-item">' +
          '<img class="gtr-item-img" src="' + esc(v.image && v.image.url) + '" alt="' + esc(v.product.title) + '">' +
          '<div class="gtr-item-info">' +
            '<div class="gtr-item-name">' + esc(v.product.title) + '</div>' +
            (showVariant ? '<div class="gtr-item-variant">' + esc(v.title) + '</div>' : '') +
            (l.sellingPlanAllocation ? '<div class="gtr-item-variant">Standing Order · ' + esc(l.sellingPlanAllocation.sellingPlan.name) + '</div>' : '') +
            '<div class="gtr-item-qty">' +
              '<button class="gtr-qty-btn" aria-label="Decrease" onclick="GTRCart.setQty(\'' + esc(l.id) + '\',' + (l.quantity - 1) + ')">−</button>' +
              '<span class="gtr-qty-num">' + l.quantity + '</span>' +
              '<button class="gtr-qty-btn" aria-label="Increase" onclick="GTRCart.setQty(\'' + esc(l.id) + '\',' + (l.quantity + 1) + ')">+</button>' +
            '</div>' +
            '<button class="gtr-item-remove" onclick="GTRCart.setQty(\'' + esc(l.id) + '\',0)">Remove</button>' +
          '</div>' +
          '<div class="gtr-item-price">' + money(l.cost ? parseFloat(l.cost.totalAmount.amount) : parseFloat(v.price.amount) * l.quantity) + '</div>' +
        '</div>';
      }).join('');
    }

    renderRide();
    renderComb();
    renderPair();
    try { window.dispatchEvent(new CustomEvent('gtr:cart-updated', { detail: { count: count } })); } catch (e) {}
  }

  // ── DAY RIDE NUDGE ─────────────────────────────────────────────────────────
  // Shopify discount "Saddlebag: free Day Ride with 3+ pieces": any 3 of these, and the Day Ride is free.
  // Keep this list in step with that discount's products in Shopify.
  var RIDE_BAG = 'day-ride-bag';
  var RIDE_PIECES = ['moisturising-day-cream','mojave-reset-cooling-face-mist','desert-veil-tone-correction-barrier-protection',
    'soft-proof-peptide-foundation','drawn-line-matte-lip-color','long-shot-peptide-mascara','still-air-rosemary-mint-deodorant',
    'the-kiss-lip-mask-7-pcs','the-grade-peptide-anti-aging-serum','rosemary-mint-revive-hair-scalp-oil','gtr-lip-butter',
    'desert-glow-facial-oil','gtr-touch-up-blotting-paper','gtr-beard-butter','gtr-precision-tweezers','gold-rush-hydrogel-eye-mask',
    'dry-creek-quick-refresh-hair-mist','trails-end-leave-in-hair-conditioner','dusk-till-dawn-hydration-gel',
    'the-shakedown-makeup-remover','gtr-beard-wash','last-call-plant-protein-styling-gel','lip-liner','matte-lip-stain',
    'solid-fragrance','bronzer','nourish-hand-cream','watering-hole-hydrogel-lip-mask'];
  function renderRide() {
    var el = document.getElementById('gtr-ride');
    if (!el) return;
    if (!cart.lines.length) { el.classList.remove('show'); return; }
    var n = 0, hasBag = false;
    cart.lines.forEach(function(l) {
      var h = l.merchandise.product.handle;
      if (h === RIDE_BAG) hasBag = true;
      else if (RIDE_PIECES.indexOf(h) >= 0) n += l.quantity;
    });
    var dots = '<span class="gtr-ride-dots" aria-hidden="true">' + [0,1,2].map(function(i) { return '<i' + (i < n ? ' class="on"' : '') + '></i>'; }).join('') + '</span>';
    var text;
    if (n < 3) {
      var left = 3 - n;
      text = 'Add ' + left + ' more Saddlebag piece' + (left > 1 ? 's' : '') + ' and the Day Ride bag is free. <a href="/saddlebag/">See what counts</a>';
    } else if (!hasBag) {
      text = 'You picked three. The Day Ride bag is on us. <a href="/products/day-ride-bag/">Add it, black or white</a>';
    } else {
      text = 'Your Day Ride bag is on us.';
    }
    el.innerHTML = '<div class="gtr-ride-row">' + dots + '<div class="gtr-ride-text">' + text + '</div></div>';
    el.classList.add('show');
  }

  // ── HORN COMB GIFT ─────────────────────────────────────────────────────────
  // Shopify discounts "Free horn comb with any two" and "Free horn comb with Wash, Then Butter".
  // The numbers are how many men's pieces each one counts as. Keep in step with those discounts.
  // When the combs run out, Shopify marks the comb unavailable and every mention here goes away.
  var COMB = 'horn-comb';
  var COMB_PIECES = { 'outlaws-reserve-2-in-1-hair-skin-rinse': 1, 'gtr-beard-wash': 1, 'gtr-beard-butter': 1, 'wash-then-butter': 2 };
  var combToken = 0;
  function renderComb() {
    var token = ++combToken;
    var el = document.getElementById('gtr-comb'), ride = document.getElementById('gtr-ride');
    if (!el) return;
    var n = 0, hasComb = false, hasBag = false, rideN = 0;
    cart.lines.forEach(function(l) {
      var h = l.merchandise.product.handle;
      if (h === COMB) hasComb = true;
      if (h === RIDE_BAG) hasBag = true;
      if (RIDE_PIECES.indexOf(h) >= 0) rideN += l.quantity;
      n += (COMB_PIECES[h] || 0) * l.quantity;
    });
    el.classList.remove('show');
    // One gift at a time: the Day Ride offer keeps the spot once three Saddlebag pieces are in.
    if (!n || hasBag || (!hasComb && rideN >= 3)) return;
    fetchPairProduct(COMB).then(function(p) {
      if (token !== combToken || (!p && !hasComb)) return;
      var text;
      if (n < 2) text = 'Add one more from Outlaw\u2019s Reserve, Beard Wash or Beard Butter and the horn comb is free.';
      else if (!hasComb) text = 'The horn comb is on us. Ships separately. <a href="#" id="gtr-comb-add">Add it</a>';
      else text = 'Your horn comb is on us. Ships separately.';
      el.innerHTML = '<div class="gtr-ride-row"><div class="gtr-ride-text">' + text + '</div></div>';
      el.classList.add('show');
      if (ride) ride.classList.remove('show');
      var add = document.getElementById('gtr-comb-add');
      if (add) add.onclick = function(e) { e.preventDefault(); add.textContent = 'Adding\u2026'; add.onclick = null; addLine(p.variantId, 1); };
    });
  }
  // The same offer, under the Add to Cart button on the men's product pages.
  function combNote() {
    var m = location.pathname.match(/^\/products\/([^\/]+)/), btn = document.getElementById('atc-btn');
    if (!m || !btn || !COMB_PIECES[m[1]]) return;
    fetchPairProduct(COMB).then(function(p) {
      if (!p || document.getElementById('gtr-comb-note')) return;
      var d = document.createElement('p');
      d.id = 'gtr-comb-note';
      d.style.cssText = 'margin:0 0 16px;font-size:13px;line-height:1.5;text-align:center';
      d.textContent = COMB_PIECES[m[1]] > 1
        ? 'The 4-inch horn comb is on us with this set. Add it in the cart. While they last. Ships separately.'
        : 'Any two of Outlaw\u2019s Reserve, Beard Wash and Beard Butter, and the 4-inch horn comb is on us. While they last. Ships separately.';
      btn.insertAdjacentElement('afterend', d);
    });
  }

  // ── PAIRING ────────────────────────────────────────────────────────────────
  function fetchPairProduct(handle) {
    if (handle in pairCache) return Promise.resolve(pairCache[handle]);
    return api('query($h: String!) { product(handle: $h) { title handle featuredImage { url } variants(first: 10) { nodes { id availableForSale price { amount } } } } }', { h: handle })
      .then(function(r) {
        var p = r && r.data && r.data.product;
        var v = p && p.variants.nodes.filter(function(n) { return n.availableForSale; })[0];
        pairCache[handle] = (p && v) ? { handle: p.handle, title: p.title, img: p.featuredImage && p.featuredImage.url, variantId: v.id, price: v.price.amount } : false;
        return pairCache[handle];
      }, function() { pairCache[handle] = false; return false; });
  }

  var pairToken = 0;
  function renderPair() {
    var el = document.getElementById('gtr-pair');
    if (!el) return;
    if (!cart.lines.length) { el.classList.remove('show'); return; }

    var inCart = {};
    cart.lines.forEach(function(l) { inCart[l.merchandise.product.handle] = true; });
    var candidates = [];
    cart.lines.slice().reverse().forEach(function(l) {     // most recently added first
      var p = PAIRS[l.merchandise.product.handle];
      if (p && !inCart[p] && candidates.indexOf(p) < 0) candidates.push(p);
    });
    FALLBACK.forEach(function(h) { if (!inCart[h] && candidates.indexOf(h) < 0) candidates.push(h); });

    var token = ++pairToken;
    (function next(i) {
      if (i >= candidates.length) { if (token === pairToken) el.classList.remove('show'); return; }
      fetchPairProduct(candidates[i]).then(function(p) {
        if (token !== pairToken) return;
        if (!p) return next(i + 1);
        var n = PAIR_NOTES[p.handle], note = n && inCart[n.with] && !inCart['day-ride-bag'] ? n.text : '';
        el.innerHTML =
          '<div class="gtr-pair-label">Goes with</div>' +
          '<div class="gtr-pair-row">' +
            '<a href="/products/' + esc(p.handle) + '/"><img class="gtr-pair-img" src="' + esc(p.img) + '" alt="' + esc(p.title) + '"></a>' +
            '<div><a class="gtr-pair-name" href="/products/' + esc(p.handle) + '/">' + esc(p.title) + '</a>' +
              '<div class="gtr-pair-price">' + money(p.price) + '</div>' +
              (note ? '<div class="gtr-pair-note">' + esc(note) + '</div>' : '') +
            '</div>' +
            '<button class="gtr-pair-add" id="gtr-pair-add">Add</button>' +
          '</div>';
        el.classList.add('show');
        document.getElementById('gtr-pair-add').onclick = function() {
          this.disabled = true; this.textContent = 'Adding…';
          addLine(p.variantId, 1);
        };
      });
    })(0);
  }

  // ── WRITES ─────────────────────────────────────────────────────────────────
  // Resolves true if the item made it into the Shopify cart.
  function addLine(variantId, qty, planId) {
    var line = { merchandiseId: gid(variantId), quantity: qty || 1 };
    if (planId) line.sellingPlanId = planId;
    function has(c) {
      return !!c && c.lines.edges.some(function(e) { return e.node.merchandise.id === line.merchandiseId; });
    }
    return run(function() {
      return ensureCart().then(function() {
        return mutate('cartLinesAdd(cartId: $id, lines: $lines)', '$id: ID!, $lines: [CartLineInput!]!',
          { id: cart.id, lines: [line] })
          .catch(function() {
            // Cart expired or was checked out: start a fresh one with this item.
            return createCart([line]);
          });
      }).then(function(c) {
        var ok = has(c);
        if (ok) applyCart(c);
        return ok;
      });
    }).then(function(ok) {
      if (!ok) cart.lines = cart.lines.filter(function(l) { return String(l.id).indexOf('pending-') !== 0; });
      if (!ok && cart.id) {
        // Drop any placeholder line and show Shopify's real cart.
        return fetchCart(cart.id).then(function(c) { if (c) applyCart(c); render(); return false; });
      }
      render();
      return !!ok;
    });
  }

  // ── PUBLIC API ─────────────────────────────────────────────────────────────
  window.GTRCart = {
    rerender: function() { render(); },
    open: function() {
      mount();
      var d = document.getElementById('gtr-drawer'), wrap = d.parentNode;
      // Last in the page + top z-index: the open cart covers the Ranch Hand chat button.
      if (!d.classList.contains('open') && wrap !== document.body.lastElementChild) {
        document.body.appendChild(wrap);
        void d.offsetWidth;   // keep the slide-in animation after the move
      }
      d.classList.add('open');
      document.getElementById('gtr-overlay').classList.add('open');
      document.body.style.overflow = 'hidden';
    },
    close: function() {
      var d = document.getElementById('gtr-drawer'), o = document.getElementById('gtr-overlay');
      if (d) d.classList.remove('open');
      if (o) o.classList.remove('open');
      document.body.style.overflow = '';
    },
    // Signature kept from the old cart so every existing "Add" button keeps working.
    add: function(variantId, name, variant, price, img) {
      // Show the item right away; Shopify's response replaces this placeholder.
      var tmpId = 'pending-' + Date.now();
      cart.lines.push({ id: tmpId, quantity: 1, merchandise: {
        id: gid(variantId), title: variant || '', price: { amount: String(price || 0) },
        image: { url: img || '' }, product: { title: name || '', handle: '' } } });
      render();
      GTRCart.open();
      return addLine(variantId, 1);
    },
    // Add by variant only (product pages). Opens the cart on success; resolves true/false.
    addVariant: function(variantId, qty, planId) {
      return addLine(variantId, qty || 1, planId).then(function(ok) {
        if (ok) GTRCart.open();
        return ok;
      });
    },
    count: function() {
      return cart.lines.reduce(function(s, l) { return s + l.quantity; }, 0);
    },
    setQty: function(lineId, qty) {
      if (String(lineId).indexOf('pending-') === 0) return;
      run(function() {
        var p = qty > 0
          ? mutate('cartLinesUpdate(cartId: $id, lines: $lines)', '$id: ID!, $lines: [CartLineUpdateInput!]!',
              { id: cart.id, lines: [{ id: lineId, quantity: qty }] })
          : mutate('cartLinesRemove(cartId: $id, lineIds: $ids)', '$id: ID!, $ids: [ID!]!',
              { id: cart.id, ids: [lineId] });
        return p.then(applyCart);
      }).then(render);
    },
    // Old names, kept for any page that still calls them.
    updateQty: function(idx, delta) { var l = cart.lines[idx]; if (l) GTRCart.setQty(l.id, l.quantity + delta); },
    remove: function(idx) { var l = cart.lines[idx]; if (l) GTRCart.setQty(l.id, 0); },
    clear: function() {
      cart = { id: null, checkoutUrl: '', lines: [] };
      try { localStorage.removeItem(CART_KEY); localStorage.removeItem(MIRROR_KEY); } catch (e) {}
      render();
    }
  };

  // ── BOOT ───────────────────────────────────────────────────────────────────
  function start() { mount(); render(); boot(); combNote(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  // Another tab changed the cart: refresh.
  window.addEventListener('storage', function(e) {
    if (e.key === CART_KEY && e.newValue && e.newValue !== cart.id) {
      fetchCart(e.newValue).then(function(c) { if (c) { applyCart(c); render(); } });
    }
  });
})();
