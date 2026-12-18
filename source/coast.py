"""Recover disconnected land from the original charts, without replacing
the walkable beaches or changing existing terrain on the continents."""
import numpy as np
from scipy.ndimage import label,binary_dilation
from PIL import Image
atlas=np.zeros((1024,768),np.uint8)
count=0
areas=[]
for name,row in [('earth',0),('basin',192)]:
    high=Image.open('public/'+name+'.webp').getchannel('G')
    low=Image.open('public/'+name+'-land.png').convert('L').resize(high.size,Image.Resampling.BILINEAR)
    groups,n=label(np.asarray(high)>=134,np.ones((3,3)))
    missing=np.ones(n+1,dtype=bool)
    missing[groups[np.asarray(low)>=120]]=False
    missing[0]=False
    mask=missing[groups]
    padded=np.pad(mask,1,mode='wrap')
    padded[[0,-1],:]=False
    tiles=binary_dilation(mask,np.ones((3,3))).reshape(-1,16,384,16).any((1,3))
    for y,x in np.argwhere(tiles):
        assert count < 32*42
        dx=18*(count%42)
        dy=448+18*(count//42)
        atlas[dy:dy+18,dx:dx+18]=padded[y*16:y*16+18,x*16:x*16+18]*255
        count+=1
        atlas[y+row,x*2:x*2+2]=[count%256,count//256]
    # Integrate the area of the coastline before reducing it. Keep
    # the sub-cell islands, instead of thresholding the reduced mask.
    fine=np.maximum(np.asarray(low),mask.astype('uint8')*255)
    t=np.clip((fine.astype('float32')-80)/101,0,1)
    coverage=Image.fromarray(np.rint(255*t*t*(3-2*t)).astype('uint8'))
    areas.append(np.asarray(coverage.resize((1536 if row else 2048,1024),Image.Resampling.BOX)))
    print(name,missing.sum(),'isolated chart features')
print(count,'tiles')
Image.fromarray(atlas).save('public/islands.png',optimize=True)
Image.fromarray(np.hstack(areas)).save('public/coast-area.png',optimize=True)
