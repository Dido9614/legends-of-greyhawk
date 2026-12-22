import cairocffi as C, math, random, numpy as np, cv2
W,H=1280,1600;R=random.Random(11);S=C.ImageSurface(C.FORMAT_ARGB32,W,H);c=C.Context(S)
def rg(h,a=1):return tuple(int(h[i:i+2],16)/255 for i in(1,3,5))+(a,)
def lin(x0,y0,x1,y1,*st):
    g=C.LinearGradient(x0,y0,x1,y1);[g.add_color_stop_rgba(p,*rg(h,a)) for p,h,a in st];return g
def rad(x,y,r,*st):
    g=C.RadialGradient(x,y,0,x,y,r);[g.add_color_stop_rgba(p,*rg(h,a)) for p,h,a in st];return g
# нощна гора и луна
c.set_source(lin(0,0,0,H,(0,"#141a30",1),(.45,"#33456a",1),(.7,"#6b7f94",1),(1,"#2a2a2c",1)));c.paint()
c.set_source(rad(900,330,620,(0,"#dfe8ee",.75),(.25,"#a9bccb",.35),(1,"#33456a",0)));c.paint()
c.set_source(lin(790,220,1000,450,(0,"#fbf7e4",1),(1,"#cfd3cc",1)));c.arc(900,330,118,0,7);c.fill()
for x,y,r in((862,300,24),(930,372,32),(938,282,14)):c.set_source_rgba(*rg("#a8b0ae",.45));c.arc(x,y,r,0,7);c.fill()
def tree(x,w,col,seed):
    r=random.Random(seed)
    def br(x,y,l,a,w):
        if l<16:return
        ex,ey=x+math.cos(a)*l,y+math.sin(a)*l;nx,ny=-math.sin(a),math.cos(a);c.move_to(x+nx*w/2,y+ny*w/2);c.line_to(ex+nx*w*.34,ey+ny*w*.34);c.line_to(ex-nx*w*.34,ey-ny*w*.34);c.line_to(x-nx*w/2,y-ny*w/2);c.close_path();c.fill()
        c.arc(ex,ey,w*.34,0,7);c.fill()
        br(ex,ey,l*r.uniform(.68,.82),a+r.uniform(-.3,.12),w*.68);br(ex,ey,l*r.uniform(.5,.7),a+r.choice((-1,1))*r.uniform(.45,.95),w*.5)
    c.set_source_rgba(*rg(col));br(x,1130,300,-math.pi/2+r.uniform(-.08,.08),w)
for i in range(9):tree(60+i*150+R.uniform(-30,30),30,"#56697f",i)
c.set_source(lin(0,700,0,1150,(0,"#8fa2b0",0),(1,"#9fb0ba",.65)));c.rectangle(0,700,W,460);c.fill()
for i,x in enumerate((40,230,1120,1260)):tree(x,66,"#1a2030",30+i)
# земя
c.move_to(0,1080);c.curve_to(300,1010,900,1040,W,1100);c.line_to(W,H);c.line_to(0,H);c.close_path();c.set_source(lin(0,1040,0,H,(0,"#54543f",1),(.4,"#34352a",1),(1,"#17181a",1)));c.fill()
for _ in range(520):
    x,y=R.uniform(0,W),R.uniform(1080,H);z=(y-1000)/420;c.set_source_rgba(*rg(R.choice(["#7a7850","#5a5c3a","#2a2c22","#8a5a34"]),.55));c.set_line_width(2.4*z+.6);c.move_to(x,y);c.curve_to(x+4*z,y-14*z,x+R.uniform(-14,14)*z,y-26*z,x+R.uniform(-24,24)*z,y-36*z);c.stroke()
