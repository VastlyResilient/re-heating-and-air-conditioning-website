/* Reviews & about: on phones the feed shows its first rows and a "Show the rest" control opens the others in place.
   All fifteen reviews are in the HTML; without this script every row simply shows. */
(function () {
  'use strict';
  var feed = document.getElementById('feed'), btn = document.getElementById('feedMore');
  if (!feed || !btn) return;
  var rest = Array.prototype.slice.call(feed.querySelectorAll('[data-rest]'));
  if (!rest.length) return;
  var phone = window.matchMedia('(max-width:767px)');
  if (!phone.matches) return;                       /* wider screens show the whole feed */

  /* the rows held back are not waiting for a scroll entrance any more: they come in when the control is used */
  rest.forEach(function (li) { li.classList.remove('rv'); });
  feed.classList.add('is-short');
  btn.firstChild.nodeValue = 'Show the other ' + rest.length + ' reviews';
  btn.hidden = false;

  btn.addEventListener('click', function () {
    feed.classList.remove('is-short');
    rest.forEach(function (li, i) { li.style.setProperty('--d', (Math.min(i, 5) * 0.08).toFixed(2) + 's'); li.classList.add('is-new'); });
    btn.setAttribute('aria-expanded', 'true');
    btn.hidden = true;
    /* keep the reader where they were: the first new row takes the focus without moving the page */
    var first = rest[0]; first.setAttribute('tabindex', '-1');
    try { first.focus({ preventScroll: true }); } catch (e) {}
  });
})();
