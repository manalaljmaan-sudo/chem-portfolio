import bpy,math,random,sys,os,time,json
from mathutils import Vector
S=bpy.context.scene
N=11;H=2.7;PI=math.pi
def hexc(h): return tuple(((int(h[i:i+2],16)/255)**2.2) for i in (1,3,5))
COL=['#F2B24A','#2FA8C9','#F06A9B','#E5383B','#1FC7A0','#2F5BFF','#35C8F5','#4FC04A','#FF8A2A','#8A3FF0','#C79BFF']
def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
clean();S=bpy.context.scene;C=bpy.context.collection
def mat(name,f):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;f(m,n,n.nodes,n.links);return m
def pr(nodes): return next(x for x in nodes if x.type=='BSDF_PRINCIPLED')
def shadowless(n,out_from,tint=(1,1,1,1)):
    # الزجاج يمرّر الظل، فلا تظهر ضوضاء
    out=next(x for x in n.nodes if x.type=='OUTPUT_MATERIAL');lp=n.nodes.new('ShaderNodeLightPath');tr=n.nodes.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=tint
    mx=n.nodes.new('ShaderNodeMixShader');n.links.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]);n.links.new(out_from,mx.inputs[1]);n.links.new(tr.outputs[0],mx.inputs[2]);n.links.new(mx.outputs[0],out.inputs[0])
def glass(rough=0,col=(1,1,1),ior=1.47):
    def f(m,n,N_,L):
        b=pr(N_);b.inputs['Base Color'].default_value=(*col,1);b.inputs['Transmission Weight'].default_value=1;b.inputs['Roughness'].default_value=rough;b.inputs['IOR'].default_value=ior
        shadowless(n,b.outputs[0],(.94,.96,.97,1))
    return mat('glass',f)
def metal(col,rough):
    def f(m,n,N_,L):
        b=pr(N_);b.inputs['Base Color'].default_value=(*col,1);b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=rough
        no=N_.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=38;r=N_.new('ShaderNodeMapRange');r.inputs[3].default_value=rough*.6;r.inputs[4].default_value=rough*1.6;L.new(no.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Roughness'])
    return mat('metal',f)
def liquid(c,e):
    def f(m,n,N_,L):
        d=[x**1.35 for x in c];b=pr(N_);b.inputs['Base Color'].default_value=(*[max(.02,x) for x in c],1);b.inputs['Transmission Weight'].default_value=.93;b.inputs['Roughness'].default_value=.02;b.inputs['IOR'].default_value=1.33
        tc=N_.new('ShaderNodeTexCoord');mp=N_.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,1.7);L.new(tc.outputs['Object'],mp.inputs[0])
        g=N_.new('ShaderNodeTexNoise');g.inputs['Scale'].default_value=1.7;g.inputs['Detail'].default_value=6;g.inputs['Distortion'].default_value=1.4;L.new(mp.outputs[0],g.inputs[0])
        r=N_.new('ShaderNodeMapRange');r.inputs[1].default_value=.36;r.inputs[2].default_value=.68;r.inputs[3].default_value=.05;r.inputs[4].default_value=1;L.new(g.outputs[0],r.inputs[0])
        cr=N_.new('ShaderNodeMix');cr.data_type='RGBA';cr.inputs[6].default_value=(*d,1);cr.inputs[7].default_value=(*[min(1,x*1.15+.10) for x in c],1);L.new(r.outputs[0],cr.inputs[0]);L.new(cr.outputs[2],b.inputs['Emission Color'])
        lw=N_.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.45;q=N_.new('ShaderNodeMapRange');q.inputs[3].default_value=1.15;q.inputs[4].default_value=.12;L.new(lw.outputs['Facing'],q.inputs[0])
        a=N_.new('ShaderNodeMapRange');a.inputs[3].default_value=.28;a.inputs[4].default_value=1.1;L.new(r.outputs[0],a.inputs[0])
        u=N_.new('ShaderNodeMath');u.operation='MULTIPLY';L.new(q.outputs[0],u.inputs[0]);L.new(a.outputs[0],u.inputs[1])
        v=N_.new('ShaderNodeMath');v.operation='MULTIPLY';v.name='E';v.inputs[1].default_value=e;L.new(u.outputs[0],v.inputs[0]);L.new(v.outputs[0],b.inputs['Emission Strength'])
        shadowless(n,b.outputs[0],(*[.35+.65*x for x in c],1))
    return mat('liq',f)
