import numpy as np, cv2, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import chrome_font_layout as rf
from scipy import ndimage as ndi
im=cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)),'chrome-alphabet-sheet.png')); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
SC=rf.SC; CELL_H=rf.CELL_H; BASE=rf.BASE; PAD=rf.PAD; CAPT=rf.CAPT
ROWS={'U1':((240,330),"ABCDEFGHIJKLM"),'U2':((352,438),"NOPQRSTUVWXYZ"),'D':((840,925),list("1234567890.,?!&"))}
def comps(a,b,chars):
    m=(g[a:b]<200); lab,n=ndi.label(cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8)))
    its=[]
    for i,o in enumerate(ndi.find_objects(lab)):
        if (lab[o]==i+1).sum()>40: its.append((o[1].start,o[1].stop))
    its.sort(); return dict(zip(chars,its))
def row_info(rowkey):
    (a,b),chars=ROWS[rowkey]; cx=comps(a,b,chars)
    tops=[];bots=[];box={}
    for ch,(x0,x1) in cx.items():
        col=g[a:b,max(x0-2,0):x1+2]
        dark=(col<150).any(1); ys=np.where(dark)[0]
        lt=(col<200).any(1); yt=np.where(lt)[0]
        box[ch]=(x0,x1)
        tops.append(yt.min()+a); bots.append(ys.max()+a)
    return box,float(np.median(tops)),float(np.median(bots))
INFO={k:row_info(k) for k in ROWS}
def find(ch):
    for k,(box,t,b) in INFO.items():
        if ch in box: return k,box[ch],t,b
def render_glyph(ch,mode,use_font=None):
    k,(xl,xr),top,bot=find(ch)
    fch=use_font or ch
    # font glyph at hi-res
    fm,adv=rf.glyph_mask(fch)
    ys,xs=np.where(fm>0.5); fx0,fx1=xs.min(),xs.max()+1
    # vertical extents: cap box of the font, mapped to sheet's top..bottom
    fy_top=BASE-CAPT; fy_base=BASE
    sx=(xr-xl)/(fx1-fx0); sy=(bot-top)/(fy_base-fy_top)
    H,W=fm.shape
    X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
    mapx=(xl+(X-fx0)*sx).astype(np.float32); mapy=(top+(Y-fy_top)*sy).astype(np.float32)
    src=im.astype(np.float32)
    col=cv2.remap(src,mapx,mapy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    d=cv2.bilateralFilter(col,0,18,CAPT/50*0.6)
    blur=cv2.GaussianBlur(d,(0,0),CAPT/50*0.7)
    col=np.clip(d+(d-blur)*1.5,0,255)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*int(CAPT/50*1.0)+1,)*2)
    a=cv2.GaussianBlur(cv2.erode(fm,k),(0,0),1.6)
    # trim to advance
    TRACK=rf.TRACK; Wc=int(round(adv+TRACK+PAD*2))
    col=col[:,:Wc]; a=a[:,:Wc]
    if mode=='blue':
        lum=cv2.cvtColor(col.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)/255.
        t=np.clip((lum-0.1)/0.9,0,1)
        rgb=rf.ramp(t**0.9,[(0,(4,10,34)),(.25,(20,44,130)),(.5,(60,104,215)),(.75,(150,188,255)),(1,(248,252,255))])
        col=rgb[:,:,::-1]
    rgba=np.dstack([col,a*255]).clip(0,255).astype(np.uint8)
    return rgba,Wc/SC
if __name__=='__main__':
    # Usage: python3 scripts/render-chrome-type.py "WEDONTAVISLC." "CLOSE"
    # Colour, highlights and shadows are the pixels of chrome-alphabet-sheet.png, enlarged; the Archivo
    # outline only supplies a clean edge. Silver characters first, blue accent characters second.
    from PIL import Image
    out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','client','public','chrome-type'); os.makedirs(out,exist_ok=True)
    widths={}
    for pre,chars,mode in (('s',sys.argv[1],'silver'),('b',sys.argv[2],'blue')):
        for ch in chars:
            rgba,w=render_glyph(ch,mode); gid=f"{pre}-{ord(ch):04x}"; widths[gid]=round(w)
            Image.fromarray(cv2.cvtColor(rgba,cv2.COLOR_BGRA2RGBA)).save(os.path.join(out,gid+'.webp'),quality=92,method=6)
    print(widths)   # paste into WIDTHS in HeroHeading.tsx. The apostrophe (s-2019) is the sheet's comma raised to cap height.