c.save();c.translate(640,1370);c.scale(1,.24);c.set_source(rad(0,0,600,(0,"#08080a",.9),(.7,"#08080a",.6),(1,"#08080a",0)));c.arc(0,0,600,0,7);c.fill();c.restore()
OUT="#241d1a"
def bone(x,y,l,a,w,t="#e6dcc0"):
    c.save();c.translate(x,y);c.rotate(a)
    def path():
        h=l/2;k=w*.72;c.new_path();c.move_to(-h+k,-w*.42);c.curve_to(-h*.4,-w*.27,h*.4,-w*.27,h-k,-w*.42)
        c.arc(h-k*.2,-w*.48,k*.78,math.pi*1.08,math.pi*2.42);c.arc(h-k*.2,w*.48,k*.78,-math.pi*.42,math.pi*.92)
        c.curve_to(h*.4,w*.27,-h*.4,w*.27,-h+k,w*.42);c.arc(-h+k*.2,w*.48,k*.78,math.pi*.08,math.pi*1.42);c.arc(-h+k*.2,-w*.48,k*.78,math.pi*.58,math.pi*1.92);c.close_path()
    path();c.set_source_rgba(*rg(OUT));c.set_line_width(13);c.set_line_join(C.LINE_JOIN_ROUND);c.stroke()
    up=math.cos(a)>=0;path();L=[(0,"#fdf8e6",1),(.42,t,1),(1,"#77694f",1)];c.set_source(lin(0,-w if up else w,0,w if up else -w,*L));c.fill_preserve();c.save();c.clip()
    for _ in range(7):
        q=R.uniform(-l*.36,l*.36);c.set_source_rgba(*rg("#5a4c38",.5));c.set_line_width(2.4);c.move_to(q,R.uniform(-w*.2,w*.2));c.rel_line_to(R.uniform(14,46),R.uniform(-3,3));c.stroke()
    for s in(-1,1):c.set_source_rgba(*rg("#6a5a44",.45));c.arc(s*(l/2-w*.3),0,w*.17,0,7);c.fill()
    c.restore();c.restore()
def rib(x,y,r,a0,a1,w,flip=1):
    c.save();c.translate(x,y);c.scale(flip,1);c.set_line_cap(C.LINE_CAP_ROUND)
    for ww,col,d in((w+13,OUT,0),(w,"#b7a987",0),(w*.45,"#f2ead0",-w*.18)):c.set_line_width(ww);c.set_source_rgba(*rg(col));c.arc(0,0,r+d*-1,a0,a1);c.stroke()
    c.restore()
# вила на заден план
c.save();c.translate(1010,1290);c.rotate(.2)
for ww,col in((34,OUT),(21,"#7a5434"),(7,"#b08858")):c.set_line_width(ww);c.set_source_rgba(*rg(col));c.move_to(0,60);c.line_to(0,-560);c.stroke()
for ww,col in((25,OUT),(13,"#7d8790"),(4,"#dfe7ea")):
    c.set_line_width(ww);c.set_line_cap(C.LINE_CAP_ROUND);c.set_source_rgba(*rg(col))
    for d in(-78,0,78):c.move_to(0,-560);c.curve_to(d*.4,-580,d,-590,d,-640);c.line_to(d*1.04,-790);c.stroke()
c.restore()
for i in range(5):rib(330+i*52,1290-i*14,205-i*8,math.pi*1.02,math.pi*1.62,21)
for i in range(4):rib(930-i*50,1300-i*10,185,math.pi*1.02,math.pi*1.6,20,-1)
for b in((300,1340,430,-.12,50),(960,1350,460,.18,52),(480,1250,430,.55,48),(850,1240,430,-.62,48),(640,1300,560,.04,54),(250,1250,280,-.9,38),(1050,1270,270,1.05,36)):bone(*b)
# череп
c.save();c.translate(630,1010);c.rotate(-.1);c.scale(1.28,1.28)
def sk():
    c.new_path();c.move_to(-150,20);c.curve_to(-172,-110,-90,-196,10,-196);c.curve_to(120,-196,182,-108,160,22);c.curve_to(158,58,140,70,134,92);c.curve_to(130,118,96,120,88,140);c.line_to(82,196);c.curve_to(40,214,-36,214,-74,196);c.line_to(-82,140);c.curve_to(-92,118,-124,118,-128,90);c.curve_to(-134,66,-148,56,-150,20);c.close_path()
sk();c.set_source_rgba(*rg(OUT));c.set_line_width(12);c.stroke();sk();c.set_source(rad(60,-110,330,(0,"#fffbea",1),(.45,"#e6dcc0",1),(.8,"#a8987a",1),(1,"#6d5f4a",1)));c.fill_preserve();c.save();c.clip()
c.set_source(lin(-170,0,-40,0,(0,"#3c3350",.55),(1,"#3c3350",0)));c.paint();c.set_source(lin(0,90,0,210,(0,"#5a4a38",0),(1,"#5a4a38",.5)));c.paint();c.restore()
D=lambda:rad(0,10,64,(0,"#050507",1),(.75,"#15100f",1),(1,"#3a2c24",1))
for x,y,rx,ry,a in((-66,18,50,46,.14),(72,18,52,47,-.14)):
    c.save();c.translate(x,y);c.rotate(a);c.scale(1,ry/rx);c.set_source_rgba(*rg("#7c6c52",.8));c.arc(0,-3,rx+9,0,7);c.fill();c.set_source(D());c.arc(0,0,rx,0,7);c.fill();c.restore()
