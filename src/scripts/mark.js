// question mark with depth
const $=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg';
{const g=$('qmark'),t=(x,y,a)=>{const e=document.createElementNS(NS,'text');e.textContent='?';e.setAttribute('x',30+x);e.setAttribute('y',262-y);for(const k in a)e.setAttribute(k,a[k]);g.append(e)};
for(let i=46;i>=0;i-=2)t(i,i*.6,{fill:'#0c0c0d',stroke:'#0c0c0d','stroke-width':13});
for(let i=46;i>0;i-=2)t(i,i*.6,{fill:'#bdf94f'});
t(0,0,{fill:'#0c0c0d',stroke:'#0c0c0d','stroke-width':12});t(0,0,{fill:'#fff'})}
