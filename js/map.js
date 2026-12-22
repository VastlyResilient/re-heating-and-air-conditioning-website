/* Service-area map: the 3.5 s sequence, played once when the map is about 45% on screen.
   1 the unlit photo settles from a slight zoom · 2 the outline draws itself (if there is one) · 3 the lit photo fades in
   4 the pins drop in one by one · 5 the smaller town names fade in. Nothing keeps animating afterwards. */
(function () {
  'use strict';
  var maps = Array.prototype.slice.call(document.querySelectorAll('.amap'));
  if (!maps.length) return;
  function play(amap) {
    var $$ = function (s) { return Array.prototype.slice.call(amap.querySelectorAll(s)); };
    var EASE = 'cubic-bezier(.16,1,.3,1)';
    amap.classList.add('on');
    if (!amap.animate) return;
    $$('img').forEach(function (i) { i.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { easing: EASE, fill: 'backwards', duration: 2600 }); });
    var trace = amap.querySelector('.am-trace');
    if (trace) trace.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1500, delay: 150, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' });
    amap.querySelector('.am-lit').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 1100, easing: 'ease-out', fill: 'backwards' });
    $$('.pin').forEach(function (g, i) { g.animate([{ opacity: 0, transform: 'translateY(-22px)' }, { opacity: 1, transform: 'none' }], { easing: EASE, fill: 'backwards', duration: 650, delay: 2000 + i * 170 }); });
    $$('.am-minor').forEach(function (g, i) { g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 2750 + i * 70, easing: 'ease-out', fill: 'backwards' }); });
  }
  if (!('IntersectionObserver' in window)) { maps.forEach(play); return; }
  maps.forEach(function (amap) {
    new IntersectionObserver(function (es, ob) { if (!es[0].isIntersecting) return; ob.disconnect(); play(amap); }, { threshold: 0.45 }).observe(amap);
  });
})();
