/*
  TIKVES LONDON · THE CHRISTMAS MIX · WINE PAGE BOX · 4 Dec 2026
  The script behind snippets/tl-mix-pdp.liquid. Read that file first.

  · THE COUNT comes from the cart line's own read (snippets/tl-christmas-six
    hands it on as TL.mixState and the event tl:mix), counted by
    TL.mixCount (snippets/tl-mix-count). So this file makes no cart call of
    its own on load. Only on a page with no cart line (the cart type set to
    "page") does it read /cart.js itself, once, and on the cart events.
  · THE CLOCK is the html classes tl-mix-live and tl-mix-opener, which
    snippets/tl-dates corrects every second. This file watches them, so
    every "6" and "15%" goes on the second the weekend ends, and the words
    stop on the second the Mix ends.
  · THE GREEN PRICE. Before an add: the line as Shopify cuts it, the cut
    rounded down to the penny (as TL.bfPay), then per bottle. After an add:
    the basket's own figures from /cart.js. No crossed-out price here.
  · WORDS: drafts of 4 Dec, Julian's word owed before merge.
*/
(function () {
  if (window.tlMixBox) return;
  window.tlMixBox = true;

  var TL = window.TL;
  var root = document.documentElement;
  var box = document.querySelector('[data-tl-mixbox]');
  if (!TL || !TL.mixCount || !box) return;

  var productId = parseInt(box.getAttribute('data-product-id'), 10);
  var variantId = parseInt(box.getAttribute('data-variant-id'), 10);
  var price = parseInt(box.getAttribute('data-price'), 10) || 0;
  var soldOut = box.hasAttribute('data-soldout');

  var lineEl = box.querySelector('[data-tl-mixbox-line]');
  var nEl = box.querySelector('[data-tl-mixbox-n]');
  var barEl = box.querySelector('[data-tl-mixbox-bar]');
  var marks = box.querySelectorAll('.tl-mixbox__mark');
  var priceEl = box.querySelector('[data-tl-mixbox-price]');
  var picks = document.querySelectorAll('[data-tl-mixpick]');
  var saidEl = document.querySelector('[data-tl-mixrow-said]');

  var state = { n: 0, cart: null, mode: 'plan' };

  function live() { return root.classList.contains('tl-mix-live'); }
  function opener() { return live() && root.classList.contains('tl-mix-opener'); }
  function money(c) { return '£' + (c / 100).toFixed(2); }
  function bottles(n) { return n + (n === 1 ? ' bottle' : ' bottles'); }
  function put(el, text) { if (el && el.textContent !== text) el.textContent = text; }

  function qtyInput() { return document.querySelector('.product-single__meta input[name="quantity"]'); }
  function qty() { var i = qtyInput(); var n = i ? parseInt(i.value, 10) : 1; return n > 0 ? n : 1; }

  // This wine's own lines in the basket.
  function ownLines() {
    return ((state.cart && state.cart.items) || []).filter(function (item) { return item.variant_id === variantId; });
  }
  function ownQty() { return ownLines().reduce(function (s, item) { return s + item.quantity; }, 0); }

  // Per bottle, never understated: a line that does not divide rounds up.
  function perBottle(lineCents, q) { return Math.ceil(lineCents / q - 1e-9); }

  // What a line of q bottles of this wine comes to at pct, as Shopify cuts it.
  function lineAt(q, pct) {
    var full = price * q;
    return full - Math.floor(full * pct / 100 + 1e-6);
  }

  function lineWords(n) {
    var op = opener();
    if (n === 0) return 'Add any 2 wines for 5% off.';
    if (n === 1) return '1 bottle in your basket. Add 1 more for 5% off.';
    if (n < 4) return '5% off is on. Add ' + (4 - n) + ' more for 10% off.';
    if (op && n < 6) return '10% off is on. Add ' + (6 - n) + ' more for 15% off, until Sunday.';
    if (op) return '15% off is on. It comes off in your basket.';
    return '10% off is on. It comes off in your basket.';
  }
  function shortWords(n) {
    var op = opener();
    if (n === 0) return 'Add 2 for 5% off.';
    if (n === 1) return 'Add 1 more for 5% off.';
    if (n < 4) return 'Add ' + (4 - n) + ' more for 10% off.';
    if (op && n < 6) return 'Add ' + (6 - n) + ' more for 15% off.';
    return (op ? '15' : '10') + '% off is on.';
  }
  function givesWords(pct) {
    if (pct === 15) return '15% off until Sunday';
    return pct ? pct + '% off' : '';
  }

  function renderPrice() {
    if (!priceEl) return;
    var text = '';
    var n = state.n;
    if (live() && !soldOut) {
      var own = ownLines(), oq = ownQty();
      if (state.mode === 'basket' && oq > 0 && TL.mixStep(n) > 0) {
        // The basket's own figures.
        var paid = own.reduce(function (s, item) { return s + item.final_line_price; }, 0);
        var full = own.reduce(function (s, item) { return s + item.original_line_price; }, 0);
        if (paid < full) text = money(perBottle(paid, oq)) + ' a bottle with ' + n + ' in your basket';
      }
      if (!text) {
        var q = qty(), after = n + q, pct = TL.mixStep(after);
        if (pct > 0) text = money(perBottle(lineAt(oq + q, pct), oq + q)) + ' a bottle with ' + after + ' in your basket';
      }
    }
    put(priceEl, text);
  }

  function renderPicks() {
    var q = qty(), n = state.n;
    picks.forEach(function (b) {
      var k = parseInt(b.getAttribute('data-tl-mixpick'), 10);
      b.setAttribute('aria-pressed', k === q ? 'true' : 'false');
      put(b.querySelector('[data-tl-mixpick-gives]'), live() ? givesWords(TL.mixStep(n + k)) : '');
    });
  }

  function render() {
    if (!live()) return;   // the box is hidden by the clock class; leave it be
    var n = state.n, op = opener();
    put(lineEl, lineWords(n));
    put(nEl, n > 0 ? n + ' in your Mix' : '');
    var top = op ? 6 : 4;
    if (barEl) barEl.style.width = Math.min(100, Math.round(n / top * 10000) / 100) + '%';
    marks.forEach(function (m) { m.classList.toggle('is-on', n >= parseInt(m.getAttribute('data-at'), 10)); });
    document.querySelectorAll('[data-tl-mixbox-sticky]').forEach(function (el) {
      put(el, (n > 0 ? n + ' in your Mix. ' : '') + shortWords(n));
    });
    renderPicks();
    renderPrice();
  }

  function take(cart, n) {
    state.cart = cart;
    state.n = typeof n === 'number' ? n : TL.mixCount(cart);
    // After any change to the basket, the basket's own price is the truth.
    state.mode = 'basket';
    render();
  }

  // The count, from the cart line's own read.
  document.addEventListener('tl:mix', function (e) {
    if (e.detail && e.detail.cart) take(e.detail.cart, e.detail.n);
  });
  if (TL.mixState && TL.mixState.cart) {
    take(TL.mixState.cart, TL.mixState.n);
  } else if (!document.querySelector('[data-tl-six]')) {
    // No cart line on this page: read the basket here instead.
    var read = function () {
      fetch('/cart.js', { headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (cart) { take(cart); })
        .catch(function () {});
    };
    document.addEventListener('cart:updated', function (e) {
      if (e.detail && e.detail.cart && e.detail.cart.items) take(e.detail.cart); else read();
    });
    document.addEventListener('ajaxProduct:added', read);
    document.addEventListener('cart:build', read);
    read();
  }
  render();

  // The clock: follow the html classes on the second they change.
  var was = live() + '|' + opener();
  if ('MutationObserver' in window) {
    new MutationObserver(function () {
      var is = live() + '|' + opener();
      if (is === was) return;
      was = is;
      // The 6 pick goes with the weekend. If it was chosen, fall back to 4.
      if (!opener() && qty() === 6) {
        var six = document.querySelector('[data-tl-mixpick="6"][aria-pressed="true"]');
        if (six) setQty(4);
      }
      render();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  // The quantity: a pick sets it, and typing or the + and − move the picks.
  function setQty(k) {
    var i = qtyInput();
    if (!i) return;
    i.value = k;
    i.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function planned() { state.mode = 'plan'; renderPicks(); renderPrice(); }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var pick = e.target.closest('[data-tl-mixpick]');
    if (pick) {
      if (pick.disabled) return;
      setQty(parseInt(pick.getAttribute('data-tl-mixpick'), 10));
      planned();
      return;
    }
    if (e.target.closest('.product-single__meta .js-qty__adjust')) setTimeout(planned, 0);
  });
  document.addEventListener('input', function (e) { if (e.target === qtyInput()) planned(); });
  document.addEventListener('change', function (e) { if (e.target === qtyInput()) planned(); });

  // Add another, without leaving. The drawer stays shut and focus stays on
  // the button she tapped. What happened is said in the live region.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-tl-mixrow-add]') : null;
    if (!btn || btn.disabled) return;
    var id = parseInt(btn.getAttribute('data-id'), 10);
    btn.disabled = true;
    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ items: [{ id: id, quantity: 1 }] })
    })
      .then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok) { var err = new Error('add failed'); err.said = j && j.description; throw err; }
          return j;
        });
      })
      .then(function () { return fetch('/cart.js', { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); }); })
      .then(function (cart) {
        var num = document.querySelector('.cart-link__bubble-num');
        if (num) num.textContent = cart.item_count;
        var bub = document.querySelector('.cart-link__bubble');
        if (bub) bub.classList.add('cart-link__bubble--visible');
        take(cart);
        document.dispatchEvent(new CustomEvent('cart:build'));
        document.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart: cart } }));
        put(saidEl, '');
        put(saidEl, 'Added. ' + bottles(state.n) + ' in your Mix.');
        btn.disabled = false;
        btn.focus();
      })
      .catch(function (err) {
        put(saidEl, (err && err.said) ? err.said : 'Something went wrong. Please try again.');
        btn.disabled = false;
        btn.focus();
      });
  });
})();
