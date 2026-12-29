# Gera public/tex.webp: 12 materiais que se repetem (R,G = normal, B = altura). Uso: python3 tools/texturas.py
import numpy as np, os
from PIL import Image
n=512; Y,X=np.mgrid[0:n,0:n]/n; F=np.fft.fftfreq(n)*n; fx,fy=np.meshgrid(F,F); rs=np.random.RandomState
def nz(seed,f0,sl=2.0,ax=1,ay=1,hi=None): # ruído periódico: energia a partir de f0
    w=np.fft.fft2(rs(seed).randn(n,n)); r=np.sqrt((fx/ax)**2+(fy/ay)**2); a=np.where(r<f0*.5,0,1/np.maximum(r,1)**sl); 
    if hi: a=a*np.exp(-(r/hi)**2)
    return nm(np.fft.ifft2(w*a).real)
def nm(a):
    l,h=np.percentile(a,[1,99]); return np.clip((a-l)/(h-l),0,1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def warp(a,s,k,f=3): 
    u=(nz(s,f,2.4)-.5)*k; v=(nz(s+1,f,2.4)-.5)*k; return a[((Y+v)*n).astype(int)%n,((X+u)*n).astype(int)%n]
def vor(seed,c,jit=.9,sx=1): # d1, d2, id
    r=rs(seed); cy=c; cx=int(c*sx); P=(np.stack(np.mgrid[0:cy,0:cx],-1)+.5+(r.rand(cy,cx,2)-.5)*jit); I=r.rand(cy,cx); gy,gx=Y*cy,X*cx; iy,ix=gy.astype(int),gx.astype(int); d1=np.full((n,n),9.);d2=d1.copy();k=np.zeros((n,n))
    for a in (-2,-1,0,1,2):
        for b in (-2,-1,0,1,2):
            jy,jx=(iy+a),(ix+b); p=P[jy%cy,jx%cx]; d=np.hypot(p[...,0]+(jy-jy%cy)-gy,p[...,1]+(jx-jx%cx)-gx); m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); k=np.where(m,I[jy%cy,jx%cx],k); d1=np.where(m,d,d1)
    return d1,d2,k
def lines(seed,q,L=(.05,.3),ang=None,w=1): # riscos finos
    r=rs(seed); im=np.zeros((n,n))
    for _ in range(q):
        x,y=r.rand(2)*n; a=r.rand()*6.28 if ang is None else ang+r.randn()*.12; l=r.uniform(*L)*n; t=np.arange(0,l,.5); c=r.randn()*.004; b=a+c*t; v=r.uniform(.3,1); yy=(y+np.cumsum(np.sin(b))*.5); xx=(x+np.cumsum(np.cos(b))*.5); f=np.sin(t/l*3.14)
        for o in range(w): np.maximum.at(im,((yy+o).astype(int)%n,xx.astype(int)%n),v*f)
    return im
