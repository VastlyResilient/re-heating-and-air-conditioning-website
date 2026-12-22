/* Service pages: the "inside" picture. Tap, hover or focus a part's name (or its mark on the picture) and that pair stands out,
   so on phones each name in the list can be matched to its mark. The one-by-one arrival is done by site.js (data-rv-seq). */
(function () {
  'use strict';
  Array.prototype.slice.call(document.querySelectorAll('.pt-stage')).forEach(function (stage) {
    var dots = Array.prototype.slice.call(stage.querySelectorAll('.pt-dot')), items = Array.prototype.slice.call(stage.querySelectorAll('.pt'));
    function pick(i) {
      stage.classList.toggle('has-on', i >= 0);
      dots.forEach(function (d, j) { d.classList.toggle('on', j === i); });
      items.forEach(function (li, j) { li.classList.toggle('on', j === i); li.firstElementChild.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    }
    var current = -1;
    function toggle(i) { current = current === i ? -1 : i; pick(current); }
    items.forEach(function (li, i) {
      var b = li.firstElementChild;
      b.addEventListener('click', function () { toggle(i); });
      b.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') pick(i); });
      b.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') pick(current); });
      b.addEventListener('focus', function () { pick(i); });
      b.addEventListener('blur', function () { pick(current); });
    });
    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () { toggle(i); });
      dot.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') pick(i); });
      dot.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') pick(current); });
    });
  });
})();
