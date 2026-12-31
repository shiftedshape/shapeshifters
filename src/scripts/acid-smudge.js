// Point at an effect to see it on both photos. A click or tap keeps it on, a second one brings the originals back.
const list=document.getElementById('trips'),what=document.getElementById('tripwhat'),knobs=document.getElementById('tripknobs');
const buttons=[...list.children],shots=[...document.querySelectorAll('.shot')];
const start=[what.innerHTML,knobs.textContent];
let kept=null,shown=null;
const file=(s,b)=>`/design/fx/l-${s.dataset.photo}-${b.dataset.fx}.jpg`;
const show=b=>{
  if(b===shown)return;shown=b;
  for(const x of buttons)x.classList.toggle('on',x===b);
  if(b){what.textContent=b.dataset.what;knobs.textContent=b.dataset.knobs}else{what.innerHTML=start[0];knobs.textContent=start[1]}
  for(const s of shots){const img=s.querySelector('.fx');
    if(!b){s.classList.remove('on');continue}
    const next=new Image();next.src=file(s,b);
    next.decode().then(()=>{if(shown===b){img.src=next.src;s.classList.add('on')}}).catch(()=>{});
  }
};
for(const b of buttons){
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(b)});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))show(b)});
  b.addEventListener('blur',()=>show(kept));
  b.addEventListener('click',()=>{kept=kept===b?null:b;for(const x of buttons)x.setAttribute('aria-pressed',x===kept);show(kept)});
}
list.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')show(kept)});
// fetch the pictures when the section comes near, so the first hover is instant
new IntersectionObserver((seen,o)=>{if(!seen[0].isIntersecting||navigator.connection?.saveData)return;o.disconnect();
  for(const b of buttons)for(const s of shots)new Image().src=file(s,b)},{rootMargin:'300px'}).observe(list);