def emis(c,e):
    def f(m,n,N_,L):
        b=pr(N_);b.inputs['Base Color'].default_value=(0,0,0,1);b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=e
    return mat('em',f)
def solid(c,rough,spec=.5,coat=0):
    def f(m,n,N_,L):
        b=pr(N_);b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Coat Weight'].default_value=coat
    return mat('solid',f)
def stone():
    def f(m,n,N_,L):
        b=pr(N_);no=N_.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1.4;no.inputs['Detail'].default_value=12;no.inputs['Distortion'].default_value=1.6
        cr=N_.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].position=.46;cr.color_ramp.elements[0].color=(.006,.007,.010,1);cr.color_ramp.elements[1].position=.64;cr.color_ramp.elements[1].color=(.03,.03,.036,1)
        tc=N_.new('ShaderNodeTexCoord');L.new(tc.outputs['Object'],no.inputs[0]);L.new(no.outputs[0],cr.inputs[0]);L.new(cr.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.16;b.inputs['Coat Weight'].default_value=.4;b.inputs['Coat Roughness'].default_value=.05
    return mat('stone',f)
G=glass();GT=glass(0,(.97,.985,.98));BR=metal((.83,.55,.24),.17);STL=metal((.62,.63,.66),.2);ST=stone();BLK=solid((.012,.012,.014),.3,coat=.5)
def obj(me,m,loc=(0,0,0),smooth=True):
    o=bpy.data.objects.new('o',me);C.objects.link(o);o.location=loc
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return o
def lathe(prof,m,loc=(0,0,0),seg=72,closed=False,rot=None):
    vs=[];fs=[];k=len(prof)
    for i in range(seg):
        a=2*PI*i/seg
        for r,z in prof: vs.append((r*math.cos(a),r*math.sin(a),z))
    K=k if closed else k-1
    for i in range(seg):
        j=(i+1)%seg
        for q in range(K):
            w=(q+1)%k;fs.append((i*k+q,j*k+q,j*k+w,i*k+w))
    me=bpy.data.meshes.new('l');me.from_pydata(vs,[],fs);me.validate();me.update()
    import bmesh;b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free()
    o=obj(me,m,loc)
    if rot:o.rotation_euler=rot
    return o
def smooth(p,n=6):
    # منحنى Catmull-Rom لمقطع الزجاج
    r=[];q=[p[0]]+list(p)+[p[-1]]
    for i in range(1,len(q)-2):
        a,b,c,d=q[i-1:i+3]
        for t in [x/n for x in range(n)]:
            r.append(tuple(max(0 if j==0 else -99,.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(-a[j]+3*b[j]-3*c[j]+d[j])*t**3)) for j in (0,1)))
    r.append(tuple(p[-1]));return r
def shell(p,t,m,loc,rot=None): # وعاء مفتوح بسماكة
    inn=[(max(0,r-t),z+(t if r<1e-4 else 0)) for r,z in p]
    return lathe(p+inn[::-1],m,loc,rot=rot)
def tube(pts,r,m,loc=(0,0,0),cyc=False,res=5):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=res;cu.use_fill_caps=True
    s=cu.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=cyc
    for i,p in enumerate(pts):s.points[i].co=(*p,1)
    s.use_smooth=True;o=bpy.data.objects.new('t',cu);C.objects.link(o);o.location=loc;cu.materials.append(m);return o
def ball(r,m,loc,sub=3):
    import bmesh;me=bpy.data.meshes.new('s');b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=sub,radius=r);b.to_mesh(me);b.free();return obj(me,m,loc)
