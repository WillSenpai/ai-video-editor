import sys, numpy as np
from PIL import Image as I, ImageDraw, ImageFilter, ImageChops, ImageEnhance
W,H=900,1380
def testa(dx,dy,rot=0,s=0.75):
    t=I.open('assets/podio-grezzo2.png'); a=np.array(t).astype(float)
    r,g,b=a[...,0],a[...,1],a[...,2]; lim=(r+b)/2; a[...,1]=np.where(g>lim,lim,g)
    A=I.fromarray(a[...,3].astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    c=I.fromarray(a[...,:3].astype(np.uint8))
    c=ImageEnhance.Color(c).enhance(0.8); c=ImageEnhance.Brightness(c).enhance(1.04)
    R,G,B=c.split(); c=I.merge('RGB',(R.point(lambda v:v*0.93),G,B.point(lambda v:min(255,v*1.06)))); c.putalpha(A)
    c=c.resize((round(c.width*s),round(c.height*s)),I.LANCZOS)
    if rot: c=c.rotate(rot,resample=I.BICUBIC,expand=False)
    L=I.new('RGBA',(W,H),(0,0,0,0)); L.alpha_composite(c,(178+dx,-13+dy)); return L
def busto(poly):
    bu=I.open('assets/p-busto.png')
    nm=I.new('L',(W,H),0); ImageDraw.Draw(nm).polygon(poly,fill=255)
    bs=bu.copy(); bs.putalpha(ImageChops.multiply(bu.getchannel('A'),ImageChops.invert(nm.filter(ImageFilter.GaussianBlur(1.5))))); return bs
BIG=[(420,0),(700,0),(700,290),(660,330),(620,365),(560,382),(480,375),(440,345),(420,300)]
def comp(L,bs):
    bg=I.new('RGBA',(W,H),(16,19,26,255)); bg.alpha_composite(L); bg.alpha_composite(bs); bg.alpha_composite(I.open('assets/p-braccio.png'))
    return bg.convert('RGB')
def busto2():
    bs=busto(BIG); a=np.array(bs).astype(float); r,g,b,A=a[...,0],a[...,1],a[...,2],a[...,3]
    z=np.zeros((H,W),bool); z[340:420,440:680]=True
    pelle=z&(A>0)&(r>80)&(r-g>12)&(r-g<100)&(b<g+20)
    m=np.array(I.fromarray((pelle*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))).astype(float)/255
    a[...,3]=A*(1-m); return I.fromarray(a.astype(np.uint8))
def grezzo_con_collo():
    g=I.open('assets/podio-grezzo2.png'); o=I.open('fonti/trump-podio-2025.jpg').convert('RGB').crop((560,0,1300,800))
    pts=[(x+150,y+350) for x,y in [(85,140),(290,150),(272,200),(228,252),(172,256),(128,205)]]
    m=I.new('L',g.size,0); ImageDraw.Draw(m).polygon(pts,fill=255); m=m.filter(ImageFilter.GaussianBlur(2))
    a=np.array(g).astype(float); ma=np.array(m).astype(float)
    orig=np.array(o).astype(float)
    use=ma>a[...,3]
    a[use,:3]=orig[use]; a[...,3]=np.maximum(a[...,3],ma)
    return I.fromarray(a.astype(np.uint8))
_old_open=I.open
def testa2(dx,dy,rot=0,s=0.75):
    g=grezzo_con_collo(); g.save('assets/podio-grezzo3.png')
    src=I.open; 
    import seria
    I.open=lambda p,*k: _old_open('assets/podio-grezzo3.png') if p=='assets/podio-grezzo2.png' else _old_open(p,*k)
    try: return testa(dx,dy,rot,s)
    finally: I.open=_old_open
def busto3():
    bs=busto(BIG); a=np.array(bs).astype(float); r,g,b,A=a[...,0],a[...,1],a[...,2],a[...,3]
    z=np.zeros((H,W),bool); z[340:405,440:680]=True
    pelle=z&(A>0)&(r>100)&(g>60)&(r-g>18)&(r-g<90)&(b<g+35)
    m=np.array(I.fromarray((pelle*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))).astype(float)/255
    a[...,3]=A*(1-m); return I.fromarray(a.astype(np.uint8))
