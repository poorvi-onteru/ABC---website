"""Cuts the headline letters out of the chrome alphabet sheet (transparent PNG).
Run: python3 slice-chrome-type.py <sheet.png> <out_dir>   (needs pillow, numpy, scipy)"""
import sys, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

sheet, out = sys.argv[1], sys.argv[2]
src = np.array(Image.open(sheet).convert("RGBA"))
lab, _ = ndi.label(src[..., 3] > 60)
boxes = ndi.find_objects(lab)

SCALE, EM_SRC, PAD = 3, 145, 4                       # upscale factor, em size and side padding in sheet px
H = round(EM_SRC * 1.04); BASE = round(EM_SRC * .86)
ROW1, ROW2 = 144, 282                                # baselines of the two capital rows
# character: (x, y of its top-left in the sheet, baseline of its row)
GLYPHS = {"A": (28,43,ROW1), "C": (226,41,ROW1), "D": (315,41,ROW1), "E": (405,43,ROW1), "I": (744,41,ROW1),
          "L": (945,41,ROW1), "N": (39,181,ROW2), "O": (126,181,ROW2), "S": (466,182,ROW2), "T": (541,184,ROW2),
          "V": (700,184,ROW2), "W": (781,184,ROW2), ".": (900,803,826), "\u2019": (1060,732,ROW1 + 690 - 100)}

def cut(ch):
    x, y, base = GLYPHS[ch]
    i, s = next((i, s) for i, s in enumerate(boxes) if s[1].start == x and s[0].start == y)
    ys, xs = s
    mask = ndi.binary_dilation(lab == i + 1, iterations=2)[ys.start-2:ys.stop+2, xs.start-2:xs.stop+2]
    piece = src[ys.start-2:ys.stop+2, xs.start-2:xs.stop+2].copy()
    piece[..., 3] = np.where(mask, piece[..., 3], 0)
    w = (xs.stop - xs.start) + 2 * PAD
    canvas = Image.new("RGBA", (w, H))
    top = BASE - (ROW1 - 43) if ch == "\u2019" else BASE - (base - ys.start)   # apostrophe hangs from cap height
    canvas.paste(Image.fromarray(piece), (PAD - 2, top - 2))
    big = canvas.resize((w * SCALE, H * SCALE), Image.LANCZOS)
    return big.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))

def blue(im):
    a = np.array(im).astype(float)
    v = a[..., :3].mean(-1)
    stops, cols = [0, 60, 130, 205, 255], [(3,10,34), (14,45,112), (46,116,218), (150,205,255), (255,255,255)]
    for c in range(3): a[..., c] = np.interp(v, stops, [k[c] for k in cols])
    return Image.fromarray(a.astype("uint8"), "RGBA")

widths = {}
for prefix, chars in (("s", "WEDON\u2019TAVISL."), ("b", "CLOSE")):
    for ch in chars:
        im = cut(ch)
        if prefix == "b": im = blue(im)
        name = f"{prefix}-{ord(ch):04x}"
        im.save(f"{out}/{name}.webp", quality=95, method=6)
        widths[name] = im.width
print("EM =", EM_SRC * SCALE, "PAD =", PAD * SCALE - 3)
print(json.dumps(widths))