def cyl(r,h,m,loc,seg=48,bev=.012):
    return lathe([(0,0),(r-bev,0),(r,bev),(r,h-bev),(r-bev,h),(0,h)],m,loc,seg)
def ring(R,r,m,z,loc=(0,0)): return lathe([(R+r*math.cos(a),r*math.sin(a)) for a in [2*PI*i/20 for i in range(20)]],m,(loc[0],loc[1],z),96,closed=True)
def box(sx,sy,sz,m,loc,bev=.01):
    import bmesh;me=bpy.data.meshes.new('b');b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts);bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=2,affect='EDGES');b.to_mesh(me);b.free();return obj(me,m,loc,False)
LQ=[];LT=[]
def lit(k,e): m=liquid(hexc(COL[k]),e);LQ.append((k,m,e));return m
def fill(k,p,z1,m,loc,t=.03): # سائل داخل وعاء حتى ارتفاع
    q=[(max(0,r-t*.6),z+(t*.9 if r<1e-4 else 0)) for r,z in p if z<z1]
    rr=q[-1][0]
    return lathe(q+[(rr,z1),(max(rr-.02,0),z1-.008),(0,z1-.008)],m,loc)
def bubbles(k,n,R,z0,z1,loc,s=1):
    rnd=random.Random(k*7+3)
    for _ in range(n):
        a=rnd.random()*6.28;r=R*math.sqrt(rnd.random());ball(rnd.uniform(.008,.026)*s,GT,(loc[0]+r*math.cos(a),loc[1]+r*math.sin(a),loc[2]+rnd.uniform(z0,z1)),2)
def beaker(R,h,loc,k=None,lev=.5,e=1.2,m=None):
    p=[(0,0),(R*.86,0),(R*.97,.025),(R,.08),(R,h*.93),(R*1.05,h)]
    shell(p,.014,G,loc)
    if k is not None: fill(k,p,h*lev,m or lit(k,e),loc,.02)
def erlen(R,h,loc,k,lev=.45,e=1.4,m=None):
    p=smooth([(0,0),(R*.8,0),(R*.98,.04),(R*.97,.1),(R*.62,h*.45),(R*.3,h*.7),(R*.26,h*.8),(R*.26,h*.95),(R*.33,h)],5)
    shell(p,.014,G,loc);fill(k,p,h*lev,m or lit(k,e),loc,.02)
def ttube(R,h,loc,k,lev=.6,m=None,e=1.6,rot=None):
    p=[(R*math.sin(a),R-R*math.cos(a)) for a in [PI/2*i/8 for i in range(9)]]+[(R,h*.96),(R*1.18,h)]
    a=shell(p,.01,G,loc);b=fill(k,p,h*lev,m or lit(k,e),loc,.014)
    if rot:a.rotation_euler=rot;b.rotation_euler=rot
