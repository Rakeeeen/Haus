"""The curve helpers behind scripts/illustrations: Catmull-Rom lines, smooth noise and compact SVG paths. 1000x1000 canvas."""
import math,random,json,sys
def cr(pts,closed=False,step=6):
    P=list(pts); n=len(P); out=[]
    idx=range(n) if closed else range(n-1)
    for i in idx:
        p0=P[(i-1)%n] if (closed or i>0) else P[i]
        p1=P[i]; p2=P[(i+1)%n]
        p3=P[(i+2)%n] if (closed or i+2<n) else p2
        d=math.dist(p1,p2); m=max(2,int(d/step))
        for j in range(m):
            t=j/m;t2=t*t;t3=t2*t
            f=lambda a,b,c,e:.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-e)*t2+(-a+3*b-3*c+e)*t3)
            out.append((f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])))
    if not closed: out.append(P[-1])
    return out
class N:
    """smooth 1d noise"""
    def __init__(s,r,scale):
        s.v=[r.uniform(-1,1) for _ in range(4096)]; s.sc=scale
    def __call__(s,x):
        x=x/s.sc; i=int(math.floor(x)); f=x-i; f=f*f*(3-2*f)
        return s.v[i%4096]*(1-f)+s.v[(i+1)%4096]*f
# How far, in canvas units, a simplified outline may stray. 0.45 is invisible at full size;
# icons a few dozen pixels across can take much more.
EPS = 0.45
def rdp(pts,eps):
    if len(pts)<3: return pts
    a,b=pts[0],pts[-1]; dx,dy=b[0]-a[0],b[1]-a[1]; m=math.hypot(dx,dy) or 1
    best,bi=0,0
    for i in range(1,len(pts)-1):
        d=abs((pts[i][0]-a[0])*dy-(pts[i][1]-a[1])*dx)/m
        if d>best: best,bi=d,i
    if best<=eps: return [a,b]
    return rdp(pts[:bi+1],eps)[:-1]+rdp(pts[bi:],eps)
def path_from(poly):
    # smooth closed polygon -> cubic path; simplified, so curves stay clean and the file stays small
    h=len(poly)//2
    pts=rdp(poly[:h+1],EPS)[:-1]+rdp(poly[h:]+[poly[0]],EPS)[:-1]
    n=len(pts); d=f'M{pts[0][0]:.0f} {pts[0][1]:.0f}'
    for i in range(n):
        p0,p1,p2,p3=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]
        c1=(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6)
        c2=(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)
        d+=f'C{c1[0]:.0f} {c1[1]:.0f} {c2[0]:.0f} {c2[1]:.0f} {p2[0]:.0f} {p2[1]:.0f}'
    return d+'Z'
