/* ──────────────────────────────────────────────────────────────────────────
   GTR Controls — shared nav search + cart, drop-in for every page.
   Self-styled (prefix: gtrc-) so it never depends on a page's own nav CSS.
   - Adds a SEARCH button to the nav on every page.
   - Adds a CART button wired to GTRCart, UNLESS the page already ships its own
     cart control (ritual/, products/ define openCart()), in which case it only
     adds search and leaves the existing cart alone.
   - Cart badge reads the canonical store (gtr_cart_v2) and updates live via the
     'gtr:cart-updated' event (fired by cart.js) and cross-tab 'storage' events.
   Include with:  <script src="/gtr-controls.js" defer></script>
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__gtrControls) return;        // guard against double-loading
  window.__gtrControls = true;

  // ── SEARCH INDEX ──────────────────────────────────────────────────────────
  // Sections + the full product catalog. Product entries are generated from the
  // Shopify export; regenerate this PRODUCTS block when the catalog changes.
  var INDEX = [
    // Sections / pages
    { t: 'Hair + Scalp',    c: 'Scalp oil, leave-in conditioner, quick-refresh mist, beard, tools', u: '/hair/', k: 'hair scalp shampoo dry shampoo conditioner leave-in oil rosemary keratin beard comb brush' },
    { t: 'Travel',          c: 'Day Ride sets and full-size carry-ons', u: '/travel/', k: 'travel carry-on carry on tsa plane flight trip road trip travel size mini minis day ride glovebox airport 3-1-1 quart bag' },
    { t: 'Gift Guide',      c: '$30 and under, under $75, the big ones', u: '/gifts/', k: 'gift gifts guide holiday christmas present stocking stuffer for him for her under 30 under 75' },
    { t: 'Dry Goods',       c: 'Wear, carry, the ranch house', u: '/dry-goods/', k: 'dry goods apparel tee tshirt hoodie sweatshirt long sleeve bag day ride carry travel clothing' },
    { t: 'Guest Ranch',     c: 'Makers we keep company with', u: '/guest-ranch/', k: 'guest ranch guests makers brands design objects home decor room six night desk lost and found cookhouse bunkhouse skeem elisa johnson blacksaw casamera jasmine chong be home fulton craighill morihata' },
    { t: 'Ritual',          c: 'Scent + Home',  u: '/ritual/',                k: 'candle votive diffuser fragrance scent home reed' },
    { t: 'Routines',        c: 'Skin',          u: '/routines/',              k: 'serum cream eye routine morning evening skincare face' },
    { t: 'Wash House',      c: 'At the sink',   u: '/wash-house/',            k: 'hand wash soap body cream sink bath soak bath salt bath bomb' },
    { t: 'Wide Light',     c: 'Origin',        u: '/field-guide/',           k: 'origin philosophy frontier modernism story about wide light' },
    { t: 'Shop the Ranch',  c: 'All Objects',   u: '/shop/',                  k: 'shop all products store browse' },
    { t: 'Partners',        c: 'Trade',         u: '/wholesale/',             k: 'partners wholesale trade stockist retailer line sheet hospitality pop-up pop up collaboration collab private label' },

    // Horn pieces (GTR x Abbeyhorn)
    { t: 'Beard + Pocket Comb', c: '$38 · Bespoke for GTR in England', u: '/products/horn-comb/', k: 'pocket comb horn comb hair comb pocket comb beard comb grooming hair tools abbeyhorn horn cattle horn cow horn handmade england made in england dry goods' },
    { t: 'Horn Hair Brush', c: 'Coming soon · Bespoke for GTR in England', u: '/dry-goods/#hornworks', k: 'horn hair brush hairbrush boar bristle brush grooming hair tools coming soon abbeyhorn horn cattle horn cow horn handmade england made in england dry goods' },
    { t: 'Boot Horn', c: '$134 · Bespoke for GTR in England', u: '/products/boot-horn/', k: 'boot horn bootjack horn shoehorn shoe horn long shoehorn boots bunkhouse abbeyhorn horn cattle horn cow horn handmade england made in england dry goods' },
    { t: 'Horn Bowl', c: 'Coming soon · Bespoke for GTR in England', u: '/dry-goods/#hornworks', k: 'horn bowl catchall catch-all dish ring dish valet tray keys watch rings shave bowl shaving bowl lather shave soap bunkhouse coming soon abbeyhorn horn cattle horn ox horn handmade england made in england dry goods' },
    { t: 'Shoehorn Keyring', c: 'Coming soon · Bespoke for GTR in England', u: '/products/horn-shoehorn-keyring/', k: 'hornworks oxhorn horn shoehorn keyring key ring keychain key chain mini shoehorn fob gift abbeyhorn horn cattle horn cow horn handmade england made in england dry goods' },

    // Territories art prints (The Bull)
    { t: "The Bull", c: "Territories Art Print  ·  $85", u: "/products/gtr-territories-collection-the-bull/", k: "the bull territories territory print prints art prints posters wall decor map maps frame framed home decor art print poster wall art bull skull olive green rust sky blue 24x36 decor gift joshua tree park city midway bozeman ketchum gig harbor los olivos santa ynez st. george st george" },

    // ── PRODUCTS (generated) ──
    { t: "The Wash House Set", c: "Starter set  ·  $142", u: "/wash-house/#start", k: "wash house set starter set bath body kit the wash grapefruit hand wash hand cream golden hour body oil gift bundle save" },
    { t: "The Face Set", c: "Starter set  ·  $254", u: "/routines/#start", k: "face set starter set skincare kit rose cut the grade serum desert glow gold rush eye mask mojave reset bundle save" },
    { t: "Ranch Scent Set", c: "Starter set  ·  $140", u: "/ritual/#start", k: "ranch scent set starter set ranch water the still diffuser fragrance home kit bundle save" },
    { t: "Day Ride Travel Sets", c: "His or Hers  ·  from $161", u: "/travel/#start", k: "day ride travel set his hers kit carry-on travel bag dry creek still air lip butter blotting papers beard butter drawn line gift bundle" },
    { t: "Gold Rush", c: "Hydrogel Eye Mask  ·  $36", u: "/products/gold-rush-hydrogel-eye-mask", k: "gold rush hydrogel eye mask eye patches under-eye mask puffiness dark circles niacinamide hyaluronic face-care travel carry-on red-eye" },
    { t: "Watering Hole", c: "Hydrogel Lip Mask  ·  $42", u: "/products/watering-hole-hydrogel-lip-mask", k: "watering hole hyaluronic hydrogel lip mask 7 masks lips lip care hyaluronic acid the kiss" },
    { t: "GTR Precision Tweezers", c: "Stainless Steel  ·  $22", u: "/products/gtr-precision-tweezers", k: "gtr precision tweezers tweezer slanted stainless steel brows brow beard grooming tools splinter room 29" },
    { t: "Beard Wash", c: "Foaming Cleanser  ·  $38", u: "/products/gtr-beard-wash", k: "gtr beard wash foaming cleanser face wash beard shampoo mens grooming shave unscented vegan wash house hair room 29" },
    { t: "Wash, Then Butter", c: "Beard Wash + Butter Set  ·  $68", u: "/products/wash-then-butter", k: "wash then butter set bundle gift beard wash beard butter grooming kit mens room 29" },
    { t: "The Hold", c: "Anti-Age Day Cream  ·  Back soon", u: "/products/the-hold-anti-age-day-cream1", k: "the hold anti-age anti age day cream moisturizer moisturiser hyaluronic acid shea butter aloe betaine mature skin face care morning routine" },
    { t: "The Lookout", c: "Eye Serum  ·  $48", u: "/products/the-lookout-eye-serum", k: "the lookout eye serum eye care retinol alternative bidens pilosa fine lines crows feet tired eyes under eye dark circles anti-age face care" },
    { t: "Dew Point", c: "Caffeine Hydra Stick  ·  Coming soon", u: "/routines/#morning", k: "dew point caffeine hydra stick moisturizer moisturiser stick balm stick dewy glow hydrating betaine glycerin pocket travel carry-on face skincare coming soon" },
    { t: "Nourish", c: "Avocado + Jojoba Hand Treatment  ·  $34", u: "/products/nourish-hand-cream", k: "nourish avocado jojoba hand treatment hand cream dry spell hand lotion dry hands knuckles shea avocado jojoba day ride glove box saddlebag" },
    { t: "Solid Scent Balm", c: "Cedar Tobacco + Speakeasy  ·  $34", u: "/products/solid-fragrance", k: "solid scent balm solid fragrance solid perfume cologne pocket tin cedar tobacco speakeasy body fragrance unisex day ride saddlebag carry-on" },
    { t: "Badlands", c: "Pressed Bronzer  ·  $38", u: "/products/bronzer", k: "badlands bronzer pressed powder bronze adobe mesquite makeup face shade compact talc-free vegan saddlebag carry-on" },
    { t: "Beard Butter", c: "Shea + Babassu  ·  $36", u: "/products/gtr-beard-butter", k: "gtr beard butter balm beard oil shea babassu beeswax unscented mens grooming shave razor wash house hair room 29 last gas" },
    { t: "Lip Liner", c: "Honey Bun + Vermouth  ·  $24", u: "/products/lip-liner", k: "lip liner lipliner pencil lip pencil honey bun vermouth makeup saddlebag" },
    { t: "Matte Lip Stain", c: "Prickly Pear, Damn Fine + Red Eye  ·  $32", u: "/products/matte-lip-stain", k: "matte lip stain liquid lipstick rose mauve dusty pink cocoa brown nude red crimson prickly pear damn fine red eye makeup saddlebag" },
    { t: "Saddlebag", c: "Day Ride + the small stuff", u: "/saddlebag/", k: "saddlebag day ride bag makeup lip liner lip butter blotting papers small tools online only" },
    { t: "Lip Butter", c: "Pure Butter  ·  $28", u: "/products/gtr-lip-butter", k: "gtr lip butter pure butter lip balm lips tube boxed shea murumuru hyaluronic gloss" },
    { t: "Touch-up Blotting Papers", c: "Makeup Accessory  ·  $18", u: "/products/gtr-touch-up-blotting-paper", k: "touch-up blotting papers blotting paper oil shine face makeup accessories" },
    { t: "Silk Skin Hand Cream", c: "Two Scents  ·  $46", u: "/products/hand-cream-citrus-pink-pepper", k: "hand cream silk skin citrus pink pepper mesquite amber leather two scents spices sandalwood body-care wash house" },
    { t: "Day Ride", c: "Padded Zipper Bag, Black + White  ·  $30", u: "/products/day-ride-bag", k: "day ride padded zipper bag black white pouch case travel carry accessories goods" },
    { t: "Trail Light", c: "Travel Soy Candle, with Lid  ·  $28", u: "/products/trail-light-travel-soy-candle", k: "trail light travel soy candle lid small portable scent home" },
    { t: "The Still", c: "Reed Diffuser  ·  $68", u: "/products/the-still-amber-glass-reed-diffuser", k: "the still reed diffuser amber glass scent fragrance home hang dried rough hewn dusk ember graze flax" },
    { t: "Desert Day Cream", c: "Moisturizer  ·  $64", u: "/products/moisturising-day-cream", k: "desert day cream moisturizer all skin types aloe juice betaine black dehydrated face-care gluten free hyaluronic acid luxurious texture moisture boost moisturiser natural certified nut shoppe-object vegan moisturising" },
    { t: "Desert Glow Hydrating Facial Oil", c: "Facial Oil  ·  $68", u: "/products/desert-glow-facial-oil", k: "desert glow hydrating facial oil avocado hydration jojoba shoppe-object" },
    { t: "Desert Veil", c: "CC Stick, 4 Shades  ·  $55", u: "/products/desert-veil-tone-correction-barrier-protection", k: "desert veil available in light medium tan and deep face care all skin types ceramides cocoa butter damaged barrier dark spots evens tone face-care gluten free nut shoppe-object stick supports vegan white correction protection" },
    { t: "Drawn Line", c: "Matte Lip Pigment, 2 Shades  ·  $38", u: "/products/drawn-line-matte-lip-color", k: "drawn line last light nude mauve matte lip tint makeup all skin types cream lipstick dehydrated face-care matte finish shea butter shoppe-object velvety white color" },
    { t: "Dry Creek", c: "Quick Refresh Hair Mist  ·  $39", u: "/products/dry-creek-quick-refresh-hair-mist", k: "dry creek quick refresh hair mist dry shampoo shampoo alternative waterless non-aerosol spray refresh roots oil volume travel carry-on hair-care" },
    { t: "Last Call", c: "Plant Protein Styling Gel  ·  $42", u: "/products/last-call-plant-protein-styling-gel", k: "last call plant protein styling gel hair gel styler hold soft hold side part slick back quiff crop pomade grooming barber sweet orange aloe oat panthenol vegan travel carry-on hair-care" },
    { t: "Dusk Till Dawn Hydration Gel", c: "Night Gel  ·  $60", u: "/products/dusk-till-dawn-hydration-gel", k: "dusk til dawn hydration gel night hyaluronic acid overnight shoppe-object" },
    { t: "Golden Hour Body Oil", c: "Body Care  ·  $68", u: "/products/golden-hour-body-oil", k: "golden hour body oil care adds healthy glow all skin types argan black body-care dehydrated gluten free hydrating organic certified rejuvenating shoppe-object vegan vitamin omega glowing" },
    { t: "GTR Garment-dyed long-sleeve Tee", c: "Ghost Town Ranch  ·  $64", u: "/products/gtr-garment-dyed-long-sleeve-tee", k: "gtr garment-dyed long-sleeve tee garment dyed long sleeve" },
    { t: "GTR Unisex Sweatshirt in Black/French Navy/White", c: "Sweatshirt  ·  From $74", u: "/products/gtr-unisex-sweatshirt-in-black-french-navy-white", k: "gtr unisex sweatshirt in black/french navy/white black french navy white" },
    { t: "GTR Unisex Tee in Black or Bone", c: "Tee Shirt  ·  $53", u: "/products/gtr-unisex-tee-in-black-or-bone", k: "gtr unisex tee in black or bone shirt" },
    { t: "GTR Cap", c: "Night Desk, Late Checkout, Do Not Disturb, GTR Bull  ·  $38", u: "/products/night-desk-ghost-town-usa-dad-cap", k: "gtr cap hat dad cap ball cap baseball cap night desk late checkout do not disturb gtr bull ghost town usa black stone embroidered motel merch dry goods" },
    { t: "LONG SHOT Peptide Mascara in Blackened Earth", c: "Ghost Town Ranch  ·  $45", u: "/products/long-shot-peptide-mascara", k: "long shot peptide mascara in blackened earth all skin types gives volume and length gluten free lack of makeup nut peptide-infused peptides shoppe-object vegan white" },
    { t: "Mojave Reset Cooling Face Mist", c: "Face Care  ·  $44", u: "/products/mojave-reset-cooling-face-mist", k: "mojave reset cooling face mist care all skin types calming effect damaged barrier dehydrated face-care hyaluronic acid hydrates and refreshes the prebiotics protects shoppe-object transparent white microbiome" },
    { t: "Outlaw's Reserve Hair + Body Wash", c: "Shampoo  ·  $55", u: "/products/outlaws-reserve-2-in-1-hair-skin-rinse", k: "outlaw reserve 2-in-1 hair body wash shampoo adds volume to the all skin types amber betaine body-care cleansing dehydrated lack of shoppe-object suitable for and wheat protein outlaws in rinse" },
    { t: "The Shakedown Makeup Remover", c: "Makeup Remover  ·  $42", u: "/products/the-shakedown-makeup-remover", k: "shakedown makeup remover all skin types aloe juice cleanser cleansing face-care gentle to hyaluronic acid make-up buildup removes and impurities shoppe-object transparent biphasic make up fragrance free" },
    { t: "Ranch Water", c: "Body + Room Fragrance  ·  $88", u: "/products/ranch-water-body-room-fragrance", k: "ranch water body room fragrance home mist phthalate-free spray shoppe-object" },
    { t: "ROSE CUT Daily Facial Wash", c: "Cleanser  ·  $62", u: "/products/rose-cut-daily-facial-wash", k: "rose cut daily facial wash cleanser aloe juice betaine cleansing face-care gently cleanses refreshes gluten free make-up buildup normal nut oily revitalises reveals natural radiance shoppe-object sodium pca transparent vegan" },
    { t: "Rosemary Mint Revive Hair + Scalp Oil", c: "Hair Care  ·  $53", u: "/products/rosemary-mint-revive-hair-scalp-oil", k: "rosemary mint revive hair scalp oil care all skin types dehydrated dry ends gives shine and healthy glow hair-care lack of volume nourishes shoppe-object transparent white strengthening" },
    { t: "SOFT PROOF Pigment Foundation with Peptides", c: "10 Shades  ·  $45", u: "/products/soft-proof-peptide-foundation", k: "soft proof pigment foundation with peptides 10 shades makeup all skin types dark spots delicate for even complexion sensitive shoppe-object velvety feel white peptide" },
    { t: "Still Air, Rosemary + Mint Deodorant", c: "Ghost Town Ranch  ·  $32", u: "/products/still-air-rosemary-mint-deodorant", k: "still air rosemary mint natural roll-on deodorant aluminum-free body care shoppe-object roll on" },
    { t: "Sustainable Sink Tray", c: "Tools & Accessories  ·  From $37", u: "/products/sustainable-sink-tray", k: "sustainable sink tray tools accessories bathroom handcrafted plant-based shoppe-object" },
    { t: "The Grade Peptide Serum", c: "Anti-Age  ·  $72", u: "/products/the-grade-peptide-anti-aging-serum", k: "the grade peptide serum anti-age aloe juice dehydrated skin dry face-care hyaluronic acid normal peptides reduces fine lines shoppe-object smooths sodium pca transparent white anti aging" },
    { t: "The Monument", c: "Candle  ·  $210", u: "/products/the-monument-candle", k: "the monument hand-poured mega 4-wick coconut-soy candle 55oz coconut soy large shoppe-object" },
    { t: "The Plunge", c: "Bath Bomb, Single or Set of 3  ·  from $16", u: "/products/the-plunge-salt-moon-bath-bomb-set-of-3", k: "the plunge bath bomb bombs set of 3 three salt moon windbreak cedarwood bitter orange sea salt eucalyptus wild mint single bath soak tub wash house pre-order" },
    { t: "The Soak", c: "Bath Salt, Lights Out  ·  $38", u: "/products/the-soak-lights-out", k: "the soak lights out bath salt salts soak tub mineral magnesium epsom sea salt lavender lavandin cornflower eucalyptus relax relaxation wind down wash house" },
    { t: "The Wash", c: "Hand Wash, four scents  ·  $44", u: "/products/the-wash/", k: "the wash hand wash hydrating soap body amber vanilla cold-pressed grapefruit ginger smoky cardamom cold mint cedar vegan" },
    { t: "Trail's End Leave-In Conditioner", c: "Hair Care  ·  $43", u: "/products/trails-end-leave-in-hair-conditioner", k: "trail end keratin hair mist care adds shine all skin types softening hair-care lack of glow volume shoppe-object transparent leave in" },
    { t: "Washstand", c: "Hand Care Gift Box  ·  $78", u: "/products/body-care-gift-box-1", k: "washstand hand care gift box set the wash silk skin hand cream hand wash sink gift boxed ecocert cosmos" },
    { t: "High Meadow", c: "Hair Care Gift Box  ·  $84", u: "/products/high-meadow-hair-care-gift-box", k: "high meadow hair care gift box set tall grass shampoo rosemary mint revive scalp oil gift boxed ecocert cosmos" },
    { t: "Sunup", c: "Face Care Gift Box  ·  $185", u: "/products/sunup-face-care-gift-box", k: "sunup face care gift box set rose cut the grade the hold morning routine skincare gift boxed ecocert cosmos" },
    { t: "Tall Grass Duo", c: "Shampoo + Conditioner  ·  $76", u: "/products/tall-grass-duo-shampoo-conditioner", k: "tall grass duo shampoo conditioner set bundle hair care smoky green vetiver ecocert cosmos" },
    { t: "GTR Bull Tee", c: "Ivory  ·  $48", u: "/products/gtr-bull-horn-graphic-t-shirt", k: "gtr bull tee ivory t-shirt tshirt shirt graphic tee merch dry goods" },
    { t: "Jane", c: "Elisa Johnson Eyewear  ·  $145", u: "/products/elisa-johnson-jane-gold-metal-amber-lens", k: "jane elisa johnson eyewear sunglasses shades glasses tortoise amber lens blue olive guest ranch", g: 1 },

    // ── GUEST RANCH (curated). g: 1 keeps guests below our own products in results. When a coming-soon piece
    //    goes live, change its c to the price and its u to the product page.
    { t: "Peyote Throw", c: "Blacksaw  ·  $598", u: "/products/blacksaw-peyote-reversible-throw/", k: "blacksaw peyote throw reversible throw blanket baby alpaca snake wool home decor bed sofa couch textile design object guest ranch", g: 1 },
    { t: "The Bathrobe", c: "Casamera  ·  $160", u: "/products/the-bathrobe/", k: "casamera bathrobe robe waffle cotton hooded bath spa guest ranch", g: 1 },
    { t: "Theodora Slip", c: "Jasmine Chong  ·  $500", u: "/products/theodora-midi-silk-bias-slip/", k: "jasmine chong theodora slip dress silk bias midi powder crimson dress lingerie guest ranch", g: 1 },
    { t: "Slouchy Kate Bow", c: "Jasmine Chong  ·  $110", u: "/products/slouchy-kate-bow-headband/", k: "jasmine chong slouchy kate bow headband velvet hair accessory guest ranch", g: 1 },
    { t: "Match Cloche, Obsidian", c: "Skeem  ·  Coming soon", u: "/guest-ranch/#room-six", k: "skeem match cloche obsidian black glass matches matchsticks match holder striker candle accessories home decor design object gift guest ranch", g: 1 },
    { t: "Match Cloche, Sage", c: "Skeem  ·  Coming soon", u: "/guest-ranch/#cookhouse", k: "skeem match cloche sage olive green glass matches matchsticks match holder striker candle accessories home decor design object gift guest ranch", g: 1 },
    { t: "Match Cloche, Amber", c: "Skeem  ·  Coming soon", u: "/guest-ranch/#wash-house-room", k: "skeem match cloche amber glass matches matchsticks match holder striker candle accessories home decor design object gift guest ranch", g: 1 },
    { t: "Wick Trimmer", c: "Skeem, Matte Gold  ·  Coming soon", u: "/guest-ranch/#no-signal", k: "skeem wick trimmer matte gold candle accessories candle tools scissors home decor design object gift guest ranch", g: 1 },
    { t: "Candle Snuffer", c: "Skeem, Matte Gold  ·  Coming soon", u: "/guest-ranch/#no-signal", k: "skeem candle snuffer matte gold brass candle accessories candle tools home decor design object gift guest ranch", g: 1 },
    { t: "Juliet Tray", c: "Anastasio Home, Oxblood Marble  ·  $200", u: "/products/julet-oxblood-marble-braided-rope-tray/", k: "anastasio home juliet tray oxblood marble stone braided rope vanity tray catchall dresser home decor design object guest ranch", g: 1 },
    { t: "Pali Everything Basket", c: "Be Home  ·  $172", u: "/products/pali-recycled-leather-everything-basket/", k: "be home behome pali basket recycled leather storage blankets home decor design object guest ranch", g: 1 },
    { t: "Rowan Caddy Basket", c: "Be Home  ·  $96", u: "/products/behome-pali-recycled-leather-everything-basket-copy/", k: "be home behome rowan caddy basket woven cane bath tub storage home decor design object guest ranch", g: 1 },
    { t: "Vintage French Butter Pot", c: "Be Home  ·  $36", u: "/products/vintage-french-stoneware-conical-butter-pot/", k: "be home behome vintage french stoneware butter pot crock kitchen home decor design object guest ranch", g: 1 },
    { t: "Leo Dish Drying Rack", c: "Be Home  ·  $90", u: "/products/leo-dish-drying-rack-1/", k: "be home behome leo dish drying rack wood gold kitchen sink design object guest ranch", g: 1 },
    { t: "Brush + Dustpan Set", c: "Andrée Jardin, Black  ·  $74", u: "/products/andree-jardin-mr-mrs-clynk-black-hand-brush-dustpan-and-wall-hooks/", k: "andree jardin mr mrs clynk hand brush dustpan wall hooks black broom cleaning home design object guest ranch", g: 1 }
  ];

  // ── HELPERS ───────────────────────────────────────────────────────────────
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }

  function cartCount() {
    try {
      var raw = localStorage.getItem('gtr_cart_v2');
      if (!raw) return 0;
      var p = JSON.parse(raw);
      if (!p || !Array.isArray(p.items)) return 0;
      return p.items.reduce(function (s, i) { return s + (i.qty || 0); }, 0);
    } catch (e) { return 0; }
  }

  // True when the page ships its own cart control (ritual/, products/).
  function pageHasOwnCart() {
    if (typeof window.openCart === 'function') return true;
    return !!document.querySelector('#cart-btn, .nav-cart, .cart-nav-btn-open, [onclick*="openCart"]');
  }

  function openCartUI() {
    if (window.GTRCart && typeof window.GTRCart.open === 'function') return window.GTRCart.open();
    if (typeof window.openCart === 'function') return window.openCart();
    window.location.href = 'https://muq7w3-im.myshopify.com/cart';
  }

  // ── STYLES ────────────────────────────────────────────────────────────────
  var css = `
  .gtrc-tools{display:inline-flex;align-items:center;gap:6px;margin-left:22px;color:#141414;}
  .gtrc-btn{display:inline-flex;align-items:center;justify-content:center;position:relative;
    width:40px;height:40px;min-width:40px;min-height:40px;padding:0;background:none;border:none;
    cursor:pointer;color:currentColor;opacity:0.8;transition:opacity .2s;}
  .gtrc-btn:hover{opacity:1;}
  .gtrc-btn svg{width:19px;height:19px;display:block;}
  .gtrc-count{position:absolute;top:3px;right:0;min-width:15px;height:15px;padding:0 3px;
    display:none;align-items:center;justify-content:center;border-radius:8px;background:#5D643A;
    color:#F6F6F3;font-family:'Jost',system-ui,sans-serif;font-size:9px;font-weight:500;
    letter-spacing:0.02em;line-height:1;}
  .gtrc-count.on{display:inline-flex;}

  .gtrc-search-overlay{position:fixed;inset:0;z-index:600;display:none;
    background:rgba(20,20,20,0.55);backdrop-filter:blur(4px);}
  .gtrc-search-overlay.open{display:block;}
  .gtrc-search-panel{position:absolute;top:0;left:0;right:0;background:#F6F6F3;
    border-bottom:1px solid #141414;box-shadow:0 24px 60px rgba(20,20,20,0.25);
    transform:translateY(-12px);opacity:0;transition:transform .28s ease,opacity .28s ease;
    max-height:88vh;overflow-y:auto;}
  .gtrc-search-overlay.open .gtrc-search-panel{transform:translateY(0);opacity:1;}
  .gtrc-search-inner{max-width:760px;margin:0 auto;padding:40px 32px 48px;}
  .gtrc-search-head{display:flex;align-items:center;gap:16px;
    border-bottom:1px solid rgba(20,20,20,0.25);padding-bottom:14px;}
  .gtrc-search-icon{flex-shrink:0;color:#5D643A;opacity:0.85;}
  .gtrc-search-icon svg{width:22px;height:22px;display:block;}
  .gtrc-search-input{flex:1;background:none;border:none;outline:none;
    font-family:'Cormorant Garamond',Georgia,serif;font-size:30px;font-weight:300;
    color:#141414;letter-spacing:0.01em;padding:4px 0;}
  .gtrc-search-input::placeholder{color:rgba(20,20,20,0.32);}
  .gtrc-search-close{background:none;border:none;cursor:pointer;flex-shrink:0;
    font-family:'Jost',system-ui,sans-serif;font-size:10px;letter-spacing:0.22em;
    text-transform:uppercase;color:#5D643A;opacity:0.8;padding:8px;transition:opacity .2s;}
  .gtrc-search-close:hover{opacity:1;}
  .gtrc-hint{font-family:'Jost',system-ui,sans-serif;font-size:11px;letter-spacing:0.2em;
    text-transform:uppercase;color:#5D643A;opacity:0.6;margin:22px 0 10px;}
  .gtrc-results{display:flex;flex-direction:column;}
  .gtrc-result{display:flex;align-items:baseline;gap:16px;text-decoration:none;
    padding:15px 4px;border-bottom:1px solid rgba(20,20,20,0.08);transition:background .15s;}
  .gtrc-result:hover,.gtrc-result.sel{background:rgba(93,100,58,0.08);}
  .gtrc-result-name{font-family:'Cormorant Garamond',Georgia,serif;font-size:21px;
    font-weight:300;color:#141414;flex:1;letter-spacing:0.01em;}
  .gtrc-result-cat{font-family:'Jost',system-ui,sans-serif;font-size:10px;letter-spacing:0.18em;
    text-transform:uppercase;color:#5D643A;opacity:0.8;white-space:nowrap;}
  .gtrc-empty{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:19px;
    color:#5D643A;padding:28px 4px;}
  @media(max-width:600px){
    .gtrc-tools{margin-left:6px;gap:2px;}
    .gtrc-search-inner{padding:24px 18px 32px;}
    .gtrc-search-head{gap:10px;padding-bottom:12px;}
    .gtrc-search-input{font-size:22px;}
    .gtrc-search-close{padding:8px 2px;letter-spacing:0.14em;}
    .gtrc-search-icon svg{width:18px;height:18px;}
    .gtrc-hint{margin:18px 0 8px;}
    .gtrc-result{padding:14px 2px;gap:12px;}
    .gtrc-result-name{font-size:18px;}
    .gtrc-result-cat{font-size:9px;letter-spacing:0.14em;}
  }`;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

  // ── SEARCH OVERLAY ────────────────────────────────────────────────────────
  var overlay = el(
    '<div class="gtrc-search-overlay" id="gtrc-search">' +
      '<div class="gtrc-search-panel">' +
        '<div class="gtrc-search-inner">' +
          '<div class="gtrc-search-head">' +
            '<span class="gtrc-search-icon">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
            '</span>' +
            '<input class="gtrc-search-input" id="gtrc-input" type="text" placeholder="Search the ranch" autocomplete="off" spellcheck="false">' +
            '<button class="gtrc-search-close" id="gtrc-close">Close</button>' +
          '</div>' +
          '<div class="gtrc-hint" id="gtrc-hint">Start typing — products, scents, and pages</div>' +
          '<div class="gtrc-results" id="gtrc-results"></div>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
  document.body.appendChild(overlay);

  var input   = overlay.querySelector('#gtrc-input');
  var results = overlay.querySelector('#gtrc-results');
  var hint    = overlay.querySelector('#gtrc-hint');
  var selIdx  = -1;
  var current = [];

  // Precompute a lowercased search blob (name + category + keywords) per item.
  INDEX.forEach(function (i) {
    i._b = (i.t + ' ' + i.c + ' ' + (i.k || '')).toLowerCase();
    i._n = i.t.toLowerCase();
  });

  // Rank: full-phrase name match > name word-start > name contains >
  // category contains > matched only via keywords/tags.
  function score(item, q) {
    if (item._n === q) return 100;
    if (item._n.indexOf(q) === 0) return 85;
    if ((' ' + item._n).indexOf(' ' + q) > -1) return 75;
    if (item._n.indexOf(q) > -1) return 60;
    if (item.c.toLowerCase().indexOf(q) > -1) return 40;
    return 20;
  }

  function renderResults(list) {
    selIdx = -1;
    current = list;
    if (!list.length) {
      results.innerHTML = '<div class="gtrc-empty">Nothing matched. Try a product, scent, or category — like “lip,” “candle,” or “serum.”</div>';
      return;
    }
    results.innerHTML = list.map(function (i) {
      return '<a class="gtrc-result" href="' + i.u + '">' +
        '<span class="gtrc-result-name">' + i.t + '</span>' +
        '<span class="gtrc-result-cat">' + i.c + '</span></a>';
    }).join('');
  }

  function doSearch() {
    var q = input.value.trim().toLowerCase();
    if (!q) {
      hint.textContent = 'Start typing — any product, scent, or category';
      renderResults(INDEX.filter(function (i) { return i.u.indexOf('/products/') !== 0 && i.u.indexOf('#') < 0; }));
      return;
    }
    // Every whitespace-separated token must appear somewhere in the blob,
    // so "matte lip" and "lip tint" both work as well as single terms.
    var tokens = q.split(/\s+/);
    var matched = INDEX
      .filter(function (i) {
        return tokens.every(function (tok) {
          var t = tok.length > 3 ? tok.replace(/(es|s)$/, '') : tok;   // candles -> candl, serums -> serum
          return (' ' + i._b).indexOf(' ' + tok) > -1 || (' ' + i._b).indexOf(' ' + t) > -1 || (tok.length > 3 && i._b.indexOf(tok) > -1);
        });
      })
      .map(function (i) { return { i: i, s: score(i, q) }; })
      .sort(function (a, b) {
        if (!a.i.g !== !b.i.g) return a.i.g ? 1 : -1;   // our own products first, guests after
        if (b.s !== a.s) return b.s - a.s;
        return a.i.t.length - b.i.t.length;   // shorter, tighter names first
      })
      .map(function (r) { return r.i; });
    hint.textContent = matched.length + ' result' + (matched.length === 1 ? '' : 's');
    renderResults(matched);
  }

  function openSearch() {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    input.value = '';
    doSearch();
    setTimeout(function () { input.focus(); }, 60);
  }
  function closeSearch() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  input.addEventListener('input', doSearch);
  overlay.querySelector('#gtrc-close').addEventListener('click', closeSearch);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSearch(); });

  // keyboard: Esc closes; arrows + Enter navigate results
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('open')) { closeSearch(); return; }
    if (!overlay.classList.contains('open')) return;
    var nodes = results.querySelectorAll('.gtrc-result');
    if (!nodes.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); selIdx = Math.min(selIdx + 1, nodes.length - 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selIdx = Math.max(selIdx - 1, 0); }
    else if (e.key === 'Enter' && selIdx > -1) { e.preventDefault(); window.location.href = current[selIdx].u; return; }
    else return;
    nodes.forEach(function (n, i) { n.classList.toggle('sel', i === selIdx); });
    nodes[selIdx].scrollIntoView({ block: 'nearest' });
  });

  // ── NAV TOOLS (search + cart) ─────────────────────────────────────────────
  function resolveMount() {
    return document.querySelector('.nav-hamburger') ||
           document.querySelector('.nav-right') ||
           document.querySelector('nav') ||
           document.querySelector('.archetype-nav, #nav, header') ||
           null;
  }

  function buildTools() {
    var ownCart = pageHasOwnCart();

    var tools = document.createElement('div');
    tools.className = 'gtrc-tools';

    var searchBtn = el(
      '<button class="gtrc-btn" id="gtrc-search-btn" aria-label="Search">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
      '</button>'
    );
    searchBtn.addEventListener('click', openSearch);
    tools.appendChild(searchBtn);

    if (!ownCart) {
      var cartBtn = el(
        '<button class="gtrc-btn" id="gtrc-cart-btn" aria-label="Cart">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">' +
            '<path d="M6 8h12l-1 11a2 2 0 0 1-2 1.8H9A2 2 0 0 1 7 19L6 8z"/>' +
            '<path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>' +
          '<span class="gtrc-count" id="gtrc-cart-count">0</span>' +
        '</button>'
      );
      cartBtn.addEventListener('click', openCartUI);
      tools.appendChild(cartBtn);
    }

    // Place tools just before the hamburger (handles hamburgers nested in a
    // wrapper div), else inside .nav-right, else at the end of the nav.
    var ham = document.querySelector('.nav-hamburger');
    var mount, before = null;
    if (ham && ham.parentElement) { mount = ham.parentElement; before = ham; }
    else {
      mount = document.querySelector('.nav-right') ||
              document.querySelector('nav') ||
              document.querySelector('.archetype-nav, #nav, header');
    }
    if (!mount) return;

    // Match the nav's link text color so icons read on dark or light navs
    // (sample an actual link, not the nav element, whose default color may differ).
    try {
      var navForColor = (mount.closest && mount.closest('nav')) || document.querySelector('nav') || mount;
      var sample = navForColor.querySelector('.nav-links a, .nav-link, a') || navForColor;
      var c = getComputedStyle(sample).color;
      if (c) tools.style.color = c;
    } catch (e) {}

    if (before) mount.insertBefore(tools, before);
    else mount.appendChild(tools);

    updateBadge();
  }

  // ── CART BADGE (live) ─────────────────────────────────────────────────────
  function updateBadge() {
    var badge = document.getElementById('gtrc-cart-count');
    if (!badge) return;
    var n = cartCount();
    badge.textContent = n;
    badge.classList.toggle('on', n > 0);
  }
  window.addEventListener('gtr:cart-updated', updateBadge);
  window.addEventListener('storage', function (e) { if (e.key === 'gtr_cart_v2') updateBadge(); });

  // ── BOOT ──────────────────────────────────────────────────────────────────
  // Nav may be injected by nav.js after DOMContentLoaded, so retry briefly.
  function boot(tries) {
    if (resolveMount()) { buildTools(); return; }
    if (tries > 0) setTimeout(function () { boot(tries - 1); }, 120);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { boot(12); });
  } else {
    boot(12);
  }
})();

/* Play-once videos start when they scroll into view, not on page load */
(function () {
  function bind(root) {
    var vs = (root || document).querySelectorAll('video[data-inview]:not([data-bound])');
    Array.prototype.forEach.call(vs, function (v) {
      v.setAttribute('data-bound', '1');
      v.muted = true;
      if (!('IntersectionObserver' in window)) { v.play().catch(function () {}); return; }
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { v.play().catch(function () {}); io.disconnect(); }
        });
      }, { threshold: 0.5 });
      io.observe(v);
    });
  }
  function start() {
    bind(document);
    if ('MutationObserver' in window) new MutationObserver(function () { bind(document); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// Carry-on badges (products tagged "carry-on" in Shopify), on every page that loads this file.
(function () { if (document.querySelector('script[src="/carryon.js"]')) return; var s = document.createElement('script'); s.src = '/carryon.js'; s.defer = true; document.head.appendChild(s); })();
