import numpy as np,json,io,base64
from PIL import Image,ImageDraw
from scipy import ndimage as nd
G='/home/user/gemini-cikti/';D0='/home/claude/dedemin-lokantasi/dev/sahneler/lokanta/'
W,H=400,300;S=W/1200
ld=lambda p:np.asarray(Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS)).astype(float)/255
imgs=[ld(D0+'bos.jpg')]+[ld(G+f'reno{k}.png') for k in range(1,9)]
hp=lambda X:X-np.stack([nd.gaussian_filter(X[...,c],4) for c in range(3)],2)
def diff(k):
  A,B=imgs[k],imgs[k-1];d=np.abs(A-B).sum(2);loc=np.maximum(0,d-nd.gaussian_filter(d,25))
  Dm=nd.gaussian_filter(loc+1.5*np.abs(hp(A)-hp(B)).sum(2),1.5)
  thr=np.percentile(Dm,75);Dn=np.clip((Dm-thr)/(np.percentile(Dm,98)-thr),0,1)
  m=nd.binary_dilation(Dn>.25,iterations=5);return m.astype(float)
def roi(shapes):
  im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im)
  for s in shapes:
    if s[0]=='r':d.rectangle([v*S for v in s[1]],fill=255)
    elif s[0]=='e':x,y,r=s[1];d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],fill=255)
    else:d.polygon([(x*S,y*S) for x,y in s[1]],fill=255)
  return np.asarray(im).astype(float)/255
L=[(608,470),(940,505),(710,610),(1135,745)]
F=[(636,470),(975,495),(760,600),(1080,715)]
R={1:(roi([('r',[0,0,1200,215]),('r',[880,0,1200,160])]),True),
   2:(roi([('e',(x,y,75)) for x,y in L]),True),
   3:(roi([('r',[235,320,430,545])]),True),
   4:(roi([('r',[880,120,1200,900]),('p',[(700,900),(880,560),(1200,560),(1200,900)])]),True),
   5:(roi([('p',[(330,605),(850,605),(1010,880),(270,880)])]),False),
   6:(roi([('p',[(50,470),(440,470),(440,835),(60,860)])]),False),
   7:(roi([('e',(x,y,70)) for x,y in F]),True),
   8:(roi([('r',[135,245,245,392])]),False)}
cum=np.zeros((H,W));out={}
for k in range(1,9):
  r,useDiff=R[k];m=r*diff(k) if useDiff else r
  m=nd.gaussian_filter(m,2.2);cum=np.clip(np.maximum(cum,np.clip(m*1.5,0,1)),0,1)
  a=(cum*255).astype(np.uint8);b=io.BytesIO()
  Image.fromarray(np.stack([np.full_like(a,255),a],2),'LA').save(b,'PNG',optimize=True)
  out[f'mk:rm{k}']='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
  b=io.BytesIO();Image.open(G+f'reno{k}.png').convert('RGB').resize((1200,900),Image.LANCZOS).save(b,'WEBP',quality=74,method=6)
  out[f'mk:ri{k}']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
  print(k,round(cum.mean(),3),len(out[f'mk:ri{k}'])//1024,'KB')
  # önizleme: dolu üstüne
  A=Image.open(D0+'dolu.jpg').convert('RGB').resize((600,450));Bi=Image.open(G+f'reno{k}.png').convert('RGB').resize((600,450))
  Image.composite(Bi,A,Image.fromarray(a).resize((600,450))).save(f'pv{k}.jpg',quality=80)
json.dump(out,open('renoimg.json','w'))