def blur(a,s): return np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*(np.pi*s/n)**2*(fx**2+fy**2))).real
L=[]
# 0 tecido: trama + dobras + fiapos
u,v=X*56,Y*56; over=((u.astype(int)+v.astype(int))%2)==0; wv=np.where(over,np.abs(np.sin(np.pi*u))**.6*(.65+.35*np.abs(np.sin(np.pi*v))),np.abs(np.sin(np.pi*v))**.6*(.65+.35*np.abs(np.sin(np.pi*u)))); 
L.append((.30*warp(wv,1,.02)+.5*nz(3,2,2.6)+.12*nz(4,40,1)+.1*blur(lines(5,60,w=1),.7),6))
# 1 pele: poros, dobras finas, rugas, verrugas, veias
d1,d2,_=vor(11,46,.95); cel=warp(ss(.0,.22,d2-d1),12,.05); p1,_,k=vor(13,22,1); wart=np.where(k>.82,ss(.42,.1,p1),0); ve=1-np.abs(nz(14,3,2.2)-.5)*2; ve=ss(.93,1,ve); wr=1-np.abs(nz(16,5,1.9,1,2.6)-.5)*2; wr=ss(.86,1,wr)
L.append((.26*cel+.45*nz(15,3,2.3)+.26*wart+.16*blur(ve,2)-.2*blur(wr,1.2),6.5))
# 2 osso: poroso, fissuras
d1,d2,_=vor(21,7,1); cr=warp(ss(.035,0,d2-d1),22,.12)*ss(.45,.6,nz(25,2,2.5)); q1,_,k=vor(23,40,1); pit=np.where(k>.6,ss(.34,.1,q1),0)
L.append((.5*nz(24,3,2.1,1,3)-.55*blur(cr,1)-.25*pit+.1*nz(26,50,1),6))
# 3 metal: amassado, riscos, corrosão
q1,_,k=vor(31,9,1); dent=np.where(k>.55,ss(.5,0,q1),0); ru=ss(.62,.8,nz(33,5,1.7))
L.append((.42*nz(32,2,2.8)-.22*blur(dent,3)-.4*blur(lines(34,150),.6)+.24*ru*nz(35,30,.8),5))
# 4 couro: grãos + vincos
d1,d2,k=vor(41,30,1); g=warp(ss(0,.3,d2-d1)*(.7+.3*k),42,.05); wr=ss(.88,1,1-np.abs(nz(43,3,2.1)-.5)*2)
L.append((.42*g+.35*nz(44,3,2.3)-.42*blur(wr,1.4)-.2*blur(lines(45,40),.7),7))
# 5 cabelo/palha: fios
L.append((.6*warp(nz(51,14,1.1,1,.035),52,.03)+.35*warp(nz(53,5,1.6,1,.06),54,.04),9))
# 6 madeira: veios, nós, rachaduras
r=np.hypot((X-.3+.5)%1-.5,((Y-.6+.5)%1-.5)*.35); kn=np.exp(-(r/.05)**2); f=nz(61,2,2.6,1,.18)*7+kn*2.4; ring=np.abs((f%1)*2-1); crk=ss(.8,.95,nz(63,9,1.5,1,.05))
L.append((.34*ring+.34*nz(62,24,1.1,1,.03)-.55*blur(crk,.8)+.2*nz(64,3,2.4),8))
# 7 pedra: placas lascadas, trincas
d1,d2,k=vor(71,6,1); fac=warp(k,72,.1); d3,d4,k2=vor(73,15,1); cr=warp(ss(.05,0,d2-d1),74,.1)
q1,_,k3=vor(78,34,1); pt=np.where(k3>.72,ss(.4,.1,q1),0); cr=cr*ss(.42,.62,nz(79,2,2.2))
L.append((.55*nz(75,2,1.7)+.16*blur(fac,3)+.1*blur(warp(k2,76,.06),1.2)-.3*blur(cr,.8)-.16*blur(pt,.6)+.18*nz(77,40,.9),9))
# 8 terra: torrões e pedrinhas
d1,d2,k=vor(81,20,1); peb=np.where(k>.62,np.sqrt(np.clip(1-(d1/(.2+k*.22))**2,0,1)),0); d1,_,k=vor(82,46,1); p2=np.where(k>.7,np.sqrt(np.clip(1-(d1/.36)**2,0,1)),0)
L.append((.45*nz(83,2,1.8)+.36*blur(peb,.8)+.17*blur(p2,.6)+.12*nz(84,50,.8),9))
# 9 relva: tufos e folhas curtas
im=np.zeros((n,n)); r=rs(91)
for i in range(5200):
    x,y=r.rand(2)*n; a=r.rand()*6.28; l=r.uniform(10,30); c=r.randn()*.05; h=.25+.75*i/5200
    for t in np.arange(0,l,.5):
        b=a+c*t; x+=np.cos(b)*.5; y+=np.sin(b)*.5; w=1.7*(1-t/l)+.4; o=int(np.ceil(w))
        for q in range(-o,o+1):
            if abs(q)<=w: im[int(y+np.cos(b)*q)%n,int(x-np.sin(b)*q)%n]=h*(1-.35*abs(q)/w)*(.55+.45*t/l)
L.append((.75*blur(im,.6)+.3*nz(92,3,2.2),8))
# 10 concreto: grão, bolhas, trincas, escorridos
q1,_,k=vor(101,26,1); hole=np.where(k>.8,ss(.3,.12,q1),0); d1,d2,_=vor(102,4,1); cr=warp(ss(.022,0,d2-d1),103,.16)*ss(.4,.55,nz(104,2,2.4))
L.append((.42*nz(105,2,1.9)+.12*nz(106,60,.6)-.3*hole-.6*blur(cr,.9)-.15*blur(lines(107,60),.6),6))
# 11 liso: plástico e esmalte com marcas de uso
L.append((.6*nz(111,2,3)-.35*blur(lines(112,110),.6)+.08*nz(113,40,1),3))
A=np.zeros((n*3,n*4,3),np.uint8)
for i,(h,k) in enumerate(L):
    h=nm(h); gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; l=np.sqrt(gx**2+gy**2+1); o=np.stack([-gx/l*.5+.5,-gy/l*.5+.5,h],-1); A[(i//4)*n:(i//4+1)*n,(i%4)*n:(i%4+1)*n]=(o*255+.5).astype(np.uint8)
d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','tex.webp'); Image.fromarray(A).save(d,quality=86,method=5); print(os.path.getsize(d)//1024,'KB')
if os.environ.get('PV'): Image.fromarray(np.concatenate([A[...,2]//1,((A[...,0]*.6+A[...,1]*.4)).astype(np.uint8)],0)).resize((1400,2100)).save(os.environ['PV'],quality=85)
