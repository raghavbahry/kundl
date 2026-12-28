"""ENGINE B. JPL DE421, ayanamsa rebuilt from its 1956 definition, whole milliarcseconds, rules instead of tables, secant search.
Shares nothing with engine_a.py. Run by verify.py in its own process. The app's data files come from this engine."""
import sys, csv
from math import sin,cos,atan2,pi,dist
from datetime import datetime,timedelta
import de421
from jplephem import Ephemeris
EPH=Ephemeris(de421); AS=pi/648000; FULL=1296000000; EPOCH=datetime(2000,1,1,17,30)      # J2000 noon UT as an IST wall clock
OBS=[64.69,64.85,65.15,65.46,65.78,66.07,66.32,66.60,66.91,67.28,67.64,68.10,68.59,68.97,69.22,69.36,69.36,69.29]   # IERS, 1 Jan 2005 on
def days(t): return (t-EPOCH).total_seconds()/86400
def delta_t(d):
    y=2000+d/365.25; t=y-2000
    if 1949.9<=y<1961: u=y-1950; return 29.07+.407*u-u*u/233+u**3/2547
    if 1961<=y<1986: u=y-1975; return 45.45+1.067*u-u*u/260-u**3/718
    if 1986<=y<2005: return 63.86+.3345*t-.060374*t**2+.0017275*t**3+.000651814*t**4+.00002373599*t**5
    if 2005<=y<2021.9: i=int(y-2005); return OBS[i]+(OBS[i+1]-OBS[i])*(y-2005-i)
    raise SystemExit("STOP: date outside 1950 to 2021")
def ecl(tt,v):                                                       # J2000 equator to mean ecliptic of date, IAU 1976
    T=tt/36525; x,y,z=v
    a=(2306.2181*T+.30188*T*T+.017998*T**3)*AS; c=(2306.2181*T+1.09468*T*T+.018203*T**3)*AS; h=(2004.3109*T-.42665*T*T-.041833*T**3)*AS
    x,y=x*cos(a)-y*sin(a),x*sin(a)+y*cos(a); x,z=x*cos(h)-z*sin(h),x*sin(h)+z*cos(h); x,y=x*cos(c)-y*sin(c),x*sin(c)+y*cos(c)
    e=(84381.448-46.8150*T-.00059*T*T+.001813*T**3)*AS; return atan2(y*cos(e)+z*sin(e),x)/AS*1000
prec=lambda T:5029.0966*T+1.11113*T*T-.000006*T**3
ayan=lambda tt:(23.245524743*3600+prec(tt/36525)-prec((2435553.5-2451545)/36525))*1000
def moon(t):
    d=days(t); tt=d+delta_t(d)/86400; J=2451545+tt; p=EPH.position('moon',J)[:,0]; p=EPH.position('moon',J-dist(p,(0,0,0))/299792.458/86400)[:,0]
    return int(round(ecl(tt,p)-ayan(tt)))%FULL
def mars(t):
    d=days(t); tt=d+delta_t(d)/86400; J=2451545+tt; e=EPH.position('earthmoon',J)[:,0]-EPH.position('moon',J)[:,0]/(1+81.30056907419062); lt=0
    for _ in range(3): v=EPH.position('mars',J-lt)[:,0]-e; lt=dist(v,(0,0,0))/299792.458/86400
    return int(round(ecl(tt,v)-ayan(tt)))%FULL
STAR,SIGN,HALF=48000000,108000000,54000000
SEGCUT=sorted({k*STAR for k in range(27)}|{k*SIGN for k in range(12)}|{17*HALF,19*HALF})
OWN=dict(Su=[5],Mo=[4],Ma=[1,8],Me=[3,6],Ju=[9,12],Ve=[2,7],Sa=[10,11]); RULER={s:p for p,l in OWN.items() for s in l}
MOOLA=dict(Su=5,Mo=2,Ma=1,Me=6,Ju=9,Ve=7,Sa=11); EXALT=dict(Su=1,Mo=2,Ma=10,Me=6,Ju=4,Ve=12,Sa=7)
def regard(p,q):                                                     # Parashara's friendship rule
    if p==q: return 1
    good={(MOOLA[p]+k-2)%12+1 for k in(2,4,5,8,9,12)}|{EXALT[p]}; hit=[s in good for s in OWN[q]]
    return 1 if all(hit) else 0 if any(hit) else -1
