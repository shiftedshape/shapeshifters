// Designer details: a brand mark you can edit like a vector shape, live corners on the green block, inks that slide into register.
const NS='http://www.w3.org/2000/svg',root=document.documentElement;
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e};
const drag=(e,move,done)=>{e.addEventListener('pointerdown',v=>{v.preventDefault();e.setPointerCapture(v.pointerId);e.onpointermove=move});for(const t of ['pointerup','pointercancel'])e.addEventListener(t,()=>{e.onpointermove=null;done?.()})};

const source=document.getElementById('s')?.getAttribute('d').match(/-?[\d.]+/g).map(Number)??[];
for(const svg of document.querySelectorAll('.pen')){
  // every curve is [handle out, handle in, point]; points that sit close together move as one node
  let pts;const home=()=>{pts=[];for(let i=0;i<source.length;i+=2)pts.push([source[i],source[i+1]])};home();
  const body=el('path',{class:'body'},svg),arms=el('g',{},svg),last=pts.length-1,nodes=[],parts=[];
  for(let i=3;i<=last;i+=3){const near=nodes.find(n=>Math.hypot(pts[n[0]][0]-pts[i][0],pts[n[0]][1]-pts[i][1])<62);near?near.push(i):nodes.push([i])}
  nodes.find(n=>n.includes(last)).push(0);
  const wrap=i=>(i+last)%last||last;
  const point=v=>{const p=new DOMPoint(v.clientX,v.clientY).matrixTransform(svg.getScreenCTM().inverse());return [p.x,p.y]};
  const draw=()=>{
    body.setAttribute('d','M'+pts[0]+Array.from({length:last/3},(_,i)=>'C'+pts.slice(i*3+1,i*3+4).join(' ')).join('')+'Z');
    for(const p of parts)p();
  };
  for(const n of nodes)for(const a of n)for(const h of [wrap(a-1),wrap(a+1)]){
    if(Math.hypot(pts[h][0]-pts[a][0],pts[h][1]-pts[a][1])<48)continue;
    const line=el('line',{class:'arm'},arms),grip=el('circle',{class:'grip',r:8},svg);
    parts.push(()=>{const [x,y]=pts[a],[X,Y]=pts[h];for(const [k,v] of Object.entries({x1:x,y1:y,x2:X,y2:Y}))line.setAttribute(k,v);grip.setAttribute('cx',X);grip.setAttribute('cy',Y)});
    drag(grip,v=>{pts[h]=point(v);draw()});
  }
  for(const n of nodes){
    const box=el('rect',{class:'node',width:22,height:22},svg);
    parts.push(()=>{box.setAttribute('x',pts[n[0]][0]-11);box.setAttribute('y',pts[n[0]][1]-11)});
    drag(box,v=>{
      const [x,y]=point(v),dx=x-pts[n[0]][0],dy=y-pts[n[0]][1],all=new Set(n.flatMap(a=>[a,wrap(a-1),wrap(a+1)]));
      for(const i of all){pts[i]=[pts[i][0]+dx,pts[i][1]+dy]}
      draw();
    });
  }
  svg.addEventListener('dblclick',()=>{home();draw()});
  draw();
}

// live corners: pull any of the four to round or square the block
for(const c of document.querySelectorAll('.corners')){
  const block=c.parentElement;
  const size=()=>parseFloat(getComputedStyle(block).borderRadius);
  const set=r=>block.style.setProperty('--r',r+'px');
  if(size())set(size());
  [...c.children].forEach((u,i)=>drag(u,v=>{
    const b=block.getBoundingClientRect(),x=i%2?b.right-v.clientX:v.clientX-b.left,y=i>1?b.bottom-v.clientY:v.clientY-b.top;
    set(Math.max(0,Math.min(Math.min(b.width,b.height)/2,(x+y-14))));
  }));
}

// two inks: the second one follows the pointer and lands in register in the middle of its section
const plates=[...document.querySelectorAll('.plates')];
addEventListener('pointermove',v=>{if(root.dataset.details!=='c')return;for(const p of plates){const b=p.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight||!b.width)continue;p.style.setProperty('--mx',((v.clientX-b.left)/b.width*2-1).toFixed(2));p.style.setProperty('--my',((v.clientY-b.top)/b.height*2-1).toFixed(2))}});
