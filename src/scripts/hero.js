// Hero: a heading whose letters shift shape, a photo strip that moves in a wave, and loose photos that float.
{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,strip=document.getElementById('strip');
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

// 2. the photo strip: drifts slowly, can be dragged or swiped, the photo under the pointer tilts (its frame is CSS)
{
const row=strip.firstElementChild,own=[...row.children];
for(const a of own){const c=a.cloneNode(true);c.tabIndex=-1;c.setAttribute('aria-hidden','true');row.append(c)}
const cards=[...row.children];let pos=0,per=0,over=false,drag=null,moved=0,wait=0,seen=true,raf=0,last=0;
const size=()=>{const old=per;per=cards[own.length].offsetLeft-cards[0].offsetLeft;if(!old)pos=per-parseFloat(getComputedStyle(strip).getPropertyValue('--start')||0);else pos=pos/old*per;strip.scrollLeft=pos;wave()};
// every photo rides the same wave; its place on the screen decides how high it is and how it leans
const wave=()=>{const w=strip.clientWidth,amp=Math.min(84,w*.042),len=Math.max(620,w*.62);if(!w)return;for(const a of cards){const x=a.offsetLeft+a.offsetWidth/2-strip.scrollLeft;if(x<-300||x>w+300)continue;const q=x/len*Math.PI*2;a.style.translate=`0 ${(Math.sin(q)*amp).toFixed(1)}px`;a.style.rotate=`${(Math.cos(q)*5).toFixed(2)}deg`}};
const wrap=()=>{if(!per)return;if(pos>=per*1.0){pos-=per}else if(pos<1){pos+=per-1}};
const move=t=>{const d=Math.min(50,t-last);last=t;if(!over&&!drag&&t>wait&&!document.hidden){pos+=d*.03;wrap();strip.scrollLeft=pos}raf=seen&&!calm?requestAnimationFrame(move):0};
strip.addEventListener('scroll',()=>{wave();if(Math.abs(strip.scrollLeft-pos)>2){pos=strip.scrollLeft;wait=performance.now()+1800;if(pos>=per+2||pos<1){wrap();strip.scrollLeft=pos}}},{passive:true});
strip.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')over=true});
strip.addEventListener('pointerleave',()=>{over=false});
strip.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0){drag={x:e.clientX,p:pos};moved=0}});
addEventListener('pointermove',e=>{if(!drag)return;moved=Math.max(moved,Math.abs(e.clientX-drag.x));if(moved<5)return;strip.classList.add('drag');pos=drag.p-(e.clientX-drag.x);if(pos<1){pos+=per;drag.p+=per}else if(pos>=per){pos-=per;drag.p-=per}strip.scrollLeft=pos});
addEventListener('pointerup',()=>{drag=null;strip.classList.remove('drag')});
strip.addEventListener('click',e=>{if(moved>=5){e.preventDefault();e.stopPropagation();moved=0}},true);
strip.addEventListener('dragstart',e=>e.preventDefault());
for(const a of cards){
  if(calm)continue;
  a.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||moved>=5&&drag)return;const x=clamp((e.clientX-strip.getBoundingClientRect().x+strip.scrollLeft-a.offsetLeft)/a.offsetWidth*2-1,-1),y=clamp((e.clientY-strip.getBoundingClientRect().y-a.offsetTop)/a.offsetHeight*2-1,-1);a.style.transform=`perspective(900px) rotateX(${(-y*7).toFixed(2)}deg) rotateY(${(x*9).toFixed(2)}deg) scale(1.03)`});
  a.addEventListener('pointerleave',()=>{a.style.transform=''});
}
new ResizeObserver(size).observe(row);size();
new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen&&!raf&&!calm){last=performance.now();raf=requestAnimationFrame(move)}}).observe(strip);
}

// 3. the loose photos float: they move against the pointer, each at its own depth, and the one you point at tilts
const float=document.getElementById('float');
if(!calm){
  let tx=0,ty=0,x=0,y=0,raf=0;
  const step=()=>{x+=(tx-x)*.07;y+=(ty-y)*.07;float.style.setProperty('--mx',x.toFixed(4));float.style.setProperty('--my',y.toFixed(4));raf=Math.abs(tx-x)+Math.abs(ty-y)>.001?requestAnimationFrame(step):0};
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||scrollY>innerHeight*1.4)return;tx=-(e.clientX/innerWidth*2-1);ty=-(e.clientY/innerHeight*2-1);raf||=requestAnimationFrame(step)},{passive:true});
  for(const a of float.children){
    a.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const b=a.getBoundingClientRect(),x=clamp((e.clientX-b.x)/b.width*2-1,-1),y=clamp((e.clientY-b.y)/b.height*2-1,-1);a.style.transform=`perspective(900px) rotateX(${(-y*7).toFixed(2)}deg) rotateY(${(x*9).toFixed(2)}deg) scale(1.04)`});
    a.addEventListener('pointerleave',()=>{a.style.transform=''});
  }
}
}
