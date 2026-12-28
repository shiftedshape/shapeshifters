// Switch between the seven effects, and the colours and smear of one of them.
const $=i=>document.getElementById(i);
const press=(box,b)=>{for(const x of box.children)x.setAttribute('aria-pressed',x===b)};
const choose=(id,fn)=>{$(id).onclick=e=>{const b=e.target.closest('button');if(b){press($(id),b);fn(b)}}};
const trips=[
['Acid Smudge','acid-smudge','kayak','The signature look. A sideways smear in bands, dipped in acid colours, with grain on top.','Colours, contrast, smear, direction, banding, grain, scan lines'],
['Acid Map','acid-map','cove','Keeps the photo sharp and swaps every tone for an acid palette. Add poster steps for a screen-print feel.','Colours, contrast, poster steps, grain'],
['Echo Ghost','echo-ghost','bike','Fading copies trail off to one side, like the subject left before the shutter closed.','Copies, distance, fade, direction, smear, colours, contrast, grain'],
['Gloom','gloom','horse','Deep shadows, muted colour, a light smear and a vignette. Sunny photos, sorted.','Colours, darkness, contrast, smear, direction, banding, grain, vignette'],
['Neon Sun','neon-sun','signs','Two neon lights, a glowing outline, prism streaks and glitch bars. Subtle left the building.','Colours, two lights, angle, outline, prism streaks, glitch bars, grain'],
['Noise Smudge','noise-smudge','street','Late-night TV with no signal: heavy grain, scan lines and rolling noise.','Colours, contrast, smear, direction, banding, grain, scan lines, noise bands, vignette'],
['Pixel Stretch','pixel-stretch','flats','Takes one strip of the photo and pulls it to the edge. You choose where it starts.','Start position, direction, fade out, ragged edge, colours, contrast, grain']];
let trip=4,snap='boat',orig=false;
$('trips').innerHTML=trips.map((t,i)=>`<button type="button" data-i="${i}">${t[0].replace(/[A-Z]/g,'<span class="cap">$&</span>')}</button>`).join('');
const showTrip=()=>{const t=trips[trip];press($('trips'),$('trips').children[trip]);
  $('tripimg').src=`/design/fx/l-${snap}${orig?'':'-'+t[1]}.jpg`;$('tripimg').alt=orig?'The original photo':'The photo with '+t[0];
  $('orig').textContent=orig?'Show the effect':'Show the original';$('orig').setAttribute('aria-pressed',orig);
  $('tripwhat').textContent=t[3];$('tripknobs').innerHTML='<b>You control</b> '+t[4]+'. Plus strength and blend mode.'};
choose('trips',b=>{trip=+b.dataset.i;orig=false;showTrip()});
choose('tripphoto',b=>{snap=b.dataset.p;showTrip()});
$('orig').onclick=()=>{orig=!orig;showTrip()};showTrip();
const moods=[['Disco','#1a0533,#6a0dad,#ff2fa8,#ff8a3c,#ffe45c'],['Acid Pop','#2a0a6b,#7b2bd6,#d65bd0,#ffd23f,#fff27a'],['Y2K Cyber','#050a30,#1b3cff,#00d0ff,#bfe9ff,#fff'],['Neon','#0a0014,#ff0080,#7a2cff,#00f0ff,#e8ffff'],['Alienated','#06130f,#0b5e4a,#5fdc5a,#e6ff7a,#fbffe8'],['Red Ink','#4a0000,#c8102e,#ff5a6a,#ffd0d4,#fff4f2'],['Gloom Blue','#05070f,#1c2a4a,#4f6b9a,#a9bcd8,#eef2f8'],['Sage','#0d0a07,#3c3326,#7f8f6f,#c9d6b8,#f4f6ec'],['Rust','#120603,#5a1e0a,#c4541c,#f2a65a,#fbe9cf'],['Mono','#000,#3a3a3a,#8a8a8a,#d0d0d0,#fff']];
let mood=0;const amounts=[0,70,140,200];
$('swatches').innerHTML=moods.map((m,i)=>`<button type="button" data-i="${i}" aria-pressed="${!i}"><i style="background:linear-gradient(0deg,${m[1]})"></i><span>${m[0]}</span></button>`).join('');
const showMood=()=>{const a=amounts[$('smear').value];$('moodimg').src=`/design/fx/c-${mood}-${a}.jpg`;$('smearv').textContent=a+'%';$('smear').setAttribute('aria-valuetext',a+'%')};
choose('swatches',b=>{mood=+b.dataset.i;showMood()});$('smear').oninput=showMood;
