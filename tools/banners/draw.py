# Рисува пейзажните банери на местата: небе, планини, хълмове, гори, вода и по един знак (замък, град, кораб…).
import numpy as np, cv2, cairocffi as cairo, math, random, sys, os, zlib
W,H=1200,380
def rgb(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
def fbm1(n,seed,base=3,octs=6,gain=.5):
    r=np.random.default_rng(seed);o=np.zeros(n,np.float32);a=1;s=0
    for k in range(octs):
        m=base*2**k+4;p=r.random(m).astype(np.float32)
        o+=a*np.interp(np.linspace(0,base*2**k,n),np.arange(m),p) if k>1 else a*cv2.resize(p[None],(int(n*m/(base*2**k)),1),interpolation=cv2.INTER_CUBIC)[0][:n];s+=a;a*=gain
    return o/s
def fbm2(seed,sx=4,sy=2,octs=5,gain=.55):
    r=np.random.default_rng(seed);o=np.zeros((H,W),np.float32);a=1;s=0
    for k in range(octs):
        o+=a*cv2.resize(r.random((sy*2**k+2,sx*2**k+2)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC);s+=a;a*=gain
    return np.clip(o/s,0,1)
SKY={ # горе, среда, хоризонт, слънце, светлина
"day":("#4d8fc4","#8fc0dc","#dceadd","#fff6d8",1.0),"dawn":("#6d86b8","#d9a8a0","#fbdcae","#fff0c0",.98),
"dusk":("#3b3a66","#a85a63","#f2a55c","#ffe2a0",.82),"storm":("#39454f","#64747a","#a9b4ad","#d8dcd0",.72),
"night":("#0f1736","#24335f","#4d6690","#e8eefc",.5),"snow":("#86a3bd","#b9cdd9","#edf1ee","#ffffff",1.02),
"haze":("#7fa6b8","#e2cd9c","#f6e2b2","#fff7d6",1.05),"ember":("#1e1420","#5a2026","#c4562c","#ffb060",.6),
"mist":("#8aa29a","#b9c8b8","#e3e6d2","#f6f3dc",.86)}
def sky(kind,seed):
    a,b,c,s,_=SKY[kind];A,B,C,S=map(rgb,(a,b,c,s));y=np.linspace(0,1,H)[:,None,None]
    img=np.where(y<.45,A+(B-A)*(y/.45),B+(C-B)*np.clip((y-.45)/.35,0,1))*np.ones((H,W,1),np.float32)
    r=random.Random(seed);sx=r.uniform(.12,.8)*W;sy=(.2 if kind in("day","snow","night","storm") else .5)*H
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32);d=np.hypot(xx-sx,(yy-sy)*1.05)
    n=fbm2(seed+1,5,5);st=fbm2(seed+2,3,9);cl=np.clip((n*.6+st*.4-(.47 if kind!="storm" else .36))*4.2,0,1)*np.clip(1.15-yy/(H*.72),0,1)
    lit=np.clip((fbm2(seed+1,5,5)-np.roll(n,10,0))*7+.6,0,1)[...,None]
    cloud=(C*.55+S*.45)*lit+(B*.72+A*.28)*(1-lit)
    img=img*(1-cl[...,None]*.85)+cloud*cl[...,None]*.85
    if kind=="night":
        rs=np.random.default_rng(seed)
        for _ in range(170):
            x,y2=int(rs.random()*W),int(rs.random()*H*.6)
            if cl[y2,x]<.2: cv2.circle(img,(x,y2),1,tuple(float(v) for v in (S*rs.uniform(.5,1))),-1,cv2.LINE_AA)
        cv2.circle(img,(int(sx),int(sy)),24,(238,240,246),-1,cv2.LINE_AA)
        cv2.circle(img,(int((sx+260)%W),int(sy)+34),10,(140,196,226),-1,cv2.LINE_AA)
        img+=np.exp(-(d/170)**2)[...,None]*30
    else:
        g=np.exp(-(d/(330 if kind in("dusk","dawn","ember","haze") else 200))**2)[...,None]*(1-.5*cl[...,None])
        img=img*(1-g*.55)+S*g*.55
        if kind in("dusk","dawn","haze","ember"): cv2.circle(img,(int(sx),int(sy)),22,tuple(float(v) for v in S),-1,cv2.LINE_AA)
    return img,(sx,sy)
def mix(a,b,t): return a+(b-a)*t
class Scene:
    def __init__(s,kind,seed):
        s.k=kind;s.seed=seed;s.img,s.sun=sky(kind,seed);s.hor=rgb(SKY[kind][2]);s.L=SKY[kind][4];s.n=0;s.r=random.Random(seed*7+1)
        if kind in("night","ember","storm"): s.hor=mix(rgb(SKY[kind][1]),rgb(SKY[kind][2]),.45)
    def sd(s): s.n+=1;return s.seed*31+s.n*977
    def ground(s,h,col,haze,tex=.16,snow=0,slope=0,stretch=(9,7)):
        yy=np.arange(H)[:,None];m=np.clip(yy-h[None],0,1).astype(np.float32)[...,None]
        t=fbm2(s.sd(),*stretch);sh=1+(t-.5)*2*tex
        if slope: # огряна и сенчеста страна
            hs=cv2.GaussianBlur(h.astype(np.float32)[None],(0,0),3)[0];g=np.gradient(hs);side=np.sign(s.sun[0]-W/2) or 1
            warp=(fbm2(s.sd(),14,10)-.5)*46;xx=np.clip(np.arange(W)[None]+warp,0,W-1).astype(int)
            sh=sh*(1-slope*np.clip(g[xx]*side*1.3,-.75,.75))
        c=rgb(col)[None,None]*s.L*sh[...,None]
        if snow:
            dep=(yy-h[None])/(snow*(.35+1.3*fbm2(s.sd(),22,12)));w=np.clip(1.25-dep,0,1)[...,None];w=w*w*(3-2*w)
            peak=np.clip((H*.62-h)/60,0,1)[None,:,None]
            c=c*(1-w*peak)+np.array([236,240,244],np.float32)*min(1,s.L+.05)*np.clip(sh,.62,1.15)[...,None]*w*peak
        d=np.clip((yy-h[None])/H*1.1,0,1)[...,None];hz=np.clip(haze+d*haze*.45,0,.93)
        c=c*(1-hz)+s.hor*hz;s.img=s.img*(1-m)+c*m;s.h=h
    def mountains(s,y,amp,col="#5c6470",haze=.45,snow=46,base=4):
        n=s.r.randint(6,9);P=[]
        for i in range(n): P.append(((i+s.r.uniform(.1,.9))/n*W*1.1-W*.05,s.r.uniform(.45,1.0),s.r.uniform(.85,1.35)))
        x=np.arange(W,dtype=np.float32);j=(fbm1(W,s.sd(),24,5,.55)-.5);A=amp*H;top=np.full(W,H*y-A*.1,np.float32);own=np.zeros(W,int)
        hs=[]
        for i,(px,ph,sl) in enumerate(P):
            d=np.abs(x-px);hh=H*y-A*ph+d*sl*(.55+.45*np.exp(-d/90))+j*A*.34*np.clip(d/40,.15,1);hs.append(hh)
        hs=np.stack(hs);h=np.minimum(hs.min(0),top+j*20)
        yy,xx=np.mgrid[0:H,0:W].astype(np.float32);side=1 if s.sun[0]>W/2 else -1
        t=fbm2(s.sd(),16,11);w1=fbm2(s.sd(),10,14)-.5;rough=fbm2(s.sd(),30,22,4)-.5
        order=np.argsort([p[1] for p in P])[::-1];c=np.zeros((H,W,3),np.float32);a=np.zeros((H,W),bool);base_c=rgb(col)*s.L
        for i in order: # най-високите са най-назад
            px,ph,sl=P[i];hh=hs[i];m=yy>=hh;dep=yy-(H*y-A*ph)
            rid=px+w1*dep*1.1+np.sin(dep/17+i)*dep*.06-side*dep*.14
            lit=np.clip((xx-rid)*side/7+.5,0,1);sub=np.clip((rough+.12*np.sin((xx*side+dep*.8)/19+t*9))*6+.5,0,1)
            v=.58+.5*lit*(.72+.28*sub)+.12*(1-lit)*sub
            sn=np.zeros_like(v)
            if snow: sn=np.clip((snow*(.55+ph*.75)*(1+rough*2.4+.35*(sub-.5))-(yy-hh)*.55-dep*.45)/7,0,1)*np.clip((ph-.35)*5,0,1)
            cc=base_c*(v*(.9+.2*t))[...,None];sc=(np.array([240,243,246],np.float32)*(.5+.5*lit)[...,None]+np.array([150,172,204],np.float32)*(.5-.5*lit)[...,None])*min(1.02,s.L+.06)
            cc=cc*(1-sn[...,None])+sc*sn[...,None];cc=cc+(s.hor-cc)*(.12*(1-ph))
            c=np.where(m[...,None],cc,c);a|=m
        m=yy>=h;c=np.where((m&~a)[...,None],base_c*(.8+.3*t)[...,None],c)
        d=np.clip((yy-h[None])/H*1.5,0,1)[...,None];hz=np.clip(haze+d*(1-haze)*.75,0,.95);c=c*(1-hz)+s.hor*hz
        al=cv2.GaussianBlur(m.astype(np.float32),(0,0),.7)[...,None];s.img=s.img*(1-al)+c*al;s.h=h
    def hills(s,y,amp,col,haze=.2,base=3,octs=3): s.ground(H*y-amp*H*fbm1(W,s.sd(),base,octs,.35),col,haze,.13,0,.3,(12,16))
    def dunes(s,y,amp,col="#d9b777",haze=.12):
        x=np.linspace(0,s.r.uniform(2.2,3.6)*math.pi,W);p=s.r.uniform(0,6);u=np.sin(x+p)+.4*np.sin(2.1*x+p*2);h=H*y-amp*H*(np.abs(u)**.8*np.sign(u)*.5+.5)
        s.ground(h,col,haze,.07,0,.95,(3,26))
    def water(s,y,col="#2f6d8c",x0=0,x1=1):
        y0=int(H*y);b=np.arange(H-y0);src=np.clip(y0-1-(b*.9).astype(int),0,H-1);ref=cv2.GaussianBlur(s.img[src],(0,0),sigmaX=5,sigmaY=2.2)
        yy,xx=np.mgrid[0:H-y0,0:W].astype(np.float32);p=(yy/(H-y0))
        n=np.sin(yy*(1.5-p)+8*fbm2(s.sd(),9,16)[:H-y0]*3)*fbm2(s.sd(),30,60,3)[:H-y0]
        w=ref*.5+rgb(col)*s.L*.5;w=w*(1-.25*p[...,None])+(n*26*s.L)[...,None]
        gl=np.exp(-((xx-s.sun[0])/(70+yy*1.3))**2)*np.clip(n*2.6-.35,0,1);w+=gl[...,None]*(rgb(SKY[s.k][3])-w)*.8
        s.img[y0:]=w;s.h=np.full(W,float(y0))
    def ctx(s):
        s.sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H);return cairo.Context(s.sf)
    def put(s,blur=0):
        a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(H,W,4).astype(np.float32);al=a[...,3:]/255;c=a[...,2::-1]
        s.img=s.img*(1-al)+c
    def C(s,col,haze=0,j=0): 
        v=mix(rgb(col)*s.L*(1+s.r.uniform(-j,j)),s.hor,haze)/255;return tuple(float(min(1,max(0,q))) for q in v)
    def trees(s,kind="fir",n=260,size=30,col="#2c4a33",haze=.1,dy=0,spread=26,x0=0,x1=1,h=None):
        c=s.ctx();h=s.h if h is None else h;P=sorted(((s.r.uniform(x0,x1)*W,s.r.uniform(-4,spread)) for _ in range(n)),key=lambda q:q[1])
        side=1 if s.sun[0]>W/2 else -1
        for x,o in P:
            y=h[int(min(W-1,max(0,x)))]+o+dy;z=size*s.r.uniform(.65,1.2)*(1+o/90)
            if kind=="fir":
                for d in(0,1):
                    c.set_source_rgb(*s.C(col if not d else mixhex(col,"#a9b878",.22),haze,.12))
                    for q in range(4):
                        t=y-z*(1-q*.2);w=z*.12*(q+1.3);bb=t+z*.38;x1_=x+(side*w if d else -w);c.move_to(x,t);c.line_to(x1_,bb);c.line_to(x+(0 if d else w),bb);c.close_path()
                    c.fill()
            elif kind=="leaf":
                c.set_source_rgb(*s.C("#3a2c1e",haze));c.rectangle(x-z*.03,y-z*.35,z*.06,z*.4);c.fill()
                for q in range(9):
                    a=s.r.uniform(0,6.3);rr=z*.2*s.r.random()**.5;lx,ly=math.cos(a)*rr,math.sin(a)*rr*.8
                    c.set_source_rgb(*s.C(mixhex(col,"#c4c868",.32 if lx*side-ly>0 else 0),haze,.1));c.arc(x+lx,y-z*.6+ly,z*.17,0,7);c.fill()
            elif kind=="palm":
                c.set_source_rgb(*s.C("#5a4630",haze,.1));c.set_line_width(max(1.4,z*.05));b=s.r.uniform(-.2,.2)*z;c.move_to(x,y);c.curve_to(x,y-z*.4,x+b*.4,y-z*.7,x+b,y-z);c.stroke()
                for q in range(8):
                    a=q/8*6.28+s.r.uniform(-.2,.2);c.set_source_rgb(*s.C(col,haze,.16));ex,ey=x+b+math.cos(a)*z*.42,y-z+math.sin(a)*z*.16+z*.13;c.move_to(x+b,y-z);c.curve_to(x+b+math.cos(a)*z*.2,y-z*1.14,ex,ey-z*.1,ex,ey);c.curve_to(ex,ey-z*.02,x+b+math.cos(a)*z*.16,y-z*1.02,x+b,y-z);c.fill()
            elif kind=="dead":
                c.set_source_rgb(*s.C(col,haze,.1))
                def br(x,y,l,a,w):
                    if l<3: return
                    ex,ey=x+math.cos(a)*l,y+math.sin(a)*l;c.set_line_width(w);c.move_to(x,y);c.line_to(ex,ey);c.stroke()
                    br(ex,ey,l*.66,a-s.r.uniform(.2,.75),w*.65);br(ex,ey,l*.62,a+s.r.uniform(.2,.75),w*.6)
                br(x,y,z*.42,-1.57+s.r.uniform(-.15,.15),z*.07)
            elif kind=="reed":
                c.set_source_rgb(*s.C(col,haze,.2));c.set_line_width(1.5)
                for q in range(5):
                    b=s.r.uniform(-.35,.35)*z;c.move_to(x+q*2,y);c.curve_to(x+q*2,y-z*.5,x+q*2+b*.4,y-z*.8,x+q*2+b,y-z);c.stroke()
        s.put()
    # ---- постройки ----
    def tower(s,c,x,y,w,h,stone,roof="#7a3b34",haze=0,cone=True,win=2):
        sd=1 if s.sun[0]>x else -1
        c.set_source_rgb(*s.C(mixhex(stone,"#1c1a24",.38),haze));c.rectangle(x-w/2,y-h,w,h);c.fill()
        c.set_source_rgb(*s.C(stone,haze));c.rectangle(x-w/2+(w*.42 if sd>0 else 0),y-h,w*.58,h);c.fill()
        if cone:
            rh=w*1.5
            for q,co in((0,mixhex(roof,"#17121c",.38)),(1,roof)):
                c.set_source_rgb(*s.C(co,haze));c.move_to(x,y-h-rh);c.line_to(x+(sd*w*.66 if q else -w*.66),y-h+1);c.line_to(x+(-sd*w*.1 if q else w*.66),y-h+1);c.close_path();c.fill()
            c.set_source_rgb(*s.C("#c9a24a",haze));c.set_line_width(1.2);c.move_to(x,y-h-rh);c.line_to(x,y-h-rh-w*.45);c.stroke();c.set_source_rgb(*s.C("#a3312a",haze*.6));c.move_to(x,y-h-rh-w*.45);c.line_to(x+w*.55,y-h-rh-w*.32);c.line_to(x,y-h-rh-w*.18);c.fill()
        else:
            c.set_source_rgb(*s.C(stone,haze));n=4
            for q in range(n):c.rectangle(x-w*.6+q*w*1.2/n,y-h-w*.2,w*.8/n,w*.24)
            c.rectangle(x-w*.6,y-h,w*1.15,w*.12);c.fill()
        lit=s.k in("night","dusk","ember","storm")
        for q in range(win):
            c.set_source_rgb(*( (1,.82,.42) if lit else s.C("#2a2430",haze)));c.rectangle(x-w*.08,y-h*(.82-q*.3),w*.16,w*.3);c.fill()
    def castle(s,x,z=1,stone="#a69c8c",roof="#5b3a4a",haze=.06,cone=True):
        c=s.ctx();x*=W;y=s.h[int(min(W-1,x))]+10*z
        for dx,w,h in((-62,17,74),(58,16,68),(-30,22,104),(28,21,96),(0,30,136)):s.tower(c,x+dx*z,y,w*z,h*z,stone,roof,haze,cone)
        for a,b,h in((-78,-20,44),(16,74,42)):
            c.set_source_rgb(*s.C(mixhex(stone,"#1c1a24",.2),haze));c.rectangle(x+a*z,y-h*z,(b-a)*z,h*z);c.fill()
            c.set_source_rgb(*s.C(stone,haze))
            for q in range(8):c.rectangle(x+(a+q*(b-a)/8)*z,y-(h+6)*z,(b-a)/8*.6*z,7*z)
            c.fill()
        c.set_source_rgb(*s.C(stone,haze));c.rectangle(x-24*z,y-40*z,48*z,42*z);c.fill();c.set_source_rgb(*s.C("#2a2026",haze));c.arc(x,y-16*z,10*z,math.pi,0);c.rectangle(x-10*z,y-16*z,20*z,18*z);c.fill()
        for dx,w,h in((-84,20,60),(80,20,58)):s.tower(c,x+dx*z,y+3,w*z,h*z,stone,roof,haze,cone,1)
        s.put()
    def houses(s,x0,x1,n,z=1,wall="#d8c7a2",roof="#8a4a35",haze=.05,spread=26,big=0):
        c=s.ctx();lit=s.k in("night","dusk","ember","storm")
        P=sorted(((s.r.uniform(x0,x1)*W,s.r.uniform(0,spread)) for _ in range(n)),key=lambda q:q[1]);sd=1 if s.sun[0]>(x0+x1)/2*W else -1
        for i,(x,o) in enumerate(P):
            if big and i==n//3: s.tower(c,x,s.h[int(min(W-1,max(0,x)))]+o,20*z,(78+22*big)*z,wall,roof,haze)
            if big>1 and i==n*2//3: s.tower(c,x+20,s.h[int(min(W-1,max(0,x)))]+o,16*z,86*z,wall,"#4d5f78",haze)
            y=s.h[int(min(W-1,max(0,x)))]+o+6;w=z*s.r.uniform(20,32);h=z*s.r.uniform(13,22);g=w*.36;rf=mixhex(roof,s.r.choice(["#5c5a62","#a8683c","#7a3b34"]),.35)
            c.set_source_rgb(*s.C(mixhex(wall,"#2a2430",.3),haze,.06));c.rectangle(x-w/2,y-h,w,h);c.fill()
            fx=x+(w/2-g if sd>0 else -w/2);c.set_source_rgb(*s.C(wall,haze,.06));c.move_to(fx,y);c.line_to(fx,y-h);c.line_to(fx+g/2,y-h-g*.75);c.line_to(fx+g,y-h);c.line_to(fx+g,y);c.fill()
            a,b=(x-w/2-2,fx+g/2) if sd>0 else (x+w/2+2,fx+g/2);c.set_source_rgb(*s.C(rf,haze,.1));c.move_to(b,y-h-g*.82);c.line_to(a+(3 if sd>0 else -3),y-h-g*.82);c.line_to(a,y-h+2);c.line_to(fx+(0 if sd>0 else g),y-h+2);c.fill()
            c.set_source_rgb(*s.C(mixhex(rf,"#17121c",.4),haze));c.set_line_width(2*z);c.move_to(fx-1,y-h+1);c.line_to(fx+g/2,y-h-g*.82);c.line_to(fx+g+1,y-h+1);c.stroke()
            c.set_source_rgb(*((1,.82,.42) if lit else s.C("#3a2e30",haze)));c.rectangle(fx+g/2-1.8*z,y-h*.72,3.6*z,4.6*z);c.fill()
        s.put()
    def ship(s,x,y,z=1,sail="#efe6cf",haze=.05):
        c=s.ctx();x*=W;y*=H
        c.set_source_rgb(*s.C("#4a3226",haze));c.move_to(x-34*z,y-10*z);c.curve_to(x-24*z,y+7*z,x+20*z,y+7*z,x+36*z,y-14*z);c.line_to(x+26*z,y-8*z);c.line_to(x-24*z,y-6*z);c.fill()
        c.set_line_width(2*z)
        for dx,h in((-14,48),(8,60)):
            c.set_source_rgb(*s.C("#3a2a20",haze));c.move_to(x+dx*z,y-5*z);c.line_to(x+dx*z,y-h*z);c.stroke()
            for q in(0,1):
                t=y-h*z+q*h*.44*z+3*z;b=t+h*.36*z;w=(13+q*4)*z;c.set_source_rgb(*s.C(sail,haze,.05));c.move_to(x+(dx-1)*z-w,t);c.line_to(x+dx*z+w,t);c.curve_to(x+dx*z+w+5*z,(t+b)/2,x+dx*z+w+4*z,b,x+dx*z+w,b);c.line_to(x+dx*z-w,b);c.curve_to(x+dx*z-w+4*z,(t+b)/2,x+dx*z-w+3*z,t,x+dx*z-w,t);c.fill()
        c.set_source_rgb(*s.C("#e8f0f0",.2));c.set_line_width(1.6*z);c.move_to(x-44*z,y+3*z);c.line_to(x+42*z,y+3*z);c.stroke();s.put()
    def tents(s,x0,x1,n,z=1,col="#cbb48c"):
        c=s.ctx();sd=1 if s.sun[0]>(x0+x1)/2*W else -1
        for i in range(n):
            x=(x0+(x1-x0)*(i+s.r.random()*.7)/n)*W;y=s.h[int(min(W-1,x))]+s.r.uniform(4,22);w=z*s.r.uniform(26,40);h=w*.85;cc=mixhex(col,s.r.choice(["#8a3b30","#5e6b4a","#c9a24a"]),.3)
            for q in(0,1):
                c.set_source_rgb(*s.C(cc if q else mixhex(cc,"#1c1a24",.35),.04));c.move_to(x,y-h);c.line_to(x+(sd if q else -sd)*w/2,y);c.line_to(x+(-sd*w*.08 if q else 0),y);c.fill()
            c.set_source_rgb(*s.C("#a3312a"));c.move_to(x,y-h-10*z);c.line_to(x+10*z,y-h-7*z);c.line_to(x,y-h-4*z);c.fill();c.set_line_width(1);c.move_to(x,y-h);c.line_to(x,y-h-10*z);c.stroke()
        s.put()
    def ruins(s,x,z=1,stone="#9a9486",haze=.05,n=7):
        c=s.ctx();x*=W
        for i in range(n):
            px=x+(i-n/2)*24*z;y=s.h[int(min(W-1,max(0,px)))]+s.r.uniform(2,14);w=s.r.uniform(9,17)*z;h=s.r.uniform(18,84)*z
            for q in(0,1):
                c.set_source_rgb(*s.C(stone if q else mixhex(stone,"#1c1a24",.38),haze,.05));l=px+(w*.4 if q else 0);r_=px+w;c.move_to(l,y);c.line_to(l,y-h*s.r.uniform(.8,1));c.line_to((l+r_)/2,y-h*s.r.uniform(.86,1.08));c.line_to(r_,y-h*s.r.uniform(.7,.95));c.line_to(r_,y);c.fill()
        c.set_source_rgb(*s.C(stone,haze));c.set_line_width(8*z);ax=x+16*z;ay=s.h[int(min(W-1,ax))]+8;c.move_to(ax-26*z,ay);c.line_to(ax-26*z,ay-40*z);c.arc(ax,ay-40*z,26*z,math.pi,-.55);c.stroke();s.put()
    def lone(s,x,z=1,stone="#8f887c",roof="#4d3a4e",haze=.05,cone=True):
        c=s.ctx();x*=W;y=s.h[int(min(W-1,x))]+8;s.tower(c,x,y,26*z,120*z,stone,roof,haze,cone,3);s.put()
    def bridge(s,y,z=1,stone="#a09684",x0=.3,x1=.72):
        c=s.ctx();a,b,y=x0*W,x1*W,y*H;c.set_source_rgb(*s.C(stone,.08));c.rectangle(a,y,b-a,13*z);n=6;w=(b-a)/n
        for i in range(n+1):c.rectangle(a+i*w-6*z,y,12*z,H*.4)
        c.fill();c.set_line_width(9*z)
        for i in range(n):c.arc(a+(i+.5)*w,y+w*.48,w*.46,math.pi,0);c.stroke()
        s.put()
    def birds(s,n=7):
        c=s.ctx();c.set_source_rgba(*s.C("#2b2b38",.15),.8);c.set_line_width(1.5);x,y=s.r.uniform(.2,.8)*W,s.r.uniform(.12,.3)*H
        for i in range(n):
            a,b=x+s.r.uniform(-60,60),y+s.r.uniform(-22,22);w=s.r.uniform(4,8);c.move_to(a-w,b-w*.4);c.curve_to(a-w*.5,b-w*.7,a-w*.2,b-w*.2,a,b);c.curve_to(a+w*.2,b-w*.2,a+w*.5,b-w*.7,a+w,b-w*.4);c.stroke()
        s.put()
    def done(s):
        i=np.clip(s.img,0,255).astype(np.uint8);i=cv2.edgePreservingFilter(i,flags=1,sigma_s=7,sigma_r=.22).astype(np.float32)
        g=np.random.default_rng(s.seed).normal(0,1,(H,W)).astype(np.float32);g=cv2.GaussianBlur(g,(0,0),1.1)*9;p=(fbm2(s.seed+9,40,14)-.5)*14
        i+=(g+p)[...,None];yy,xx=np.mgrid[0:H,0:W];v=1-.16*(((xx/W-.5)*1.7)**4+((yy/H-.5)*1.5)**4);i=i*v[...,None];i=i*np.array([1.01,1,.965])+np.array([3,2,0])
        return np.clip(i,0,255).astype(np.uint8)
def mixhex(a,b,t):
    v=mix(rgb(a),rgb(b),t);return "#%02x%02x%02x"%tuple(int(q) for q in v)
