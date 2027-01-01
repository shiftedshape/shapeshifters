"""Draws the card outlines: one pencil stroke around the card whose ends never meet."""
import math,random,sys
out=sys.argv[1]
def stroke(w,h,rad,at,gap,drift,seed,amp=1.9,pad=7):
    rnd=random.Random(seed); W,H=w-2*pad,h-2*pad
    # corners differ a little: top right, bottom right, bottom left, top left
    tr,br,bl,tl=rad
    seg=[('l',(tl,0),(W-tr,0)),('a',(W-tr,tr),tr,-90),('l',(W,tr),(W,H-br)),('a',(W-br,H-br),br,0),('l',(W-br,H),(bl,H)),('a',(bl,H-bl),bl,90),('l',(0,H-bl),(0,tl)),('a',(tl,tl),tl,180)]
    L=[math.dist(s[1],s[2]) if s[0]=='l' else s[2]*math.pi/2 for s in seg]; P=sum(L)
    def pt(d):
        d%=P
        for s,l in zip(seg,L):
            if d<=l:
                t=d/l
                if s[0]=='l':
                    (x1,y1),(x2,y2)=s[1:];k=math.hypot(x2-x1,y2-y1);return x1+(x2-x1)*t,y1+(y2-y1)*t,(y2-y1)/k,-(x2-x1)/k
                a=math.radians(s[3]+90*t);c,r=s[1],s[2];return c[0]+r*math.cos(a),c[1]+r*math.sin(a),math.cos(a),math.sin(a)
            d-=l
        return pt(0)
    waves=[(rnd.uniform(.6,1),rnd.choice([2,3]),rnd.uniform(0,6.3)),(rnd.uniform(.4,.7),rnd.choice([5,6,7]),rnd.uniform(0,6.3)),(rnd.uniform(.12,.25),rnd.choice([13,17]),rnd.uniform(0,6.3))]
    n=round(P/24); start=at*P; run=P-gap; pts=[]
    for i in range(n+1):
        t=i/n; x,y,nx,ny=pt(start+run*t)
        o=amp*sum(a*math.sin(2*math.pi*k*t+f) for a,k,f in waves)/1.6
        o+=drift*max(0,(t-.88)/.12)**2
        pts.append((x+pad+nx*o,y+pad+ny*o))
    q=[pts[0]]+pts+[pts[-1]]; d=f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(1,len(q)-2):
        a,b,c,e=q[i-1:i+3]
        d+="C"+" ".join(f"{v:.1f}" for v in (b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,*c))
    return d
def save(name,w,h,width,*a,**k):
    open(f"{out}/{name}.svg","w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="none"><path fill="none" stroke="#0c0c0d" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" d="{stroke(w,h,*a,**k)}"/></svg>\n')
# at: where the stroke starts, 0 = top left, running clockwise (about .25 a corner)
save("card-1",312,348,1.8,(30,22,34,25),.60,22,-2.5,3)
save("card-2",312,348,1.6,(22,34,24,32),.33,16,2.5,11)
save("card-3",312,348,2.0,(36,26,20,28),.45,26,-2,23)
save("card-4",312,348,1.7,(24,30,36,20),.19,18,-2.5,37)
save("card-5",312,348,1.9,(28,20,28,38),.70,20,2.5,52)
save("card-big",632,704,2.1,(34,28,40,30),.56,30,-3,8,amp=2.4)
