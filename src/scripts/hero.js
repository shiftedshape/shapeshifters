// Hero: a heading whose letters shift shape, and loose photos that float.
{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

// 1. the heading: a few letters start in another shape, and each letter shifts when the pointer passes. Sizes are matched per letter.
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

// 2. the loose photos float: each drifts slowly along its own path, moves against the pointer at its own depth, and straightens and tilts when you point at it
const float=document.getElementById('float');
if(!calm){
  const TAU=Math.PI*2;
  const cards=[...float.children].map(a=>{
    const cs=getComputedStyle(a),r=()=>Math.random()*TAU;
    return{a,d:parseFloat(cs.getPropertyValue('--d')),t:parseFloat(cs.getPropertyValue('--t')),w:[.32,.21,.27,.17,.23].map(v=>v*(.8+Math.random()*.4)),p:[r(),r(),r(),r(),r()],x:0,y:0,r:null,over:false};
  });
  let px=0,py=0,seen=false,raf=0,last=0;
  const step=now=>{
    const k=1-Math.pow(.0016,Math.min(.05,(now-last)/1000)),s=now/1000;last=now; // same speed on 60 and 120 Hz screens
    for(const c of cards){
      const[w1,w2,w3,w4,w5]=c.w,[p1,p2,p3,p4,p5]=c.p;
      const gx=px*c.d+Math.sin(s*w1*1.6+p1)*9+Math.sin(s*w2*2.6+p2)*6,gy=py*c.d+Math.sin(s*w3*1.7+p3)*11+Math.sin(s*w4*2.9+p4)*6;
      if(c.r===null){c.x=gx;c.y=gy;c.r=c.t}
      if(!c.over){c.x+=(gx-c.x)*k*.55;c.y+=(gy-c.y)*k*.55} // it holds still under the pointer
      c.r+=((c.over?0:c.t+Math.sin(s*w5*2+p5)*2)-c.r)*k;
      c.a.style.translate=`${c.x.toFixed(2)}px ${c.y.toFixed(2)}px`;c.a.style.rotate=`${c.r.toFixed(3)}deg`;
    }
    raf=seen?requestAnimationFrame(step):0;
  };
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;px=-(e.clientX/innerWidth*2-1);py=-(e.clientY/innerHeight*2-1)},{passive:true});
  for(const c of cards){
    const a=c.a,on=()=>{c.over=true},off=()=>{c.over=false;a.style.transform=''};
    a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')on()});a.addEventListener('pointerleave',off);a.addEventListener('focus',on);a.addEventListener('blur',off);
    a.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const b=a.getBoundingClientRect(),x=clamp((e.clientX-b.x)/b.width*2-1,-1),y=clamp((e.clientY-b.y)/b.height*2-1,-1);a.style.transform=`perspective(900px) rotateX(${(-y*7).toFixed(2)}deg) rotateY(${(x*9).toFixed(2)}deg) scale(1.04)`});
  }
  const io=new IntersectionObserver(()=>{seen=cards.some(c=>{const b=c.a.getBoundingClientRect();return b.bottom>0&&b.top<innerHeight});if(seen&&!raf){last=performance.now();raf=requestAnimationFrame(step)}});
  for(const c of cards)io.observe(c.a);
}
}
