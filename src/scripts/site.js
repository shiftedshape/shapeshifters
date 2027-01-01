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
// search: an empty field gets the cursor instead of an empty search, so a tap on the icon opens it. Escape clears and closes it.
for(const f of document.querySelectorAll('form.find')){
  const q=f.elements.q;
  f.addEventListener('submit',e=>{if(!q.value.trim()){e.preventDefault();q.focus({preventScroll:true})}});
  f.addEventListener('keydown',e=>{if(e.key==='Escape'&&f.matches('.fold')){q.value='';document.activeElement.blur()}});
  if(f.closest('#drawer'))q.addEventListener('focus',()=>{pinned=true}); // the menu stays open while you type
}
// tooltips next to the icons
const tip=a=>{if(isOpen()&&pinned)return;const r=a.getBoundingClientRect();$('tip').textContent=a.getAttribute('aria-label');$('tip').style.top=r.top+r.height/2+'px';$('tip').classList.add('show')};
for(const a of document.querySelectorAll('#rail nav a')){
  a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){if(!pinned)menu(false);tip(a)}});
  a.addEventListener('focus',()=>{if(a.matches(':focus-visible'))tip(a)});
  for(const t of ['pointerleave','blur','click'])a.addEventListener(t,()=>$('tip').classList.remove('show'));
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen()){menu(false);$('menu').focus()}});
$('page').addEventListener('click',()=>menu(false));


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

// sign-up form: the text follows the button that led to it, so nobody lands on a form about something else.
// Mark the button with data-join (waitlist, soon or open) and, for one pack, data-pack="Its name".
// The choice goes to Kit in the custom field "interest".
const joinTexts={
  waitlist:n=>['Save me a <em>seat.</em>',`We’ll email you when ${n||'All-access'} opens. You also get the free Starter Pack to play with until then, and news about new drops.`,'Save my seat'],
  soon:n=>['You’ll hear it <em>first.</em>',`We’ll email you when ${n||'the next packs'} ${n?'drops':'drop'}. You also get the free Starter Pack, and news about other new drops.`,'Keep me posted'],
  open:n=>['You’ll hear it <em>first.</em>',`We’ll email you when the shop opens and you can get ${n}. You also get the free Starter Pack, and news about new drops.`,'Tell me when it opens'],
};
const joinFor=a=>{
  const kind=a.dataset.join,pack=a.dataset.pack,pay=a.closest('.plans')?`, ${document.querySelector('[name=pay]:checked').value}`:'';
  if(!joinTexts[kind])return{text:joinStart,interest:joinStart[3]};
  return{text:joinTexts[kind](pack),interest:{waitlist:`Waitlist: ${pack||'All-access'}${pay}`,soon:`Upcoming: ${pack||'all packs'}`,open:`Shop opening: ${pack}`}[kind]};
};
const joinParts=[$('jointitle'),$('jointext'),$('joinbtn')],joinStart=[joinParts[0].innerHTML,joinParts[1].textContent,joinParts[2].textContent,$('interest').value];
// A button opens the form on the spot, in its own place. Text links (menu, footer) go to the form at the bottom, and so does everything without JavaScript.
let quick;
const closeQuick=back=>{if(!quick)return;const{box,a}=quick;quick=null;box.remove();a.hidden=false;if(back)a.focus()};
const openQuick=a=>{
  closeQuick();
  const box=document.createElement('div'),f=$('joinform').cloneNode(true),t=joinFor(a).text,p=document.createElement('p');
  for(const e of [f,...f.querySelectorAll('[id]')])e.removeAttribute('id');
  box.className='quick';p.textContent=t[1];f.querySelector('button').textContent=t[2];f.setAttribute('aria-label',a.textContent);
  f.addEventListener('submit',()=>{f.elements['fields[interest]'].value=joinFor(a).interest});
  f.addEventListener('keydown',e=>{if(e.key==='Escape')closeQuick(true)});
  box.append(f,p);a.after(box);a.hidden=true;quick={box,a};
  const i=f.elements.email_address;i.value='';i.focus({preventScroll:true});
  const r=box.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)box.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
};
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href="#join"]');if(!a)return;
  if(a.matches('.btn')){e.preventDefault();e.stopPropagation();openQuick(a.closest('.buybar')?document.querySelector('[data-main]'):a);return}
  const{text:t,interest}=joinFor(a);
  joinParts[0].innerHTML=t[0];joinParts[1].textContent=t[1];joinParts[2].textContent=t[2];$('interest').value=interest;
});
// another option can have a checkout of its own, so its button comes back
for(const r of document.querySelectorAll('input[name=option]'))r.addEventListener('change',()=>closeQuick());
