import numpy as np,json,io,base64
from PIL import Image
from scipy import ndimage as nd
G='/home/user/gemini-cikti/'
N={'ocak':'arayuz1-ocak','tabak':'arayuz2-tabak','zil':'arayuz3-zil','sikke':'arayuz4-sikke','defter':'arayuz5-defter','anahtar':'arayuz6-anahtar','cekmece':'arayuz7-cekmece','kum':'arayuz8-kumsaati'}
out={};sheet=Image.new('RGBA',(8*200,200),(60,110,60,255))
for i,(k,f) in enumerate(N.items()):
  im=Image.open(G+f+'.png').convert('RGB');a=np.asarray(im).astype(int)
  near=a.min(2)>222;lab,n=nd.label(near)
  border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
  bg=np.isin(lab,list(border))
  bg=nd.binary_opening(bg,iterations=1)
  alpha=1-nd.gaussian_filter(bg.astype(float),1.2)
  # bg'ye yakın açık gri gölge: hafif şeffaf yap
  wh=np.clip((a.min(2)-170)/80,0,1);soft=nd.binary_dilation(bg,iterations=14)&~bg
  alpha=np.where(soft,np.minimum(alpha,1-wh*0.85),alpha)
  rgba=np.dstack([a,(np.clip(alpha,0,1)*255).astype(int)]).astype(np.uint8)
  I=Image.fromarray(rgba,'RGBA');bb=I.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
  I=I.crop(bb);s=max(I.size);C=Image.new('RGBA',(s,s),(0,0,0,0));C.paste(I,((s-I.size[0])//2,(s-I.size[1])//2));C=C.resize((192,192),Image.LANCZOS)
  b=io.BytesIO();C.save(b,'WEBP',quality=82,method=6);out['mk:ui_'+k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
  sheet.alpha_composite(C,(i*200+4,4));print(k,len(b.getvalue())//1024,'KB')
sheet.convert('RGB').save('icons.jpg',quality=85);json.dump(out,open('icons.json','w'))
