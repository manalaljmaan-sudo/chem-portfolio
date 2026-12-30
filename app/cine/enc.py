import cv2,glob,os,sys;sys.path.insert(0,'/home/claude/cine');from post import bloom
O='/home/claude/chem-portfolio/files/cine/';n=0
for f in glob.glob('/home/claude/cine/fr/[wspm]*.png'):
    b=os.path.basename(f)[:-4];o=O+b+'.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
    cv2.imwrite(o,bloom(cv2.imread(f)),[cv2.IMWRITE_WEBP_QUALITY,84 if b[0] in 'ws' else 70]);n+=1
print(n,sum(os.path.getsize(x) for x in glob.glob(O+'*'))/1e6)
