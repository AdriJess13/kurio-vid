import sys
from PIL import Image
out=sys.argv[1]; ims=[Image.open(p) for p in sys.argv[2:]]
w,h=ims[0].size
o=Image.new('RGB',(w*len(ims),h))
for i,im in enumerate(ims): o.paste(im.convert('RGB'),(i*w,0))
o.save(out)
