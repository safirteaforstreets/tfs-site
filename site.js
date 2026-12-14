(function(){
  var d=document, body=d.body, root=d.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine=window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var mqMobile=window.matchMedia('(max-width:760px)');
  function $(id){ return d.getElementById(id); }
  function all(sel,ctx){ return [].slice.call((ctx||d).querySelectorAll(sel)); }

  /* ================= page init (real URLs) ================= */
  var MORE={'/articles':1,'/contact':1};
  function pathOf(href){ var u=d.createElement('a'); u.href=href; var p=u.pathname.replace(/\.html$/,'').replace(/\/index$/,'/'); if(p.length>1) p=p.replace(/\/$/,''); return p; }
  var current=body.getAttribute('data-route')||pathOf(location.href);
  function samePage(href){ return pathOf(href)===current; }
  function stickyOffset(){ return $('gnav').offsetHeight; }
  function goTo(id,instant){
    var el=$(id); if(!el) return;
    var y=el.getBoundingClientRect().top+window.pageYOffset-stickyOffset()+1;
    if(reduce||instant){ root.style.scrollBehavior='auto'; window.scrollTo(0,y); root.style.scrollBehavior=''; }
    else window.scrollTo({top:y,behavior:'smooth'});
  }
  d.addEventListener('click',function(e){
    var t=e.target.closest('a[data-top]');
    if(t && samePage(t.href)){ e.preventDefault(); window.scrollTo({top:0,behavior:reduce?'auto':'smooth'}); }
  });
  d.addEventListener('click',function(e){
    var a=e.target.closest('a[data-scroll]'); if(!a) return;
    if(!samePage(a.href)) return;
    e.preventDefault(); closeDD(); closeMenu(); goTo(a.getAttribute('data-scroll'));
  });
  function init(){
    all('.gnav nav a[data-route]').forEach(function(a){ if(a.getAttribute('data-route')===current) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
    $('ddBtn').classList.toggle('cur',!!MORE[current]);
    reveal.rescan();
    stories.measure();
    window.dispatchEvent(new Event('resize'));
    if(location.hash && location.hash.length>1){ var id=location.hash.slice(1); if($(id)){ goTo(id,true); setTimeout(function(){ goTo(id,true); },350); } }
  }

  /* ================= More menu ================= */
  var ddBtn=$('ddBtn'), dd=$('dd'), ddOpen=false, hoverT=0;
  function openDD(){ ddOpen=true; dd.classList.add('open'); ddBtn.setAttribute('aria-expanded','true'); }
  function closeDD(){ ddOpen=false; dd.classList.remove('open'); ddBtn.setAttribute('aria-expanded','false'); if(window.__tone) window.__tone(); }
  ddBtn.addEventListener('click',function(e){
    if(fine && e.detail>0){ if(!ddOpen) openDD(); return; }
    ddOpen?closeDD():openDD();
  });
  [dd,ddBtn].forEach(function(el){ el.addEventListener('focusout',function(){ setTimeout(function(){
    var a=d.activeElement; if(ddOpen && !(dd.contains(a)||a===ddBtn) && !dd.matches(':hover') && !ddBtn.matches(':hover')) closeDD();
  },0); }); });
  if(fine){
    ddBtn.addEventListener('mouseenter',function(){ clearTimeout(hoverT); openDD(); });
    ddBtn.addEventListener('mouseleave',function(){ hoverT=setTimeout(closeDD,240); });
    dd.addEventListener('mouseenter',function(){ clearTimeout(hoverT); });
    dd.addEventListener('mouseleave',function(){ hoverT=setTimeout(closeDD,240); });
  }
  d.addEventListener('click',function(e){ if(ddOpen&&!e.target.closest('#dd')&&!e.target.closest('#ddBtn')) closeDD(); });
  dd.addEventListener('click',function(e){ if(e.target.closest('a')) closeDD(); });
  d.addEventListener('keydown',function(e){ if(e.key!=='Escape') return; if(ddOpen){ closeDD(); ddBtn.focus(); } if($('mmenu').classList.contains('open')){ closeMenu(); $('navToggle').focus(); } });

  /* ================= mobile menu ================= */
  var nt=$('navToggle'), mm=$('mmenu'), acc=$('mmAcc'), sub=$('mmSub');
  function closeMenu(){ mm.classList.remove('open'); nt.setAttribute('aria-expanded','false'); nt.setAttribute('aria-label','Open menu'); if(window.__tone) window.__tone(); }
  nt.addEventListener('click',function(){ var o=mm.classList.toggle('open'); nt.setAttribute('aria-expanded',o?'true':'false'); nt.setAttribute('aria-label',o?'Close menu':'Open menu'); if(window.__tone) window.__tone(); });
  acc.addEventListener('click',function(){ var o=sub.classList.toggle('open'); acc.setAttribute('aria-expanded',o?'true':'false'); acc.querySelector('span').textContent=o?'−':'+'; });
  mm.addEventListener('click',function(e){ if(e.target.closest('a')) closeMenu(); });

  /* ================= reveal: visible at rest, below-the-fold blocks float in ================= */
  var reveal=(function(){
    var io=null;
    if('IntersectionObserver' in window && !reduce){
      io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.remove('pending'); io.unobserve(e.target); } }); },{rootMargin:'0px 0px -6% 0px'});
    }
    function rescan(){
      if(!io) return;
      all('.page:not([hidden]) .rv:not(.seen)').forEach(function(el){
        el.classList.add('seen');
        if(el.getBoundingClientRect().top>window.innerHeight*0.94){ el.classList.add('pending'); io.observe(el); }
      });
    }
    function sweep(){ all('.rv.pending').forEach(function(el){ if(el.offsetParent!==null && el.getBoundingClientRect().top<window.innerHeight*0.9){ el.classList.remove('pending'); if(io) io.unobserve(el); } }); }
    window.addEventListener('beforeprint',function(){ all('.rv.pending').forEach(function(el){ el.classList.remove('pending'); }); });
    return {rescan:rescan,sweep:sweep};
  })();

  /* ================= header tone: dark over dark sections, light over light ones ================= */
  var stories=(function(){
    var gnav=$('gnav'), DARK='.navy,.cta,.hero2,.bw.dark,.rc-stage,.rc-made,.ct-hero,footer';
    /* the header takes the tone of the section it is sitting on; at the very top of the page
       nothing is under it yet, so it takes the tone of the section right below */
    function sectionAt(x,y){
      var els=d.elementsFromPoint?d.elementsFromPoint(x,y):[d.elementFromPoint(x,y)];
      for(var i=0;i<els.length;i++){ var el=els[i]; if(!el||gnav.contains(el)) continue; var sec=el.closest('section,footer'); if(sec) return sec; }
      return null;
    }
    function navTone(){
      if($('mmenu').classList.contains('open')){ gnav.classList.remove('on-dark'); return; }
      var r=gnav.getBoundingClientRect(), x=Math.min(40,window.innerWidth-1);
      var sec=sectionAt(x,r.top+r.height/2)||sectionAt(x,r.bottom+2);
      gnav.classList.toggle('on-dark',!!(sec&&sec.matches(DARK)));
    }
    window.__tone=navTone;
    function measure(){ navTone(); reveal.sweep(); }
    var ticking=false;
    function onScroll(){ if(ticking) return; ticking=true; requestAnimationFrame(function(){ ticking=false; measure(); }); }
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onScroll);
    return {measure:measure};
  })();

  init();
})();
