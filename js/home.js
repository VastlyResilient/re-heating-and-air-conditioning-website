/* Home page: the travelling cut-out, the seven-tile accordion, the reviews picker.
   Carried over from the approved page. Changes for the full site are marked. */
(function(){
'use strict';
var d=document, html=d.documentElement;
function $(s,r){return (r||d).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))}
function clamp(v,a,b){return Math.min(Math.max(v,a),b)}
function ss(t){return t*t*(3-2*t)}
function lerp(a,b,t){return a+(b-a)*t}

/* ---- travelling cut-out: position is a pure function of scroll ---- */
var hero=$('#top'), panel=$('#panel'), lineup=$('#lineup'), limg=$('#lineupImg'),
    gal=$('#services'), stats=$('#stats'), cta=$('#heroCta'), giant=$('#giant'), word=$('#galWord'), lvhProbe=$('#lvhProbe'),
    closeSec=$('#call'), closeText=$('#closeText'), foot=$('.foot');
/* f0/f1: which point of the picture sits on the screen's centre line at rest / when held (0..1 of its width)
   c0/c1: how far down the picture its first solid pixel is, for the columns that matter there (0..1 of its height) */
var CFG={
  p:{f0:.493,f1:.32,c0:0,c1:.183,gap:20},
  t:{f0:.5,f1:.5,c0:0,c1:.183,gap:28},
  d:{f0:.5,f1:.5,c0:.183,c1:0,gap:36}
};
var G=null, hidden=false, FINAL=1.45;
function layBottom(el){var y=el.offsetHeight;while(el){y+=el.offsetTop;el=el.offsetParent}return y}
function measure(){
  var vw=html.clientWidth;
  var m=vw<640?'p':vw<1024?'t':'d', c=CFG[m];
  var W=lineup.offsetWidth, H=limg.offsetHeight||W*0.5625;
  var vhS=panel.offsetHeight;
  var ctaB=layBottom(cta), giB=layBottom(giant);
  var bars=Math.max(0,(lvhProbe.offsetHeight||vhS)-vhS);
  var rest=Math.max(ctaB+c.gap-c.c0*H, m==='d'?giB+18:-1e6, vhS*1.05+bars-H);
  var pr=panel.getBoundingClientRect();
  var wedge=Math.max(stats.getBoundingClientRect().bottom-pr.top+36, vhS*0.6);
  G={vw:vw,W:W,H:H,vhS:vhS,rest:rest,wedge:wedge,c:c,m:m,bars:bars};
}
function update(){
  if(!G) measure();
  var hr=hero.getBoundingClientRect(), pr=panel.getBoundingClientRect(), gr=gal.getBoundingClientRect();
  var vhN=window.innerHeight, cr=closeSec.getBoundingClientRect();
  var show=true, x, y, s=1;
  if(cr.top<vhN+40){
    /* the ending: the same layer rises back as a low wedge under the closing action; the footer then covers it */
    var fr=foot.getBoundingClientRect();
    var showH=Math.min(G.H-G.bars-24, vhN*(G.m==='p'?0.36:0.42), foot.offsetHeight-8);
    var e=ss(clamp((vhN-cr.top)/(vhN*0.7),0,1));
    x=G.vw/2-G.c.f0*G.W;
    y=lerp(vhN+30, vhN-showH, e);
    /* full site: the wedge never rises higher than just under the closing words, buttons and form, at any scroll
       position, so it cannot pass over them while the section scrolls in. */
    y=Math.max(y, closeText.getBoundingClientRect().bottom+28);
    if(fr.top<=y||y>=vhN) show=false;
  }else if(gr.top<=0){
    show=false;
  }else{
    var trigger=-(hr.height*0.3);
    var end=hr.top-(pr.bottom-G.vhS);
    var p=clamp((hr.top-trigger)/(end-trigger),0,1);
    var t=ss(ss(p));
    s=1+(FINAL-1)*t;
    var finalTop=pr.top+G.wedge-G.c.c1*G.H*FINAL;
    x=lerp(G.vw/2-G.c.f0*G.W, G.vw/2-G.c.f1*G.W*FINAL, t);
    y=lerp(G.rest, finalTop, t);
  }
  if(show===hidden){hidden=!show;lineup.style.visibility=show?'visible':'hidden'}
  if(show) lineup.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px) scale('+s.toFixed(4)+')';

  if(gr.top<G.vhS*1.2 && gr.bottom>-50){
    var gp=clamp(1-gr.top/G.vhS,0,2.2);
    word.style.transform='translate(calc(-50% - '+(gp*G.vw*0.06).toFixed(1)+'px),-50%)';
  }
}
var ticking=false;
function onScroll(){if(!ticking){ticking=true;requestAnimationFrame(function(){ticking=false;update()})}}
function relayout(){measure();update();layoutTiles(false)}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',function(){requestAnimationFrame(relayout)});
window.addEventListener('orientationchange',function(){setTimeout(relayout,250)});
window.addEventListener('load',relayout);
limg.addEventListener('load',relayout);
if(d.fonts&&d.fonts.ready){d.fonts.ready.then(relayout)}

/* ---- tile accordion: one tile open (four times a closed one), moved with transform and clip-path only.
   Full site: works for any number of tiles (seven now). ---- */
var row=$('#galRow'), tiles=$$('.tile',row), descs=$$('.gal-desc'), active=0;
function layoutTiles(animate){
  var vertical=html.clientWidth<1024;
  var R=vertical?row.clientHeight:row.clientWidth;
  if(!R) return;
  var n=tiles.length, gap=6, u=(R-(n-1)*gap)/(n+3), c=u, e=4*u, pos=0;
  row.classList.toggle('no-anim',!animate);
  tiles.forEach(function(t,i){
    var on=i===active, size=on?e:c, cut=e-size, im=t.firstElementChild, clip;
    if(vertical){
      t.style.width='100%';t.style.height=e+'px';
      t.style.transform='translate(0,'+pos.toFixed(2)+'px)';
      clip='inset(0 0 '+cut.toFixed(2)+'px 0 round 12px)';
      im.style.transform='translate(0,'+(-cut/2).toFixed(2)+'px)';
    }else{
      t.style.width=e+'px';t.style.height='100%';
      t.style.transform='translate('+pos.toFixed(2)+'px,0)';
      clip='inset(0 '+cut.toFixed(2)+'px 0 0 round 12px)';
      im.style.transform='translate('+(-cut/2).toFixed(2)+'px,0)';
    }
    t.style.webkitClipPath=clip;t.style.clipPath=clip;
    t.style.setProperty('--c',c.toFixed(1)+'px');
    t.setAttribute('aria-pressed',on?'true':'false');
    pos+=size+gap;
  });
  descs.forEach(function(el,i){el.classList.toggle('on',i===active)});
}
function setActive(i){if(i===active)return;active=i;layoutTiles(true)}
tiles.forEach(function(t,i){
  t.addEventListener('click',function(){setActive(i)});
  t.addEventListener('focus',function(){setActive(i)});
  t.addEventListener('pointerenter',function(ev){if(ev.pointerType==='mouse')setActive(i)});
});

/* ---- reviews: one at a time, picked by name ---- */
var tabs=$$('.rv-tab'), items=$$('.rv-item');
tabs.forEach(function(b,i){
  b.addEventListener('click',function(){
    tabs.forEach(function(x,j){x.setAttribute('aria-pressed',j===i?'true':'false')});
    items.forEach(function(x,j){x.classList.toggle('on',j===i)});
  });
});

relayout();
})();