def cz(k): return 1.55+k*H
# ---- مشاهد الحجرات ----
def lit_as(k,c,e): m=liquid(hexc(COL[c]),e);LQ.append((k,m,e));return m
def mini(k):
    z=cz(k)+.41;X=lambda x,y,dz=0:(x,y,z+dz);A=hexc(COL[k])
    if k==0: # الالتزام: معايرة دقيقة، سحاحة على حامل
        box(.62,.4,.04,BLK,X(.05,0,.0));cyl(.018,1.12,STL,X(.3,0,.02))
        tube([(.3,0,z+.86),(0,0,z+.86)],.014,BR);ring(.05,.012,BR,z+.86,(0,0))
        shell([(.012,.0),(.012,.12),(.036,.2),(.036,.86),(.044,.88)],.007,G,X(0,0,.42));lathe([(0,.14),(.026,.21),(.026,.7),(0,.7)],lit(k,2.5),X(0,0,.42))
        tube([(-.05,0,z+.5),(.05,0,z+.5)],.014,BR);erlen(.17,.36,X(0,0,.02),k,.42,2)
    if k==1: # المجتمع المهني: جزيء مترابط
        P=[(0,0,.58),(.33,.05,.75),(-.32,.08,.76),(.02,-.33,.42),(.05,.32,.36),(.42,-.14,.38),(-.4,-.1,.36),(0,0,1.0)]
        cm=solid((.02,.05,.07),.12,coat=1);am=lit(k,1.6)
        for i,(x,y,h) in enumerate(P): ball(.13 if i==0 else .085,cm if i==0 else (BR if i%3==0 else am),X(x,y,h),4)
        for i in range(1,8): tube([X(*P[0][:2],P[0][2]),X(*P[i][:2],P[i][2])],.017,STL)
        for a,b in((1,5),(2,6),(3,5),(1,7)): tube([X(*P[a][:2],P[a][2]),X(*P[b][:2],P[b][2])],.009,BR)
    if k==2: # الأسرة: وعاءان متصلان
        m=lit(k,1.7)
        for s in(-1,1): erlen(.2,.62,X(s*.29,0,.05),k,.4,m=m)
        t=[(.29*math.cos(a),0,z+.67+.26*math.sin(a)) for a in [PI*i/24 for i in range(25)]];tube(t,.03,G);tube(t,.017,m)
        for s in(-1,1): ring(.06,.013,BR,z+.62,(s*.29,0))
        box(.95,.34,.035,BLK,X(0,0,.02))
    if k==3: # الاستراتيجيات: أنابيب بألوان مختلفة
        box(.95,.24,.03,BR,X(0,0,.12));box(.95,.24,.03,BR,X(0,0,.48))
        for s in(-1,1): cyl(.018,.52,BR,X(s*.45,0,0))
        for i,c in enumerate((3,8,0,4,5)): ttube(.062,.74,X(-.32+.16*i,0,.05),c,.35+.09*((i*2)%4),e=1.6,m=lit_as(k,c,1.6))
    if k==4: # تحسين النتائج: مخابير متدرجة
        m=lit(k,1.6)
        for i in range(5):
            h=.4+.15*i;x=-.4+.2*i;cyl(.085,.02,G,X(x,0,.0));beaker(.062,h,X(x,0,.02),k,.8,m=m)
            for q in range(3): ring(.064,.0025,STL,z+.1+h*.22*q,(x,0))
    if k==5: # خطة التعلم: شبكة بلورية منتظمة
        am=lit(k,1.5);s=.23
        for x in(-1,0,1):
            for y in(-1,0,1):
                for h in range(4):
                    ball(.055 if (x+y+h)%2 else .075,am if (x+y+h)%2 else STL,X(x*s,y*s,.16+h*s),3)
        for a in(-1,0,1):
            for b in(-1,0,1): tube([X(a*s,b*s,.16),X(a*s,b*s,.16+3*s)],.009,BR)
            for h in range(4): tube([X(a*s,-s,.16+h*s),X(a*s,s,.16+h*s)],.007,BR);tube([X(-s,a*s,.16+h*s),X(s,a*s,.16+h*s)],.007,BR)
    if k==6: # التقنيات: فولتامتر هوفمان
        m=lit(k,1.6);box(.8,.36,.04,BLK,X(0,0,.0));cyl(.016,1.1,STL,X(0,.14,.02))
        for s,l in((-1,.42),(1,.61)):
            shell([(.055,.0),(.055,.8),(.02,.86),(.02,.94)],.008,G,X(s*.25,0,.14));lathe([(0,0),(.045,0),(.045,l),(0,l)],m,X(s*.25,0,.15));cyl(.012,.22,STL,X(s*.25,0,.1));bubbles(k*3+s,16,.035,.2,l,(s*.25,0,z+.12),.55);ring(.03,.012,BR,z+1.02,(s*.25,0))
        tube([X(-.25,0,.22),X(.25,0,.22)],.035,G);tube([X(-.25,0,.22),X(.25,0,.22)],.024,m);tube([X(0,0,.22),X(0,0,.8)],.03,G);tube([X(0,0,.22),X(0,0,.7)],.02,m)
        shell(smooth([(.03,.0),(.09,.05),(.13,.13),(.09,.2),(.06,.22)],4),.009,G,X(0,0,.8))
    if k==7: # بيئة التعلم: بلورات تنمو كالنبات
        m=lit(k,1.2);rnd=random.Random(5)
        for i in range(17):
            a=rnd.random()*6.28;r=rnd.uniform(.0,.36);h=rnd.uniform(.25,.85)*(1.1-r*1.5);w=rnd.uniform(.035,.075)
            o=lathe([(0,0),(w,0),(w,h*.8),(0,h)],m if i%3 else G,X(r*math.cos(a),r*math.sin(a),.02),6);o.rotation_euler=(math.sin(a)*-r*1.1,math.cos(a)*r*1.1,rnd.random())
            for p in o.data.polygons:p.use_smooth=False
        cyl(.48,.05,BLK,X(0,0,-.02))
    if k==8: # الإدارة الصفية: ذرة بمدارات منتظمة
        am=lit(k,2.2);ball(.12,am,X(0,0,.58),4)
        for i in range(3):
            R=.46;o=ring(R,.008,BR,z+.58);t=i*PI/3;o.rotation_euler=(PI/2.35,0,t)
            for q in(0,PI): 
                v=Vector((R*math.cos(q+i),R*math.sin(q+i),0));v.rotate(o.rotation_euler);ball(.036,STL if q else am,X(v.x,v.y,.58+v.z),3)
        cyl(.012,.46,STL,X(0,0,0));cyl(.2,.03,BLK,X(0,0,0))
    if k==9: # التشخيص: قمع فصل يفصل طبقتين
        m=lit(k,1.6);box(.62,.4,.04,BLK,X(.05,0,.0));cyl(.018,1.14,STL,X(.34,.0,.02));tube([X(.34,0,.78),X(0,0,.78)],.014,BR);ring(.17,.012,BR,z+.72)
        p=smooth([(.014,0),(.02,.1),(.07,.18),(.18,.36),(.2,.48),(.12,.6),(.05,.65),(.05,.72)],5);shell(p,.012,G,X(0,0,.4));fill(9,p,.34,m,X(0,0,.4),.016)
        q=[(max(0,r-.013),h) for r,h in p if .345<h<.5];lathe([(0,.345)]+q+[(0,.5)],lit_as(k,0,.9),X(0,0,.4));tube([X(-.06,0,.5),X(.06,0,.5)],.015,BR);beaker(.13,.26,X(0,0,.03),9,.4,m=m)
    if k==10: # التقويم: ميزان بكفتين
        cyl(.26,.045,BLK,X(0,0,0));cyl(.022,.86,BR,X(0,0,.04));ball(.04,BR,X(0,0,.92));m=lit(k,1.6)
        tube([X(-.4,0,.86),X(-.2,0,.885),X(0,0,.9),X(.2,0,.885),X(.4,0,.86)],.014,BR)
        for s in(-1,1):
            for a in(0,2.09,4.19): tube([X(s*.4,0,.86),X(s*.4+.13*math.cos(a),.13*math.sin(a),.4)],.004,STL)
            lathe(smooth([(0,-.03),(.09,-.02),(.15,.02)],4)+[(.14,.024),(0,-.018)],BR,X(s*.4,0,.4));erlen(.075,.2,X(s*.4,0,.39),k,.45,m=m)
