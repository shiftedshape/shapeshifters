// The two columns of the example grid slide past each other while the page scrolls.
const box=document.querySelector('.drift');
if(box&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  const cols=[...box.children];let queued=false;
  const move=()=>{queued=false;const r=box.getBoundingClientRect();
    const p=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));
    cols.forEach((c,i)=>{const room=Math.max(0,c.offsetHeight-r.height);c.style.transform=`translateY(${(-room*(i?1-p:p)).toFixed(1)}px)`})};
  const ask=()=>{if(!queued){queued=true;requestAnimationFrame(move)}};
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
  new ResizeObserver(ask).observe(cols[0]);ask();
}
