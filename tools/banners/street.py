# Улични сцени за сградите в града и в Хомлет.
from draw import *
import json
class St(Scene):
    def poly(s,c,pts,col,hz=0,j=0):
        c.set_source_rgb(*s.C(col,hz,j));c.move_to(*pts[0])
        for p in pts[1:]:c.line_to(*p)
        c.close_path();c.fill()
    def rect(s,c,x,y,w,h,col,hz=0,j=0): s.poly(c,[(x,y),(x+w,y),(x+w,y+h),(x,y+h)],col,hz,j)
    @property
    def lit(s): return s.k in("night","dusk","ember","storm")
    def win(s,c,x,y,w,h,arch=False,hz=0):
        on=s.lit and s.r.random()<.8;s.rect(c,x-2,y-2,w+4,h+4,"#4a3526",hz)
        c.set_source_rgb(*((1,.8,.42) if on else s.C("#5b7484",hz,.15)))
        if arch:c.arc(x+w/2,y+w/2,w/2,math.pi,0)
        c.rectangle(x,y+(w/2 if arch else 0),w,h-(w/2 if arch else 0));c.fill()
        c.set_source_rgb(*s.C("#3a2a20",hz));c.set_line_width(1.6);c.move_to(x+w/2,y);c.line_to(x+w/2,y+h);c.move_to(x,y+h*.5);c.line_to(x+w,y+h*.5);c.stroke()
    def door(s,c,x,y,w,h,col="#5a3a24"):
        s.rect(c,x-w/2-3,y-h+w/2,w+6,h-w/2,"#3a2c26");c.arc(x,y-h+w/2,w/2+3,math.pi,0);c.fill();c.set_source_rgb(*s.C(col));c.arc(x,y-h+w/2,w/2,math.pi,0);c.rectangle(x-w/2,y-h+w/2,w,h-w/2);c.fill()
        c.set_source_rgb(*s.C("#c9a24a"));c.arc(x+w*.28,y-h*.42,2,0,7);c.fill()
    def roofg(s,c,x,y,w,h,col,hz=0): # двускатен покрив отпред
        s.poly(c,[(x-w/2-8,y),(x,y-h),(x+w/2+8,y)],mixhex(col,"#17121c",.3),hz);s.poly(c,[(x-w/2+6,y),(x,y-h+13),(x+w/2-6,y)],col,hz)
    def roofs(s,c,x,y,w,h,col,hz=0,inset=.1): # страничен покрив с редове керемиди
        i=w*inset;s.poly(c,[(x-w/2-9,y),(x-w/2+i,y-h),(x+w/2-i,y-h),(x+w/2+9,y)],col,hz);c.set_line_width(1.3)
        for q in range(1,int(h/8)):
            t=q*8/h;c.set_source_rgba(*s.C(mixhex(col,"#17121c",.45),hz),.5);c.move_to(x-w/2-9+(i+9)*t,y-q*8);c.line_to(x+w/2+9-(i+9)*t,y-q*8);c.stroke()
        s.rect(c,x-w/2+i-3,y-h-3,w-2*i+6,5,mixhex(col,"#17121c",.4),hz)
    def timber(s,c,x,y,w,h,wall,roof,floors=2,hz=0,front=True,door=True):
        dk="#4a3323";fh=h/floors
        for f in range(floors):
            o=f*5;yy=y-(f+1)*fh;s.rect(c,x-w/2-o,yy,w+2*o,fh,wall if f or floors==1 else mixhex(wall,"#8a8478",.55),hz,.03)
            sh=w*.16;s.rect(c,(x-w/2-o) if s.sun[0]>W/2 else x+w/2+o-sh,yy,sh,fh,mixhex(wall,"#2a2430",.22),hz)
            s.rect(c,x-w/2-o-2,yy+fh-5,w+2*o+4,6,dk,hz)
            c.set_source_rgb(*s.C(dk,hz));c.set_line_width(4)
            n=max(2,int(w/44))
            for q in range(n+1):
                px=x-w/2-o+q*(w+2*o)/n
                if f:c.move_to(px,yy);c.line_to(px,yy+fh);c.stroke()
                if f and q<n and (q+f)%2==0:c.set_line_width(3);c.move_to(px,yy+fh);c.line_to(px+(w+2*o)/n,yy+2);c.stroke();c.set_line_width(4)
            for q in range(n):
                if f==0 and door and q==n//2: continue
                s.win(c,x-w/2-o+(q+.5)*(w+2*o)/n-8,yy+fh*.24,16,fh*.42,hz=hz)
        if door:
            n=max(2,int(w/44));s.door(c,x-w/2+(n//2+.5)*w/n,y,22,min(46,fh*.82))
        o=(floors-1)*5
        if front:
            s.roofg(c,x,y-h,w+2*o,w*.62,roof,hz);s.win(c,x-8,y-h-w*.26,16,18,hz=hz)
        else:s.roofs(c,x,y-h,w+2*o,h*.42,roof,hz);s.rect(c,x+w*.26,y-h-h*.42-20,15,34,"#7a6a60",hz)
    def row(s,y,z,hz,town=True,skip=None):
        c=s.ctx();x=-20
        while x<W+40:
            w=s.r.uniform(62,118)*z;h=s.r.uniform(78,128)*z
            if not(skip and skip[0]<x+w/2<skip[1]):
                s.timber(c,x+w/2,y,w,h,s.r.choice(["#d9c8a4","#cdb68e","#e0d3b8","#c4a884","#b9b0a0"]),s.r.choice(["#8a4a35","#7a4038","#5c5a62","#94603c","#6a4a3a"]),s.r.choice([2,2,3]),hz,s.r.random()<.6)
            x+=w+s.r.uniform(3,16)*z
        s.put()
    def roofline(s,y,hz,big=True):
        c=s.ctx()
        for i in range(34):
            x=s.r.uniform(0,W);w=s.r.uniform(36,74);h=s.r.uniform(26,66);cc=s.r.choice(["#8a5a4a","#6a5a5e","#94705a"])
            s.rect(c,x-w/2,y-h,w,h+70,"#b8a68c",hz,.05);s.poly(c,[(x-w/2-4,y-h),(x,y-h-w*.55),(x+w/2+4,y-h)],cc,hz,.05)
        if big:
            for i in range(3):s.tower(c,s.r.uniform(.05,.95)*W,y,24,s.r.uniform(110,170),"#b0a490",s.r.choice(["#7a3b34","#4d5f78","#5f6a4a"]),hz)
        s.put()
    def pave(s,y):
        s.ground(np.full(W,H*y),"#8f8576",.03,.14,0,0,(10,8));c=s.ctx();yy=H*y+4;k=0
        while yy<H+10:
            hh=6+k*2.2;x=-s.r.uniform(0,30)
            while x<W:
                w=hh*s.r.uniform(1.9,3);c.set_source_rgba(*s.C(s.r.choice(["#a39a8a","#7d7468","#978b7a","#b0a691"]),0,.06),.62);c.rectangle(x+1,yy+1,w-2.4,hh-2);c.fill();x+=w
            yy+=hh;k+=1
        if s.lit: pass
        s.put()
    def glow(s,x,y,r,a=.5):
        yy,xx=np.mgrid[0:H,0:W].astype(np.float32);g=np.exp(-(((xx-x)**2+(yy-y)**2)/r**2))[...,None]*a;s.img=s.img+(np.array([255,196,104],np.float32)-s.img*.35)*g
    def lamp(s,c,x,y):
        s.rect(c,x-2,y-78,4,78,"#2a2628");s.poly(c,[(x-8,y-92),(x+8,y-92),(x+5,y-76),(x-5,y-76)],"#2a2628");c.set_source_rgb(*((1,.86,.5) if s.lit else s.C("#d8cfa8")));c.rectangle(x-4,y-90,8,12);c.fill()
    def flag(s,c,x,y,w,h,col,em="#e0c060"):
        s.rect(c,x-w/2-3,y-3,w+6,4,"#4a3526");s.poly(c,[(x-w/2,y),(x+w/2,y),(x+w/2,y+h),(x,y+h-w*.4),(x-w/2,y+h)],col);c.set_source_rgb(*s.C(em));c.arc(x,y+h*.4,w*.22,0,7);c.fill()
    def people(s,n=8,y=None):
        c=s.ctx()
        for i in range(n):
            x=s.r.uniform(.03,.97)*W;yy=H*.86+s.r.uniform(0,38);z=.8+(yy-H*.86)/70;cc=s.r.choice(["#7a3b34","#3f5a78","#4f6a44","#8a6a3a","#5a4a5e","#6a5a4a"])
            c.set_source_rgba(0,0,0,.22);c.save();c.translate(x,yy);c.scale(1,.25);c.arc(0,0,12*z,0,7);c.restore();c.fill()
            s.poly(c,[(x-4*z,yy-30*z),(x+4*z,yy-30*z),(x+9*z,yy),(x-9*z,yy)],cc);s.poly(c,[(x-4*z,yy-30*z),(x-1*z,yy-30*z),(x-3*z,yy),(x-9*z,yy)],mixhex(cc,"#14101a",.35))
            c.set_source_rgb(*s.C("#d8a888",0,.1));c.arc(x,yy-34*z,4.6*z,0,7);c.fill();c.set_source_rgb(*s.C(s.r.choice(["#3a2a20","#7a5a34",cc])));c.arc(x,yy-35.5*z,4.9*z,math.pi,0);c.fill()
        s.put()
    # ---- водещи сгради (x – център, y – основа) ----
    def hall(s,c,x,y,w,h,stone="#b8ac98",roof="#5c5a62",ban=None,cols=0):
        s.rect(c,x-w/2,y-h,w,h,stone);s.rect(c,(x-w/2) if s.sun[0]>W/2 else x+w/2-w*.14,y-h,w*.14,h,mixhex(stone,"#2a2430",.25));s.rect(c,x-w/2-6,y-h-6,w+12,9,mixhex(stone,"#ffffff",.2));s.rect(c,x-w/2-6,y-9,w+12,9,mixhex(stone,"#2a2430",.25))
        n=int(w/42);n+=1-n%2
        for q in range(n):
            px=x-w/2+(q+.5)*w/n
            if q!=n//2:s.win(c,px-9,y-h*.5,18,h*.36,True)
            s.win(c,px-9,y-h*.92,18,h*.28,True)
        s.roofs(c,x,y-h-6,w,h*.42,roof,0,.08);s.door(c,x,y,34,h*.44)
        s.poly(c,[(x-w*.17,y-h-4),(x,y-h-h*.5),(x+w*.17,y-h-4)],mixhex(stone,"#ffffff",.12))
        if ban:
            for q in(-1,1):s.flag(c,x+q*w*.29,y-h*.95,20,h*.5,ban)
    def temple(s,c,x,y,w,h,stone="#d8cfba",dome=None,sym="#c9a24a"):
        for q in range(4):s.rect(c,x-w/2-26+q*6,y-6*(q+1),w+52-q*12,6,mixhex(stone,"#6a6268",.12*(q%2)+.1))
        b=y-24;s.rect(c,x-w/2+6,b-h,w-12,h,mixhex(stone,"#3a3448",.42));s.door(c,x,b,38,h*.7,"#6a4a2a");n=6
        if dome:
            c.set_source_rgb(*s.C(mixhex(stone,"#2a2430",.1)));c.rectangle(x-w*.24,b-h-w*.3,w*.48,w*.2);c.fill();c.set_source_rgb(*s.C(dome));c.arc(x,b-h-w*.28,w*.25,math.pi,0);c.fill();c.set_source_rgba(*s.C(mixhex(dome,"#ffffff",.5)),.5);c.arc(x+(w*.08 if s.sun[0]>W/2 else -w*.08),b-h-w*.31,w*.12,math.pi,0);c.fill();s.rect(c,x-2,b-h-w*.62,4,w*.1,sym)
        for q in range(n+1):
            if q==n//2:continue
            px=x-w/2+q*w/n;s.rect(c,px-8,b-h,16,h,stone);s.rect(c,px-8 if s.sun[0]>W/2 else px+2,b-h,6,h,mixhex(stone,"#3a3448",.25));s.rect(c,px-11,b-h,22,6,stone);s.rect(c,px-11,b-6,22,6,stone)
        s.rect(c,x-w/2-16,b-h-14,w+32,15,stone);s.poly(c,[(x-w/2-20,b-h-14),(x,b-h-14-w*.2),(x+w/2+20,b-h-14)],mixhex(stone,"#3a3448",.14));s.poly(c,[(x-w/2+14,b-h-18),(x,b-h-9-w*.2),(x+w/2-14,b-h-18)],stone)
        c.set_source_rgb(*s.C(sym));c.arc(x,b-h-14-w*.075,w*.035,0,7);c.fill()
    def chapel(s,c,x,y,w,h,stone="#b0a690",roof="#4d5a6a",sym="#c9a24a"):
        s.rect(c,x-w/2,y-h,w,h,stone);s.roofs(c,x,y-h,w,h*.55,roof,0,.03);n=4
        for q in range(n):
            if q!=1:s.win(c,x-w/2+(q+.5)*w/n-9,y-h*.78,18,h*.5,True)
        s.tower(c,x-w*.25,y,w*.24,h*1.75,stone,roof,0,True,1);s.door(c,x-w*.25,y,24,h*.45);c.set_source_rgb(*s.C(sym));c.arc(x-w*.25,y-h*.95,w*.04,0,7);c.fill()
    def manor(s,c,x,y,w,h,wall="#dccdb0",roof="#7a3b34"):
        for q in(-1,1):s.tower(c,x+q*w*.5,y,w*.13,h*1.15,wall,roof,0,True,2)
        s.hall(c,x,y,w,h,wall,roof)
    def fort(s,c,x,y,w,h,stone="#9a9488",ban="#a3312a"):
        s.rect(c,x-w/2,y-h,w,h,stone);n=int(w/20)
        for q in range(n):s.rect(c,x-w/2+q*w/n,y-h-11,w/n*.58,12,stone)
        for q in range(int(w/50)):s.rect(c,x-w/2+(q+.5)*50-2,y-h*.72,5,20,"#2a2430")
        for q in(-1,1):s.tower(c,x+q*w*.5,y,w*.15,h*1.45,stone,"#5a4a4a",0,False,2)
        s.door(c,x,y,46,h*.62,"#4a3626")
        for q in(-1,1):s.flag(c,x+q*w*.2,y-h*.9,22,h*.55,ban)
    def arena(s,c,x,y,w,h,stone="#c4b290"):
        for f in range(2):
            ww=w*(1-.03*f);yy=y-f*h*.46;s.rect(c,x-ww/2,yy-h*.46,ww,h*.47,mixhex(stone,"#ffffff",.08*f));n=11
            for q in range(n):
                a=(q+.5)/n*math.pi;px=x-math.cos(a)*ww*.47;aw=ww/n*.58*(.35+.65*math.sin(a));c.set_source_rgb(*((.95,.68,.34) if s.lit and f==0 else s.C("#4a3c38")));c.arc(px,yy-h*.28,aw/2,math.pi,0);c.rectangle(px-aw/2,yy-h*.28,aw,h*.26);c.fill()
            s.rect(c,x-ww/2-5,yy-h*.47,ww+10,7,mixhex(stone,"#ffffff",.25))
        for q in range(9):
            px=x-w*.46+q*w*.115;s.rect(c,px,y-h*1.22,3,h*.28,"#4a3526");s.poly(c,[(px+3,y-h*1.22),(px+26,y-h*1.17),(px+3,y-h*1.11)],["#a3312a","#3f5a88","#c9a24a"][q%3])
    def stall(s,c,x,y,w,col):
        for q in(-1,1):s.rect(c,x+q*w*.46-2,y-62,4,62,"#5a4028")
        s.rect(c,x-w/2,y-26,w,26,"#8a6440");n=7
        for q in range(n):s.poly(c,[(x-w*.46+q*w*.92/n,y-76),(x-w*.46+(q+1)*w*.92/n,y-76),(x-w*.56+(q+1)*w*1.12/n,y-52),(x-w*.56+q*w*1.12/n,y-52)],col if q%2 else "#ece2c8")
        for q in range(9):c.set_source_rgb(*s.C(s.r.choice(["#b0402e","#d09a3a","#6f8f3f","#8a5a8a","#c87a3a"])));c.arc(x-w*.42+q*w*.105,y-30,5.5,0,7);c.fill()
    def sign(s,c,x,y,col,em="#ece2c8"):
        s.rect(c,x-4,y-3,44,5,"#2a2224");s.rect(c,x+8,y+2,2,8,"#2a2224");s.rect(c,x+30,y+2,2,8,"#2a2224");s.rect(c,x+1,y+9,38,30,"#3a2a20");s.rect(c,x+4,y+12,32,24,em)
        c.set_source_rgb(*s.C(col));c.move_to(x+8,y+31);c.curve_to(x+10,y+16,x+20,y+20,x+19,y+26);c.curve_to(x+22,y+14,x+32,y+14,x+31,y+21);c.curve_to(x+27,y+20,x+26,y+31,x+20,y+32);c.curve_to(x+15,y+33,x+13,y+29,x+8,y+31);c.fill()
    def mill(s,c,x,y,h=170):
        s.poly(c,[(x-46,y),(x-30,y-h),(x+30,y-h),(x+46,y)],"#d8ccb2");s.poly(c,[(x-46,y),(x-30,y-h),(x-8,y-h),(x-16,y)] if s.sun[0]>W/2 else [(x+46,y),(x+30,y-h),(x+8,y-h),(x+16,y)],"#a89a84");s.roofg(c,x,y-h,64,40,"#6a4a3a");s.door(c,x,y,26,50);s.win(c,x-8,y-h*.62,16,20)
        cx,cy=x,y-h+4
        for q in range(4):
            c.save();c.translate(cx,cy);c.rotate(.5+q*math.pi/2);c.set_source_rgb(*s.C("#4a3526"));c.rectangle(-2,0,4,104);c.fill();c.set_source_rgba(*s.C("#efe6cf"),.93);c.rectangle(3,22,21,80);c.fill();c.restore()
    def waterwheel(s,c,x,y,r=44):
        c.set_source_rgb(*s.C("#5a4028"));c.set_line_width(7);c.arc(x,y,r,0,7);c.stroke();c.set_line_width(4)
        for q in range(10):a=q*.628;c.move_to(x,y);c.line_to(x+math.cos(a)*(r+7),y+math.sin(a)*(r+7));c.stroke()
def pick(r,*a): return r.choice(a)
COL={"зелен":"#3f7a44","син":"#3a5a94","черн":"#2a2630","сребърн":"#8a94a4","златн":"#c0902a","месинг":"#b0803a","червен":"#a3312a","бели":"#b8b4ac","феникс":"#c8542a"}
def scene(n,t,mp,seed):
    r=random.Random(seed);lo=n.lower();A=lambda *k:any(q in lo for q in k);village=mp=="hommlet"
    sk={"Tavern & Inn":["dusk","night","dusk"],"Temples & Shrines":["dawn","day","haze"],"Shops & Markets":["day","dawn","haze"],"Guilds & Orders":["day","dawn","storm"],"Residents & Housing":["dawn","dusk","day"],"Guards & Defence":["storm","dusk","day"],"Learning & Reading":["dawn","day","dusk"],"Entertainment":["dusk","night"],"Arenas & Pits":["haze","dusk"],"Adventure":["night"]}.get(t,["day","dawn","storm"])
    sky=r.choice(sk)
    if A("полунощ","нощната стража","отилук","джаларзи"):sky="night"
    if A("ралишаз","обесен","пожарищ","кланиц","погребал","гробниц","крипта"):sky="storm"
    if A("сияйното","фолтус"):sky="haze"
    if A("далечния"):sky="dawn"
    if A("звездата на селене","бокоб"):sky="night"
    s=St(sky,seed);B=H*.84;x=W*.5
    def base(front=True,w=300,rows=True):
        if village:
            s.hills(.6,.14,"#7a9a62",.5);s.trees("leaf",120,28,"#55784a",.42);s.hills(.84,.05,"#7f9a55",.12)
            if rows:
                c=s.ctx()
                for q in(.12,.27,.75,.9):s.timber(c,q*W,H*.8,s.r.uniform(74,100),66,"#dccba4","#a08448",1,.1,s.r.random()<.4)
                s.put()
            s.ground(np.full(W,H*.84),"#8f9a58",.03,.14);s.trees("leaf",10,56,"#4a703c",.04,dy=2,spread=6)
        else:
            s.mountains(.5,.14,"#7a7a88",.75,14);s.roofline(H*.62,.45)
            if rows:s.row(H*.82,.92,.14,skip=(x-w*.55,x+w*.55))
            s.pave(.82)
    def garden(): 
        s.hills(.6,.1,"#7a9462",.5);s.trees("leaf",100,40,"#567a48",.36);s.hills(.8,.05,"#7f9a55",.14);s.trees("leaf",26,84,"#47703c",.1,x0=0,x1=.27);s.trees("leaf",26,84,"#47703c",.1,x0=.73,x1=1);s.ground(np.full(W,H*.83),"#86a055",.02,.1)
        c=s.ctx();s.poly(c,[(x-20,B),(x+20,B),(x+90,H),(x-90,H)],"#c4b48c")
        for q in range(70):
            px=s.r.uniform(0,W);py=s.r.uniform(H*.88,H)
            if abs(px-x)>100:c.set_source_rgb(*s.C(s.r.choice(["#c8506a","#e0c050","#e8e0ec","#8a5ab0"])));c.arc(px,py,2.6,0,7);c.fill()
        s.put()
    ppl=8;c=None
    if A("ботаническ","чаена","горичката","беори","каменния кръг"):
        garden();c=s.ctx()
        if A("ботаническ"):
            s.rect(c,x-26,B-26,52,28,"#a89e8c");s.rect(c,x-30,B-31,60,7,"#c0b6a2")
            for q in(-1,1):s.rect(c,x+q*24-2,B-78,4,50,"#5a4028")
            s.roofg(c,x,B-76,58,24,"#8a4a35")
        elif A("чаена"):
            s.rect(c,x-90,B-60,180,60,"#e4d8bc");[s.win(c,x-76+q*36,B-48,20,30) for q in(0,1,3,4)];s.door(c,x,B,28,48)
            for f,w in((0,230),(1,130)):s.poly(c,[(x-w/2-14,B-56-f*46),(x-w*.3,B-92-f*46),(x+w*.3,B-92-f*46),(x+w/2+14,B-56-f*46)],"#5a7a5a");(f==0 and s.rect(c,x-44,B-104,88,18,"#e4d8bc"))
        elif A("каменния кръг","беори"):
            for q in range(9):
                a=q/9*6.283;px=x+math.cos(a)*190;py=B-4+math.sin(a)*26;h=s.r.uniform(58,84);s.poly(c,[(px-13,py),(px-10,py-h),(px+8,py-h-5),(px+13,py)],"#9a9486",.03,.06);s.poly(c,[(px-13,py),(px-10,py-h),(px-3,py-h-2),(px-3,py)],"#6a665e",.03)
            if A("беори"):s.rect(c,x-26,B-18,52,16,"#8a7a5a")
        s.put();
        if A("горичката"):s.trees("leaf",30,150,"#3f6a38",.03,dy=4,x0=.2,x1=.8)
        ppl=2
    elif A("пожарищ"):
        base(rows=True,w=900);s.h=np.full(W,H*.82);s.ruins(.42,1.2,"#4a4240");s.ruins(.62,1,"#3a3436");s.trees("dead",5,70,"#1c181a",.03);ppl=3
    elif A("гробниц","крипта","погребал"):
        garden();s.h=np.full(W,B);s.trees("dead",7,100,"#2a2420",.05);c=s.ctx();s.temple(c,x,B,190,84,"#a8a298",None,"#6a665e")
        for q in range(12):
            px=s.r.choice([s.r.uniform(.03,.34),s.r.uniform(.66,.97)])*W;s.rect(c,px-9,B+4,18,22,"#9a968c",.03,.08);c.arc(px,B+4,9,math.pi,0);c.fill()
        s.put();ppl=1
    elif A("подземните домове"):
        s.hills(.6,.14,"#8aa468",.5);s.hills(.84,.3,"#7a944f",.14,5,3);c=s.ctx()
        for px in(.16,.36,.56,.78):
            yy=s.h[int(px*W)]+62;c.set_source_rgb(*s.C("#c4b48c"));c.arc(px*W,yy-20,29,0,7);c.fill();c.set_source_rgb(*s.C(s.r.choice(["#3f7a44","#a3512a","#3a5a94","#c0902a"])));c.arc(px*W,yy-20,23,0,7);c.fill();c.set_source_rgb(*s.C("#e0c060"));c.arc(px*W+9,yy-20,3,0,7);c.fill();s.win(c,px*W+44,yy-34,18,18);s.win(c,px*W-64,yy-34,18,18)
        s.put();s.trees("leaf",16,54,"#45702f",.05);ppl=4
    elif A("пристан","склад","плъх","морета","прокан","ксербо","шлепът","костенурка") and not village:
        s.mountains(.5,.12,"#7a7a88",.75,8);s.roofline(H*.6,.45);s.row(H*.74,.8,.1,skip=(x-150,x+150));c=s.ctx();y=H*.76
        if A("прокан","ксербо"):s.temple(c,x,y,210,84,"#c8d0cc","#3f7a88","#8ad0d8")
        elif A("склад"):
            s.rect(c,x-140,y-96,280,96,"#a8805a");[s.rect(c,x-140+q*20,y-96,2,96,"#6a4a30") for q in range(14)];s.roofs(c,x,y-96,280,62,"#6a5a54");s.rect(c,x-34,y-66,68,66,"#5a3a24");s.rect(c,x-2,y-66,4,66,"#3a2618")
        else:s.timber(c,x,y,250,124,"#d0b88c","#7a4038",2,0,False);s.sign(c,x+130,y-92,"#4a5a7a")
        s.put();s.water(.77,"#3a6a7a");c=s.ctx()
        for q in range(9):s.rect(c,x-290+q*72,H*.755,7,46,"#4a3626")
        s.rect(c,x-300,H*.755,600,9,"#7a5a3a")
        for q in range(8):px=x+s.r.uniform(-280,280);s.rect(c,px,H*.755-18,20,18,"#8a6440",0,.12)
        s.put();s.ship(.13,.88,1.4);s.ship(.87,.9,1.2,"#d8b088");ppl=0
    elif A("мелниц") and not A("школата","плодът"):
        base(rows=not village);c=s.ctx()
        s.mill(c,x,B,150);s.put();ppl=4
    elif A("строежът"):
        base(rows=False);s.h=np.full(W,B);s.lone(.4,1.0,cone=False);s.lone(.62,.62,cone=False);c=s.ctx();s.rect(c,W*.4,B-46,W*.22,52,"#a09888")
        for q in range(7):s.rect(c,W*.42+q*36,B-92,3,96,"#7a5a3a")
        for q in range(3):s.rect(c,W*.42,B-30-q*28,222,3,"#7a5a3a")
        s.rect(c,W*.7,B-150,5,156,"#6a4a30");s.rect(c,W*.62,B-150,W*.12,5,"#6a4a30");s.rect(c,W*.625,B-146,1.6,60,"#2a2224");s.rect(c,W*.617,B-86,20,16,"#a09888");s.put();ppl=7
    elif A("менажер","ботан"):
        garden();c=s.ctx();s.manor(c,x,B,280,110);s.put();ppl=4
    elif t=="Residents & Housing" and A("имение","вилата","дворец","лорд","херцог","посланик","бърлога","отилук","джаларзи","ото","мойра","орг","глодреди"):
        w=360 if A("дворец") else 280;garden();c=s.ctx();s.manor(c,x,B,w,128 if A("дворец") else 108,pick(r,"#dccdb0","#c8c0b0","#d4b894","#b8b4ac"),pick(r,"#7a3b34","#4d5f78","#5f6a4a","#5a4a6a"))
        if A("отилук","джаларзи","ото"):s.tower(c,x+w*.68,B,46,190,"#a8a0b0","#5a3a8a",0,True,3)
        s.put();ppl=4
    elif t=="Arenas & Pits": base(w=560);c=s.ctx();s.arena(c,x,B,520,150 if not A("ямата") else 96,"#c4b290" if not A("ямата") else "#8a7a6a");s.put();ppl=16
    elif t=="Temples & Shrines":
        k=0 if A("параклис","светилище","черкв","кътбърт") else 1;base(w=330);c=s.ctx()
        if k:s.temple(c,x,B,270,104,pick(r,"#d8cfba","#c8c4bc","#d4c09a"),pick(r,"#c9a24a","#4d7a88","#6a5a8a",None) if not A("сияйн","фолтус") else "#e0b040")
        else:s.chapel(c,x,B,270,100,pick(r,"#b0a690","#a89c94","#c0b498"),pick(r,"#4d5a6a","#7a3b34","#5a6a4a"))
        if A("ралишаз"):s.flag(c,x-170,B-150,26,80,"#1c1a22","#a3312a");s.flag(c,x+170,B-150,26,80,"#1c1a22","#a3312a")
        s.put()
    elif t=="Shops & Markets" and A("пазар","базар","пост"):
        base(w=0);c=s.ctx()
        for i,px in enumerate((.1,.26,.42,.58,.74,.9)):s.stall(c,px*W,B+12+(i%2)*14,130,["#a3312a","#3f5a88","#5a7a44","#c0802a","#6a4a7a"][i%5])
        s.put();ppl=20
    elif t=="Guards & Defence" or A("цитадела","трудовоизправ"): base(w=380);c=s.ctx();s.fort(c,x,B,340 if not A("цитадела") else 420,112 if not A("цитадела") else 140,"#9a9488",pick(r,"#a3312a","#2f4a78") if not A("нощната") else "#2a2a48");s.put()
    elif t=="Learning & Reading" or A("магьосниците","кръга на осемте","мъдреците"):
        base(w=420);c=s.ctx();mg=A("маги","магьос","осемте","аркан");s.hall(c,x,B,330,118,pick(r,"#b8ac98","#a8a4a0","#c0b090"),pick(r,"#4d5f78","#5f4a5a","#5a6a4a"),"#4a3a8a" if mg else pick(r,"#7a2a34","#2f4a78","#4a6a3a"));s.tower(c,x+190,B,52,196 if mg else 150,"#b0a8a0","#5a3a8a" if mg else "#4d5f78",0,True,3);s.put()
    elif t in("Entertainment",): base(w=400);c=s.ctx();s.hall(c,x,B,350,126,"#c8a884","#7a2f3a",pick(r,"#a3312a","#6a2a6a","#c0802a"));s.rect(c,x-60,B-66,120,10,"#a3312a");[s.lamp(c,x+q*70,B+8) for q in(-2.2,-1,1,2.2)];s.put();ppl=16
    elif t=="Guilds & Orders" or (t=="Goverment & Public" and not A("станция","старейшин","селската","кланиц","депо")): base(w=360);c=s.ctx();s.hall(c,x,B,300 if not A("съдебн") else 400,112,pick(r,"#b8ac98","#a89c94","#c4b08c","#b0a8a0"),pick(r,"#5c5a62","#7a3b34","#4d5f78","#5f6a4a"),pick(r,"#a3312a","#2f4a78","#4a6a3a","#c0802a","#5a3a6a"));s.put()
    elif t=="Adventure": base(w=0);c=s.ctx();[s.lamp(c,q*W,B+16) for q in(.2,.52,.84)];s.put();[s.glow(q*W,B-68,90,.45) for q in(.2,.52,.84)];ppl=2
    else: # таверни, дюкяни, домове
        inn=t=="Tavern & Inn";w=r.choice([210,250,280]) if inn else r.choice([130,160,190]);base(w=w+60);c=s.ctx();y=B
        s.timber(c,x,y,w,(130 if inn else 112)*(0.8 if village else 1),pick(r,"#e0d0a8","#d4bc90","#e4d8c0","#c8a880"),pick(r,"#8a4a35","#5c5a62","#7a3b34","#6a5a3a"),3 if inn and w<240 else 2,0,r.random()<.5)
        col=next((v for k,v in COL.items() if k in lo),pick(r,"#7a3b34","#3f5a78","#4f6a44","#6a4a7a"));s.sign(c,x+w/2+10,y-96,col)
        if t=="Shops & Markets" and not A("ковач"):s.stall(c,x-w/2-90,y+10,120,col)
        if A("конюш","станция","белия кон"):
            px=x-w/2-120;s.rect(c,px-60,y-54,120,8,"#6a4a30");s.poly(c,[(px-50,y-20),(px+50,y-20),(px+42,y-50),(px-42,y-50)],"#7a4a2c")
            for q in(-34,34):s.waterwheel(c,px+q,y-10,13)
        if A("ковач"):
            px=x-w/2-90;s.rect(c,px-46,y-60,92,60,"#5a5450");c.set_source_rgb(1,.55,.2);c.arc(px,y-22,19,math.pi,0);c.rectangle(px-19,y-22,38,22);c.fill()
        s.lamp(c,x-w/2-26,y+14);s.lamp(c,x+w/2+74,y+18);s.put()
        if A("ковач"):s.glow(x-w/2-90,y-20,80,.5)
        if s.lit:
            s.glow(x,y-24,150,.32);s.glow(x-w/2-26,y-70,60,.4);s.glow(x+w/2+74,y-66,60,.4)
    if ppl:s.people(ppl)
    return s