# ---- العمود ----
R=1.0
P=smooth([(.30,0),(.42,.06),(.78,.2),(.97,.48),(1.0,.9),(1.0,1.35),(.95,1.72),(.74,1.98),(.42,2.1),(.30,2.16)],7)
for k in range(N):
    z=cz(k)-.25
    lathe(P+[(max(r-.035,.02),h) for r,h in P][::-1],G,(0,0,z),112,closed=True)
    m=lit(k,1.15);q=[(r-.03,h) for r,h in P if h<.5];lathe([(0,q[0][1])]+q+[(q[-1][0],.5),(q[-1][0]-.03,.485),(0,.485)],m,(0,0,z),112)
    bubbles(k,60,.8,.16,.47,(0,0,z));bubbles(k+50,14,.7,.49,.53,(0,0,z),1.3)
    cyl(.6,.03,GT,(0,0,z+.62));ring(.6,.014,BR,z+.635)
    n0=set(C.objects);q0=len(LQ);mini(k);LQ[q0:]=[(a_,b_,c_*.36) for a_,b_,c_ in LQ[q0:]];E0=bpy.data.objects.new('e',None);C.objects.link(E0);sc={0:1.32,6:1.32,9:1.32,4:1.38,10:1.5}.get(k,1.6);E0.location=(0,0,cz(k)+.41);E0.scale=(sc,sc,sc);E0.rotation_euler=(0,0,(.62*k+.22+(PI if k==4 else 0)) if k else 0)
    from mathutils import Matrix
    for o in set(C.objects)-n0-{E0}: o.parent=E0;o.matrix_parent_inverse=Matrix.Translation((0,0,-(cz(k)+.41)))
    for s in(0,1,2): # حوامل القرص
        a=s*2.094+.4;tube([(.6*math.cos(a),.6*math.sin(a),z+.635),(.955*math.cos(a),.955*math.sin(a),z+.635)],.012,BR)
    # الوصلة: حلقات نحاسية ومكثف لولبي
    j=z+2.16
    for dz,rr in((0,.34),(.09,.31),(.45,.31),(.54,.34)): ring(rr,.032,BR,j+dz-.0)
    lathe([(.27,0),(.27,.54),(.245,.54),(.245,0)],G,(0,0,j),64,closed=True)
    pts=[(.155*math.cos(t*2*PI*5),.155*math.sin(t*2*PI*5),j+.04+.46*t) for t in [i/150 for i in range(151)]];tube(pts,.026,lit(k,2.2))
    ring(1.0,.02,BR,z+.57)
    l=bpy.data.lights.new('p','POINT');l.color=[.35+.65*c for c in hexc(COL[k])];l.shadow_soft_size=.18;o=bpy.data.objects.new('p',l);C.objects.link(o);o.location=(0,0,z+.3);LT.append((k,l,26,o))
    for t_ in('camera','transmission','glossy'): setattr(o,'visible_'+t_,False)
    l=bpy.data.lights.new('sp','AREA');l.shape='DISK';l.size=.5;l.color=(1,.86,.7);o=bpy.data.objects.new('sp',l);C.objects.link(o);o.location=(0,0,z+2.12);LT.append((k,l,70,o))
    for t_ in('camera','transmission','glossy'): setattr(o,'visible_'+t_,False)
