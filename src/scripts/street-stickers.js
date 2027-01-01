// Puts words or an image on a photo of a real sticker.
import './stickers.js';
const $=i=>document.getElementById(i);
const press=(box,b)=>{for(const x of box.children)x.setAttribute('aria-pressed',x===b)};
const choose=(id,fn)=>{$(id).onclick=e=>{const b=e.target.closest('button');if(b){press($(id),b);fn(b)}}};
const inks=[['Lime','#bdf94f','#0c0c0d','#5b2eff'],['Purple','#5b2eff','#f6f4ee','#bdf94f'],['Paper','#ece3d4','#0c0c0d','#5b2eff'],['Black','#141416','#bdf94f','#f6f4ee']];
$('stinks').innerHTML=inks.map((k,i)=>`<button type="button" data-i="${i}" aria-label="${k[0]}" aria-pressed="${!i}" style="background:${k[1]};color:${k[2]}"><i style="background:${k[3]}"></i></button>`).join('');
let ink=0,place='paint',own=null;const photos={},logo=new Path2D(),STICKERS=window.STICKERS;
{const s=$('s'),t=s.transform.baseVal.consolidate().matrix;logo.addPath(new Path2D(s.getAttribute('d')),t)}
const art=h=>{ // the flat design, 1000 px wide
  const c=document.createElement('canvas');c.width=1000;c.height=h;const x=c.getContext('2d'),[,bg,fg,ac]=inks[ink];
  x.fillStyle=bg;x.fillRect(0,0,1000,h);
  if(own){const k=Math.max(1000/own.naturalWidth,h/own.naturalHeight),w=own.naturalWidth*k,v=own.naturalHeight*k;x.drawImage(own,(1000-w)/2,(h-v)/2,w,v);return c}
  const words=$('stwords').value.trim().toUpperCase().split(/\s+/).filter(Boolean),m=80,room=h-2*m;
  // short words share a line, so long sentences still fit
  let lines=[],best=null;const font=s=>x.font=`700 ${s}px "Chakra Petch",sans-serif`;x.letterSpacing='0px';
  for(let n=1;n<=Math.min(5,words.length);n++){font(100);const long=Math.max(...words.map(w=>x.measureText(w).width));
    for(let max=long;max<=long*4;max*=1.15){const l=[];for(const w of words){const t=l.length?l[l.length-1]+' '+w:w;if(l.length&&x.measureText(t).width<=max)l[l.length-1]=t;else l.push(w)}
      const s=Math.min(100*(1000-2*m)/Math.max(...l.map(t=>x.measureText(t).width)),(room-(l.length<3?room*.36:room*.2))/l.length/.84);if(!best||s>best.s*1.02)best={s,l}}}
  const size=best?best.s:0;lines=best?best.l:[];const block=lines.length*size*.84;
  font(size);x.fillStyle=fg;x.textBaseline='alphabetic';lines.forEach((t,i)=>x.fillText(t,m-size*.05,h-m-(lines.length-1-i)*size*.84-size*.02));
  const ls=lines.length?Math.min(330,room-block-size*.1):Math.min(760,room);
  if(ls>70){x.save();if(lines.length)x.translate(m,m);else x.translate((1000-ls)/2,(h-ls)/2);x.scale(ls/740,ls/740);x.fillStyle=ac;x.fill(logo);x.restore()}
  return c};
const poly=(x,p)=>{x.beginPath();for(let i=0;i<p.length;i+=2)x[i?'lineTo':'moveTo'](p[i],p[i+1]);x.closePath()};
const stick=async()=>{const p=place,s=STICKERS[p];let ph=photos[p];
  if(!ph){ph=new Image;ph.src=`/design/st/blank-${p}.jpg`;await ph.decode();photos[p]=ph}
  await document.fonts.load('700 100px "Chakra Petch"');if(p!==place)return;
  const a=art(s.dh),l=document.createElement('canvas');l.width=1600;l.height=s.h;const x=l.getContext('2d');x.imageSmoothingQuality='high';
  poly(x,s.path);if(!own){x.strokeStyle=inks[ink][1];x.lineWidth=3;x.stroke()}x.clip();
  for(const [A,c] of [[s.back],...s.p]){x.save();if(c){poly(x,c);x.clip()}x.transform(...A);x.drawImage(a,0,0);x.restore()}
  const o=$('stcanvas');o.width=1600;o.height=s.h;const y=o.getContext('2d');y.drawImage(ph,0,0,1600,s.h);
  // light and creases of the photo stay visible because the design multiplies over the blank sticker
  y.globalCompositeOperation='multiply';y.drawImage(l,0,0);
  y.globalCompositeOperation='screen';y.fillStyle='rgba(255,255,255,.05)';poly(y,s.path);y.fill()};
choose('stinks',b=>{ink=+b.dataset.i;own=null;$('stnote').textContent='Your image stays on this device.';stick()});
choose('stplace',b=>{place=b.dataset.p;stick()});
$('stwords').oninput=()=>{own=null;stick()};
$('stup').onclick=()=>$('stfile').click();
const useFile=f=>{if(!f||!f.type.startsWith('image/')){if(f)$('stnote').textContent='That is not an image. Try a JPG or PNG.';return}
  const rd=new FileReader;rd.onload=()=>{const i=new Image;i.onload=()=>{own=i;press($("stinks"),null);$('stnote').textContent='Stuck. Type or pick a colour to go back to words.';stick()};i.onerror=()=>$('stnote').textContent='This image won’t open here. Try a JPG or PNG.';i.src=rd.result};rd.readAsDataURL(f)};
$('stfile').onchange=e=>{useFile(e.target.files[0]);e.target.value=''};
$('own').ondragover=e=>e.preventDefault();$('own').ondrop=e=>{e.preventDefault();useFile(e.dataTransfer.files[0])};
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){o.disconnect();stick()}},{rootMargin:'600px'}).observe($('own'));
