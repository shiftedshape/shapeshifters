// Runs on every page: menu, search, tooltips, pictures at the pointer, before/after sliders, enlarged images.
const $=i=>document.getElementById(i);
// menu: hovering the icon slides the panel out, leaving it closes again. A click keeps it open.
let pinned=false,timer;
const isOpen=()=>$('drawer').classList.contains('open');
const menu=o=>{clearTimeout(timer);if(!o)pinned=false;$('drawer').classList.toggle('open',o);$('menu').setAttribute('aria-expanded',o);$('menu').setAttribute('aria-label',o?'Close menu':'Open menu');if(o)$('tip').classList.remove('show')};
$('menu').onclick=()=>{if(isOpen()&&pinned)menu(false);else{menu(true);pinned=true}};
for(const e of [$('menu'),$('drawer')]){
  e.addEventListener('pointerenter',v=>{if(v.pointerType==='mouse')menu(true)});
  e.addEventListener('pointerleave',v=>{if(v.pointerType==='mouse'&&!pinned)timer=setTimeout(()=>menu(false),260)});
}
// search opens from the bottom of the rail
const find=o=>{$('find').classList.toggle('open',o);$('seek').setAttribute('aria-expanded',o);if(o){menu(false);$('tip').classList.remove('show');$('q').focus({preventScroll:true})}};
$('seek').onclick=()=>find(!$('find').classList.contains('open'));
$('find').onclick=e=>{if(e.target.matches('p button')){$('q').value=e.target.textContent;$('search').requestSubmit()}};
// tooltips next to the icons
const tip=a=>{if(isOpen()&&pinned||$('find').classList.contains('open'))return;const r=a.getBoundingClientRect();$('tip').textContent=a.getAttribute('aria-label');$('tip').style.top=r.top+r.height/2+'px';$('tip').classList.add('show')};
for(const a of document.querySelectorAll('#rail nav a,#seek')){
  a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){if(!pinned)menu(false);tip(a)}});
  a.addEventListener('focus',()=>{if(a.matches(':focus-visible'))tip(a)});
  for(const t of ['pointerleave','blur','click'])a.addEventListener(t,()=>$('tip').classList.remove('show'));
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('find').classList.contains('open')){find(false);$('seek').focus()}else if(e.key==='Escape'&&isOpen()){menu(false);$('menu').focus()}});
$('page').addEventListener('click',()=>{menu(false);find(false)});


for(const a of document.querySelectorAll('#drawer a'))a.addEventListener('click',()=>menu(false));
// a picture at the pointer for every word or name that has one
const peek=$('peek'),pic=peek.firstChild;let px=0,py=0,tx=0,ty=0,going=0;
const follow=()=>{px+=(tx-px)*.18;py+=(ty-py)*.18;const w=peek.offsetWidth,h=peek.offsetHeight,x=Math.min(innerWidth-w-12,px+22),y=Math.max(12,Math.min(innerHeight-h-12,py+22));peek.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.max(-7,Math.min(7,(tx-px)*.06)).toFixed(2)}deg)`;going=peek.classList.contains('show')?requestAnimationFrame(follow):0};
for(const e of document.querySelectorAll('[data-img]')){
  e.addEventListener('pointerenter',v=>{if(v.pointerType!=='mouse')return;pic.src=e.dataset.img;tx=v.clientX;ty=v.clientY;if(!peek.classList.contains('show')){px=tx;py=ty}peek.classList.add('show');if(!going)follow()});
  e.addEventListener('pointermove',v=>{tx=v.clientX;ty=v.clientY});
  e.addEventListener('pointerleave',()=>peek.classList.remove('show'));
}

// before / after sliders
for(const b of document.querySelectorAll('.ba')){const i=b.querySelector('input'),f=()=>b.style.setProperty('--x',i.value+'%');i.oninput=f;f()}

// enlarge: any button with data-zoom inside
const zoom=$('zoom');
document.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b||!b.closest('.sheet,.wall,.windows'))return;const g=b.querySelector('img'),z=zoom.firstElementChild;z.src=g.src;z.alt=g.alt||b.getAttribute('aria-label').replace('Enlarge ','');zoom.showModal()});
zoom.onclick=()=>zoom.close();
