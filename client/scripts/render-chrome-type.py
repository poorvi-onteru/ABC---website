# Renders the chrome letters used by the home headline (Archivo Extended Heavy, shaded as polished chrome).
import numpy as np, cv2, sys, os
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
from fontTools.ttLib import TTFont
FONT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'fonts','archivo-extended-heavy.ttf')
tt=TTFont(FONT); UPM=tt['head'].unitsPerEm; CAP=tt['OS/2'].sCapHeight/UPM
SC=2                      # final images are 2x the 453px-tall cell
CELL_H=453*SC; BASE=382*SC; PAD=6*SC; EM=435
CAPT=300*SC               # cap height we want in the cell
SIZE=CAPT/CAP
font=ImageFont.truetype(FONT,int(round(SIZE)))
TRACK=0.035*EM*SC         # extra advance per glyph
RS=[(0,(10,12,16)),(.10,(40,44,50)),(.22,(96,101,109)),(.36,(176,182,191)),(.48,(236,240,245)),(.56,(255,255,255)),(.66,(190,196,205)),(.78,(110,116,125)),(.90,(58,62,69)),(1,(150,156,165))]
RB=[(0,(4,10,34)),(.10,(14,30,86)),(.22,(36,70,170)),(.36,(88,128,235)),(.48,(176,208,255)),(.56,(245,250,255)),(.66,(120,160,245)),(.78,(52,92,205)),(.90,(24,48,130)),(1,(86,126,225))]
def ramp(t,R):
    t=np.clip(t,0,1); xs=[p for p,_ in R]; o=np.zeros(t.shape+(3,),np.float32)
    for c in range(3): o[...,c]=np.interp(t,xs,[v[c] for _,v in R])
    return o
def glyph_mask(ch):
    adv=font.getlength(ch)
    W=int(adv+PAD*2+TRACK+40); 
    im=Image.new('L',(W,CELL_H),0); d=ImageDraw.Draw(im)
    d.text((PAD,BASE),ch,font=font,fill=255,anchor='ls')
    return np.array(im).astype(np.float32)/255., adv
def shade(m,R,w):
    """m: soft mask 0..1 at working res; returns rgb float"""
    b=m>0.5
    dist=ndi.distance_transform_edt(b)
    t=np.clip(dist/w,0,1)
    h=np.sqrt(1-(1-t)**2)*w
    h=cv2.GaussianBlur(h.astype(np.float32),(0,0),w*0.10)
    gy,gx=np.gradient(h)
    nl=np.sqrt(gx*gx+gy*gy+1.0); nx,ny=-gx/nl,-gy/nl
    H,W=m.shape
    yy=np.linspace(0,1,H,dtype=np.float32)[:,None]*np.ones((1,W),np.float32)
    # light from the top left: edges that face it go bright, the opposite ones go dark
    tone=0.52 - ny*0.62 - nx*0.30
    flat=np.clip((dist-w*0.9)/(w*0.4),0,1)
    body=0.44+0.12*np.cos((yy-0.50)*np.pi*3.0)   # a soft horizon line in the middle of the letter
    tone=tone*(1-flat)+body*flat
    col=ramp(tone,R)
    rim=np.clip(1-dist/(w*0.16),0,1)[...,None]
    col=col*(1-rim*0.8)
    return col
def build(ch,R,out):
    m,adv=glyph_mask(ch)
    w=CAPT*0.075
    # 3D thickness: an offset darker copy behind
    mm=cv2.GaussianBlur(m,(0,0),1.0)
    dx,dy=int(0.012*CAPT),int(0.022*CAPT)
    back=np.zeros_like(m)
    for k in range(1,max(dx,dy)+1):
        sx=int(round(dx*k/max(dx,dy))); sy=int(round(dy*k/max(dx,dy)))
        M=np.float32([[1,0,sx],[0,1,sy]]); back=np.maximum(back,cv2.warpAffine(mm,M,(m.shape[1],m.shape[0])))
    front=shade(mm,R,w)
    side=ramp(np.full(m.shape,0.06,np.float32)+0.10*np.linspace(0,1,m.shape[0],dtype=np.float32)[:,None],R)
    a_f=mm[...,None]; a_b=np.clip(back-mm,0,1)[...,None]
    rgb=front*a_f+side*(a_b*(1-a_f))
    alpha=np.clip(mm+ (back-mm).clip(0,1),0,1)
    # trim columns to the advance + margins
    Wc=int(round(adv+TRACK+PAD*2)); 
    rgb=rgb[:,:Wc]; alpha=alpha[:,:Wc]
    # downsample 2x -> final at SC (keep 2x): leave as is
    rgba=np.dstack([rgb[:,:,::-1],alpha*255]).clip(0,255).astype(np.uint8)
    cv2.imwrite(out,rgba)
    return Wc/SC
if __name__=='__main__':
    # Re-renders public/chrome-type. Usage: python3 scripts/render-chrome-type.py "WEDONTAVISLC.\u2019" "CLOSE"
    # (first argument: silver characters, second: blue accent characters). Paste the printed widths into WIDTHS in HeroHeading.tsx.
    from PIL import Image
    out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','client','public','chrome-type'); os.makedirs(out,exist_ok=True)
    widths={}
    for pre,chars,R in (('s',sys.argv[1].encode().decode('unicode_escape'),RS),('b',sys.argv[2],RB)):
        for ch in chars:
            gid=f"{pre}-{ord(ch):04x}"; tmp=os.path.join(out,gid+'.png'); widths[gid]=round(build(ch,R,tmp))
            Image.open(tmp).save(os.path.join(out,gid+'.webp'),quality=92,method=6); os.remove(tmp)
    print(widths)