c.set_source_rgba(*rg("#120d0c"));c.move_to(4,62);c.curve_to(-20,84,-26,112,-14,116);c.curve_to(-6,118,0,108,4,104);c.curve_to(8,108,16,118,24,115);c.curve_to(34,110,28,84,4,62);c.fill()
for i in range(8):
    x=-66+i*18.4;c.new_path();c.move_to(x,150);c.line_to(x+16,150);c.curve_to(x+17,176,x+15,198,x+8,200);c.curve_to(x+1,198,x-1,176,x,150);c.close_path()
    if i==5:c.set_source_rgba(*rg("#120d0c"));c.fill();continue
    c.set_source(lin(0,150,0,200,(0,"#c9b98f",1),(.5,"#f7efd6",1)));c.fill_preserve();c.set_source_rgba(*rg("#3a2c24"));c.set_line_width(3);c.stroke()
c.set_source_rgba(*rg("#4a3c30"));c.set_line_width(4)
for P in(((60,-190),(48,-160),(66,-140),(54,-112),(72,-92)),((66,-140),(88,-128)),((-140,-30),(-118,-44),(-108,-30))):
    c.move_to(*P[0]);[c.line_to(*p) for p in P[1:]];c.stroke()
c.restore()
# фермерска сламена шапка, килната върху черепа
c.save();c.translate(655,800);c.rotate(-.2);c.scale(1.2,1.2)
def brim():c.new_path();c.move_to(-262,38);c.curve_to(-200,-34,190,-42,268,22);c.curve_to(240,82,90,74,0,80);c.curve_to(-110,86,-230,92,-262,38);c.close_path()
def crown():c.new_path();c.move_to(-132,18);c.curve_to(-128,-104,-92,-150,-10,-146);c.curve_to(84,-150,124,-100,134,12);c.curve_to(60,40,-60,44,-132,18);c.close_path()
for f in(brim,crown):
    f();c.set_source_rgba(*rg(OUT));c.set_line_width(13);c.stroke();f();c.set_source(lin(-200,60,180,-140,(0,"#6d4c26",1),(.5,"#c2934a",1),(1,"#efcf86",1)));c.fill_preserve();c.save();c.clip();c.set_line_width(3)
    for i in range(60):
        c.set_source_rgba(*rg(R.choice(["#7a5626","#f6dfa0","#946a30"]),.5));y=-150+i*4.2;c.move_to(-280,y+20);c.curve_to(-100,y+38,100,y+34,280,y+8);c.stroke()
    for i in range(70):x=-280+i*8;c.set_source_rgba(*rg("#5e421e",.3));c.move_to(x,-160);c.line_to(x+22,100);c.stroke()
    c.restore()
c.new_path();c.move_to(-133,16);c.curve_to(-60,44,60,40,135,10);c.line_to(130,-26);c.curve_to(60,4,-60,8,-131,-20);c.close_path();c.set_source(lin(-130,0,130,0,(0,"#1c2a22",1),(.6,"#4f6b46",1),(1,"#33492f",1)));c.fill_preserve();c.set_source_rgba(*rg(OUT));c.set_line_width(5);c.stroke()
c.set_line_width(5)
for x,y,dx,dy in((-250,50,-40,18),(-226,66,-30,30),(255,40,38,18),(236,56,26,28)):c.set_source_rgba(*rg("#c2934a"));c.move_to(x,y);c.line_to(x+dx,y+dy);c.stroke()
c.restore()
for b in((420,1430,470,.16,56),(880,1440,440,-.24,56),(650,1385,360,-.05,46),(200,1455,210,.6,34),(1110,1480,220,-.5,34)):bone(*b)
for _ in range(90):
    x=R.uniform(0,W);y=R.uniform(1450,H+10);z=1.6;c.set_source_rgba(*rg(R.choice(["#2c2e22","#4a4a30","#15161a"]),.95));c.set_line_width(5);c.move_to(x,y+20);c.curve_to(x,y-20,x+R.uniform(-20,20),y-50,x+R.uniform(-46,46),y-80);c.stroke()
a=np.frombuffer(S.get_data(),np.uint8).reshape(H,W,4)[:,:,:3].copy();a=cv2.edgePreservingFilter(a,flags=1,sigma_s=9,sigma_r=.18).astype(np.float32)
n=cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,(H,W)).astype(np.float32),(0,0),1.6)*16;yy,xx=np.mgrid[0:H,0:W];v=1-.34*(((xx/W-.5)*1.8)**4+((yy/H-.5)*1.7)**4)
a=(a+n[...,None])*v[...,None];cv2.imwrite("grol.png",cv2.resize(np.clip(a,0,255).astype(np.uint8),(640,800),interpolation=cv2.INTER_AREA))