BEASTS=dict(horse=(1,24),elephant=(2,27),sheep=(3,8),snake=(4,5),dog=(6,19),cat=(7,9),mouse=(10,11),cow=(12,26),buffalo=(13,15),tiger=(14,16),deer=(17,18),monkey=(20,22),mongoose=(21,),lion=(23,25))
beast=lambda n:next(a for a,l in BEASTS.items() if n in l)
P=lambda s:{frozenset(x.split('-')) for x in s.split()}              # VedAstro's list, read as pairs
SWORN=P("horse-buffalo elephant-lion sheep-monkey snake-mongoose dog-deer cat-mouse cow-tiger")
FRIENDS=P("horse-snake horse-deer horse-monkey elephant-sheep elephant-snake elephant-buffalo elephant-monkey sheep-cow sheep-buffalo sheep-mongoose cat-deer cat-monkey cow-buffalo cow-deer monkey-mongoose")
RIVALS=P("horse-cow horse-tiger horse-lion elephant-tiger sheep-dog sheep-mouse sheep-tiger sheep-lion snake-cat snake-mouse snake-cow snake-buffalo dog-mouse dog-tiger dog-mongoose dog-lion cat-tiger cat-lion mouse-mongoose cow-lion buffalo-tiger buffalo-lion tiger-deer tiger-monkey tiger-lion deer-lion")
DEVA={1,5,7,8,13,15,17,22,27}; HUMAN={2,4,6,11,12,20,21,25,26}
kind=lambda n:0 if n in DEVA else 1 if n in HUMAN else 2
def nadi(n): x=(n-1)%6; return min(x,5-x)
def group(m):
    s,h=m//SIGN+1,m%SIGN//HALF
    if s in(9,10): return (('man','beast'),('beast','water'))[s-9][h]
    return {1:'beast',2:'beast',4:'water',12:'water',5:'lion',8:'insect'}.get(s,'man')
def rules(mg,mb):                                                    # half points throughout
    g,b,sg,sb=mg//STAR+1,mb//STAR+1,mg//SIGN+1,mb//SIGN+1; rank=lambda s:{0:4,1:3,2:2,3:1}[s%4]
    vg,vb=group(mg),group(mb); w={vg,vb}
    v=4 if vg==vb else 1 if w=={'man','water'} else 0 if 'lion' in w and 'water' not in w or (vb,vg)==('insect','man') else 2
    y=frozenset((beast(g),beast(b))); yo=4 if len(y)==1 else 0 if y in SWORN else 3 if y in FRIENDS else 1 if y in RIVALS else 2
    r=sorted((regard(RULER[sg],RULER[sb]),regard(RULER[sb],RULER[sg]))); m=2 if r==[-1,1] else {2:10,1:8,0:6,-1:1,-2:0}[sum(r)]
    kg,kb=kind(g),kind(b); ga=6 if kg==kb or (kb,kg)==(0,1) else {(1,0):5,(2,0):1}.get((kb,kg),0)
    gap=abs(sb-sg); gap=min(gap,12-gap); bh=0 if gap in(1,4,5) else 7; na=8*(nadi(g)!=nadi(b))
    k=[2*(rank(sg)>=rank(sb)),v,6 if (b-g)%9 in(0,1,8) else 3,2*yo,m,2*ga,2*bh,2*na]
    return k,sum(k),sum(k)+14*(bh==0 and m==10)+16*(na==0 and (b==g)!=(sb==sg))
mids=lambda:[(a+b)//2 for a,b in zip(SEGCUT,SEGCUT[1:]+[FULL])]
def walk(f,cuts,t0,t1,step):
    """Follow the unwrapped angle, then close in on each cut by secant. Handles backward motion (Mars)."""
    out=[]; t=t0; a=f(t)
    while t<t1:
        u=t+step; b=f(u); inc=(b-a+FULL//2)%FULL-FULL//2
        for i,c in enumerate(cuts):
            off=(c-a+FULL//2)%FULL-FULL//2
            if inc and 0<off/inc<=1:
                S=step.total_seconds(); x0,x1,f0,f1=0.,S,-off,inc-off
                for _ in range(40):
                    x=x0-f0*(x1-x0)/(f1-f0); y=(f(t+timedelta(seconds=x))-c+FULL//2)%FULL-FULL//2
                    if abs(y)<=1: break
                    if (y<0)==(f0<0): x0,f0=x,y
                    else: x1,f1=x,y
                out.append((t+timedelta(seconds=x),i,1 if inc>0 else -1))
        t,a=u,b
    return sorted(out)
if __name__=="__main__":
    mode,inp,outp=sys.argv[1:4]; w=csv.writer(open(outp,"w",newline="")); h=lambda x:"%g"%(x/2)
    if mode=="pairs":
        w.writerow("groom bride varna vashya tara yoni maitri gana bhakoot nadi strict adjusted".split())
        for i,g in enumerate(mids()):
            for j,b in enumerate(mids()): k,t,a=rules(g,b); w.writerow([i,j,*map(h,k),h(t),h(a)])
    if mode=="births":
        w.writerow("id moon".split())
        for r in csv.reader(open(inp)): w.writerow([r[0],f"{moon(datetime(*map(int,r[1:7])))/3600000:.7f}"])
    if mode in("moon","mars"):
        a,b=[datetime(*map(int,l)) for l in csv.reader(open(inp))]
        w.writerow(["jd","cut","dir"])
        for t,i,s in (walk(moon,SEGCUT,a,b,timedelta(hours=1)) if mode=="moon" else walk(mars,[k*SIGN for k in range(12)],a,b,timedelta(days=1))): w.writerow([f"{2451545+days(t):.8f}",i,s])
