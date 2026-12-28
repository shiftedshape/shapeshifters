// Hero: a heading whose letters shift shape, a marker ring, a node-tool cursor that frames "Affinity", a changing halftone in the sentence, a photo strip.
{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,hero=document.getElementById('hero'),strip=document.getElementById('strip');
const SVG='http://www.w3.org/2000/svg',ease=t=>1-(1-t)**3,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

// 1. marker ring: two loose loops with a changing width, drawn point by point
const ring=el=>{
  const s=document.createElementNS(SVG,'svg'),p=document.createElementNS(SVG,'path');s.setAttribute('class','ring');s.setAttribute('aria-hidden','true');s.append(p);el.append(s);
  let from=0,to=0,raf=0,last=0,on=false;
  const draw=()=>{
    const w=el.offsetWidth,h=el.offsetHeight,f=parseFloat(getComputedStyle(el).fontSize),N=110,L=[],R=[];
    for(let i=Math.floor(from*N);i<=to*N;i++){
      const u=i/N,a=-2.5+u*Math.PI*4.15,second=clamp((u-.42)*5);
      const rx=w/2+f*(.27+.05*Math.sin(a*1.3)-.08*second),ry=h/2+f*(.02+.05*Math.sin(a*.7+1)-.07*second);
      const x=w/2+Math.cos(a-.05)*rx+f*.04*second,y=h/2+Math.sin(a)*ry+Math.cos(a)*-f*.07+f*.03*second;
      const k=f*.062*(.62+.38*Math.sin(a*1.1+.6))*clamp(u*14,.25)*clamp((1-u)*9,.1),nx=Math.cos(a),ny=Math.sin(a);
      L.push([x+nx*k,y+ny*k]);R.push([x-nx*k,y-ny*k]);
    }
    p.setAttribute('d',L.length<2?'':'M'+L.concat(R.reverse()).map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+'Z');
  };
  const step=t=>{
    const d=Math.min(50,t-last)/1000;last=t;
    if(on)to=Math.min(1,to+d*1.9);else from=Math.min(to,from+d*3.4);
    draw();
    if(on?to<1:from<to)raf=requestAnimationFrame(step);else{raf=0;if(!on){from=to=0;draw()}}
  };
  return v=>{
    if(v===undefined){if(on&&!raf)draw();return}
    on=v;if(v){if(from>0)from=to=0}
    if(calm){from=0;to=v?1:0;draw();return}
    if(!raf){last=performance.now();raf=requestAnimationFrame(step)}
  };
};

for(const el of hero.querySelectorAll('[data-ink],[data-fx]')){
  if(el.dataset.ink){const act=ring(el);document.fonts.ready.then(()=>setTimeout(()=>act(true),1500));new ResizeObserver(()=>act()).observe(el)}
  const go=v=>{if(el.dataset.fx)strip.classList.toggle(el.dataset.fx,v)};
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')go(true)});
  el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')go(false)});
  el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))go(true)});
  el.addEventListener('blur',()=>go(false));
}

