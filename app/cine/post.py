import cv2,numpy as np,sys
def bloom(a):
    f=(a.astype(np.float32)/255)**2.2;h=f.shape[0];l=f.max(2,keepdims=True);b=f*np.clip((l-.35)/.5,0,1)
    g=sum(cv2.GaussianBlur(b,(0,0),h*s)*w for s,w in((.006,.35),(.02,.3),(.06,.28)))
    f=1-(1-np.clip(f,0,1))*(1-np.clip(g*.75,0,1));return (np.clip(f,0,1)**(1/2.2)*255).astype(np.uint8)
if __name__=='__main__':
    cv2.imwrite(sys.argv[-1],np.hstack([bloom(cv2.imread(p)) for p in sys.argv[1:-1]]))
