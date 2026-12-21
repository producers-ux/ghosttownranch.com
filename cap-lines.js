// GTR caps: one product page, with every cap line and color as one Style option.
// Each line is its own Shopify product made by Printify, so every order still routes
// to Printify with the right embroidery. The Night Desk page stitches them together;
// the other lines' own addresses open that page on their line.
// A new color added to a line's Shopify product shows up on its own (e.g. "Night Desk, Cream").
// To add or drop a line, edit this list only.
(function () {
  var lines = [
    ['Night Desk',     'night-desk-ghost-town-usa-dad-cap'],
    ['Late Checkout',  'late-checkout-ghost-town-usa-cap'],
    ['Do Not Disturb', 'do-not-disturb-ghost-town-usa-cap'],
    ['GTR Bull',       'copy-of-night-desk-ghost-town-usa-dad-cap'],
  ];
  var byHandle = {};
  lines.forEach(function (l) { byHandle[l[1]] = l[0]; });
  window.GTR_CAP_LINES = {
    handle: lines[0][1],
    title: 'GTR Cap',
    option: 'Style',
    lines: lines.map(function (l) { return { name: l[0], handle: l[1] }; }),
    byHandle: byHandle,
  };
})();