// 3. the cursor flies in, drags a frame around "Affinity" and stays on the corner
const aff=document.getElementById('aff'),frame=aff.querySelector('.frame'),cur=aff.querySelector('.cur');
const setFrame=(k,x,y)=>{frame.style.clipPath=k>=1?'':`inset(-9px ${((1-k)*100).toFixed(1)}% ${((1-k)*100).toFixed(1)}% -9px)`;frame.style.opacity=k>0?1:0;cur.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`};
const rest=()=>setFrame(1,frame.offsetWidth,frame.offsetHeight);
if(calm)rest();else{
  setFrame(0,0,0);cur.style.opacity=0;let t0=0;
  const fly=t=>{
    t0||=t;const s=(t-t0)/1000,w=frame.offsetWidth,h=frame.offsetHeight;
    if(s<1.1){const k=ease(s/1.1);cur.style.opacity=clamp(s*5);setFrame(0,(1-k)*w*2.1,(1-k)*h*-3.2-Math.sin(k*Math.PI)*h*.7)}
    else if(s<1.3)setFrame(0,0,0);
    else if(s<2.15){let k=(s-1.3)/.85;k=k*k*(3-2*k);setFrame(Math.max(.01,k),w*k,h*k)}
    else{rest();return}
    requestAnimationFrame(fly);
  };
  setTimeout(()=>requestAnimationFrame(fly),700);
}
new ResizeObserver(()=>{if(!frame.style.clipPath&&frame.style.opacity==='1')rest()}).observe(aff);
// pull the word by its frame: it leans towards the pointer
aff.addEventListener('pointermove',e=>{if(calm||e.pointerType!=='mouse')return;const b=aff.parentNode.getBoundingClientRect(),x=(e.clientX-b.x)/b.width*2-1,y=(e.clientY-b.y)/b.height*2-1;aff.style.transform=`skewX(${(-x*9).toFixed(1)}deg) scaleY(${(1+y*.1).toFixed(3)})`});
aff.addEventListener('pointerleave',()=>{aff.style.transform=''});

// the eyes follow the pointer
{const eyes=document.getElementById('eyes'),pup=eyes.querySelector('g');
addEventListener('pointermove',e=>{const b=eyes.getBoundingClientRect();if(!b.width||b.bottom<0)return;const dx=e.clientX-b.x-b.width/2,dy=e.clientY-b.y-b.height/2,d=Math.hypot(dx,dy)||1,k=Math.min(1,d/60);pup.setAttribute('transform',`translate(${(dx/d*4*k).toFixed(1)} ${(dy/d*8*k).toFixed(1)})`)},{passive:true})}

// 4. the halftone in the sentence: a slow print that changes pattern and colour from left to right
const c=document.getElementById('tone'),x=c.getContext('2d'),looks=[['#bdf94f','#0c0c0d'],['#0c0c0d','#bdf94f'],['#bdf94f','#0c0c0d']];
let W=0,HH=0,seen=true,traf=0,prev=0;
const fit=()=>{const r=Math.min(2,devicePixelRatio||1);W=c.clientWidth;HH=c.clientHeight;c.width=W*r;c.height=HH*r;x.setTransform(r,0,0,r,0,0);print(prev)};
const print=t=>{
  const s=t/1000,n=Math.floor(s/3.4),k=clamp((s%3.4-2.5)/.9),g=Math.max(3.6,HH/9),front=k*(W+HH)-HH*.5;
  const side=(i,a,b)=>{
    if(b<=a)return;const [bg,ink]=looks[i%3];x.save();x.beginPath();x.moveTo(a,0);x.lineTo(b,0);x.lineTo(b,HH);x.lineTo(a,HH);x.clip();x.fillStyle=bg;x.fillRect(0,0,W,HH);x.fillStyle=ink;x.beginPath();
    for(let r=-1,y=0;y<HH+g;r++,y=r*g*.72)for(let X=(r&1)*g/2-g;X<W+g;X+=g){
      const v=.5+.3*Math.sin(X*.045+s*.9+i)+.28*Math.sin(y*.09-s*.7+X*.02)+.12*Math.sin((X+y)*.13+s*1.3),d=clamp(v)*g*.66;
      if(d<.35)continue;
      if(i%3===1)x.rect(X-g*.55,y-d*.5,g*1.1,d);                       // lines
      else if(i%3===2){const h=Math.abs(Math.sin(r*12.9+X*7.1));if(h<.4)x.rect(X-d*.9,y-d*.9,d*1.8,d*1.8);else if(h<.6){x.moveTo(X,y-d*1.2);x.lineTo(X+d*1.2,y+d);x.lineTo(X-d*1.2,y+d);x.closePath()}else{x.moveTo(X+d,y);x.arc(X,y,d,0,7)}}  // mixed shapes
      else{x.moveTo(X+d,y);x.arc(X,y,d,0,7)}                             // dots
    }
    x.fill();x.restore();
  };
  const f=k?clamp(front,0,W):0;side(n,f,W);side(n+1,0,f);
};
const roll=t=>{if(t-prev>40){prev=t;print(t)}traf=seen?requestAnimationFrame(roll):0};
new ResizeObserver(fit).observe(c);fit();
if(!calm)new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen&&!traf)traf=requestAnimationFrame(roll)}).observe(c);

// 5. the heading: a few letters start in another shape, and each letter shifts when the pointer passes. Sizes are matched per letter.
{
const h1=document.getElementById('shift'),words=['SHAPE','SHIFTERS'],start={'0-1':2,'0-3':0,'1-0':2,'1-1':4,'1-2':0,'1-4':1,'1-5':0,'1-6':2,'1-7':0};
const own={'0-0':['s','11.6 0 706.9 730.0'],'0-2':['a','26.2 0 677.7 730.0']}; // the S brand mark and the Affinik a: these two never change
const shapes=['700 100px "Pixelify Sans"','700 100px UnifrakturCook','400 100px Monoton','400 100px Chango','italic 400 100px "Instrument Serif"'];
const cv=document.createElement('canvas');cv.width=520;cv.height=400;const m=cv.getContext('2d',{willReadFrequently:true}),seenInk={};
// real ink of a letter at 100px [height, below the baseline, left space, right space]: text metrics count curve handles too, so read the pixels
const inkOf=(f,ch)=>{
  const id=f+ch;if(seenInk[id])return seenInk[id];
  m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,520,400);m.setTransform(2,0,0,2,0,0);m.font=f;m.fillText(ch,60,120);
  const d=m.getImageData(0,0,520,400).data;let a=520,b=0,t=400,u=0;
  for(let y=0;y<400;y++)for(let X=0;X<520;X++)if(d[(y*520+X)*4+3]>110){if(X<a)a=X;if(X>=b)b=X+1;if(y<t)t=y;if(y>=u)u=y+1}
  return seenInk[id]=[(u-t)/2,u/2-120,a/2-60,60+m.measureText(ch).width-b/2];
};
h1.textContent='';
const all=words.map((w,i)=>{
  const s=document.createElement('span');s.className='wd';s.setAttribute('aria-hidden','true');h1.append(s);
  const l=[...w].map((ch,j)=>{const e=document.createElement('i');const o=own[i+'-'+j];if(o)e.innerHTML=`<svg viewBox="${o[1]}"><use href="#${o[0]}"/></svg>`;else e.textContent=ch;s.append(e);return{e,ch,o,k:-1,first:start[i+'-'+j]}});
  return l;
}).flat();
const mark=L=>{const cs=getComputedStyle(h1);const b=inkOf(`${cs.fontWeight} 100px ${cs.fontFamily}`,L.ch),d=b[1]/100,h=b[0]/100,v=L.o[1].split(' ');L.e.style.cssText='letter-spacing:0;margin:0 .028em 0 .045em';L.e.firstChild.style.cssText=`height:${h.toFixed(3)}em;width:${(h*v[2]/v[3]).toFixed(3)}em;vertical-align:${(-d).toFixed(3)}em`};
const set=(L,k)=>{
  L.k=k;const st=L.e.style;
  if(k<0){st.cssText='';return}
  const size=f=>inkOf(f,L.ch);
  const cs=getComputedStyle(h1),[bh,bd]=size(`${cs.fontWeight} 100px ${cs.fontFamily}`),[ah,ad,al,ar]=size(shapes[k]),z=bh/ah;
  const [,style,weight,family]=shapes[k].match(/^(italic )?(\d+) 100px (.+)$/);
  st.cssText=`font:${style||''}${weight} ${z.toFixed(3)}em/1 ${family};top:${((bd/100-ad*z/100)/z).toFixed(3)}em;letter-spacing:0;margin:0 ${((.028*100/z-ar)/100).toFixed(3)}em 0 ${((.045*100/z-al)/100).toFixed(3)}em`;
};
Promise.all([...shapes,'800 100px Savate'].map(f=>document.fonts.load(f,'SHAPEIFTR').catch(()=>{}))).then(()=>{for(const L of all)if(L.o)mark(L);else if(L.first!==undefined)set(L,L.first)});
all.forEach((L,n)=>{if(L.o)return;let next=n%shapes.length;L.e.addEventListener('pointerenter',()=>{if(next===L.k)next=(next+1)%shapes.length;set(L,next);next=(next+1)%shapes.length})});
h1.addEventListener('pointerleave',()=>{for(const L of all)if(L.o)continue;else if(L.first===undefined&&L.k>=0)setTimeout(()=>set(L,-1),200+Math.random()*900);else if(L.first!==undefined)set(L,L.first)});
}

// 6. the photo strip: drifts slowly, can be dragged or swiped, the photo under the pointer gets its frame and tilts
{
const row=strip.firstElementChild,own=[...row.children];
for(const a of own){const c=a.cloneNode(true);c.tabIndex=-1;c.setAttribute('aria-hidden','true');row.append(c)}
const cards=[...row.children];let pos=0,per=0,over=false,drag=null,moved=0,wait=0,seen=true,raf=0,last=0;
const size=()=>{const old=per;per=cards[own.length].offsetLeft-cards[0].offsetLeft;if(!old)pos=per-parseFloat(getComputedStyle(strip).getPropertyValue('--start')||0);else pos=pos/old*per;strip.scrollLeft=pos};
const wrap=()=>{if(!per)return;if(pos>=per*1.0){pos-=per}else if(pos<1){pos+=per-1}};
const pick=a=>{const n=cards.indexOf(a)%own.length;cards.forEach((c,i)=>c.classList.toggle('sel',i%own.length===n))};pick(cards[own.length]);
const move=t=>{const d=Math.min(50,t-last);last=t;if(!over&&!drag&&t>wait&&!document.hidden){pos+=d*.03;wrap();strip.scrollLeft=pos}raf=seen&&!calm?requestAnimationFrame(move):0};
strip.addEventListener('scroll',()=>{if(Math.abs(strip.scrollLeft-pos)>2){pos=strip.scrollLeft;wait=performance.now()+1800;if(pos>=per+2||pos<1){wrap();strip.scrollLeft=pos}}},{passive:true});
strip.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')over=true});
strip.addEventListener('pointerleave',()=>{over=false});
strip.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0){drag={x:e.clientX,p:pos};moved=0}});
addEventListener('pointermove',e=>{if(!drag)return;moved=Math.max(moved,Math.abs(e.clientX-drag.x));if(moved<5)return;strip.classList.add('drag');pos=drag.p-(e.clientX-drag.x);if(pos<1){pos+=per;drag.p+=per}else if(pos>=per){pos-=per;drag.p-=per}strip.scrollLeft=pos});
addEventListener('pointerup',()=>{drag=null;strip.classList.remove('drag')});
strip.addEventListener('click',e=>{if(moved>=5){e.preventDefault();e.stopPropagation();moved=0}},true);
strip.addEventListener('dragstart',e=>e.preventDefault());
for(const a of cards){
  a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!drag)pick(a)});a.addEventListener('focus',()=>pick(a));
  if(calm)continue;
  a.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||moved>=5&&drag)return;const x=clamp((e.clientX-strip.getBoundingClientRect().x+strip.scrollLeft-a.offsetLeft)/a.offsetWidth*2-1,-1),y=clamp((e.clientY-strip.getBoundingClientRect().y-a.offsetTop)/a.offsetHeight*2-1,-1);a.style.transform=`perspective(900px) rotateX(${(-y*7).toFixed(2)}deg) rotateY(${(x*9).toFixed(2)}deg) scale(1.03)`});
  a.addEventListener('pointerleave',()=>{a.style.transform=''});
}
new ResizeObserver(size).observe(row);size();
new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen&&!raf&&!calm){last=performance.now();raf=requestAnimationFrame(move)}}).observe(strip);
}
}
