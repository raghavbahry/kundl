"""ENGINE A. Swiss Ephemeris, library ayanamsa, decimal degrees, lookup tables, bisection.
Shares nothing with engine_b.py. Run by verify.py in its own process."""
import sys, csv
import swisseph as swe
swe.set_sid_mode(swe.SIDM_LAHIRI)
FL = swe.FLG_MOSEPH | swe.FLG_SIDEREAL
STARS = 27; NAK = 360/27
YONI = "Horse Elephant Sheep Serpent Serpent Dog Cat Sheep Cat Rat Rat Cow Buffalo Tiger Buffalo Tiger Deer Deer Dog Monkey Mongoose Monkey Lion Horse Lion Cow Elephant".split()
GANA = "D M R M D M D D R R M M D R D R D R R M M D R R M M D".split()
NADI = "Adi Madhya Antya Antya Madhya Adi Adi Madhya Antya Antya Madhya Adi Adi Madhya Antya Antya Madhya Adi Adi Madhya Antya Antya Madhya Adi Adi Madhya Antya".split()
LORDS = "Mars Venus Mercury Moon Sun Mercury Venus Mars Jupiter Saturn Saturn Jupiter".split()
VARNA = "Kshatriya Vaishya Shudra Brahmin".split()*3
# every table: bride down, groom across
VARNA_M = {"Brahmin":dict(Brahmin=1,Kshatriya=0,Vaishya=0,Shudra=0),"Kshatriya":dict(Brahmin=1,Kshatriya=1,Vaishya=0,Shudra=0),"Vaishya":dict(Brahmin=1,Kshatriya=1,Vaishya=1,Shudra=0),"Shudra":dict(Brahmin=1,Kshatriya=1,Vaishya=1,Shudra=1)}
VORD = "CNJVK"; VASHYA_M = [[2,1,1,0,1],[1,2,.5,0,1],[1,.5,2,1,1],[0,0,1,2,0],[1,0,1,0,2]]
ANIMALS = "Horse Elephant Sheep Serpent Dog Cat Rat Cow Buffalo Tiger Deer Monkey Mongoose Lion".split()
YONI_M = [[int(c) for c in r] for r in "42232221013321 24332222312320 23421213312031 33242111122202 22124212210211 22212402213321 22111042222212 12312224303221 03312223412221 11121120141121 32220323214221 33022322212432 22301212222342 10121121111224".split()]
PO = "Sun Moon Mars Mercury Jupiter Venus Saturn".split()
MAITRI_M = [[5,5,5,4,5,0,0],[5,5,4,1,4,.5,.5],[5,4,5,.5,5,3,.5],[4,1,.5,5,.5,5,4],[5,4,5,.5,5,.5,3],[0,.5,3,5,.5,5,5],[0,.5,.5,4,3,5,5]]
GANA_M = {"D":{"D":6,"M":6,"R":0},"M":{"D":5,"M":6,"R":0},"R":{"D":1,"M":0,"R":6}}
BHAK_M = [7,0,7,7,0,0,7,0,0,7,7,0]
CUTS = sorted({round(i*NAK,10) for i in range(27)}|{float(30*i) for i in range(12)}|{255.0,285.0})
CUTS = [c for i,c in enumerate(CUTS) if i==0 or c-CUTS[i-1]>1e-6]
def jd_ist(y,mo,d,h=0,mi=0,s=0):
    a=(14-mo)//12; yy=y+4800-a; m=mo+12*a-3
    return d+(153*m+2)//5+365*yy+yy//4-yy//100+yy//400-32045-0.5+(h+mi/60+s/3600)/24-5.5/24
def body(jd,p=swe.MOON):
    x,flag=swe.calc_ut(jd,p,FL)
    if not flag&swe.FLG_MOSEPH: raise SystemExit("STOP: ephemeris changed silently")
    return x[0]
def vashya(L):
    s=int(L//30); d=L-30*s
    if s in(0,1): return "C"
    if s in(2,5,6,10): return "N"
    if s in(3,11): return "J"
    if s==4: return "V"
    if s==7: return "K"
    return ("N" if d<15 else "C") if s==8 else ("C" if d<15 else "J")
def score(Lg,Lb):
    gn,bn=int(Lg*27/360),int(Lb*27/360); gs,bs=int(Lg//30),int(Lb//30)
    c1=(gn-bn)%27+1; c2=(bn-gn)%27+1
    m=MAITRI_M[PO.index(LORDS[bs])][PO.index(LORDS[gs])]
    k=[VARNA_M[VARNA[bs]][VARNA[gs]], VASHYA_M[VORD.index(vashya(Lb))][VORD.index(vashya(Lg))],
       (0 if c1%9 in(3,5,7) else 1.5)+(0 if c2%9 in(3,5,7) else 1.5),
       YONI_M[ANIMALS.index(YONI[bn])][ANIMALS.index(YONI[gn])], m, GANA_M[GANA[bn]][GANA[gn]], BHAK_M[(bs-gs)%12], 0 if NADI[bn]==NADI[gn] else 8]
    t=sum(k); return k,t,t+(7 if k[6]==0 and m==5 else 0)+(8 if k[7]==0 and (bn==gn)!=(bs==gs) else 0)
def mids(): return [(a+b)/2 for a,b in zip(CUTS,CUTS[1:]+[360.])]
def crossings(j0,j1,cuts,p=swe.MOON,step=.25):
    out=[]
    for i,X in enumerate(cuts):
        f=lambda t:(body(t,p)-X+180)%360-180
        t=j0; a=f(t)
        while t<j1:
            b=f(t+step)
            if (a<0<=b or b<0<=a) and abs(b-a)<30:
                lo,hi,sg=t,t+step,1 if a<0 else -1
                while hi-lo>1e-7:
                    m=(lo+hi)/2
                    if f(m)*sg<0: lo=m
                    else: hi=m
                out.append((hi,i,sg))
            t+=step; a=b
    return sorted(out)
if __name__=="__main__":
    mode,inp,outp=sys.argv[1:4]; w=csv.writer(open(outp,"w",newline=""))
    if mode=="pairs":
        w.writerow("groom bride varna vashya tara yoni maitri gana bhakoot nadi strict adjusted".split())
        for i,g in enumerate(mids()):
            for j,b in enumerate(mids()): k,t,a=score(g,b); w.writerow([i,j,*("%g"%x for x in k),"%g"%t,"%g"%a])
    if mode=="births":
        w.writerow("id moon".split())
        for r in csv.reader(open(inp)): w.writerow([r[0],f"{body(jd_ist(*map(int,r[1:7]))):.7f}"])
    if mode in("moon","mars"):
        a,b=[jd_ist(*map(int,l)) for l in csv.reader(open(inp))]
        w.writerow(["jd","cut","dir"])
        for r in (crossings(a,b,CUTS) if mode=="moon" else crossings(a,b,[30.*i for i in range(12)],swe.MARS,2.)): w.writerow([f"{r[0]:.8f}",r[1],r[2]])
