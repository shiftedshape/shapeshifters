// Try a texture on a photo.
const $=i=>document.getElementById(i);
const press=(box,b)=>{for(const x of box.children)x.setAttribute('aria-pressed',x===b)};
const choose=(id,fn)=>{$(id).onclick=e=>{const b=e.target.closest('button');if(b){press($(id),b);fn(b)}}};
choose('pick',b=>$('over').src=`/design/gh/${b.dataset.n}.jpg`);
choose('photo',b=>$('stage').firstElementChild.src=`/design/${b.dataset.src}.jpg`);
choose('modes',b=>$('over').style.mixBlendMode=b.textContent.toLowerCase().replace(' ','-'));
press($('modes'),$('modes').children[0]);
$('op').oninput=()=>{$('over').style.opacity=$('op').value/100;$('opv').textContent=$('op').value+'%'};