TOP=cz(N-1)+2.6
HX=lambda s,zz:-PI/2+.62*(zz-cz(0)-.95)/H+(1.42,-1.42,PI)[s]
# لوالب زجاجية تلتف حول العمود كله
for s in range(3):
    pts=[]
    for i in range(900):
        t=i/899;zz=.55+t*(TOP-.4);a=HX(s,zz);w=1.2+.05*math.sin(zz*2.3+s);pts.append((w*math.cos(a),w*math.sin(a),zz))
    tube(pts,.034 if s else .02,G if s else BR)
for k in range(N):
    zz=cz(k)+.32;[tube([(math.cos(a)*.99,math.sin(a)*.98,zz),(math.cos(a)*1.17,math.sin(a)*1.17,zz)],.014,BR) for a in [HX(s,zz) for s in range(3)]];
# القاعدة والأرضية
for r,h,z in((2.5,.14,0),(2.05,.16,.14),(1.5,.3,.3)): cyl(r,h,ST,(0,0,z),128,.03)
gold=hexc('#FFC26B')
for r,z,e in((2.28,.147,9),(1.78,.307,12)): ring(r,.012,emis(gold,e),z)
ring(1.5,.02,BR,.6);ring(1.02,.05,BR,.64);cyl(.5,.72,BR,(0,0,.6),96);lathe([(.62,.6),(.62,.74),(.36,1.24),(.36,1.32)],BR,(0,0,0),96)
me=bpy.data.meshes.new('f');me.from_pydata([(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[],[(0,1,2,3)]);obj(me,ST,smooth=False)
# إضاءة سينمائية: حواف باردة ودافئة تلمع على الزجاج
RIG=bpy.data.objects.new('rig',None);C.objects.link(RIG)
def area(sx,sy,e,c,loc,tgt):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=c;o=bpy.data.objects.new('a',l);C.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.parent=RIG;return o
area(.5,7,230,(1,.74,.45),(4.4,2.6,.6),(0,0,.2));area(.35,7,170,(.55,.72,1),(-4.6,2.2,.4),(0,0,.2));area(1.6,3,60,(1,.9,.8),(2.2,-5.5,3.4),(0,0,0));area(.12,6,26,(1,1,1),(-2.6,-3.4,.3),(0,0,0))
WD=mat('wood',lambda m,n,N_,L:None);b=pr(WD.node_tree.nodes);wv=WD.node_tree.nodes.new('ShaderNodeTexNoise');wv.inputs['Scale'].default_value=3;wc=WD.node_tree.nodes.new('ShaderNodeTexCoord');wm=WD.node_tree.nodes.new('ShaderNodeMapping');wm.inputs['Scale'].default_value=(9,9,.35);wr=WD.node_tree.nodes.new('ShaderNodeValToRGB');wr.color_ramp.elements[0].color=(.045,.018,.008,1);wr.color_ramp.elements[1].color=(.17,.075,.03,1)
K=WD.node_tree.links;K.new(wc.outputs['Object'],wm.inputs[0]);K.new(wm.outputs[0],wv.inputs[0]);K.new(wv.outputs[0],wr.inputs[0]);K.new(wr.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.42
RW=19;HT=TOP+9;warm=emis(hexc('#FFB765'),8)
def wall(a0,a1,wood):
    n=int((a1-a0)*RW/(.62 if wood else 2.6))
    for i in range(n+1):
        a=a0+(a1-a0)*i/n;o=box(.55 if wood else .16,.2 if wood else .12,HT,WD if wood else BLK,(RW*math.cos(a),RW*math.sin(a),HT/2),.02);o.rotation_euler=(0,0,a)
    arc=[(a0+(a1-a0)*i/40) for i in range(41)]
    if wood:
        tube([((RW+.9)*math.cos(a),(RW+.9)*math.sin(a),.5) for a in arc],.09,warm)
        for zz in range(9,int(HT),9): tube([((RW+.9)*math.cos(a),(RW+.9)*math.sin(a),zz) for a in arc],.07,warm)
        me=bpy.data.meshes.new('bk');vs=[];fs=[]
        for i,a in enumerate(arc): vs+=[((RW+1.6)*math.cos(a),(RW+1.6)*math.sin(a),0),((RW+1.6)*math.cos(a),(RW+1.6)*math.sin(a),HT)]
        for i in range(40): fs.append((2*i,2*i+2,2*i+3,2*i+1))
        me.from_pydata(vs,[],fs);obj(me,WD)
    else:
        for zz in range(0,int(HT),7): tube([(RW*math.cos(a),RW*math.sin(a),zz+3) for a in arc],.07,BLK)
for q in range(3): a=q*2.094-.35;wall(a,a+.8,True);wall(a+.84,a+2.06,False)
rnd=random.Random(11);cm=[emis(hexc(c),e) for c,e in(('#FFB45E',26),('#FFD9A0',20),('#7FB2FF',15),('#FF7E4A',18))]
for i in range(620):
    a=rnd.random()*6.28;d=rnd.uniform(34,52);t=int(rnd.random()*22)*1.9;ball(rnd.uniform(.05,.12),cm[rnd.choice((0,0,0,1,1,2,3))],(d*math.cos(a),d*math.sin(a),-6+rnd.random()**1.6*42),1)
tube([(5.5*math.cos(a),5.5*math.sin(a),TOP+3.2) for a in [2*PI*i/96 for i in range(96)]],.05,emis(hexc('#FFD39A'),16),cyc=True);tube([(8.2*math.cos(a),8.2*math.sin(a),TOP+4.6) for a in [2*PI*i/96 for i in range(96)]],.04,emis(hexc('#FFD39A'),10),cyc=True)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.010,.012,.022,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co;cam.sensor_fit='VERTICAL';cam.dof.use_dof=True
def ease(t): return t*t*(3-2*t)
def pose(u): # u: ‎-1 لقطة عامة، 0..10 الحجرات
    v=max(u,0);b=ease(1-max(0,min(1,-u)))   # b=0 عامة، 1 قريبة
    zt=cz(v)+.95;ang=-PI/2+.62*v+(1-b)*-.55
    d=8.6;zc=zt+.35;tg=Vector((0,0,zt-.05));p=Vector((d*math.cos(ang),d*math.sin(ang),zc))
    f=(TOP)/2;p0=Vector((16.5*math.cos(ang),16.5*math.sin(ang),1.7));tg0=Vector((0,0,f-1.4))
    p=p0.lerp(p,b);tg=tg0.lerp(tg,b);co.location=p;co.rotation_euler=(tg-p).to_track_quat('-Z','Y').to_euler();cam.lens=0;cam.lens_unit='FOV';cam.angle=math.radians(84*(1-b)+27*b)
    cam.dof.focus_distance=(p-Vector((0,0,tg.z))).length-.5;cam.dof.aperture_fstop=1.0;cam.dof.aperture_fstop=.17*b+1.2*(1-b)
    RIG.location=(0,0,(zt)*b+f*(1-b));RIG.rotation_euler=(0,0,ang+PI/2);RIG.scale=(1,1,1+(1-b)*3)
    g=lambda k:(.16+1.0*math.exp(-((k-u)/.62)**2))*b+(1-b)*.85
    for k,m,e in LQ:m.node_tree.nodes['E'].inputs[1].default_value=e*g(k)
    for k,l,e,o in LT:l.energy=e*g(k)
def dark(v):
    for k,m,e in LQ:m.node_tree.nodes['E'].inputs[1].default_value=e*v
    for k,l,e,o in LT:l.energy=e*v
def setup(w,h,spp):
    S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.04;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=14;c.transmission_bounces=14;c.glossy_bounces=5;c.diffuse_bounces=1;c.transparent_max_bounces=16;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=4;c.sample_clamp_direct=0
    S.render.resolution_x=w;S.render.resolution_y=h;S.render.resolution_percentage=100;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Punchy';S.view_settings.exposure=.25;S.render.use_persistent_data=True
    S.render.image_settings.file_format='PNG'
if __name__=='__main__':
    mode=sys.argv[1];O='/home/claude/cine/fr/';os.makedirs(O,exist_ok=True)
    J=[]
    if mode=='test': J=[('t_'+u,float(u),540,600,36,0) for u in sys.argv[2:]]
    if mode=='stop': J=[('w1',-1,1080,1200,56,0),('w0',-1,1080,1200,56,1)]+[('s%02d'%k,k,1080,1200,56,0) for k in range(N)]
    if mode=='move': J=[('p%02d'%i,-1+ease((i+1)/19),576,640,22,0) for i in range(18)]+[('m%02d_%02d'%(k,i),k+i/14,576,640,22,0) for k in range(N-1) for i in range(1,14)]
    for n,u,w,h,spp,dk in J:
        f=O+n+'.png'
        if os.path.exists(f) and mode!='test': continue
        t=time.time();setup(w,h,spp);S.cycles.adaptive_threshold=.03 if spp>40 else .07;pose(u);dark(.0) if dk else None;S.render.filepath=f;bpy.ops.render.render(write_still=True);print('DONE',n,round(time.time()-t,1),flush=True)
