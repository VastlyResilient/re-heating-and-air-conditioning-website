/* Version C of the steps: which line is being read decides which picture shows. The change itself is a timed fade,
   never tied to the scroll position. Versions A and B need no script of their own (site.js brings their words in). */
(function(){
'use strict';
var stage=document.getElementById('vcStage'); if(!stage) return;
var win=stage.querySelector('.vc-win'), items=[].slice.call(stage.querySelectorAll('.vc-item')), pics=[].slice.call(stage.querySelectorAll('.vc-pic'));
var active=0, near=false, ticking=false, wide=window.matchMedia('(min-width:900px)');
function pick(){
  ticking=false;
  var n=0, i;
  if(wide.matches){
    /* side by side: the line that has reached the middle of the screen */
    var mid=window.innerHeight*0.5;
    for(i=0;i<items.length;i++){ if(items[i].getBoundingClientRect().top<=mid) n=i; }
  }else{
    /* under the picture: the first line that has not yet risen into the dense part of the picture's fade */
    var r=win.getBoundingClientRect(), edge=Math.max(r.top,0)+r.width*0.8-40;
    n=items.length-1;
    for(i=0;i<items.length;i++){ if(items[i].getBoundingClientRect().top>=edge){ n=i; break; } }
  }
  if(n===active) return;
  active=n;
  items.forEach(function(el,i){el.classList.toggle('on',i===n)});
  pics.forEach(function(el,i){el.classList.toggle('on',i===n)});
}
function onScroll(){ if(near&&!ticking){ticking=true;requestAnimationFrame(pick)} }
if('IntersectionObserver' in window){
  new IntersectionObserver(function(es){near=es[0].isIntersecting;if(near)pick()},{rootMargin:'20% 0px 20% 0px'}).observe(stage);
}else near=true;
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);
pick();
})();
